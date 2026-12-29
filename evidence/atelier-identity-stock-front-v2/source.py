import json,numpy as np,hashlib,pathlib
from PIL import ImageFont
P=pathlib.Path
def sha(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
n=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json'); d=json.loads(n.read_text())
assert sha(n)=='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'
pr=d['project'];f=pr['facade'];assert [f[k]for k in ('signText','frameColor','panelColor','accentColor')]==['ATELIER 8.4','#303932','#eee9df','#a48c67']
w=next(x for x in d['walls']if x['id']=='wall-atelier-stock-front');door=next(x for x in d['openings']if x['id']=='opening-atelier-stock')
assert w['start']=={'x':0,'y':2.5}and w['end']=={'x':2.8,'y':2.5}and w['thickness']==.12 and w['phase']=='new'
assert door['hostWallId']==w['id']and door['offset']==1.65 and door['width']==1.1
sign=next(x for x in d['fixtures']if x['id']=='fx-atelier-sign');assert sign['model']=='CM-691'and '消灯'in sign['name']
a=P('/tmp/atelier-master-camera-u4-32-v1-actual/receipt.json');r=json.loads(a.read_text());assert sha(a)=='cb263f2a73a4e3b86aae9072836929c8d4d12108fdf81a5a79f8fdbdc35f76dd'
u=json.load(open('/tmp/atelier-master-camera-u4-32-v1/U4.json'))['row']
q=P('/tmp/atelier-right1-u4-b32-v1-actual/U4-B-owners.npz');assert sha(q)=='bd5b960e5ea5c1c61593de7fafce7c701e8674aa4361489d5fa93c150f8674c7';z=np.load(q);m=z['candidate'];roles=z['roles'];lookup={k:i+1 for i,k in enumerate(roles)}
host=lookup[w['id']];assert not np.any(m==lookup[sign['id']])
e=np.array(u['position']);fw=np.array(u['aim'])-e;fw/=np.linalg.norm(fw);rt=np.cross(fw,[0,0,1]);rt/=np.linalg.norm(rt);up=np.cross(rt,fw)
def proj(p):
 v=np.array(p)-e;depth=np.dot(v,fw);return np.array([(np.dot(v,rt)/depth*24/18+1)*320,(1-np.dot(v,up)/depth*24/10.125)*180])
def bbox(xz,y):
 (a,b),(c,d)=xz; uv=np.array([proj((x,y,z))for x in (a,b)for z in(c,d)]);return [uv.min(0).tolist(),uv.max(0).tolist()]
x0,x1=-4.05,-3.20;z0,z1=5.80,6.45;y=2.838;xl,xr=x0+4.2,x1+4.2;doorStart=door['offset']-door['width']/2;gap=(doorStart-xr)*1000
assert gap>=99.999999 and (xl-.06)*1000>=89.999999
pts=[];hostCount=0
for x in np.linspace(x0,x1,31):
 for zz in np.linspace(z0,z1,31):
  p=proj((x,y,zz));o=roles[int(m[int(p[1]),int(p[0])])-1];hostCount+=o==w['id'];pts.append([float(x),float(zz),float(p[0]),float(p[1]),str(o)])
# Project all 230400 center rays to graphic plane, exact independent geometric bounds; no raster texture or rendering.
xx,yy=np.meshgrid(np.arange(640)+.5,np.arange(360)+.5);dirs=fw+((xx/320-1)*18/24)[...,None]*rt+((1-yy/180)*10.125/24)[...,None]*up;dist=(y-e[1])/dirs[:,:,1];p=e+dist[...,None]*dirs
patch=(dist>0)&(p[:,:,0]>=x0)&(p[:,:,0]<=x1)&(p[:,:,2]>=z0)&(p[:,:,2]<=z1)
owners={str(k):int((patch&(m==i)).sum())for k,i in lookup.items()if np.any(patch&(m==i))}
bb=bbox(((x0,x1),(z0,z1)),y);width=bb[1][0]-bb[0][0];height=bb[1][1]-bb[0][1]
ray=[]
for h in r['masterProof']['actualRays']:
 x,yy,zz=h['pointM']
 if h['owner']==w['id']and x0<=x<=x1 and z0<=zz<=z1: ray.append(h)
# Estimate glyph outline height by actual local font metrics. Real geometry not generated, no readability claim.
font='/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf';assert sha(font)=='21f02ebcea75529d3ed9d26e089cd1b9c59a4b784119ba3a96e9bc83cf755ec7';fontObj=ImageFont.truetype(font,1000)
fontRows=[]
for txt,sw,centerZ in [('ATELIER',.76,6.28),('8.4',.48,6.01)]:
 b=fontObj.getbbox(txt);h=sw*(b[3]-b[1])/(b[2]-b[0]);x=(x0+x1)/2;bbx=bbox(((x-sw/2,x+sw/2),(centerZ-h/2,centerZ+h/2)),y)
 fontRows.append({'text':txt,'worldWidthM':sw,'estimatedWorldHeightM':h,'centerZ':centerZ,'projectedPx':bbx,'estimatedProjectedHeightPx':bbx[1][1]-bbx[0][1]})
cl=sum(int((m==i).sum())for k,i in lookup.items()if 'GARMENT_'in k and k.endswith('_cloth'))
g={'staffOpeningClearance':gap>=99.999999,'leftClearance':(xl-.06)*1000>=89.999999,'host31x31':hostCount==961,'denseOnlyHost':owners=={w['id']:int(patch.sum())},'widthHeight':width>=40 and height>=30,'historicWallSupport':len(ray)>=1 and max(abs(h['pointM'][1]-2.84)for h in ray)<=2e-5,'fontEstimate':fontRows[0]['estimatedProjectedHeightPx']>=7 and fontRows[1]['estimatedProjectedHeightPx']>=10,'oldClothNotOccluded':cl==8842 and not any('GARMENT_'in k for k in owners),'nativeSignOffOutOfView':not np.any(m==lookup[sign['id']])}
print(json.dumps({'terminal':'PASS_IDENTITY_SOURCE_PROJECTION_ONLY'if all(g.values())else 'HOLD_IDENTITY_SOURCE_PROJECTION','gates':{k:bool(v)for k,v in g.items()},'preregBlob':'95f04020f21dc5c3ec5340b28510d9bd1bab9d51','host':w,'door':door,'sourceBrand':{k:f[k]for k in ('signText','frameColor','panelColor','accentColor')},'proposedCGSurfaceBoundsM':[[x0,y,z0],[x1,y,z1]],'clearanceMm':{'west':(xl-.06)*1000,'door':gap},'projectedBoundsPx':bb,'projectedPatchPixels':int(patch.sum()),'patchOwners':owners,'sampled31x31':hostCount,'historicalActualWallRays':ray,'fontRows':fontRows,'sourceClothPixels':cl,'sourceCGOnly':True,'actualRender':False,'physicalSupportAdmission':False,'nativeMutation':False,'visualAdmission':False,'priceContribution':0,'stockContribution':0},indent=2))
