package org.planktonlab.water;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.*;

public final class PhotoProvider extends ContentProvider {
    static final Uri PHOTO = Uri.parse("content://org.planktonlab.water.capture/photo.jpg");
    static File file(Context c) { return new File(c.getCacheDir(),"photo.jpg"); }
    public boolean onCreate(){return true;}
    public String getType(Uri u){return PHOTO.equals(u)?"image/jpeg":null;}
    public ParcelFileDescriptor openFile(Uri u,String mode) throws FileNotFoundException {
        if(!PHOTO.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(file(getContext()),ParcelFileDescriptor.parseMode(mode));
    }
    public Cursor query(Uri u,String[] p,String s,String[] a,String order){return null;}
    public int delete(Uri u,String s,String[] a){return 0;}
    public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
    public Uri insert(Uri u,ContentValues v){return null;}
}
