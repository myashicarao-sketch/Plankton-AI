# Plankton Lab

This is a Flutter source kit for Android and iOS. It embeds the self-contained Plankton browser interface in a WebView and adds a native image picker, camera, foreground location, TFLite inference and optional community pins. No APK or IPA has been built. The web asset was tested separately in Chrome. Native integration and cloud rules need device and emulator testing.

## Build

Install Flutter stable with Dart 3.8 or newer and the Android SDK. For iOS use macOS and Xcode with CocoaPods. Run flutter doctor. From this extracted folder run python setup.py (python3 on macOS). It creates a new plankton_lab project, copies assets and lib, adds permission descriptions, retrieves packages and runs flutter analyze. From plankton_lab run flutter run on a physical device. Use Android API 26 or later and iOS 15 or later. If CocoaPods is used set the Podfile platform to iOS 15 or newer. Check permissions in release builds and test the camera with real charts.

## Cloud option

Local mode is the default. No Firebase account, keys or live deployment are included. In a dedicated Firebase project register the generated Android and iOS apps using FlutterFire CLI (flutterfire configure). Ensure both native service files and the Android Google Services plugin are configured for default Firebase initialization. Enable Anonymous Auth and Cloud Firestore. Review and install the included firestore.rules only in that dedicated project. Run flutter run --dart-define=COMMUNITY=true.

Users can save detailed reports locally. A separate confirmation shares only a High warning, coordinates rounded to 0.01 degrees and server time. Rounded locations can still reveal a home or private site. Authenticated app users can list the latest 100 warnings. The client does not upload photos, local notes or strip readings. Deleting a local record leaves a shared pin in place. The Firebase administrator must handle shared deletions. This prototype has no moderation or anti-spam infrastructure. Add abuse controls, retention, user deletion and App Check before public deployment.

## Interpreting the screen

Use New sample before changing the source. Take a glass photo against white without glare. The pink square selects the analysis area. Foam, scum, film and particles are user observations. The optional contrast check compares an identical black and white pattern outside and through the glass. A ratio below 0.55 is an exploratory warning, not a calibrated turbidity measurement. Glass distortion and lighting can trigger it.

For strips use the kit's read time and matching scale. Include its chart in the same frame. Enter increasing patch values and tap each patch, then the pad. Results are nearest colour estimates only. Never substitute nitrate as N for nitrate as NO3. Indicate out-of-range results using the kit's own interpretation. No universal limits are inferred. The microscope outline guide uses colour and bounding-box proportions. It cannot diagnose pathogens.

The rating is a visual screening rule only. High means a green or brown tint, poor contrast, declared scum, haze, oil or out-of-range strip. Medium means unexplained tint, specks, foam or reported particles. Low means a neutral visual sample with none of those flags. Unknown means insufficient evidence. Never use this rating to approve drinking, swimming, treatment or skin contact.

## Assets

glass.tflite is a linear nearest-centroid colour model derived from 600 simulated RGB swatches plus two contrast outputs. Float input [1,4] is [(R-G)/255,(B-G)/255,meanRGB*0.55/255,contrastRatio]. Outputs 0–4 rank neutral, yellow, green, brown and other. Outputs 5–6 compare retained and reduced contrast. The web version uses the same coefficients. surface_head.tflite is a separate export of the four-class synthetic surface classifier. It needs normalized MobileNetV2 embeddings [1,1280], not raw photos. The lake mode runs TFJS locally in the web asset. See the research archive for model sources. Coastlines come from Natural Earth 1:110m land, public domain.
