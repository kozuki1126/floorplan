import json,collections
from pathlib import Path
import ezdxf
from ezdxf import bbox
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
out=Path(__file__).parent
r={}
def box(entity):
 b=bbox.extents([entity]);return [*b.extmin,*b.extmax] if b.has_data else None
def overlap(a,b):
 if not a or not b:return None
 return max(0,min(a[3],b[3])-max(a[0],b[0]))*max(0,min(a[4],b[4])-max(a[1],b[1]))
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 title=next(e for e in m.query('TEXT') if e.dxf.text.startswith('PROJECT '))
 width=next(e for e in m.query('TEXT') if e.dxf.text.startswith('WIDTH '))
 tbox=box(title);wbox=box(width)
 other=[e for e in m if e is not title]
 outer=bbox.extents(other)
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'titleText':title.dxf.text,'titleInsertion':list(title.dxf.insert),'widthText':width.dxf.text,'widthInsertion':list(width.dxf.insert),'titleBounds':tbox,'widthBounds':wbox,'titleWidthOverlapM2':overlap(tbox,wbox),'titleBottomToOtherTopM':tbox[1]-outer.extmax.y,
 'lineGeometry':sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE')),
 'otherTextGeometry':sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.height) for e in m.query('TEXT') if e is not title)}
 for suffix,bounds,figsize in [('crop',(-1,11.0,7.2,10.0),(12,2.8)),('full',(-1.4,11.0,-1.8,10.0),(12.4,11.8))]:
  fig=plt.figure(figsize=figsize,dpi=128,facecolor='black');ax=fig.add_axes([0,0,1,1],facecolor='black')
  Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=config.BackgroundPolicy.BLACK)).draw_layout(m,finalize=True)
  fig.set_size_inches(*figsize,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(bounds[:2]);ax.set_ylim(bounds[2:]);ax.set_aspect('equal',adjustable='box');ax.axis('off')
  fig.savefig(out/(f'{key}-{suffix}.png'),dpi=128,facecolor='black',bbox_inches=None);plt.close(fig)
r['sameAllLines']=r['prior']['lineGeometry']==r['new']['lineGeometry']
r['sameOtherTextGeometry']=r['prior']['otherTextGeometry']==r['new']['otherTextGeometry']
r['sameTitleText']=r['prior']['titleText']==r['new']['titleText']
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
ims=[Image.open(out/(f'{k}-crop.png')).convert('RGB') for k in ['prior','new']]
w,h=ims[0].size
assert ims[1].size==(w,h),[im.size for im in ims]
comp=Image.new('RGB',(w,h*2+60),'white');draw=ImageDraw.Draw(comp)
for i,im in enumerate(ims):comp.paste(im,(0,i*(h+30)+30))
draw.text((12,8),'BEFORE: title overlaps the width annotation',fill='black')
draw.text((12,h+38),'AFTER: separate top title rail; width line and label retained',fill='black')
comp.save(out/'cad-title-comparison.jpg',quality=96)
print(json.dumps({k:{a:b for a,b in r[k].items() if a not in ['lineGeometry','otherTextGeometry']} for k in ['prior','new']},indent=2))
print('same all lines',r['sameAllLines'],'same other text',r['sameOtherTextGeometry'],'same title text',r['sameTitleText'])
