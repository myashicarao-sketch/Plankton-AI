FROM python:3.12-slim-bookworm
ENV DVC_NO_ANALYTICS=1 OPENBLAS_NUM_THREADS=1 MLFLOW_ENABLE_ARTIFACTS_PROGRESS_BAR=false
RUN apt-get update && apt-get install -y --no-install-recommends git nodejs && rm -rf /var/lib/apt/lists/*
WORKDIR /lab
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY ops/ ops/
COPY research/ research/
COPY dvc.yaml .
RUN dvc init --no-scm
CMD ["sh","-ec","dvc repro --force && python ops/pipeline.py track"]

