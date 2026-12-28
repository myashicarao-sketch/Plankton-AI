function monitorSummary(s,ref){
 const n=s.bins.reduce((a,b)=>a+b,0),base=ref.reduce((a,b)=>a+b,0)
 const distance=n?ref.reduce((d,b,i)=>d+Math.abs(b/base-s.bins[i]/n),0)/2:null
 return {n,mean:s.scored?s.sum/s.scored:null,rejected:n?s.unclassified/n:null,distance,flag:n>=30&&distance>=.25}
}
function createMonitor(meta){
 const el=id=>document.getElementById(id),key='plankton.monitor.'+meta.version
 const fresh=()=>({bins:[0,0,0,0,0],sum:0,scored:0,unclassified:0})
 let s=fresh(),active=false,volatile=false
 try{active=localStorage.getItem('plankton.stats.enabled')==='yes'
 const data=JSON.parse(localStorage.getItem(key))
 if(data&&Array.isArray(data.bins)&&data.bins.length===5&&data.bins.every(Number.isFinite))s=data
 }catch{volatile=true}
 const fmt=v=>v==null?'—':Math.round(100*v)+'%'
 function persist(){
 try{localStorage.setItem('plankton.stats.enabled',active?'yes':'no');localStorage.setItem(key,JSON.stringify(s))}catch{volatile=true}
 }
 function show(){
 const a=monitorSummary(s,meta.bins)
 el('opVersion').textContent='MobileNetV2 · '+meta.version+' · threshold '+fmt(meta.threshold)
 el('opCount').textContent=a.n;el('opScore').textContent=fmt(a.mean);el('opReject').textContent=fmt(a.rejected)
 el('opLocal').textContent=(active?'On · Full lake uploads count once per selection.':'Off · Enable to count future lake uploads.')+(volatile?' Session only.':' Local only.')
 el('opToggle').textContent=active?'Pause monitoring':'Enable monitoring'
 el('opReset').disabled=!a.n
 el('opEval').textContent=meta.correct+' of 60 synthetic test images matched before filtering. '+meta.accepted+' met the threshold and '+meta.acceptedCorrect+' of those matched. Real-world accuracy is unknown.'
 el('opBars').innerHTML=meta.bins.map((b,i)=>'<div><i style="height:'+80*b/280+'px"></i><i style="height:'+80*s.bins[i]/(a.n||1)+'px"></i><br>'+['0–63','64–95','96–127','128–159','160–255'][i]+'</div>').join('')
 el('opDrift').textContent=a.n<30?'Collect '+(30-a.n)+' more full lake photos for a brightness comparison.':fmt(a.distance)+' distribution difference. '+(a.flag?'Review lighting and image sources.':'Below the review threshold.')
 }
 el('monitorBtn').onclick=()=>{show();el('modelPanel').showModal()}
 el('opToggle').onclick=()=>{active=!active;persist();show()}
 el('opReset').onclick=()=>{if(confirm('Clear local monitoring counts for this model? Saved water reports will remain.')){s=fresh();persist();show()}}
 return (light,score,classified)=>{
 if(!active||!Number.isFinite(light))return
 s.bins[[64,96,128,160,256].findIndex(x=>light<x)]++
 if(Number.isFinite(score)){s.scored++;s.sum+=score}
 if(!classified)s.unclassified++
 persist()
 }
}
