import csv, hashlib, io, json, os, shutil, subprocess, sys, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
W = ROOT/'research/work'
OUT = ROOT/'runs'
OUT.mkdir(exist_ok=True)
C = OUT/'candidate'
labels = ['clear_looking','turbid','floating_waste','surface_growth']
files = ['model.json','tf.js','prepare.py','extract.js'] + [f'group1-shard{i}of4.bin' for i in range(1,5)]
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def save(p, data):
    p.write_text(json.dumps(data, indent=2, sort_keys=True)+'\n', encoding='utf8')
def require(check, msg):
    if not check:
        raise ValueError(msg)
def validate():
    rows = list(csv.DictReader((ROOT/'research/dataset.csv').open(encoding='utf-8-sig')))
    seen=set()
    brightness=[]
    with zipfile.ZipFile(W/'images.zip') as archive:
        require(len(rows)==400 and [r['filename'] for r in rows]==archive.namelist(),'Expected 400 aligned images')
        for i,r in enumerate(rows):
            label=labels[i//100]
            k=i%100
            split='train' if k<70 else 'validation' if k<85 else 'test'
            require(r['label']==label and r['split']==split and r['filename']==f'syn_v2_{label}_{k:02}_0.jpg','Unexpected split or label')
            blob=archive.read(r['filename'])
            key=hashlib.sha256(blob).digest()
            require(key not in seen,'Duplicate image across rows')
            seen.add(key)
            with Image.open(io.BytesIO(blob)) as image:
                image.load()
                if split=='train':
                    brightness.append(np.mean(ImageStat.Stat(image.convert('RGB')).mean))
    meta=dict(dataset=digest(W/'images.zip'),manifest=digest(ROOT/'research/dataset.csv'),
              pipeline={n:digest(W/n) for n in files},train=280,validation=60,test=60,
              brightnessBins=np.histogram(brightness,bins=[0,64,96,128,160,256])[0].tolist())
    save(OUT/'dataset.json',meta)
    return meta
def feature_hashes():
    return [digest(W/f'features{i}') for i in range(4)]
def train():
    data=json.loads((OUT/'dataset.json').read_text())
    baseline=json.loads(Path('ops/features.json').read_text())
    C.mkdir(exist_ok=True)
    for f in ['fit.py','images.zip']:
        shutil.copyfile(W/f,C/f)
    if data==baseline['data'] and feature_hashes()==baseline['features']:
        for i in range(4):
            shutil.copyfile(W/f'features{i}',C/f'features{i}')
    else:
        for f in files:
            shutil.copyfile(W/f,C/f)
        subprocess.run([sys.executable,'prepare.py'],cwd=C,check=True)
        # Decode the reviewed images again whenever the inputs or extractor change.
        for i in range(4):
            subprocess.run(['node','extract.js',str(i)],cwd=C,check=True)
    subprocess.run([sys.executable,'fit.py'],cwd=C,check=True)
    head=json.loads((C/'head.json').read_text())
    stats= evaluate(C,head)
    prod=evaluate(W,json.loads((W/'head.json').read_text())) if data==baseline['data'] else evaluate(C,json.loads((W/'head.json').read_text()))
    stats['production_accuracy']=prod['accuracy']
    stats['passed']=int(stats['accuracy']>=max(.80,prod['accuracy']-.02) and stats['coverage']>=.75 and stats['accepted_accuracy']>=.85)
    save(OUT/'metrics.json',stats)
    for f in list(C.iterdir()):
        if f.name not in ('head.json','examples.json'):
            f.unlink()
    save(C/'metadata.json',dict(data=data,metrics=stats,model=digest(C/'head.json')))
    print(stats)
    require(stats['passed'],'Candidate did not meet review thresholds')
def evaluate(folder,head):
    x=np.concatenate([np.fromfile(folder/f'features{i}',dtype='<f4').reshape(100,1280)[85:] for i in range(4)]).astype(float)
    x/=np.maximum(1e-8,np.linalg.norm(x,axis=1,keepdims=True))
    p=np.exp(x@np.array(head['weights']))
    p/=p.sum(1,keepdims=True)
    require(np.isfinite(p).all(),'Non-finite predictions')
    ok=p.argmax(1)==np.repeat(np.arange(4),15)
    accepted=p.max(1)>=head['threshold']
    return dict(accuracy=float(ok.mean()),coverage=float(accepted.mean()),accepted_accuracy=float(ok[accepted].mean()) if accepted.any() else 0.,threshold=head['threshold'])
def track():
    import mlflow
    from mlflow import MlflowClient
    mlflow.set_tracking_uri(os.getenv('MLFLOW_TRACKING_URI','sqlite:///mlflow.db'))
    mlflow.set_experiment('Plankton surface screening')
    meta=json.loads((C/'metadata.json').read_text())
    class SurfaceHead(mlflow.pyfunc.PythonModel):
        def load_context(self,context):
            import json
            with open(context.artifacts['head']) as handle:
                self.weights=json.load(handle)['weights']
        def predict(self,context,model_input,params=None):
            import numpy as np
            x=np.array(model_input,dtype=float).reshape(-1,1280)
            z=x/np.maximum(np.linalg.norm(x,axis=1,keepdims=True),1e-8)@np.array(self.weights)
            p=np.exp(z-z.max(axis=1,keepdims=True))
            return p/p.sum(axis=1,keepdims=True)
    with mlflow.start_run() as run:
        mlflow.log_params(dict(dataset=meta['data']['dataset'],model=meta['model'],training_images=280,backbone='MobileNetV2',steps=350))
        mlflow.log_metrics(meta['metrics'])
        mlflow.log_artifact(str(C/'metadata.json'))
        model=mlflow.pyfunc.log_model('head',python_model=SurfaceHead(),artifacts={'head':str(C/'head.json')},pip_requirements=['numpy==2.2.6','mlflow==2.22.2'])
        sample=np.fromfile(W/'features0',dtype='<f4')[:1280].reshape(1,-1)
        require(np.isclose(mlflow.pyfunc.load_model(model.model_uri).predict(sample).sum(),1),'Model reload failed')
        version=mlflow.register_model(model.model_uri,'PlanktonSurfaceHead')
        if meta['metrics']['passed']:
            MlflowClient().set_registered_model_alias('PlanktonSurfaceHead','candidate',version.version)
        print('MLflow run',run.info.run_id,'version',version.version)
if __name__=='__main__':
    task=sys.argv[1]
    if task=='baseline':
        save(Path('ops/features.json'),dict(data=validate(),features=feature_hashes()))
    else:
        {'validate':validate,'train':train,'track':track}[task]()

