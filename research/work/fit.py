import numpy as np,json
from pathlib import Path
from zipfile import ZipFile
import base64
x=np.concatenate([np.fromfile('features%d'%i,dtype='<f4').reshape(100,1280) for i in range(4)]).astype(float)
x/=np.maximum(1e-8,np.linalg.norm(x,axis=1,keepdims=True))
y=np.arange(400)//100
j=np.arange(400)%100
tr=j<70
val=(j>=70)&(j<85)
test=j>=85
u=x[tr]
target=np.eye(4)[y[tr]]
w=np.zeros((1280,4))
for step in range(350):
 p=np.exp(u@w)
 w+=20*(u.T@(target-p/p.sum(1,keepdims=True))/280-.0004*w)
p=np.exp(x@w)
p/=p.sum(1,keepdims=True)
ok=p.argmax(1)==y
threshold=.9
for t in np.arange(.55,.91,.05):
 a=val&(p.max(1)>=t)
 if a.sum()>=15 and ok[a].mean()>=.85:
  threshold=round(float(t),2)
  break
accepted=test&(p.max(1)>=threshold)
metrics=dict(threshold=threshold,correct=int(ok[test].sum()),accepted=int(accepted.sum()),acceptedCorrect=int(ok[accepted].sum()))
print(metrics)
Path('head.json').write_text(json.dumps(dict(weights=w.round(7).tolist(),**metrics)))
z=ZipFile('images.zip')
examples=[]
for i in range(4):
 k=int(np.argmax(np.where(val&(y==i),p[:,i],-1)))
 print(k,p[k])
 examples.append('data:image/jpeg;base64,'+base64.b64encode(z.read(z.namelist()[k])).decode())
Path('examples.json').write_text(json.dumps(examples))
