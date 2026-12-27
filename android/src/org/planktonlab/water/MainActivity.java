package org.planktonlab.water;

import android.Manifest;
import android.app.Activity;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.location.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private String exportData;
    private static final int PICK=1,CAMERA=2,SAVE=3,LOCATION=4;
    private LocationManager locations;
    private LocationListener listener;
    private final Handler timer=new Handler(Looper.getMainLooper());
    private void notice(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        web=new WebView(this);
        web.setBackgroundColor(0xff0a080b);
        FrameLayout root=new FrameLayout(this);
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        setContentView(root);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setSupportMultipleWindows(false);
        web.addJavascriptInterface(new Tools(),"DeviceTools");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
                Uri u=req.getUrl();
                if(req.isForMainFrame() && "https".equals(u.getScheme()) &&
                    ("www.cdc.gov".equals(u.getHost())||"www.usgs.gov".equals(u.getHost())||"www.noaa.gov".equals(u.getHost()))){
                    try {startActivity(new Intent(Intent.ACTION_VIEW,u));}
                    catch(ActivityNotFoundException e){notice("No browser installed.");}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=callback;
                boolean capture=params.isCaptureEnabled();
                try {
                    Intent intent;
                    if(capture){
                        PhotoProvider.file(MainActivity.this).delete();
                        intent=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                        intent.putExtra(MediaStore.EXTRA_OUTPUT,PhotoProvider.PHOTO);
                        intent.setClipData(ClipData.newRawUri("Water sample",PhotoProvider.PHOTO));
                        intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    }else{
                        intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                    }
                    startActivityForResult(intent,capture?CAMERA:PICK);
                }catch(Exception ex){finishPick(null);notice("Unable to open camera or gallery. Try Choose photo.");}
                return true;
            }
        });
        web.loadUrl("file:///android_asset/Plankton.html");
    }
    private void finishPick(Uri uri){
        if(chooser!=null)chooser.onReceiveValue(uri==null?null:new Uri[]{uri});
        chooser=null;
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        Uri uri=result==RESULT_OK && data!=null?data.getData():null;
        if(code==PICK)finishPick(uri!=null&&"content".equals(uri.getScheme())?uri:null);
        if(code==CAMERA){
            revokeUriPermission(PhotoProvider.PHOTO,Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            finishPick(result==RESULT_OK && PhotoProvider.file(this).length()>0?PhotoProvider.PHOTO:null);
        }
        if(code==SAVE){
            if(uri!=null && exportData!=null){
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    out.write(exportData.getBytes(StandardCharsets.UTF_8));notice("Report file saved.");
                }catch(Exception e){notice("Unable to write reports.");}
            }
            exportData=null;
        }
    }
    public final class Tools{
        @JavascriptInterface public void save(String json){
            runOnUiThread(()->{
                exportData=json;
                try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"plankton-reports.json"),SAVE);}
                catch(Exception e){notice("File picker unavailable.");}
            });
        }
        @JavascriptInterface public void locate(){
            runOnUiThread(()->{
                if(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)!=PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION},LOCATION);
                else findLocation();
            });
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] grants){
        super.onRequestPermissionsResult(code,names,grants);
        if(code==LOCATION && grants.length>0 && grants[0]==PackageManager.PERMISSION_GRANTED)findLocation();
        else notice("Tap the map or enter coordinates instead.");
    }
    private void stopLocation(){
        timer.removeCallbacksAndMessages(null);
        if(listener!=null)locations.removeUpdates(listener);
        listener=null;
    }
    private void findLocation(){
        stopLocation();
        locations=(LocationManager)getSystemService(LOCATION_SERVICE);
        listener=new LocationListener(){
            public void onLocationChanged(Location pos){
                stopLocation();
                web.evaluateJavascript("window.nativeLocation("+pos.getLongitude()+","+pos.getLatitude()+")",null);
            }
            public void onStatusChanged(String a,int b,Bundle c){}
            public void onProviderEnabled(String s){}
            public void onProviderDisabled(String s){}
        };
        try {
            locations.requestLocationUpdates(LocationManager.NETWORK_PROVIDER,0,0,listener,Looper.getMainLooper());
            timer.postDelayed(()->{stopLocation();notice("Location unavailable. Enter coordinates manually.");},12000);
        }catch(Exception e){stopLocation();notice("Tap the map to place a pin instead.");}
    }
    @Override public void onDestroy(){
        stopLocation();finishPick(null);
        web.destroy();
        if(isFinishing())PhotoProvider.file(this).delete();
        super.onDestroy();
    }
}
