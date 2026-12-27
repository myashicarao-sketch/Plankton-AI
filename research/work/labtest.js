window.onerror=(m)=>document.title=m
window.onload=async()=>{try{
let q=id=>document.getElementById(id),t=[],c=document.createElement('canvas'),g=c.getContext('2d')
c.width=600;c.height=300
let pause=()=>new Promise(r=>setTimeout(r,250))
async function photo(){await mobilePhoto(c.toDataURL(),'lab');t.push(q('level').innerText);document.title=JSON.stringify(t)}
function mode(n){q('tabs').children[n].click()}
function tap(x){let r=q('surface').getBoundingClientRect();q('surface').dispatchEvent(new MouseEvent('click',{clientX:r.left+x*r.width,clientY:r.top+r.height/2}))}
for(let v of ['#ddd','#916438','#e7d56a','#448844']){g.fillStyle=v;g.fillRect(0,0,600,300);await photo();t.push(q('metrics').innerText.split('/')[0])}
['#101010','#efefef','#777777','#929292'].forEach((v,i)=>{g.fillStyle=v;g.fillRect(i*150,0,150,300)});await photo();q('contrast').click();[.125,.375,.625,.875].forEach(tap);t.push(q('metrics').innerText,q('level').innerText);mode(1);['red','green','blue','green'].forEach((v,i)=>{g.fillStyle=v;g.fillRect(i*150,0,150,300)});await photo()
for(let i=0;i<6;i++){q('analyte').selectedIndex=i;q('analyte').onchange();q('scaleValues').value='6,7,8';q('calibrate').click();[.125,.375,.625,.875].forEach(tap);t.push(q('nextTap').innerText.slice(0,25))}
q('undoTap').click();tap(.125);t.push(q('nextTap').innerText);mode(2);g.fillStyle='white';g.fillRect(0,0,600,300);g.fillStyle='black';g.fillRect(260,145,80,9);await photo();t.push(q('metrics').innerText);q('saveToMap').click();q('lat').value='13';q('lon').value='77';q('storeReport').click();t.push(q('mapMsg').innerText,q('cards').childElementCount);mode(0);q('fresh').click();t.push(q('level').innerText);document.title=JSON.stringify(t);mode(3);await selectPhoto(samples[1],true);t.push(result.innerText.slice(0,30),document.documentElement.scrollWidth,innerWidth);document.title=JSON.stringify(t)
}catch(e){document.title=e.stack}}



