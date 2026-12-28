# Running Plankton MLOps

## On the phone or website

Open **MLOps** at the top and choose **Enable monitoring**. Use Lake & river with an uploaded image. Reopen the panel to see the photo count, mean top score, unclassified rate, brightness comparison and synthetic test benchmark. The example buttons, crops and rescans do not count. A new upload of the same file counts again. Monitoring starts off. Pause it to stop collecting or clear counts separately. No monitoring data goes to GitHub or MLflow.

The baseline has 280 synthetic training images. The monitor compares the proportions of dark and bright photos across five brightness bins. Total variation distance is half the sum of absolute differences between those proportions. A distance of 0.25 or more after 30 uploads prompts a review. Lighting changes can trigger this heuristic. It does not measure accuracy, detect water contamination or retrain on user images.

## Reproduce a run

Use Python 3.12, Node.js 20+ and Git from the repository root. In an activated virtual environment run the following.

    python -m pip install -r requirements.txt
    python -m dvc repro --force
    python ops/pipeline.py track
    python ops/site.py
    node ops/test.cjs
    mlflow ui --backend-store-uri sqlite:///mlflow.db --host 127.0.0.1 --port 5000

Open http://127.0.0.1:5000. Under Experiments, choose Plankton surface screening to compare runs. Under Models, open PlanktonSurfaceHead. The candidate alias points to a model that passed the checks. Each registered pyfunc takes batches of 1,280 MobileNetV2 embedding values and returns four probabilities in the order clear, turbid, waste and growth. Keep the local database and mlruns directory together. Set MLFLOW_TRACKING_URI to use a configured tracking service. GitHub runs use isolated SQLite registries, not a shared hosted server.

For Docker use the commands below. Use a unique container name for subsequent runs.

    docker build -t plankton-ml .
    docker run --name plankton-experiment plankton-ml
    docker cp plankton-experiment:/lab/runs ./docker-results

## Data and model versions

Git stores the small source dataset, CSV manifest, frozen backbone, feature files and reviewed head. DVC tracks dependencies, candidate products and metrics through dvc.yaml and dvc.lock. The DVC cache is local. No external data bucket is required. The workflow regenerates the candidate on a clean machine.

Only use reviewed, licensed inputs. The validation step checks the existing 400-image format, class order, splits and exact duplicates. The pipeline uses the cached features only when all input hashes match ops/features.json. If they change, the pipeline regenerates embeddings in a temporary candidate directory. A larger or differently labelled dataset needs a revised split and evaluation plan. Keep an untouched real-world test set before making claims about real-world performance.

The training stage fits a new four-class head. It compares it to the approved head on the same features. The gate requires at least 80% accuracy, no more than two percentage points of regression, 75% coverage and 85% accuracy among accepted synthetic predictions. These are prototype regression checks. They do not certify safety.

## CI and promotion

Pushes to main, pull requests and manual runs execute .github/workflows/plankton.yml. GitHub Actions builds the Docker image, runs DVC, registers and reloads the MLflow candidate, and saves the model-review artifact for 30 days. The registry snapshot uses /lab paths inside the container. The portable head, JSON metrics and DVC lock can be inspected directly. Only successful main runs deploy the website. The site serves the reviewed version from research/work, never an unreviewed candidate.

To promote a candidate, review the errors and dataset provenance first. Copy the approved candidate head.json and examples.json to research/work, update reference.json from runs/dataset.json and review the benchmark text. Refresh features if the dataset changed. Run python ops/site.py --sync and rebuild Android separately using the private release key with a higher version code. Commit reviewed assets and dvc.lock together. Revert the promotion commit to roll the website back. Do not commit keys, personal reports or MLflow databases.
