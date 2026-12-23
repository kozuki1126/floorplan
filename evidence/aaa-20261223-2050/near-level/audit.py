from PIL import Image,ImageDraw
from pathlib import Path
import json
root=Path(__file__).resolve().parent
r=json.loads((root/'receipt.json').read_text())
summary={'pass':r.get('pass'),'documentEqual':r.get('documentEqual'),'errors':r['errors'],'distSha256':r['distSha256'],'sceneSha256':r['sceneSha256'],'captures':r['captures'],'note':'Actual software WebGL prior d4edb build two-level scene; editing/viewing transition is interaction-quality policy change, not manual detailed GPU quality test. Camera may change with level, so no same-pose pixel-exact claim.'}
(root/'audit.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
cases=['near-before-edit','editing-far','viewing-restored-far','near-before-level','level-upper','ground-restored-far']
labels=['A: selected near 1260 triangles','B: edit measured proxy / native0','C: viewing far 308 triangles','D: near again 1260 triangles','E: empty upper level / native0','F: ground far restored 308 triangles']
W,H=970,650;im=Image.new('RGB',(W*3,H*2+80),'#172029');d=ImageDraw.Draw(im)
for i,k in enumerate(cases):
 row=i//3;col=i%3
 im.paste(Image.open(root/(k+'.png')).crop((0,50,970,690)),(col*W,row*H+28))
 d.text((col*W+15,row*H+8),labels[i],fill='white')
d.text((15,2*H+50),'Actual floorplan VM UI; same authored JSON before/after. Selected-near single model pilot only.',fill='white')
im.resize((1920,910)).save(root/'comparison.jpg',quality=92)
