from pathlib import Path
import subprocess,shutil,sys
if not shutil.which('flutter'):
 sys.exit('Install Flutter stable with Dart 3.8 or later first.')
root=Path(__file__).resolve().parent
dest=root/'plankton_lab'
if dest.exists(): sys.exit('plankton_lab already exists. Keep your existing work or choose a fresh folder.')
subprocess.run([shutil.which('flutter'),'create','--platforms=android,ios','--empty','--org','org.planktonlab',str(dest)],check=True)
for name in ['assets','lib']:shutil.copytree(root/name,dest/name,dirs_exist_ok=True)
shutil.copy2(root/'pubspec.yaml',dest/'pubspec.yaml')
def patch(file,a,b):
 p=dest/file
 if p.exists():
  s=p.read_text(encoding='utf8')
  if a in s:p.write_text(s.replace(a,b,1),encoding='utf8')
  else:print('Review manually',file,a)
patch('android/app/src/main/AndroidManifest.xml','<application','''<uses-permission android:name="android.permission.INTERNET"/>
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
    <application''')
patch('android/app/build.gradle.kts','minSdk = flutter.minSdkVersion','minSdk = maxOf(26, flutter.minSdkVersion)')
patch('ios/Runner/Info.plist','<dict>','''<dict>
<key>NSCameraUsageDescription</key><string>Photograph the water sample or test strip you choose.</string>
<key>NSPhotoLibraryUsageDescription</key><string>Select a water image for on-device screening.</string>
<key>NSLocationWhenInUseUsageDescription</key><string>Place a report pin only when requested.</string>''')
p=dest/'ios/Runner.xcodeproj/project.pbxproj'
if p.exists():
 import re
 p.write_text(re.sub(r'IPHONEOS_DEPLOYMENT_TARGET = (?:12|13|14)\.0;', 'IPHONEOS_DEPLOYMENT_TARGET = 15.0;',p.read_text()))
subprocess.run([shutil.which('flutter'),'pub','get'],cwd=dest,check=True)
subprocess.run([shutil.which('flutter'),'analyze'],cwd=dest,check=True)
