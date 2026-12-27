const tf=require('./tf.js'),fs=require('fs'),m=require('./model.json'),w=m.weightsManifest[0];
const bytes=Buffer.concat(w.paths.map(x=>fs.readFileSync('work/'+x)));
async function loadNet(){return tf.loadGraphModel(tf.io.fromMemory({modelTopology:m.modelTopology,weightSpecs:w.weights,weightData:bytes.buffer}))}
const pool='module_apply_default/MobilenetV2/Logits/AvgPool'
const i=process.argv[2],x=fs.readFileSync('work/x'+i),n=224*224*3;
loadNet().then(model=>{const out=fs.openSync('work/features'+i,'w');for(let j=0;j<100;j++)tf.tidy(()=>{let a=tf.tensor4d(new Uint8Array(x.subarray(j*n,(j+1)*n)),[1,224,224,3]).div(255);let y=model.execute(a,pool);fs.writeSync(out,Buffer.from(y.dataSync().buffer))});fs.closeSync(out)})
