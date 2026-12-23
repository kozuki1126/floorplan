import os,json,collections,math
from pathlib import Path
import ezdxf
from ezdxf.addons.drawing import matplotlib as ezdraw
from ezdxf.addons.drawing import config
from PIL import Image,ImageDraw
out=Path(__file__).parent
r={}
def lines(d):
 return sorted(tuple(round(float(x),6) for x in (*e.dxf.start,*e.dxf.end)) for e in d.modelspace().query('LINE'))
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 c=collections.Counter((e.dxftype(),e.dxf.layer) for e in m)
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'layerCounts':{f'{typ}/{layer}':n for (typ,layer),n in c.items()},
 'fixtureLayerStyles':{lay.dxf.name:dict(color=lay.dxf.color,linetype=lay.dxf.linetype) for lay in d.layers if lay.dxf.name.startswith('FIXTURE')},
 'fixtureLines':[{'layer':e.dxf.layer,'start':list(e.dxf.start),'end':list(e.dxf.end)} for e in m.query('LINE') if e.dxf.layer.startswith('FIXTURE')],
 'allLineCoordinates':lines(d),'textValues':sorted(str(e.dxf.text) for e in m.query('TEXT'))}
 r[key]['comments']=[b for a,b in zip((out/file).read_text().splitlines()[::2],(out/file).read_text().splitlines()[1::2]) if a=='999' and b.startswith('FIXTURE_MOUNT')]
 ezdraw.qsave(m,str(out/(key+'-cad.png')),dpi=180,config=config.Configuration(background_policy=config.BackgroundPolicy.BLACK))
r['exactLineGeometry']=r['prior']['allLineCoordinates']==r['new']['allLineCoordinates']
r['sameText']=r['prior']['textValues']==r['new']['textValues']
r['unitsMetres']=r['prior']['units']==r['new']['units']==6
(out/'geometry-audit.json').write_text(json.dumps(r,indent=2,ensure_ascii=False))
ims=[]
for k in ['prior','new']:
 im=Image.open(out/(k+'-cad.png')).convert('RGB');im.thumbnail((1400,1150));ims.append(im)
w,h=max(im.width for im in ims),max(im.height for im in ims);comp=Image.new('RGB',(w*2,h+55),'white')
for i,im in enumerate(ims):comp.paste(im,(i*w,55))
d=ImageDraw.Draw(comp);d.text((10,8),'BEFORE: all equipment on floor layer FIXTURE',fill='black');d.text((w+10,8),'AFTER: floor, surface, wall projection and unverified wall on separate layers',fill='black')
d.text((w+10,28),'Cyan: wall projection / Magenta: surface / Red: unverified wall / Blue: floor',fill='black')
comp.save(out/'cad-layer-comparison.jpg',quality=95)
print(json.dumps({k:{'version':r[k]['version'],'units':r[k]['units'],'auditErrors':r[k]['auditErrors'],'auditFixes':r[k]['auditFixes'],'layerCounts':r[k]['layerCounts'],'comments':r[k]['comments']} for k in ['prior','new']},indent=2))
print('exact line geometry',r['exactLineGeometry'],'same text',r['sameText'],'units',r['unitsMetres'])
