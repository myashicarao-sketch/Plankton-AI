Plankton | Offline visual screening research prototype
Based on the supplied mini project report and IEEE paper.
The browser application is distributed separately as Plankton.html.
No image or model in this package certifies water safety.

Data
work/images.zip contains 400 synthetic scenes from Plankton-App.zip, v2, variant 0 per group. See dataset.csv. No real water measurements or verified activity labels are included.
Model
Frozen Google MobileNetV2 ImageNet 100-224 classification v3, TFJS
https://www.kaggle.com/models/google/mobilenet-v2/tfJs/100-224-classification/3
TensorFlow.js 4.22.0 https://github.com/tensorflow/tfjs
Apache License 2.0 https://www.apache.org/licenses/LICENSE-2.0
Labels https://storage.googleapis.com/download.tensorflow.org/data/ImageNetLabels.txt
The trained softmax head is head.json. The four features files contain raw float32 pooled vectors in class order. Input RGB 224 x 224, values divided by 255.
Synthetic holdout only, before scene gating: 54/60 correct. Validation-selected model threshold 0.55 retained 57 test scenes, 52 correct. This excludes the full-photo scene check and green pixel warning, which are heuristics. Pip is an offline rule-based chatbot. Green indicates clear appearance only. Real photos can be misclassified or rejected. Never interpret a score as the chance that water is safe.
Rebuild
Create outputs beside work. In work run python fit.py (NumPy) then python build.py to generate ../outputs/Plankton.html. The report text in build.py is specific to this run.
To regenerate the bundled features first run python prepare.py in work (Pillow), then from the parent directory run node work/extract.js 0 and repeat for 1, 2 and 3. No npm install required.
