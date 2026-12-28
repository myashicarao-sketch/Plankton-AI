from pathlib import Path
import os,shutil,subprocess,sys
root=Path(__file__).resolve().parents[1]
os.chdir(root)
w=root/'research/work'
(w.parent/'outputs').mkdir(exist_ok=True)
subprocess.run([sys.executable,'build.py'],cwd=w,check=True)
page=(w.parent/'outputs/Plankton.html').read_text(encoding='utf8')
html,code=page.split('<script>',1)
lib,code=code.split('</script><script>',1)
data,logic=code.split(';\nfunction monitorSummary',1)
logic='function monitorSummary'+logic.rsplit('</script>',1)[0]
site=Path('site')
site.mkdir(exist_ok=True)
for name,src in [('tf.min.js',lib),('weights.js',data+';'),('app.js',logic)]:
    (site/name).write_text(src,encoding='utf8',newline='\n')
    html+='<script src="'+name+'"></script>\n'
html+='</html>'
(site/'index.html').write_text(html,encoding='utf8',newline='\n')
shutil.copyfile('android/Apache-2.0.txt',site/'Apache-2.0.txt')
if '--sync' in sys.argv:
    for name in ['web/Plankton.html','flutter/assets/Plankton.html']:
        Path(name).write_text(page,encoding='utf8',newline='\n')
    logic=logic.replace("$('locate').onclick=()=>{","$('locate').onclick=()=>{if(window.DeviceTools)return DeviceTools.locate();").replace("$('exportReports').onclick=()=>{","$('exportReports').onclick=()=>{if(window.DeviceTools)return DeviceTools.save(JSON.stringify(saved,null,2));")
    for name in ['tf.min.js','weights.js']:
        shutil.copyfile(site/name,Path('android/assets')/name)
    Path('android/assets/Plankton.html').write_text(html.replace('Photos stay on this device.','Photos are processed locally. The camera may temporarily store a photo in the app cache.'),encoding='utf8',newline='\n')
    Path('android/assets/app.js').write_text(logic,encoding='utf8',newline='\n')
