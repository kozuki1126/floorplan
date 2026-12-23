import json,re
from pathlib import Path
import ezdxf
from ezdxf import bbox
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
out=Path(__file__).parent;r={}
scene=json.loads((out/'scene.json').read_text());depth=scene['project']['depth']
zoneBoxes={f'ZONE_{i+1}':[z['x'],depth-z['y']-z['depth'],z['x']+z['width'],depth-z['y']] for i,z in enumerate(scene['zones'])}
def area(b):return max(0,b[2]-b[0])*max(0,b[3]-b[1])
def intersection(a,b):return area([max(a[0],b[0]),max(a[1],b[1]),min(a[2],b[2]),min(a[3],b[3])])
def box(entity):
 b=bbox.extents([entity]);return [b.extmin.x,b.extmin.y,b.extmax.x,b.extmax.y] if b.has_data else None
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 fixtures=[e for e in m.query('LINE') if e.dxf.layer.startswith('FIXTURE')]
 fixtureBoxes=[]
 for i in range(0,len(fixtures),4):
  points=[p for e in fixtures[i:i+4] for p in (e.dxf.start,e.dxf.end)]
  fixtureBoxes.append([min(p.x for p in points),min(p.y for p in points),max(p.x for p in points),max(p.y for p in points)])
 zoneTexts=[];otherTexts=[]
 for e in m.query('TEXT'):
  if e.dxf.text.startswith('ZONE_') or e.dxf.text.startswith('ZONE SCHEDULE') or re.search(r'\d+\.\dm2$',e.dxf.text):zoneTexts.append(e)
  else:otherTexts.append(e)
 records=[];allOutside=0;allFixtureOverlap=0
 for e in zoneTexts:
  b=box(e);n=re.match(r'(ZONE_\d+)',e.dxf.text)
  zid=n[1] if n else max(zoneBoxes,key=lambda z:intersection(b,zoneBoxes[z]))
  z=zoneBoxes.get(zid);outside=area(b)-intersection(b,z) if z else None
  overlaps=sum(intersection(b,f) for f in fixtureBoxes)
  records.append({'text':e.dxf.text,'zone':zid,'bbox':b,'heightM':e.dxf.height,'outsideZoneM2':outside,'fixtureBBoxOverlapM2':overlaps})
  allOutside+=outside or 0;allFixtureOverlap+=overlaps
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'zoneRecords':records,'outsideZoneAreaM2':allOutside,'fixtureBBoxOverlapAreaM2':allFixtureOverlap,
 'lineGeometry':sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE')),
 'otherTextGeometry':sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.height,e.dxf.rotation,e.dxf.halign) for e in otherTexts),
 'zoneMetaCount':sum(1 for line in (out/file).read_text().splitlines() if line.startswith('ZONE_META_V1'))}
 bounds=(-1.4,10.5,0,9.5);figsize=(11.9,9.5)
 fig=plt.figure(figsize=figsize,dpi=128,facecolor='black');ax=fig.add_axes([0,0,1,1],facecolor='black')
 Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=config.BackgroundPolicy.BLACK)).draw_layout(m,finalize=True)
 fig.set_size_inches(*figsize,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(bounds[:2]);ax.set_ylim(bounds[2:]);ax.set_aspect('equal',adjustable='box');ax.axis('off')
 fig.savefig(out/(f'{key}-cad.png'),dpi=128,facecolor='black',bbox_inches=None);plt.close(fig)
r['sameAllLines']=r['prior']['lineGeometry']==r['new']['lineGeometry']
r['sameOtherTextGeometry']=r['prior']['otherTextGeometry']==r['new']['otherTextGeometry']
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
ims=[Image.open(out/(f'{k}-cad.png')).convert('RGB') for k in ['prior','new']]
assert ims[0].size==ims[1].size
for im in ims:im.thumbnail((1000,1000))
w,h=ims[0].size
comp=Image.new('RGB',(w*2,h+38),'white');draw=ImageDraw.Draw(comp)
for i,im in enumerate(ims):comp.paste(im,(i*w,38))
draw.text((12,8),'BEFORE: large zone text extends outside rooms and crosses fixtures',fill='black')
draw.text((w+12,8),'AFTER: centered zone labels fitted to clear interior space',fill='black')
comp.save(out/'cad-zone-label-comparison.jpg',quality=96)
print(json.dumps({k:{a:b for a,b in r[k].items() if a not in ['lineGeometry','otherTextGeometry']} for k in ['prior','new']},indent=2))
print('same all lines',r['sameAllLines'],'same other text',r['sameOtherTextGeometry'])
