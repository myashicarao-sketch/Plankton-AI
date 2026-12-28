# Plankton AI

A water screening prototype for Android and the browser. Inspect a glass of water, compare a test strip with its own reference chart, explore a microscope photo, or use the separate lake and river classifier. Pip answers common questions offline.

**[Download the Android APK](releases/Plankton.apk?raw=true)** · [Checksum](releases/SHA256SUMS) · [Android instructions](android/README.md)

## MLOps

[Open the live app](https://myashicarao-sketch.github.io/Plankton-AI/) · [Actions runs](https://github.com/myashicarao-sketch/Plankton-AI/actions/workflows/plankton.yml) · [Reproduce training and inspect MLflow](ops/README.md)

Version 1.1 adds opt-in monitoring under **MLOps**. The dashboard displays on-device counts, confidence, unclassified rate and brightness drift for uploaded Lake & river photos. Training and evaluation use the bundled synthetic dataset. DVC, MLflow and Docker run separately from the mobile app. Successful GitHub Actions checks deploy the reviewed website. Model promotion remains manual.

## Try it

On Android 8 or later, open the APK with a current Android System WebView. On a computer, download [Plankton.html](web/Plankton.html?raw=true) and open it locally. In Lake & river, tap a synthetic example and ask Pip to explain the result.

## Project guide

| Folder | Contents |
| --- | --- |
| [android](android/) | Java WebView application, offline models, interface and Windows build script for the signed APK |
| [web](web/) | Self-contained browser app |
| [flutter](flutter/) | Separate Flutter prototype with native TFLite support and optional Firestore setup |
| [research](research/) | Synthetic dataset, labels, model weights, training and export scripts |
| [releases](releases/) | Signed Android 1.1.0 and its SHA-256 checksum |

The Android build stores reports and optional pins locally. Community reporting requires a separate Firebase setup in the Flutter project. No live backend is provided. See the [research notes](research/README.txt) for the training split and [lab notes](research/LAB.txt) for the colour model.

## Limits

For awareness only. A clear appearance does not establish drinking or swimming safety. A photo cannot identify pathogens or measure toxins. Strip results are approximate chart matches. The microscope tool compares shapes, and the risk levels are exploratory rules. The classifiers use synthetic training data and have no real-world safety validation.

The Android package passed signature and alignment checks. Its browser code was exercised with controlled images in Chrome. Physical Android devices, Flutter builds and Firebase sync still need testing.

## Credits

M Yashica Rao and Maria Keertana C, New Horizon College of Engineering. [Model and data credits](android/README.md#credits).

