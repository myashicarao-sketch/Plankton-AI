from zipfile import ZipFile
from pathlib import Path
from PIL import Image
import io
z=ZipFile('images.zip')
for i in range(4):
 with open('x%d'%i,'wb') as f:
  for name in z.namelist()[i*100:i*100+100]:
   f.write(Image.open(io.BytesIO(z.read(name))).resize((224,224)).convert('RGB').tobytes())
