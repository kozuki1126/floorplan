import json
from pathlib import Path
import ezdxf
from ezdxf.colors import DXF_DEFAULT_COLORS,DXF_DEFAULT_PAPERSPACE_COLORS
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
out=Path(__file__).parent;r={}
def ratio(rgb,bg):
 def lum(rgb):
  v=[n/255 for n in rgb];return sum(t*(n/12.92 if n<=.04045 else ((n+.055)/1.055)**2.4) for n,t in zip(v,[.2126,.7152,.0722]))
 a,b=sorted([lum(rgb),lum(bg)]);return (b+.05)/(a+.05)
def rgb(code,white):
 if code==7:return (0,0,0) if white else (255,255,255)
 val=(DXF_DEFAULT_PAPERSPACE_COLORS if white else DXF_DEFAULT_COLORS)[code]
 return ((val>>16)&255,(val>>8)&255,val&255)
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 layers={}
 for lay in d.layers:
  name=lay.dxf.name;color=lay.dxf.color
  layers[name]={'aci':color,'linetype':lay.dxf.linetype,'rgbBlack':rgb(color,False),'rgbWhite':rgb(color,True),'contrastBlack':ratio(rgb(color,False),(0,0,0)),'contrastWhite':ratio(rgb(color,True),(255,255,255))}
 patterns={}
 for l in d.linetypes:
  tags=l.pattern_tags.tags
  period=next((float(t.value) for t in tags if t.code==40),0)
  elements=[float(t.value) for t in tags if t.code==49]
  patterns[l.dxf.name]={'declaredM':period,'elementsM':elements,'sumAbsM':sum(abs(x) for x in elements)}
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'layers':layers,'patterns':patterns,
 'lineGeometry':sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE')),
 'textGeometry':sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.height,e.dxf.rotation,e.dxf.halign,e.dxf.valign,*e.dxf.get('align_point',(0,0,0))) for e in m.query('TEXT'))}
 bounds=(-1.4,10.6,-4.2,9.7);figsize=(12,13.9)
 for background,policy in [('black',config.BackgroundPolicy.BLACK),('white',config.BackgroundPolicy.WHITE)]:
  fig=plt.figure(figsize=figsize,dpi=105,facecolor=background);ax=fig.add_axes([0,0,1,1],facecolor=background)
  Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=policy)).draw_layout(m,finalize=True)
  fig.set_size_inches(*figsize,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(bounds[:2]);ax.set_ylim(bounds[2:]);ax.set_aspect('equal',adjustable='box');ax.axis('off')
  fig.savefig(out/(f'{key}-{background}.png'),dpi=105,facecolor=background,bbox_inches=None);plt.close(fig)
r['sameAllLines']=r['prior']['lineGeometry']==r['new']['lineGeometry'];r['sameAllText']=r['prior']['textGeometry']==r['new']['textGeometry']
r['sameLayerNamesAndLineTypes']=list(r['prior']['layers'])==list(r['new']['layers']) and all(r['prior']['layers'][k]['linetype']==r['new']['layers'][k]['linetype'] for k in r['prior']['layers'])
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
for background in ('black','white'):
 ims=[Image.open(out/(f'{k}-{background}.png')).convert('RGB') for k in ['prior','new']]
 assert ims[0].size==ims[1].size
 for im in ims:im.thumbnail((900,1050))
 w,h=ims[0].size;comp=Image.new('RGB',(w*2,h+38),'white');draw=ImageDraw.Draw(comp)
 for i,im in enumerate(ims):comp.paste(im,(i*w,38))
 draw.text((12,8),f'BEFORE: traditional ACI defaults / {background} canvas',fill='black')
 draw.text((w+12,8),f'AFTER: balanced ACI layer defaults / {background} canvas',fill='black')
 comp.save(out/f'cad-{background}-contrast-comparison.jpg',quality=96)
print(json.dumps({k:{a:b for a,b in r[k].items() if a not in ['lineGeometry','textGeometry']} for k in ['prior','new']},indent=2))
print('same all lines',r['sameAllLines'],'same text',r['sameAllText'],'same layers/type',r['sameLayerNamesAndLineTypes'])
