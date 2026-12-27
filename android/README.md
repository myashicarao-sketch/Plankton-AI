# Plankton · Android

An offline Android prototype for visual water screening. Plankton combines a photo of a glass, guided colour matching for test strips and an optional microscope image. A separate lake and river mode compares surface appearances. Pip is the built-in question guide.

**For awareness only.** The app cannot certify water safety, identify pathogens, measure toxins or recommend treatment from a photo. Treat visible flags as reasons to seek appropriate testing. No score is permission to drink or enter the water.

## Install and try it

Download Plankton.apk from the project release to an Android 8.0+ phone with a current Android System WebView. Open the file with your file manager. Allow installation from that source only if you trust the file, then turn the permission off. Keep Play Protect enabled. This is a privately signed prototype.

For a quick demo, open Lake & river and tap one of the four example images. Try the green surface and then ask Pip about microorganisms. These examples are synthetic.

## Follow one sample

1. Start with New sample. In Glass photo use a plain white background, even light and a clear glass. Tap inside the water to move the sampling square. Mark any foam, film, scum, cloudiness or particles you see. The optional contrast check uses black and white patches beside and behind the glass. It cannot measure turbidity in NTU.
2. In Test strip, photograph your own kit's chart and strip together at the specified read time. Choose the parameter and matching unit. Enter the chart values in increasing order, then tap each reference colour and finally the pad. Repeat for each parameter. Closest matches are estimates. Verify them manually. Mark an out-of-range result according to the kit. The app does not automatically interpret chemical limits.
3. Microscope mode accepts an already magnified image. Tap the subject to compare its shape and colour with broad examples. Bubbles, plant fragments and fibres can resemble organisms.
4. Review the screening result. High flags include strong green or brown tint, major contrast loss, a reported oily film, scum, cloudiness or an out-of-range kit indication. Medium includes yellow or unexplained colour, specks, particles or foam. Low means a neutral appearance without those flags. Unknown means the evidence is insufficient. Start a new sample before changing water sources.
5. Save the report with an optional pin. Use an approximate location or enter the source coordinates manually. Export reports as JSON before uninstalling. An exported file may contain coordinates.
6. Lake & river is a separate workflow. It uses TensorFlow.js and a frozen MobileNetV2 network. A four-class head compares clear-looking, turbid, floating waste and surface growth appearances. A separate green-colour check and a scene filter can be wrong. The head was developed on synthetic scenes and is not validated for real-world water safety.
7. Pip uses local rules and prepared explanations. It has no online model or live advisory feed.

## Architecture and privacy

- AndroidManifest.xml declares the launcher and optional approximate location permission. No Android internet permission is requested.
- src/org/planktonlab/water contains the WebView activity, native location and export controls, and a temporary camera file provider. Gallery selection uses the system picker. The external camera can write a cache file.
- assets/Plankton.html holds the interface and CSS. assets/app.js contains the analysis, chat logic and local report map. assets/weights.js includes the model and examples. assets/tf.min.js is the bundled inference runtime.
- This standalone APK uses a Java Android wrapper. It has no Firebase sync. Data is stored in WebView local storage. The camera cache may remain after process termination. External reference links can open the device browser.

## Build on Windows

Use JDK 17 or newer, Android SDK Platform 36 and Android Build Tools 36.0.0. Set JAVA_HOME and ANDROID_HOME, then run the following in PowerShell from this directory.

    .\build.ps1

The APK is created in build/Plankton.apk. The script compiles the resources and Java files, converts classes to DEX, aligns the APK and verifies the signature. No Gradle project or Flutter SDK is required.

The first build creates a unique signing key in a sibling private-signing folder. The password file uses Windows account protection. Keep a secure backup and never commit either file. To update an existing installation, use its original signing key and increase versionCode. A build signed with a different key cannot replace the original APK. Export reports before uninstalling.

## Credits

Project by M Yashica Rao and Maria Keertana C, New Horizon College of Engineering. Based on their Plankton mini-project report and IEEE paper.

- [TensorFlow.js](https://github.com/tensorflow/tfjs) and [Google MobileNetV2](https://www.kaggle.com/models/google/mobilenet-v2/tfJs/100-224-classification/3), Apache License 2.0. The supplied model is combined with a custom classifier.
- Plankton synthetic v2 samples, marked CC0 in the source dataset.
- [Natural Earth](https://www.naturalearthdata.com/) public-domain land outlines.
- [CDC recreational water information](https://www.cdc.gov/healthy-swimming/prevention/) and [CDC drinking water information](https://www.cdc.gov/drinking-water/prevention/water-treatment-hiking-camping-traveling.html).
