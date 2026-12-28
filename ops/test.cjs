const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const env={};vm.createContext(env)
vm.runInContext(fs.readFileSync('research/work/monitor.js','utf8'),env)
const baseline=[27,112,85,47,9]
const check=bins=>env.monitorSummary({bins,scored:2,sum:1.5,unclassified:1},baseline)
assert.equal(check(baseline).distance,0)
assert.equal(check([0,0,0,0,29]).flag,false)
assert.equal(check([0,0,0,0,30]).flag,true)
assert.equal(check(baseline).mean,0.75)
assert.equal(check([0,0,0,0,0]).distance,null)
const nodes={},data={}
env.document={getElementById:id=>nodes[id]??={showModal(){}}}
env.localStorage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v}
env.confirm=()=>true
const record=env.createMonitor({version:'test',bins:baseline,threshold:.55})
record(90,.9,true)
assert.equal(Object.keys(data).length,0)
nodes.opToggle.onclick()
record(90,.9,true);record(170,undefined,false)
nodes.monitorBtn.onclick()
assert.equal(nodes.opCount.textContent,2);assert.equal(nodes.opReject.textContent,'50%')
nodes.opToggle.onclick();record(190,.1,false);nodes.monitorBtn.onclick()
assert.equal(nodes.opCount.textContent,2)
nodes.opReset.onclick();assert.equal(nodes.opCount.textContent,0)
assert.ok(fs.readFileSync('site/index.html','utf8').includes('id="monitorBtn"'))
assert.ok(fs.readFileSync('site/app.js','utf8').includes('recordScan(light,score,known)'))
console.log('Monitoring tests passed')
