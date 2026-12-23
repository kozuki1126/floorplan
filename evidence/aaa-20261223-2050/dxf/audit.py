import json
from pathlib import Path
import ezdxf
from ezdxf import bbox
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
out=Path(__file__).parent;r={}
def box(entity):
 b=bbox.extents([entity]);return [*b.extmin,*b.extmax] if b.has_data else None
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 title=next(e for e in m.query('TEXT') if e.dxf.text.startswith('PROJECT '))
 width=next(e for e in m.query('TEXT') if e.dxf.text.startswith('WIDTH '))
 depth=next(e for e in m.query('TEXT') if e.dxf.text.startswith('DEPTH '))
 tbox=box(title);wbox=box(width);dbox=box(depth)
 lines=m.query('LINE[layer=="DIMENSION"]')
 horizontal=max((e for e in lines if abs(e.dxf.start.y-e.dxf.end.y)<1e-8),key=lambda e:abs(e.dxf.end.x-e.dxf.start.x))
 vertical=max((e for e in lines if abs(e.dxf.start.x-e.dxf.end.x)<1e-8),key=lambda e:abs(e.dxf.end.y-e.dxf.start.y))
 leftmostTick=min(p.x for e in lines for p in (e.dxf.start,e.dxf.end))
 widthCenter=(horizontal.dxf.start.x+horizontal.dxf.end.x)/2
 depthCenter=(vertical.dxf.start.y+vertical.dxf.end.y)/2
 outer=bbox.extents([e for e in m if e is not title])
 def textInfo(e,b):return {'text':e.dxf.text,'insert':list(e.dxf.insert),'alignPoint':list(e.dxf.align_point) if e.dxf.hasattr('align_point') else None,'halign':e.dxf.halign,'valign':e.dxf.valign,'rotation':e.dxf.rotation,'bbox':b}
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'width':textInfo(width,wbox),'depth':textInfo(depth,dbox),'title':textInfo(title,tbox),'widthActualCenterErrorM':(wbox[0]+wbox[3])/2-widthCenter,'depthActualCenterErrorM':(dbox[1]+dbox[4])/2-depthCenter,'depthToOutermostTickGapM':leftmostTick-dbox[3],'titleBottomToOtherTopM':tbox[1]-outer.extmax.y,
 'lineGeometry':sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE')),
 'otherTextGeometry':sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.height) for e in m.query('TEXT') if e not in (width,depth))}
 for suffix,bounds,figsize in [('crop',(-1.4,10.5,0,9.5),(11.9,9.5)),('left',(-1.4,1.5,1.8,5.6),(2.9,3.8)),('width',(-1.4,10.5,7.1,8.7),(11.9,1.6))]:
  fig=plt.figure(figsize=figsize,dpi=128,facecolor='black');ax=fig.add_axes([0,0,1,1],facecolor='black')
  Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=config.BackgroundPolicy.BLACK)).draw_layout(m,finalize=True)
  fig.set_size_inches(*figsize,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(bounds[:2]);ax.set_ylim(bounds[2:]);ax.set_aspect('equal',adjustable='box');ax.axis('off')
  fig.savefig(out/(f'{key}-{suffix}.png'),dpi=128,facecolor='black',bbox_inches=None);plt.close(fig)
r['sameAllLines']=r['prior']['lineGeometry']==r['new']['lineGeometry']
r['sameOtherTextGeometry']=r['prior']['otherTextGeometry']==r['new']['otherTextGeometry']
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
ims=[Image.open(out/(f'{k}-crop.png')).convert('RGB') for k in ['prior','new']]
assert ims[0].size==ims[1].size
for im in ims:im.thumbnail((1000,1000))
w,h=ims[0].size
comp=Image.new('RGB',(w*2,h+38),'white');draw=ImageDraw.Draw(comp)
for i,im in enumerate(ims):comp.paste(im,(i*w,38))
draw.text((12,8),'BEFORE: width offset, depth text crosses plan',fill='black')
draw.text((w+12,8),'AFTER: true centered width, vertical exterior depth',fill='black')
comp.save(out/'cad-dimension-comparison.jpg',quality=96)
print(json.dumps({k:{a:b for a,b in r[k].items() if a not in ['lineGeometry','otherTextGeometry']} for k in ['prior','new']},indent=2))
print('same all lines',r['sameAllLines'],'same other text',r['sameOtherTextGeometry'])
