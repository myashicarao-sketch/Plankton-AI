import sys
sys.path.insert(0,'lite')
import numpy as np, flatbuffers as fb,tflite as t,json
from pathlib import Path
def export(name,w,bias):
 b=fb.Builder(4096)
 def table(kind,**kw):
  getattr(t,kind+'Start')(b)
  for k,v in kw.items():getattr(t,kind+'Add'+k)(b,v)
  return getattr(t,kind+'End')(b)
 def ints(a):return b.CreateNumpyVector(np.array(a,dtype='<i4'))
 def offsets(a):
  b.StartVector(4,len(a),4)
  for v in reversed(a):b.PrependUOffsetTRelative(v)
  return b.EndVector()
 buffers=[table('Buffer')]
 for data in [w,bias]:buffers.append(table('Buffer',Data=b.CreateByteVector(np.array(data,dtype='<f4').tobytes())))
 n,m=w.shape
 tensors=[table('Tensor',Shape=ints(shape),Name=b.CreateString(label),Buffer=idx,Type=t.TensorType.FLOAT32) for label,shape,idx in [('input',[1,m],0),('weights',[n,m],1),('bias',[n],2),('scores',[1,n],0)]]
 opts=table('FullyConnectedOptions')
 op=table('Operator',Inputs=ints([0,1,2]),Outputs=ints([3]),BuiltinOptionsType=t.BuiltinOptions.FullyConnectedOptions,BuiltinOptions=opts)
 graph=table('SubGraph',Tensors=offsets(tensors),Inputs=ints([0]),Outputs=ints([3]),Operators=offsets([op]),Name=b.CreateString('main'))
 code=table('OperatorCode',BuiltinCode=9,DeprecatedBuiltinCode=9,Version=1)
 model=table('Model',Version=3,OperatorCodes=offsets([code]),Subgraphs=offsets([graph]),Buffers=offsets(buffers))
 b.Finish(model,file_identifier=b'TFL3')
 data=bytes(b.Output())
 Path('mobile/assets/'+name+'.tflite').write_bytes(data)
 root=t.Model.GetRootAsModel(data,0)
 assert root.Subgraphs(0).Tensors(3).Shape(1)==n
 assert np.allclose(np.frombuffer(root.Buffers(1).DataAsNumpy(),'<f4'),w.flatten())
w=np.array(json.loads(Path('head.json').read_text())['weights']).T
export('surface_head',w,np.zeros(4))
rng=np.random.default_rng(17)
centres=np.array([[192,192,192],[221,193,95],[80,145,70],[127,83,45],[90,136,176]])
a=np.clip(centres[:,None,:]+rng.normal(0,10,(5,120,3))+rng.normal(0,22,(5,120,1)),0,255).round()
np.savetxt('glass_demo.csv',np.column_stack([a.reshape(-1,3),np.repeat(np.arange(5),120)]),fmt='%d',delimiter=',',header='r,g,b,synthetic_class',comments='')
c=a.mean(1)/255
c=np.column_stack([c[:,0]-c[:,1],c[:,2]-c[:,1],c.mean(1)*.55])
w=np.zeros((7,4));w[:5,:3]=2*c;w[5:,3]=[1,-1]
bias=np.r_[-(c*c).sum(1),-.55,.55]
export('glass',w,bias)
Path('glass_model.json').write_text(json.dumps(dict(w=w.tolist(),bias=bias.tolist())))
