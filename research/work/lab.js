;(()=>{
const $=id=>document.getElementById(id),txt=(id,v)=>$(id).textContent=v,buttons=[...$('tabs').children],checks=[...$('checklist').querySelectorAll('input')],cv=$('surface'),cx=cv.getContext('2d',{willReadFrequently:true}),raw=document.createElement('canvas'),rc=raw.getContext('2d',{willReadFrequently:true})
let mode=0,photo=false,obs={},readings={},values=[],points=[],serial=0,report=null,part=null,cityReports=[],saved=[],pin=null,zoom=1,center=[0,0]
const modes=['Inspect a clear glass','Read a test strip','Explore a microscope image']
const tips=['Use a plain white background and even light. Fill the centre with water. Tap the liquid to move the analysis box. Check for haze against a printed line.','Photograph the strip beside its own reference chart in the same light. Keep pads and chart sharply focused. Zoom the original photo before upload if needed.','Upload a microscope photo with one subject on a light background. Tap a subject to examine its shape. This experimental shape guide cannot identify species.']
const channel=window.PlanktonNative,send=o=>channel?.postMessage(JSON.stringify(o))
function pick(camera,target='lab'){if(channel)send({action:'image',camera,target});else $(target==='lake'?'file':camera?'camFile':'labFile').click()}
if(channel){$('zone').querySelector('button').onclick=()=>pick(false,'lake');$('exportReports').hidden=true}
window.mobilePhoto=(src,target)=>{if(target==='lake')selectPhoto(src);else return load(src)}
function tab(n){
if(mode!==n){contrastPoints=null;serial++;photo=false;points=[];values=[];mode=n;draw()}
buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
$('lab').hidden=n>2;$('atlas').hidden=n!==4;$('baseGrid').hidden=n!==3
if(n===4){updateDraft();map();return}
if(n===3)return
txt('step','01  /  '+buttons[n].textContent.toUpperCase());txt('labTitle',modes[n]);txt('helpText',tips[n]);txt('emptyText',['Add a glass photo','Add strip and chart together','Add a magnified image'][n])
$('strips').hidden=n!==1;$('checklist').hidden=n!==0
draw();summary()
}
buttons.forEach((b,i)=>b.onclick=()=>tab(i))
function draw(){
$('stage').hidden=photo;$('viewer').hidden=!photo
if(!photo){txt('feedback','');return}
cv.width=raw.width;cv.height=raw.height;cx.drawImage(raw,0,0)
cx.strokeStyle='#ff239d';cx.lineWidth=Math.max(2,cv.width/320)
if(mode===1)points.forEach(({x,y},i)=>{cx.beginPath();cx.arc(x,y,Math.max(6,cv.width/80),0,7);cx.stroke();cx.font='bold '+Math.max(14,cv.width/38)+'px sans-serif';cx.fillStyle='#ff0080';cx.fillText(i+1,x+10,y-8)})
else if(part)cx.strokeRect(...part)
}
function box(x,y,f){
let n=Math.max(6,Math.floor(Math.min(raw.width,raw.height)*f))
return [Math.round(Math.max(0,Math.min(raw.width-n,x-n/2))),Math.round(Math.max(0,Math.min(raw.height-n,y-n/2))),n,n]}
function pixels(b){return rc.getImageData(...b).data}
function rgb(b){let a=pixels(b),v=[0,0,0];for(let k=0;k<a.length;k+=4)for(let j=0;j<3;j++)v[j]+=a[k+j];return v.map(c=>Math.round(4*c/a.length))}
let modelId=0,contrastPoints=null
window.liteScores=(id,scores)=>{if(id!==modelId||!obs.glass)return
if(obs.glass.color!=='Exposure unsuitable'&&Math.max(...obs.glass.rgb)-Math.min(...obs.glass.rgb)>=19)obs.glass.color=['Neutral tint','Yellow','Green','Brown','Other tint'][scores.indexOf(Math.max(...scores.slice(0,5)))]
if(obs.contrast!=null)obs.haze=scores[6]>scores[5]
summary()}
function clearContrast(){contrastPoints=null;delete obs.contrast;delete obs.haze;txt('instruction','Photograph a black and white pattern behind the glass and beside it.')}
$('resetContrast').onclick=()=>{clearContrast();summary()}
let prompts=['Tap black beside the glass.','Tap white beside the glass.','Tap black through the water.','Tap white through the water.']
$('contrast').onclick=()=>{if(!photo)return txt('instruction','Load a glass photo first.');clearContrast();contrastPoints=[];txt('instruction',prompts[0]);summary()}
function glass(x,y){
part=box(x,y,.32)
let [r,g,b]=rgb(part),brightness=(r+g+b)/3,span=Math.max(r,g,b)-Math.min(r,g,b)
let input=[(r-g)/255,(b-g)/255,brightness*.55/255,obs.contrast??1]
let scores=glassModel.w.map((row,i)=>row.reduce((v,w,k)=>v+w*input[k],glassModel.bias[i]))
let color=brightness<35||brightness>249?'Exposure unsuitable':span<19?'Neutral tint':['Neutral tint','Yellow','Green','Brown','Other tint'][scores.indexOf(Math.max(...scores.slice(0,5)))]
let a=pixels(part),specks=0,n=part[2]
for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){let k=(j*n+i)*4;if((a[k-4]+a[k+4]+a[k-n*4]+a[k+n*4])/4-a[k]>44)specks++}
obs.glass={color,specks:specks>Math.max(4,n*n*.0007),rgb:[r,g,b]}
if(channel){let seq=++modelId;send({action:'classify',seq,input})}
txt('feedback','Pink square = sampled area. Reflections, glass and lighting can change the result.')
}
function microscope(x,y){
part=box(x,y,.45)
let a=pixels(part),n=part[2],minX=n,maxX=0,minY=n,maxY=0,k=0,green=0
for(let i=0;i<a.length;i+=4){
let r=a[i],g=a[i+1],b=a[i+2],isGreen=g>r*1.12&&g>b*1.1&&g>50
if((r+g+b)/3>145&&!isGreen)continue
let u=i/4%n,v=Math.floor(i/4/n);k++;green+=+isGreen;minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v)}
let ratio=(maxX-minX+1)/(maxY-minY+1)
obs.scope=k<n*n*.006||k>n*n*.65?'No isolated shape. Try a brighter field.':green>k*.55?'Green material. Compare with algae or plant fragments.':Math.max(ratio,1/ratio)>2.6?'Elongated outline. Compare with a larva or a fibre.':'Compact outline. Compare with a protozoan, bubble or debris.'
txt('feedback','Shape comparison only. This is not a microorganism detector.')
}
async function load(src){
let s=++serial,img=new Image();txt('feedback','Reading image…');img.src=src
try{await img.decode();if(s!==serial||mode>2)return
let f=Math.min(1,1400/Math.max(img.width,img.height))
if(Math.min(img.width,img.height)*f<48)throw Error()
raw.width=Math.round(img.width*f);raw.height=Math.round(img.height*f);rc.fillStyle='#fff';rc.fillRect(0,0,raw.width,raw.height);rc.drawImage(img,0,0,raw.width,raw.height)
photo=true;part=null;let x=raw.width/2,y=raw.height/2
if(mode===0){clearContrast();glass(x,y)}else if(mode===2)microscope(x,y);else {resetTaps();txt('feedback','Choose the parameter and enter the scale below.')}
draw();summary()
}catch{txt('feedback','Could not read this photo. Try a larger JPG or PNG. Previous observations are unchanged.')}}
function readImage(f){if(!f)return;let url=URL.createObjectURL(f);load(url).finally(()=>URL.revokeObjectURL(url))}
for(let id of ['labFile','camFile'])$(id).onchange=e=>{readImage(e.target.files[0]);e.target.value=''}
$('choose').onclick=()=>pick(false);$('camera').onclick=()=>pick(true)
$('lab').ondragover=e=>e.preventDefault();$('lab').ondrop=e=>{e.preventDefault();readImage(e.dataTransfer.files[0])}
document.addEventListener('paste',e=>{if(mode!==3&&e.clipboardData.files.length){e.stopImmediatePropagation();if(mode<3)readImage(e.clipboardData.files[0])}},true)
function newSample(){clearContrast();modelId++;serial++;obs={};readings={};report=null;photo=false;part=null;checks.forEach(c=>c.checked=false);$('limit').checked=false;$('scaleValues').value='';resetTaps();draw();summary();noLocation();$('place').value='';txt('feedback','New sample started. Previous saved reports are kept.')}
$('fresh').onclick=newSample
checks.forEach(c=>c.onchange=summary);$('limit').onchange=summary
const parameter=()=>$('analyte').value,unit=()=>$('analyte').selectedIndex?' mg/L':''
function resetTaps(){points=[];values=[];txt('swatches','');txt('nextTap','');draw()}
$('analyte').onchange=()=>{resetTaps();$('scaleValues').value='';txt('units',unit())}
$('scaleValues').oninput=resetTaps
$('calibrate').onclick=()=>{
resetTaps()
if(!photo)return txt('nextTap','Add your chart photo first.')
let a=$('scaleValues').value.split(',').map(v=>v.trim()?Number(v):NaN)
if(a.length<2||a.length>16||a.some((v,i)=>!Number.isFinite(v)||v<0||(!unit()&&v>14)||i&&v<=a[i-1]))return txt('nextTap','Enter 2–16 increasing values, lowest first.')
values=a;delete readings[parameter()];match();summary()}
function match(){
draw();txt('swatches','')
points.forEach((p,i)=>{let s=document.createElement('span');s.style.borderColor='rgb('+p.c.join(',')+')';s.textContent=values[i]??'Pad';$('swatches').append(s)})
if(points.length<values.length)return txt('nextTap','Tap chart patch '+values[points.length]+unit()+'.')
if(points.length===values.length)return txt('nextTap','Now tap the matching test pad.')
let pad=points.at(-1).c
let scores=points.slice(0,-1).map((p,i)=>({i,d:Math.hypot(...p.c.map((v,j)=>v-pad[j]))})).sort((a,b)=>a.d-b.d)
let a=scores[0],b=scores[1]
if(a.d>65||b.d-a.d<8){txt('nextTap','Ambiguous colour. Undo and resample, or retake in even light.');return}
readings[parameter()]=values[a.i]+unit();txt('nextTap','Closest patch ≈ '+readings[parameter()]+'. Verify against the manufacturer’s chart.');summary()}
$('undoTap').onclick=()=>{if(points.length){points.pop();delete readings[parameter()];match();summary()}}
$('clearStrip').onclick=()=>{delete readings[parameter()];resetTaps();summary()}
cv.onclick=e=>{let r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,y=(e.clientY-r.top)*cv.height/r.height
if(mode===1){if(!values.length)return txt('nextTap','Enter the scale and press Start matching.');if(points.length<=values.length){points.push({x,y,c:rgb(box(x,y,.014))});match()}return}
if(mode===0&&contrastPoints){
let v=rgb(box(x,y,.018));contrastPoints.push(v.reduce((a,b)=>a+b)/3)
if(contrastPoints.length<4)return txt('instruction',prompts[contrastPoints.length])
let [black,white,dark,bright]=contrastPoints;contrastPoints=null
if(white-black<75||bright<dark)return txt('instruction','Invalid contrast reference. Restart the check with brighter lighting.')
obs.contrast=(bright-dark)/(white-black);obs.haze=obs.contrast<.55
txt('instruction','Check complete. Glare and glass can also reduce contrast.')
glass(part[0]+part[2]/2,part[1]+part[3]/2);summary();return}
if(mode===0)glass(x,y);else microscope(x,y);draw();summary()}
function summary(){
let g=obs.glass,flags=checks.filter(c=>c.checked).map(c=>c.parentNode.textContent.trim()),limit=$('limit').checked,lines=[]
if(g)lines.push('Glass · '+g.color+'  /  RGB '+g.rgb.join(', '),g.specks?'Dark specks or edges visible. Check for particles.':'No strong speck pattern in the area.',obs.contrast==null?'Cloudiness not measured. Try the contrast check.':'Relative contrast '+Math.round(obs.contrast*100)+'% · '+(obs.haze?'Possible haze':'No large contrast loss')+' (not NTU)')
if(flags.length)lines.push('You observed · '+flags.join(', '))
if(obs.scope)lines.push('Microscope · '+obs.scope)
for(let [name,v] of Object.entries(readings))lines.push(name+' ≈ '+v+' (chart match)')
if(limit)lines.push('Kit flagged out of range by user')
let algae=g?.color==='Green'||checks[4].checked,mud=g?.color==='Brown'||checks[0].checked||obs.haze,chemical=checks[3].checked||limit
let level=chemical||algae||mud?'High':flags.length||g?.specks||['Yellow','Other tint'].includes(g?.color)?'Medium':g?.color==='Neutral tint'?'Low':'Unknown'
let why=[algae?'Possible algae or colour cast. A bloom cannot be confirmed.':'',mud?'Suspended sediment is possible. Bacterial contamination requires testing.':'',chemical?'Possible chemical concern. Confirm with appropriate testing.':'',checks[2].checked?'Foam may have natural or pollution sources.':'',g?.color==='Yellow'?'Yellow tint may reflect dissolved material or lighting.':''].filter(Boolean)
let action='Use a verified water source. Boiling cannot remove many chemicals or toxins. A general filter cannot guarantee safety.'
let text=why.join(' ')|| (level==='Low'?'Few visible concerns. Invisible germs and chemicals remain possible.':level==='Medium'?'Check visible material and seek testing.':'Evidence is insufficient to rate this sample.')
report=lines.length?{level,details:lines.join('\n'),message:text+' '+action}:null
txt('metrics',lines.join('\n')||'Use the three sample tabs together for the same water. Choose New sample before switching sources.')
txt('level',report?'Screening risk · '+level:'No sample yet');$('risk').dataset.level=level
txt('outcome',report?text:'Add a photo or record a visible concern.');$('advice').hidden=!report;txt('explain',action)
}
$('askReport').onclick=()=>{ask('Explain my sample');$('pipchat').scrollIntoView()}
window.labAnswer=q=>mode!==3&&report&&/sample|my result|my scan|my photo|this water|my water|my strip|my reading|drink|swim|touch|safe|my ph/i.test(q)?report.details+' Screening risk '+report.level+'. '+report.message+' Avoid swimming and contact until verified.':null
const mc=$('mapCanvas'),ctx=mc.getContext('2d'),key='plankton.reports.v2'
try{saved=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(saved))saved=[]}catch{}
function updateDraft(){txt('draft',report?'Current sample · '+report.level+' · '+report.details:'Start a sample first, or use the map to review saved reports.');$('storeReport').disabled=!report}
function xy(x,y){return [600+(x-center[0])*zoom*1200/360,300-(y-center[1])*zoom*600/180]}
function pinAt(x,y){pin=[+x.toFixed(5),+y.toFixed(5)];$('lon').value=pin[0];$('lat').value=pin[1];map()}
function noLocation(){pin=null;$('lon').value=$('lat').value='';map()}
function map(){
ctx.fillStyle='#0b0815';ctx.fillRect(0,0,1200,600)
ctx.lineWidth=1;ctx.strokeStyle='#30243a';ctx.beginPath()
for(let i=-180;i<=180;i+=zoom>8?1:15){ctx.moveTo(...xy(i,-90));ctx.lineTo(...xy(i,90));if(Math.abs(i)<=90){ctx.moveTo(...xy(-180,i));ctx.lineTo(...xy(180,i))}}ctx.stroke()
ctx.fillStyle='#583559';ctx.strokeStyle='#a7668e'
for(let poly of coastline){ctx.beginPath();for(let [x,y] of poly)ctx.lineTo(...xy(x,y));ctx.closePath();ctx.fill();ctx.stroke()}
let all=saved.concat(cityReports)
for(let o of all.concat(pin?[{pin}]:[])){if(!o.pin)continue
ctx.beginPath();ctx.arc(...xy(...o.pin),o.level?9:14,0,7);ctx.fillStyle=({High:'#ff274d',Medium:'#ffbf40',Low:'#60e1c1',Unknown:'#a69ca6'})[o.level]||'#ff59ce';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()}
txt('cards','')
all.forEach((o,i)=>{let el=document.createElement('article'),b=document.createElement('b'),p=document.createElement('p')
b.textContent=o.name+' · '+o.level+' · '+new Date(o.time).toLocaleString();p.textContent=o.details+'\n'+(o.message||'')+(o.pin?'\n'+o.pin[1]+', '+o.pin[0]:'');el.append(b,p)
function btn(s,fn){let v=document.createElement('button');v.textContent=s;v.onclick=fn;el.append(v)}
if(o.pin)btn('Show pin',()=>{center=o.pin;zoom=12;map();mc.scrollIntoView({block:'center'})})
if(i<saved.length){btn('Delete local copy',()=>{if(confirm('Delete this local report?'))persist(saved.filter((_,j)=>j!==i))})
if(window.cloudReady&&o.pin&&o.level==='High')btn('Share warning',()=>{if(confirm('Share the high warning and coordinates rounded to 0.01° with all app users? The pin may still reveal your location. No photo or name is sent.'))send({action:'publish',lat:+o.pin[1].toFixed(2),lon:+o.pin[0].toFixed(2)})})}
$('cards').append(el)})
}
mc.onclick=e=>{let r=mc.getBoundingClientRect();pinAt(Math.max(-180,Math.min(180,center[0]+((e.clientX-r.left)/r.width-.5)*360/zoom)),Math.max(-90,Math.min(90,center[1]-((e.clientY-r.top)/r.height-.5)*180/zoom)))}
function coords(){let x=$('lon').value,y=$('lat').value;return x!==''&&y!==''&&Math.abs(+x)<=180&&Math.abs(+y)<=90?[+x,+y]:null}
$('lat').oninput=$('lon').oninput=()=>{pin=coords();map()}
$('noPin').onclick=noLocation
$('zoomIn').onclick=()=>{center=pin||center;zoom=Math.min(128,zoom*2);map()}
$('zoomOut').onclick=()=>{zoom=Math.max(1,zoom/2);if(zoom===1)center=[0,0];map()}
$('whole').onclick=()=>{zoom=1;center=[0,0];map()}
$('locate').onclick=()=>{if(channel)return send({action:'location'});if(!navigator.geolocation)return txt('mapMsg','Location unavailable. Enter coordinates manually.');navigator.geolocation.getCurrentPosition(p=>pinAt(p.coords.longitude,p.coords.latitude),()=>txt('mapMsg','Location unavailable. Use the map or enter coordinates manually.'),{timeout:8000})}
function persist(a){try{localStorage.setItem(key,JSON.stringify(a));saved=a;map();return true}catch{txt('mapMsg','Storage unavailable. Try a regular browser window.');return false}}
$('saveToMap').onclick=()=>{tab(4);$('atlas').scrollIntoView()}
$('storeReport').onclick=()=>{if(!report)return
if(($('lat').value||$('lon').value)&&!coords())return txt('mapMsg','Check both coordinates. Latitude ±90, longitude ±180.')
let o={...report,name:$('place').value.trim()||'Water sample',pin:coords(),time:Date.now()}
if(persist([o,...saved]))txt('mapMsg','Saved on this device. No photo stored.')}
$('exportReports').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:'application/json'}));a.download='plankton-reports.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
window.nativeStatus=s=>txt(mode===4?'mapMsg':'feedback',s)
window.nativeLocation=(x,y)=>pinAt(x,y)
window.enableCommunity=()=>{window.cloudReady=true;$('community').hidden=false;map()}
window.communityPins=items=>{cityReports=items.map(v=>({name:'Community warning',level:'High',details:'Unverified user report',pin:[v.lon,v.lat],time:v.time}));map();txt('mapMsg',items.length+' community reports loaded.')}
$('community').onclick=()=>send({action:'fetch'})
tab(0)
})()

