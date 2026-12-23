import json
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import numpy as np
A=Path('../../1650/shelf');a=Image.open(A/'cutaway-front.png').convert('RGB');b=Image.open('after.png').convert('RGB');aa=np.array(a,dtype=np.int16);bb=np.array(b,dtype=np.int16)
rA=json.loads((A/'receipt.json').read_text());rB=json.loads(Path('receipt.json').read_text())
xA=next(x['canvasData'] for x in rA['captures'] if x['name']=='cutaway-front');xB=rB['onCanvas']
# All rectangles within visually selected upper opaque wall spans and away from windows and appliances.
rois={'left_upper_1':[258,203,330,225],'left_upper_2':[344,179,405,196],'rear_upper_1':[530,155,580,178],'rear_upper_2':[652,204,713,222],'floor_control':[391,384,454,397]}
def stats(arr,box):
 x0,y0,x1,y1=box;y=arr[y0:y1,x0:x1]@np.array([.2126,.7152,.0722]);dh=np.abs(np.diff(y,axis=1));return {'meanLuma':float(y.mean()),'horizontalGradMean':float(dh.mean()),'horizontalGradP95':float(np.percentile(dh,95)),'strongHorizontalEdges':int((dh>7).sum()),'horizontalEdges':int(dh.size)}
r={'A_dist':rA['distSha256'],'B_dist':rB['distSha256'],'sameSceneSha':rA['sceneSha256']==rB['sceneSha256'],'A_native':xA.get('fastBuiltinReadyCount'),'B_native':xB.get('fastBuiltinReadyCount'),'A_draws':xA.get('drawCalls'),'B_draws':xB.get('drawCalls'),'A_triangles':xA.get('renderedTriangles'),'B_triangles':xB.get('renderedTriangles'),'A_cameraSafe':xA.get('cameraFrameSafe'),'B_cameraSafe':xB.get('cameraFrameSafe'),'regions':{},'note':'Historical exact glyph-corrected A scene/iso combined cutaway, B actual local VM software WebGL; compare material-independent wall cell union only; no formal GPU performance.'}
for n,box in rois.items():r['regions'][n]={'roi':box,'A':stats(aa,box),'B':stats(bb,box)}
Path('ab-audit.json').write_text(json.dumps(r,indent=2))
crop=(180,120,875,530);out=Image.new('RGB',(1400,464),'#182223');d=ImageDraw.Draw(out);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17)
for i,(im,n) in enumerate([(a,'A / fragmented shell cells'),(b,'B / exact contiguous shell rows')]):
 d.text((i*700+7,7),n,font=font,fill='white');out.paste(im.crop(crop),(i*700+2,35))
d.text((8,447),'Actual local SwiftShader / same 12 models and isometric cutaway / no aperture or material change.',font=font,fill='#dbe9e0');out.save('comparison.jpg',quality=93)
print(json.dumps(r,indent=2))
