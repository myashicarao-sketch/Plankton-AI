const paths=['M5 3h14l-2 18H7L5 3M6 10q3-2 6 0t6 0','M2 15q3-3 6 0t6 0t7 0M2 20q3-3 6 0t6 0t7 0M12 3v8m-4-4 4 4 4-4','M2 18q3-3 6 0t6 0t7 0M3 13l8-6 5 6M11 7l-5-4-4 3M21 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0']
let counted=false;let flagged=false,prior=false;let last='',sample=false,crop=null,network

let bloom=false
const microbes=document.getElementById('microbes')
const germText='If sewage or animal waste has entered the water, E. coli O157 bacteria and parasites such as Giardia and Cryptosporidium can cause diarrhoea if swallowed.'
const bloomText='Green scum can resemble a cyanobacterial bloom. Some cyanobacteria produce toxins that can cause illness.'
function statusPanel(mode){
const idle=mode==='wait'
signals.hidden=idle
microbes.hidden=idle
if(idle){signals.innerHTML='';microbes.innerHTML='';note.textContent='Choose a photo or a sample to see the three precautions.';return}
signals.innerHTML=['Drinking','Swimming','Skin contact'].map((name,i)=>'<article><svg viewBox="0 0 24 24"><path d="'+paths[[0,2,1][i]]+'"/></svg><div><b>'+name+'</b><aside>'+['Use a verified supply.','Stay out of the water.','Avoid wading or touching.'][i]+'</aside></div><span class="red">'+['Do not drink','Do not swim','Do not touch'][i]+'</span></article>').join('')
note.textContent=mode==='risk'?'Possible hazard. Keep people and pets away.':mode==='clear'?'Clear appearance only. These precautions apply until water safety is independently verified.':'Precaution only. Water safety is unverified.'
microbes.innerHTML='<b>Possible microorganisms</b><br><strong>Not confirmed by this photo.</strong> Only testing can identify germs in this water.'+(bloom?'<p>'+bloomText+'</p>':'')+'<p>'+germText+'</p><a href="https://www.cdc.gov/healthy-swimming/prevention/preventing-diarrheal-illnesses.html" target="_blank" rel="noopener">CDC · Waterborne germs</a> · <a href="https://www.cdc.gov/harmful-algal-blooms/prevention/" target="_blank" rel="noopener">Bloom guidance</a>'
}
function failPhoto(message){
ticket++;last='unknown';current=message;result.textContent=message;error.textContent=message;statusPanel(last)
}
function beginPhoto(){
statusPanel('unknown');result.textContent='Safety unverified. Checking the photo…'
let id=ticket
setTimeout(()=>{if(id===ticket&&!current)failPhoto('Scan timed out. Try a smaller JPG or PNG.')},15000)
}
statusPanel('wait')
function resetPhoto(){ticket++;counted=false;bloom=false;flagged=false;prior=false;observe.setAttribute('aria-pressed','false');observe.textContent='I see dirty water or scum';current=last='';sample=false;crop=null;start.hidden=false;review.hidden=true;file.value='';error.textContent='';preview.removeAttribute('src');result.textContent='Upload a photo to see its visual category.';statusPanel('wait');region.textContent='';chips.hidden=false}
async function selectPhoto(src,isExample=false){
resetPhoto();const id=ticket;sample=isExample;beginPhoto();preview.src=src
try{await preview.decode();if(id!==ticket)return;review.hidden=false;start.hidden=true;await scan()}catch{if(id===ticket)failPhoto('Unable to open this image. Try a JPG or PNG.')}}
function upload(f){if(!f)return;resetPhoto();if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>10485760){failPhoto('Choose a JPG, PNG or WebP up to 10 MB.');return}beginPhoto();let id=ticket,reader=new FileReader();reader.onerror=()=>{if(id===ticket)failPhoto('File could not be read. Choose another photo.')};reader.onload=()=>{if(id===ticket)selectPhoto(reader.result)};reader.readAsDataURL(f)}
file.onchange=()=>upload(file.files[0]);zone.ondragover=e=>e.preventDefault();zone.ondrop=e=>{e.preventDefault();upload(e.dataTransfer.files[0])}
document.addEventListener('paste',e=>{if(e.clipboardData.files.length)upload(e.clipboardData.files[0])})
random.onclick=()=>selectPhoto(samples[Math.floor(Math.random()*4)],true)
preview.onclick=e=>{
if(sample)return
let w=preview.naturalWidth,h=preview.naturalHeight,r=Math.min(preview.width/w,preview.height/h),s=Math.min(w,h)*.48
let x=(e.offsetX-preview.width/2)/r+w/2,y=(e.offsetY-preview.height/2)/r+h/2
if(x<0||x>w||y<0||y>h)return
crop=[Math.min(w-s,Math.max(0,x-s/2)),Math.min(h-s,Math.max(0,y-s/2)),s,s]
scan()}
run.onclick=()=>{crop=null;scan()}
async function init(){
await tf.setBackend('cpu');await tf.ready()
let bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
return tf.loadGraphModel(tf.io.fromMemory({modelTopology:m.modelTopology,weightSpecs:m.weightsManifest[0].weights,weightData:bytes.buffer}))}
function infer(net){
let c=document.createElement('canvas');c.width=c.height=224
let g=c.getContext('2d');g.imageSmoothingQuality='high'
function draw(box){g.clearRect(0,0,224,224);g.drawImage(preview,...box,0,0,224,224);return tf.browser.fromPixels(c).toFloat().div(255).expandDims()}
return tf.tidy(()=>{
let full=draw([]),[z,l]=net.execute(full,['module_apply_default/MobilenetV2/Logits/AvgPool',net.outputNodes[0]])
let light=full.mean().dataSync()[0]*255;let top=Array.from(tf.topk(l.flatten(),10).indices.dataSync()).map(i=>labels[i])
let scene=top.some(s=>/^(lakeside|seashore|sandbar|breakwater|dam|dock|pier|canoe|speedboat|lifeboat|boathouse|fountain|coral reef|promontory|gondola|catamaran|paddle|geyser|yawl|fireboat|schooner|liner|kayak|snorkel|scuba diver|shipwreck|drake|coot|water ouzel|pelican|flamingo|black swan)$/.test(s))
if(!sample){
let pixels=g.getImageData(42,104,140,100).data,count=0
for(let j=0;j<pixels.length;j+=4){let r=pixels[j],v=pixels[j+1],b=pixels[j+2];if(v>45&&v>r*1.09&&v>b*1.25&&v-b>22)count++}
if(count>6300)return {light,greenTint:true}
}
if(!sample&&!scene)return {light,reason:'Water scene unconfirmed. Try a wider view showing the shoreline and water together.'}
if(crop){z=net.execute(draw(crop),'module_apply_default/MobilenetV2/Logits/AvgPool');patch.src=c.toDataURL()}
let p=Array.from(tf.softmax(z.reshape([1,1280]).div(tf.norm(z).add(1e-8)).matMul(tf.tensor2d(head.weights))).dataSync())
let score=Math.max(...p);return {light,i:p.indexOf(score),score}})
}
async function scan(){
let id=++ticket;current=last='';beginPhoto();result.textContent='Checking the scene with MobileNetV2…';region.textContent=sample?'Synthetic example · scene check skipped':crop?'Selected area':'Tap the water to focus on a smaller area.';patch.hidden=true;error.textContent=''
try{
await new Promise(r=>setTimeout(r,45));let net=await(network??=init());if(id!==ticket)return
let {reason,i,score,greenTint,light}=infer(net),known=!reason&&score>=head.threshold
patch.hidden=!crop||!!reason||!!greenTint
if(!sample&&!crop&&!counted){counted=true;recordScan(light,score,known)}
let hazard=greenTint||known&&i!==0
bloom=bloom||!!greenTint||known&&i===3;prior=prior||hazard
last=flagged||prior?'risk':known?'clear':'unknown'
statusPanel(last)
let title=known?names[i]:'Uncertain',body=reason||(known?info[i]:'Mixed visual features. Try different lighting or a closer crop.')
if(flagged){title='Dirty water or scum reported';body='Your observation overrides the image score.';score=null}
else if(greenTint){title='Strong green colour';body='Possible algae or reflected vegetation. This colour check cannot confirm water or a bloom.'}
else if(prior&&!hazard){title='Earlier warning remains';body='A different view of this photo raised a concern. Follow the more cautious guidance.';score=null}
else if(known&&i===3)title='Possible algae or surface growth'
else if(known&&i===1)title='Turbid or discoloured water'
current=title+'. '+body+(score?' Model score '+Math.round(score*100)+'%.':'')
result.innerHTML='<b class="'+(last==='clear'?'good':last==='risk'?'bad':'')+'">'+title+'</b>'+(score?' &nbsp; '+Math.round(score*100)+'% model score<div id=meter><div style="width:'+score*100+'%"></div></div>':'')+'<p>'+body+'</p>'
}catch(e){console.error(e);if(id===ticket){network=null;failPhoto('Visual classification unavailable. Safety remains unverified. Try reopening the file in Chrome or Edge.')}}}

