import json,re,collections
from pathlib import Path
import ezdxf
from ezdxf import bbox
from ezdxf.addons.drawing import Frontend,RenderContext,config
from ezdxf.addons.drawing.matplotlib import MatplotlibBackend
from matplotlib import pyplot as plt
from PIL import Image,ImageDraw
out=Path(__file__).parent;r={}
def box(e):
 b=bbox.extents(e);return [b.extmin.x,b.extmin.y,b.extmax.x,b.extmax.y] if b.has_data else None
def area(b):return max(0,b[2]-b[0])*max(0,b[3]-b[1])
def intersection(a,b):return area([max(a[0],b[0]),max(a[1],b[1]),min(a[2],b[2]),min(a[3],b[3])])
for key,file in [('prior','prior.dxf'),('new','plan.dxf')]:
 d=ezdxf.readfile(out/file);m=d.modelspace();a=d.audit()
 facadeTexts=[e for e in m.query('TEXT') if e.dxf.layer=='FACADE'];other=[e for e in m if e not in facadeTexts]
 ext=box(m);facadeExt=box(facadeTexts);otherExt=box(other);rowBoxes=[box([e]) for e in facadeTexts]
 meta=collections.defaultdict(list)
 for line in (out/file).read_text().splitlines():
  match=re.match(r'FACADE_PRIMARY_V1 FIELD (\S+) PART (\d+)/(\d+) UTF8HEX ([0-9A-F]*)$',line)
  if match:meta[match[1]].append((int(match[2]),int(match[3]),match[4]))
 fields={}
 for k,parts in meta.items():
  parts.sort()
  assert [a for a,b,c in parts]==list(range(1,parts[0][1]+1))
  fields[k]=bytes.fromhex(''.join(c for a,b,c in parts)).decode()
 r[key]={'version':d.dxfversion,'units':d.units,'auditErrors':len(a.errors),'auditFixes':len(a.fixes),'entityCount':len(m),'drawingBounds':ext,'drawingWidthM':ext[2]-ext[0],'drawingHeightM':ext[3]-ext[1],
 'facadeBounds':facadeExt,'facadeWidthM':facadeExt[2]-facadeExt[0],'otherBounds':otherExt,'facadeTopToOtherBottomGapM':otherExt[1]-facadeExt[3],
 'rowOverlapM2':sum(intersection(a,b) for i,a in enumerate(rowBoxes) for b in rowBoxes[i+1:]),'rows':[{'text':e.dxf.text,'height':e.dxf.height,'bbox':b} for e,b in zip(facadeTexts,rowBoxes)],'primaryFields':fields,
 'lineGeometry':sorted((e.dxf.layer,*e.dxf.start,*e.dxf.end) for e in m.query('LINE')),
 'otherTextGeometry':sorted((e.dxf.layer,e.dxf.text,*e.dxf.insert,e.dxf.height,e.dxf.rotation,e.dxf.halign) for e in m.query('TEXT') if e.dxf.layer!='FACADE')}
 # Full drawing auto-fit to same 12x9 display; magnification varies by
 # actual DXF extent. Separate schedule detail uses fixed world bounds.
 for suffix,bounds,figsize in [('fit',(ext[0]-.5,ext[2]+.5,ext[1]-.5,ext[3]+.5),(12,9)),('detail',(-1.5,11,-5.5,.25),(12.5,5.75))]:
  fig=plt.figure(figsize=figsize,dpi=128,facecolor='black');ax=fig.add_axes([0,0,1,1],facecolor='black')
  Frontend(RenderContext(d),MatplotlibBackend(ax),config.Configuration(background_policy=config.BackgroundPolicy.BLACK)).draw_layout(m,finalize=True)
  fig.set_size_inches(*figsize,forward=True);ax.set_position([0,0,1,1]);ax.set_xlim(bounds[:2]);ax.set_ylim(bounds[2:]);ax.set_aspect('equal',adjustable='box');ax.axis('off')
  fig.savefig(out/(f'{key}-{suffix}.png'),dpi=128,facecolor='black',bbox_inches=None);plt.close(fig)
r['sameAllLines']=r['prior']['lineGeometry']==r['new']['lineGeometry']
r['sameOtherTextGeometry']=r['prior']['otherTextGeometry']==r['new']['otherTextGeometry']
(out/'geometry-audit.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
for suffix,name,labels in [('fit','cad-facade-fit-comparison.jpg',['BEFORE: CAD auto-fit, excessive extent from machine-ID text','AFTER: same viewport, compact facade schedule']),('detail','cad-facade-detail-comparison.jpg',['BEFORE: long facade strings cut off at model edge','AFTER: compact readable specification / same model-scale crop'])]:
 ims=[Image.open(out/(f'{k}-{suffix}.png')).convert('RGB') for k in ['prior','new']]
 assert ims[0].size==ims[1].size
 for im in ims:im.thumbnail((1000,1000))
 w,h=ims[0].size;comp=Image.new('RGB',(w*2,h+38),'white');draw=ImageDraw.Draw(comp)
 for i,im in enumerate(ims):comp.paste(im,(i*w,38))
 draw.text((12,8),labels[0],fill='black');draw.text((w+12,8),labels[1],fill='black')
 comp.save(out/name,quality=96)
print(json.dumps({k:{a:b for a,b in r[k].items() if a not in ['lineGeometry','otherTextGeometry']} for k in ['prior','new']},indent=2))
print('same all lines',r['sameAllLines'],'same other text',r['sameOtherTextGeometry'])
