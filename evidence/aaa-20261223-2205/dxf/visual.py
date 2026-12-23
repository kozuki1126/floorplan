from pathlib import Path
import json
import ezdxf
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
import numpy as np
out=Path(__file__).parent
for k,file in [('prior','prior.dxf'),('new','plan.dxf'),('resaved','new-roundtrip.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace()
 fig=plt.figure(figsize=(12,13.9),dpi=105,facecolor='white');ax=fig.add_axes([0,0,1,1],facecolor='white')
 Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=config.BackgroundPolicy.WHITE)).draw_layout(m,finalize=True)
 fig.set_size_inches(12,13.9,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(-1.4,10.6);ax.set_ylim(-4.2,9.7);ax.set_aspect('equal',adjustable='box');ax.axis('off')
 fig.savefig(out/(f'{k}-cad.png'),dpi=105,facecolor='white',bbox_inches=None);plt.close(fig)
ims=[Image.open(out/(f'{k}-cad.png')).convert('RGB') for k in ['prior','new','resaved']]
a,b,c=[np.asarray(x) for x in ims]
p=out/'roundtrip-audit.json';r=json.loads(p.read_text())
r['cadRenderedPixelChangesPriorToNew']=int(np.count_nonzero(np.any(a!=b,axis=2)))
r['cadRenderedPixelChangesNewToResaved']=int(np.count_nonzero(np.any(b!=c,axis=2)))
p.write_text(json.dumps(r,ensure_ascii=False,indent=2))
print('CAD rendered pixel changes prior/new & new/resaved',r['cadRenderedPixelChangesPriorToNew'],r['cadRenderedPixelChangesNewToResaved'])
for im in ims:im.thumbnail((640,780))
w,h=ims[0].size;comp=Image.new('RGB',(w*3,h+70),'white');draw=ImageDraw.Draw(comp)
for i,im in enumerate(ims):comp.paste(im,(i*w,70))
for i,lines in enumerate([['BEFORE: legacy R12 hints','Read units 6; resave loses units and comments','No registered XDATA'],['AFTER: explicit AC1009 / 1 unit = 1 m','Manual import units; no automatic scaling guarantee','30 entity XDATA records'],['RESAVED: independent R12 parser','163 entities / 30 XDATA records retained','Line and text geometry identical']]):
 for j,t in enumerate(lines):draw.text((i*w+9,10+j*16),t,fill='black')
comp.save(out/'r12-roundtrip-comparison.jpg',quality=95)
