"""Predeclared actual front render source ROI check, not visual approval."""
import argparse,json,statistics,hashlib,math
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);a=p.parse_args()
R=json.loads((a.out/'visual-receipt.json').read_text());assert R['status']=='STATIC_RENDER_COMPLETE_PENDING_LOCAL_VISUAL_REVIEW' and R['physicalAssemblyHOLD'] and not R['normalRegistry'] and R['separateSourceHeightMm']==1650 and not R['heightScalingApplied'] and R['presentationBackground']['crossLightingComparativeQA'] is False
assert len(R['receipt'])==2 and [q['name']for q in R['receipt']]==['front','oblique']
assert R['geometry']['bodyTriangles']==1628 and R['geometry']['linkTriangles']==1536 and R['geometry']['pairTriangles']==3164 and .199<=R['geometry']['strictPositiveXGapMm']<=.201
assert len(R['actualLoadedRays'])==76
sha=lambda b:hashlib.sha256(b).hexdigest()
lum=lambda v:.2126*v[0]+.7152*v[1]+.0722*v[2]
front=R['receipt'][0];out={'scope':'local source silhouette/open mesh visibility only; physical assembly/whole visual still unverified','checks':{},'samples':[]}
def ck(k,v):out['checks'][k]=bool(v)
for q in R['receipt']:
 f=a.out/(q['name']+'.png');ck(q['name']+'-exact-source-pinned-image',sha(f.read_bytes())==q['imageSHA256']);assert Image.open(f).size==(1000,800)
im=Image.open(a.out/'front.png').convert('RGB')
bg=statistics.median(lum(p)for p in im.crop((16,16,48,48)).getdata());out['backgroundMedianEncodedRGBLuma']=bg
for t in front['sourceProjections']:
 x,y=map(math.floor,t['pixelXY'])
 area=im.crop((x-1,y-1,x+2,y+2));v=[lum(p)for p in area.getdata()]
 # Post/holes use fixed 3×3 median; net thin rods use minimum within fixed 3×3,
 # because 3.6mm diameter projects only ~1.44 pixels at 400px/m.
 val=min(v)if t['role']=='Black open net'else statistics.median(v)
 out['samples'].append({**t,'fixed3x3Value':val,'backgroundMinus':bg-val})
posts=[q for q in out['samples']if q['role']=='Black powder-coated'];holes=[q for q in out['samples']if q['role']=='hole'];net=[q for q in out['samples']if q['role']=='Black open net']
ck('all-three-posts-four-heights-source-visible',len(posts)==12 and all(q['backgroundMinus']>=15 for q in posts))
ck('all-32-open-gap-centers-background-visible',len(holes)==32 and all(abs(q['backgroundMinus'])<=10 for q in holes))
ck('both-open-wire-bays-at-least-12-of-16-min-pixel-contrast8',len(net)==32 and all(sum(q['backgroundMinus']>=8 for q in net if q['owner']==owner)>=12 for owner in [R['actualLoadedRays'][0]['owner'],R['actualLoadedRays'][8]['owner']]))
out['pass']=all(out['checks'].values());out['status']='LOCAL_PAIR_STATIC_VISUAL_REFERENCE_PASS_ONLY' if out['pass']else'HOLD'
(a.out/'local-visual-comparison.json').write_text(json.dumps(out,indent=2)+'\n')
print(out['status'],out['checks']);raise SystemExit(0 if out['pass']else 1)
