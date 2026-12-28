"""Source-only fixed camera planar support; actual BVH/graph readback required before any render."""
import pathlib,json,hashlib,numpy as np
D=pathlib.Path(__file__).parent
H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
pose=pathlib.Path('/tmp/cafe-SITE3-oblique40-V2-source/pose.json');mask=pathlib.Path('/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual/source-masks.npz');history=pathlib.Path('/tmp/cafe-SITE3-oblique40-V2-render-actual/B.png');geom=history.parent/'camera-geometry.json';desc=pathlib.Path('/tmp/cafe-cinematic48-SITE3-source/descriptor.json')
assert H(pose)=='5268a0934b1adc88bb682bb5bb69d88f540e1133fb98a63020c39b92d0539596' and H(mask)=='d82271337c72e58cdb8f2111a05780653de37c091edc3391267c8bc7877f7df3' and H(history)=='63c8d605036f286e73cd23ef4c7889b7fcfca8e4be34d708958de32460de7cb3' and H(geom)=='d1d13a66305cb3b8187d539cb2f4dcfbf7cbf2f55b15438fa623e3b711313e32' and H(desc)=='9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501'
p=json.loads(pose.read_text());z=np.load(mask,allow_pickle=False);G=json.loads(geom.read_text());q=next(a for a in G['actualContextReceipt']['actualContext']if a['role']=='sidewalk');assert q['triangles']==24 and q['material']=='CINE48_SITE3_sidewalk__mat'
e=np.array(p['blenderEyeM']);f=np.array(p['blenderForward']);u=np.array(p['blenderUp']);r=np.cross(f,u);yy,xx=np.mgrid[0:360,0:640];d=f+r*((xx+.5)/320-1)[:,:,None]*np.tan(np.deg2rad(p['lens']['horizontalFovDeg']/2))+u*(1-(yy+.5)/180)[:,:,None]*np.tan(np.deg2rad(p['lens']['verticalFovDeg']/2))
P=e+(-.160-e[2])/d[:,:,2,None]*d
x=(P[:,:,0]+19.5)/1.25;y=(-P[:,:,1]-5.75)/1.25;cx=np.floor(x).astype(int);cy=np.floor(y).astype(int)
s=z['sidewalk'];inside=s&(np.min(np.stack([x%1,1-x%1,y%1,1-y%1]),axis=0)>.12)
fac=lambda x,y:.88+.24*((x*73+y*151)%97)/96
cells=np.stack([cx[inside],cy[inside]],axis=-1);U,n=np.unique(cells,axis=0,return_counts=True);groups={tuple(map(int,a)):int(b)for a,b in zip(U,n) if b>=30}
pairs=[{'a':list(a),'b':list(b),'factorDelta':fac(*a)-fac(*b)}for a in groups for b in [(a[0]+1,a[1]),(a[0],a[1]+1)] if b in groups and abs(fac(*a)-fac(*b))>=.08]
dx=np.linalg.norm(P[:,1:]-P[:,:-1],axis=2);dy=np.linalg.norm(P[1:]-P[:-1],axis=2)
assert len(groups)==21 and len(pairs)==14 and int(s.sum())==8291 and int(inside.sum())==5332
rec={'terminal':'PASS_PAVE1_STATIC_SOURCE_FOOTPRINT_ONLY','source':{'geometrySHA':H(geom),'maskSHA':H(mask),'poseSHA':H(pose),'neutralHistorySHA':H(history),'descriptorSHA':H(desc)},'sourceSidewalk':q,'candidate':{'role':'sidewalk','moduleM':1.25,'anchorGlTFXZ_M':[-19.5,5.75],'surfaceTopFL_M':-.160,'linearAlbedoFactorFunction':'0.88 + 0.24 * ((ix*73 + iy*151) modulo 97) / 96','jointWidthMm':10,'edgeFadeMm':4,'jointLinearFactor':.80,'topOnlyNormalZGreaterThan':.9,'roughnessMetallicAndNormalUnchanged':True},'pureSidewalkPixels':int(s.sum()),'planarInteriorPixels':int(inside.sum()),'screenFootprintMm':{'horizontal':np.percentile(dx[s[:,:-1]&s[:,1:]]*1000,[0,50,95,100]).tolist(),'vertical':np.percentile(dy[s[:-1]&s[1:]]*1000,[0,50,95,100]).tolist()},'groups':[{'ij':list(a),'count':b,'factor':fac(*a)}for a,b in groups.items()],'pairs':pairs,'scope':'source planar estimate for previously actual owner-pure sidewalk mask, requires true actual BVH top-cell confirmation. No real site drainage/slip/construction/accessibility or source model claim'}
(D/'static.json').write_text(json.dumps(rec,indent=2)+'\n')
print(rec['terminal'],len(groups),len(pairs))
