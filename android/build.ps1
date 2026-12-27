param([string]$Sdk=$env:ANDROID_HOME,[string]$Jdk=$env:JAVA_HOME,[string]$Platform="",[string]$Tools="",[string]$SigningDir="$PSScriptRoot/../private-signing")
$ErrorActionPreference='Stop'
if(!$Platform){$Platform=Join-Path $Sdk 'platforms/android-36/android.jar'}
if(!$Tools){$Tools=Join-Path $Sdk 'build-tools/36.0.0'}
function Invoke-Checked($Exe,[string[]]$Arguments){
  & $Exe @Arguments
  if($LASTEXITCODE -ne 0){throw "Failed: $Exe"}
}
$java=Join-Path $Jdk 'bin/java.exe'
$keytool=Join-Path $Jdk 'bin/keytool.exe'
$build="$PSScriptRoot/build"
$classes="$build/classes"
New-Item -ItemType Directory -Force $build,$classes,$SigningDir | Out-Null
$store="$SigningDir/plankton.p12"
$pass="$SigningDir/windows-password.txt"
if(!(Test-Path $store)){
  if(Test-Path $pass){throw 'Key missing. Restore the keystore first.'}
  $random=New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($random)
  $env:APK_SIGN_PASS=[Convert]::ToBase64String($random)
  Invoke-Checked "$keytool" @('-genkeypair','-alias','plankton','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Plankton Android','-storetype','PKCS12','-keystore',$store,'-storepass:env','APK_SIGN_PASS')
  ConvertTo-SecureString $env:APK_SIGN_PASS -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $pass
}else{
  $secure=Get-Content $pass | ConvertTo-SecureString
  $env:APK_SIGN_PASS=[System.Net.NetworkCredential]::new('',$secure).Password
}
try {
  Invoke-Checked "$Tools/aapt2.exe" @('compile','--dir',"$PSScriptRoot/res",'-o',"$build/resources.zip")
  Invoke-Checked "$Tools/aapt2.exe" @('link','-o',"$build/base.apk",'-I',$Platform,'--manifest',"$PSScriptRoot/AndroidManifest.xml",'-A',"$PSScriptRoot/assets","$build/resources.zip")
  $sources=@(Get-ChildItem "$PSScriptRoot/src" -Recurse -Filter '*.java' | ForEach-Object FullName)
  Invoke-Checked "$Jdk/bin/javac.exe" (@('--release','11','-encoding','UTF-8','-classpath',$Platform,'-d',$classes)+$sources)
  $files=@(Get-ChildItem $classes -Recurse -Filter '*.class' | ForEach-Object FullName)
  Invoke-Checked $java (@('-cp',"$Tools/lib/d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$Platform,'--output',$build)+$files)
  Invoke-Checked "$Jdk/bin/jar.exe" @('uf',"$build/base.apk",'-C',$build,'classes.dex')
  Invoke-Checked "$Tools/zipalign.exe" @('-f','4',"$build/base.apk","$build/aligned.apk")
  Invoke-Checked $java @('-jar',"$Tools/lib/apksigner.jar",'sign','--ks',$store,'--ks-key-alias','plankton','--ks-pass','env:APK_SIGN_PASS','--out',"$build/Plankton.apk","$build/aligned.apk")
  Invoke-Checked $java @('-jar',"$Tools/lib/apksigner.jar",'verify','--verbose','--print-certs',"$build/Plankton.apk")
  Invoke-Checked "$Tools/zipalign.exe" @('-c','4',"$build/Plankton.apk")
} finally {Remove-Item Env:APK_SIGN_PASS -ErrorAction SilentlyContinue}