observe.onclick=()=>{flagged=!flagged;observe.setAttribute('aria-pressed',String(flagged));observe.textContent=flagged?'Remove my observation':'I see dirty water or scum'
if(flagged){ticket++;last='risk';current='Dirty water or scum reported.';result.textContent=current;statusPanel(last)}else scan()}
let topic=''
function reply(question){
let q=question.toLowerCase().trim(),marine=/ocean|\bsea\b|seawater|marine|saltwater/.test(q)
let danger='Do not drink, swim in or touch this water. Avoid wading and keep pets away.'
if(/micro[ -]?organism|microbe|germ|bacteri|pathogen|parasite|giardia|crypto|e\.? coli|dangerous organism/.test(q))return 'A photo cannot confirm which microorganisms are present. '+(bloom||/green|alga|cyanobact|scum/.test(q)?bloomText+' ':'')+germText+' '+danger
let warning=last==='risk'||/dirty|scum|green(ish)? water|alga|polluted|murky/.test(q)
let advice=warning||current?danger:'Do not drink untreated surface water. Check local advisories and conditions before wading or swimming, even when it looks crystal clear.'
let ph=/\bp\s*\.?h\b|acidity|alkaline|acidic/.test(q)
let follow=/^(what about|and |how about|what is its|why\b|how much)/.test(q)
let value=q.match(/(?:\bp\s*\.?h\b(?: level| reading| value)?(?: is| of)?\s*[:=]?\s*|^)(-?\d+(?:\.\d+)?)(?![\d.])/)
let safety=/touch|contact|drink|potable|swim|\bwad[ei]|safe|bathe|enter the water|jump in/.test(q)
if(ph||value&&topic==='ph'||topic==='ph'&&follow&&/river|lake|ocean|sea|pond|pure|rain/.test(q)){
let ocean=marine||topic==='ocean'&&/its|there/.test(q)
topic='ph'
let n=value?Number(value[1]):null
let s=n!==null?n<0||n>14?'That is outside the usual 0–14 range. Check the meter and units.':'At about 25 °C, a measured pH of '+n+' is '+(n<7?'acidic':n>7?'alkaline':'neutral')+'.':ocean?'Average ocean pH is about 8.1, slightly alkaline. Local values vary with temperature, biology and dissolved carbon dioxide.':/lake|pond|river/.test(q)?'Freshwater pH varies with local rocks, rainfall and biological activity. There is no single value for that water body.':'pH describes how acidic or alkaline water is. At 25 °C, pure water is neutral at 7. Lower readings are acidic and higher ones alkaline.'
return s+' A photo cannot measure pH. Use a calibrated meter or test strip. pH alone cannot establish safety.'+(safety?' '+advice:'')
}
if(safety)return (current?current+' ':'')+advice
if(/my result|scan|this (photo|image|water)|analy[sz]e|classif|what did you|why.*(red|green)|^explain/.test(q))return current?current+' '+advice:'Choose a water photo or one of the four examples. I can explain the result after the scan.'
if(/score|confidence|match|model/.test(q))return 'MobileNetV2 extracts visual features. Our classifier compares four appearances learned from synthetic images. Its score cannot measure water quality.'
if(/alga|green|scum|bloom|cyanobacter/.test(q))return 'Green streaks or mats can be algae, cyanobacteria or floating plants. Some blooms release toxins. Colour alone cannot identify the organism. If you see scum, '+danger.toLowerCase()
if(/waste|plastic|litter|pollut|dirty|sewage/.test(q))return 'Runoff, sewage and litter can carry different contaminants into water. Report visible dumping to the local authority. '+danger
if(/turbid|mud|cloud|brown|murky/.test(q))return info[1]+' '+danger
if(/clear/.test(q))return info[0]+' '+advice
if(/acidification|carbon dioxide/.test(q))return 'When the ocean absorbs carbon dioxide, some forms carbonic acid. The pH falls and less carbonate is available for corals and shellfish to build hard structures.'
if(/water cycle|evapora|condens|precipitation/.test(q))return 'Sunlight drives evaporation. Water vapour cools and condenses into clouds. Rain or snow returns water to land and sea, and runoff and groundwater feed rivers.'
if(/salty|salinity|salt in|saltier/.test(q))return 'Rivers carry dissolved minerals from rocks into the ocean. Evaporation leaves salts behind. Rain, ice and currents make salinity vary from place to place.'
if(/tide/.test(q))return 'The Moon’s gravity and the Sun’s gravity drive tides. The shape of a coastline affects when the water rises and how high it reaches.'
if(/wave|current/.test(q))return 'Wind transfers energy to the surface to make most waves. Currents move water over longer distances, driven by wind and differences in water density.'
if(/blue/.test(q))return 'Water absorbs red light more strongly than blue. Scattering, suspended sediment, algae and sky reflections also change the colour you see.'
if(/coral|reef/.test(q))return 'Corals are animals. Many reef-building corals host tiny algae that provide food through photosynthesis. Heat stress can cause corals to lose these algae and turn pale.'
if(/plankton|krill/.test(q))return 'Plankton drift with currents. Phytoplankton use sunlight to make food. Zooplankton include tiny animals such as copepods and young stages of some fish and crabs.'
if(/shark|whale|dolphin|mammal/.test(q))return 'Whales and dolphins are mammals that surface to breathe air through lungs. Sharks are fish and extract dissolved oxygen through gills.'
if(/oxygen|gill|fish breathe/.test(q))return 'Fish use gills to absorb dissolved oxygen. Oxygen enters water from the air and photosynthesis. When microbes break down a large bloom, oxygen can drop.'
if(/bacteria|microbe|pathogen|germ/.test(q))return 'Some microbes recycle nutrients, while others cause illness. A normal photo cannot show whether harmful microbes are present. That requires appropriate testing.'
if(/organism|animal|species|creature|living|lives? in|aquatic life|fish|plants/.test(q)){
let sea=marine||topic==='ocean'&&!/lake|river|pond/.test(q)
return (sea?'Ocean life includes drifting plankton, jellyfish, corals, squid, sharks and whales.':'Ponds and rivers can support algae, aquatic plants, insect larvae, snails, fish and amphibians.')+' These are examples. I cannot identify species in your sample.'}
if(/deepest|mariana/.test(q))return 'Challenger Deep in the Mariana Trench is the deepest known part of the ocean, nearly 11 km below the surface in the western Pacific.'
if(/estuar|brackish|mangrove/.test(q))return 'An estuary is where river water mixes with seawater. Salinity changes with tides and river flow. Many young fish shelter in these habitats.'
if(/groundwater|aquifer|well water/.test(q))return 'Groundwater fills cracks and pores in soil and rock. An aquifer stores and transmits that water. Clear well water can still contain dissolved contaminants.'
if(/water bod|bodies of water|types of water|freshwater|fresh water/.test(q))return 'Rivers and streams flow, lakes and ponds collect water in basins, and oceans contain salt water. Estuaries mix fresh and salt water.'
if(/river|pond|lake|stream/.test(q)){topic='lake';return 'Rivers flow along channels. Lakes and ponds collect water in basins. Shallow ponds often let sunlight reach the bottom, supporting rooted aquatic plants.'}
if(marine){topic='ocean';return 'The Pacific, Atlantic, Indian, Southern and Arctic are five named regions of one connected ocean. The Pacific is the largest. Ask me about its pH, tides or marine life.'}
if(/photo|picture|upload/.test(q))return 'Include water and the shoreline. After scanning, tap the water in your photo to inspect a smaller area.'
if(/^(hi|hello|hey|who are you)\b/.test(q))return 'Hi! I’m Pip, your tiny plankton guide. Ask me about your scan, ocean life or a measured pH value.'
return 'I don’t have that answer in my offline guide. Try “Why is the ocean salty?”, “What lives in a pond?” or “My pH is 6.4”.'
}
function ask(q){
if(!q.trim())return
let answer=reply(q)
for(let t of [q,answer]){let d=document.createElement('div');d.textContent=t;if(t===q)d.className='mine';log.append(d)}log.scrollTop=log.scrollHeight}
