import pathlib,json,struct,hashlib,math,collections
import numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()

def V(p):return np.asarray([p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000])
def unit(a):return a/np.linalg.norm(a)
T=[];ids=[];rows=[]
def add(path,pin,reference=None,pos=None,rotate=False):
 b=P(path).read_bytes();assert H(b)==pin;n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);bb=b[28+n:]
 def acc(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),dtype=dt,buffer=bb,offset=off,strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
 def rec(i,m,props):
  n=g['nodes'][i];assert not any(k in n for k in ('translation','rotation','scale'));m=m@np.asarray(n.get('matrix',np.eye(4).T.ravel())).reshape(4,4).T;props={**props,**n.get('extras',{})}
  if 'mesh'in n:
   for p in g['meshes'][n['mesh']]['primitives']:
    if p.get('mode',4)!=4:continue
    a=acc(p['attributes']['POSITION']).astype(float)@m[:3,:3].T+m[:3,3];a=a[:,[0,2,1]];a[:,1]*=-1
    if rotate:a[:,:2]*=-1
    if pos is not None:a+=V(pos)
    ii=acc(p['indices']).ravel().reshape(-1,3) if 'indices'in p else np.arange(len(a)).reshape(-1,3);t=a[ii];T.append(t);ids.extend([len(rows)]*len(t));name=n.get('name','');role=('cg-reference|'+reference+'|'+name)if reference else str(props.get('selectableType',props.get('facadeRole','unclassified')))+'|'+str(props.get('selectableId',props.get('sourceOpeningId',props.get('sourceWallId'))));rows.append({'node':i,'name':name,'role':role})
  for c in n.get('children',[]):rec(c,m,props)
 for root in g['scenes'][g.get('scene',0)]['nodes']:rec(root,np.eye(4),{})
add('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb','88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0')
T=np.concatenate(T);ids=np.asarray(ids);v=T[:,0];a=T[:,1]-v;b=T[:,2]-v
def hit(e,d):
 d=unit(d);p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-10;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=e-v;u=inv*np.sum(s*p,axis=1);q=np.cross(s,a);w=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(u>=-1e-9)&(w>=-1e-9)&(u+w<=1+1e-9)&(dist>1e-5);ii=np.where(ok)[0]
 if not len(ii):return None
 j=ii[np.argmin(dist[ii])];return {**rows[ids[j]],'distanceM':float(dist[j]),'pointM':(e+dist[j]*d).tolist()}
checkpoint=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame144-checkpoint/receipt-checkpoint.json')
assert H(checkpoint.read_bytes())=='32f11c3f955795becad75ff845e6b15b7c0a6b5cb2cc268bf94de9ca4e6475bc'
r=json.loads(checkpoint.read_bytes());pose=next(q['pose']for q in r['frames']if q['index']==144)
e=np.array(pose['blenderEyeM']);f=np.array(pose['blenderForward']);up=np.array(pose['blenderUp']);right=np.cross(f,up);right/=np.linalg.norm(right);h=36/(2*24);vv=h*360/640
def pix(x,y):
 q=hit(e,f+right*((x+.5)/320-1)*h+up*(1-(y+.5)/180)*vv)
 if q:q['planMmFL']=[(q['pointM'][0]+4.5)*1000,(5.75-q['pointM'][1])*1000,q['pointM'][2]*1000]
 return q

# One declared frame144 source-bound artistic rig, no fixture geometry or emission changes.
native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json')
assert H(native.read_bytes())=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
d=json.loads(native.read_bytes());assert len(d['ceilings'])==1 and d['ceilings'][0]['elevation']==2.74 and len(d['fixtures'])==34
def W(p):return [(p[0]+4.5)*1000,(5.75-p[1])*1000,p[2]*1000]
lights=[]
for i in range(4):
 q=next(z for z in d['fixtures']if z['id']==f'fixture-fictional-cafe-morning-light-seat{i}-t')
 assert [q['width'],q['depth'],q['height']]==[1.1,.67,.75]
 cx=(q['x']+q['width']/2)*1000;cy=(q['y']+q['depth']/2)*1000
 lights.append({'id':f'virtual-dining-task-seat{i}','kind':'table-task','anchorSourceId':q['id'],'centerMmFL':[cx,cy,2680],'aimMmFL':[cx,cy,750],'sizeMm':[1100,670],'illustrativeEnergyW':36,'colorTemperatureK':3500})
for i,y in enumerate([6925,9900],1):
 lights.append({'id':f'virtual-east-wall-wash-{i}','kind':'side-wall','anchorSourceRole':'actual auto-derived east wall opaque cells; no authored luminaire or construction/mount','centerMmFL':[8000,y,2400],'aimMmFL':[8920,y,1800],'sizeMm':[900,180],'illustrativeEnergyW':18,'colorTemperatureK':3500})
for i,y in enumerate([7000,9500],1):
 lights.append({'id':f'virtual-ceiling-bounce-{i}','kind':'ceiling-bounce','anchorSourceId':'ceiling-fictional-cafe-P0-service-reference-v1','centerMmFL':[4500,y,2200],'aimMmFL':[4500,y,2740],'sizeMm':[1200,250],'illustrativeEnergyW':18,'colorTemperatureK':3500})
def unit2(v):return v/np.linalg.norm(v)
def plane(q):
 e0=V(q['centerMmFL']);n=unit2(V(q['aimMmFL'])-e0)
 if q['kind']=='side-wall':rx=unit2(np.cross(n,[0,0,1]));ry=unit2(np.cross(rx,n))
 else:rx=np.array([1.,0,0]);ry=np.array([0.,1,0])
 return e0,n,rx,ry
anchors=[]
for q in lights:
 e0,n,rx,ry=plane(q);rs=[]
 for i,j in [(0,0),(-.4,-.4),(-.4,.4),(.4,-.4),(.4,.4)]:
  origin=e0+rx*(i*q['sizeMm'][0]/1000)+ry*(j*q['sizeMm'][1]/1000)
  if q['kind']=='table-task':
   # downward direct top of exact table; upper ray exact physical ceiling.
   g=hit(origin,[0,0,-1]);h0=hit(origin,[0,0,1])
   assert g and g['role']=='fixture|'+q['anchorSourceId'] and g['name']=='Material_batch_Black_melamine_tabletop' and abs(g['pointM'][2]-.750)<=.00002,(q['id'],i,j,g)
   assert h0 and h0['role']=='ceiling|ceiling-fictional-cafe-P0-service-reference-v1' and abs(h0['pointM'][2]-2.74)<=.00002,(q['id'],h0)
   rs.append({'offset':[i,j],'originMmFL':W(origin),'down':g,'up':h0})
  elif q['kind']=='ceiling-bounce':
   g=hit(origin,[0,0,1]);assert g and g['role']=='ceiling|ceiling-fictional-cafe-P0-service-reference-v1' and abs(g['pointM'][2]-2.74)<=.00002,(q['id'],g)
   rs.append({'offset':[i,j],'originMmFL':W(origin),'up':g})
  else:
   # All virtual emitter corners must have direct line to the opaque target pier center, not assume a product optical distribution.
   goal=V(q['aimMmFL']);dv=goal-origin;g=hit(origin,dv);assert g and g['name'].startswith('Wall_Right_Cell_') and abs(g['distanceM']-np.linalg.norm(dv))<=.00003 and n@unit2(dv)>0,(q['id'],i,j,g)
   rs.append({'offset':[i,j],'originMmFL':W(origin),'opaqueTarget':g})
 anchors.append({'id':q['id'],'witnesses':rs})
groups={
 'table1':[(x,y)for x in [297,310,325,339]for y in [211,213]],
 'table3':[(x,y)for x in [466,480,495,507]for y in [221,223]],
 'wall':[(x,y)for x in [280,325,390,475,560,585]for y in [165,190]],
 'ceiling':[(x,y)for x in [100,220,340,460,580]for y in [35,65]],
 'floor':[(x,y)for x in [240,280,350,420,600]for y in [285,315,340]],
 'kitchen-control':[(x,y)for x in [20,50,100,140]for y in [150,180]],
 'window-control':[(x,y)for x in [265,320,375,445,520,625]for y in [172,190]]
}
def valid(k,g):
 if not g:return False
 if k in ('table1','table3'):return g['role']=='fixture|fixture-fictional-cafe-morning-light-seat'+k[-1]+'-t'and g['name']=='Material_batch_Black_melamine_tabletop'
 if k=='wall':return g['name'].startswith('Wall_Right_Cell_')
 if k=='ceiling':return g['role']=='ceiling|ceiling-fictional-cafe-P0-service-reference-v1'
 if k=='floor':return g['name']=='Shell_Floor'
 if k=='kitchen-control':return g['name'].startswith(('Wall_Back_Cell_','厨房_kitchen_BackPartition','Rear_insulated_liner'))
 if k=='window-control':return g['role']=='glazing|None'
 return False
samples={}
for k,coords in groups.items():
 rows0=[]
 for x,y in coords:
  p=[{'xy':[x+dx,y+dy],'hit':pix(x+dx,y+dy)}for dx,dy in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
  ok=all(valid(k,z['hit'])for z in p)
  controls=[]
  if ok:
   g=p[0]['hit'];goal=np.asarray(g['pointM'])
   for q in lights:
    origin,n,rx,ry=plane(q);dv=goal-origin;dis=np.linalg.norm(dv);cos=float(n@unit2(dv));first=hit(origin,dv)
    match=bool(first and first['role']==g['role'] and abs(first['distanceM']-dis)<=.00003 and first['name']==g['name'] and cos>0)
    controls.append({'lightId':q['id'],'lightKind':q['kind'],'emitterCosine':cos,'sourceReceiverDirect':match,'firstHit':first})
  rows0.append({'pixelXY':[x,y],'sourceRoleEligible':ok,'samples':p,'directLights':controls})
 samples[k]=rows0
coverage={k:sum(q['sourceRoleEligible']for q in v0)for k,v0 in samples.items()}
direct={k:sum(q['sourceRoleEligible'] and any(x['sourceReceiverDirect']for x in q['directLights'])for q in v0)for k,v0 in samples.items()}
intended={'table1':'table-task','table3':'table-task','wall':'side-wall','ceiling':'ceiling-bounce','floor':'table-task'}
intendedCoverage={k:sum(q['sourceRoleEligible']and any(x['sourceReceiverDirect']and x['lightKind']==typ for x in q['directLights'])for q in samples[k])for k,typ in intended.items()}
assert coverage=={'table1':6,'table3':7,'wall':10,'ceiling':10,'floor':13,'kitchen-control':8,'window-control':12} and all(intendedCoverage[k]==coverage[k]for k in intended),'exact fixed source role/intended direct witness coverage'
from PIL import Image
png=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame144-checkpoint/candidate-frame-000144.png');assert H(png.read_bytes())=='967623059a80568f1d93b332ade180f3d4636f0a4105b81de71a0058083ba740'
rgb=np.asarray(Image.open(png));assert rgb.shape==(360,640,3);luma=rgb@np.array([.2126,.7152,.0722])
baseStats={}
for k,rs in samples.items():
 vals=[]
 for q in rs:
  if q['sourceRoleEligible']:
   x,y=q['pixelXY'];z=luma[y-1:y+2,x-1:x+2];vals.append(float(np.median(z)))
 baseStats[k]={'medianOfPatchMedianY':float(np.median(vals)),'p5P95PatchMedians':np.percentile(vals,[5,95]).tolist()}
edges={}
for k,coords in {'table1-top-edge':[(320,y)for y in range(201,222)],'table3-top-edge':[(480,y)for y in range(210,234)],'right-window-edge':[(x,180)for x in range(357,388)]}.items():
 edges[k]=[{'pixelXY':[x,y],'hit':pix(x,y)}for x,y in coords]
print(json.dumps({'terminal':'CAFE_FRAME144_ARTISTIC_DINING_REFERENCE_SOURCE_PLAN_ONLY','frame144CheckpointReceiptSha':H(checkpoint.read_bytes()),'frame144RawSha':r['frames'][1]['png']['fileSha256'],'sourceRawSha':'88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0','sourceNativeSha':H(native.read_bytes()),'sourceTriangleCount':len(T),'cameraPose':pose,'newVirtualLights':lights,'anchorProof':anchors,'fixedPatchSourceRays':samples,'baselineFrame144SourcePatchStats':baseStats,'sourceEdgeScans':edges,'baselineGlobalDisplayLumaP5MedianP95':np.percentile(luma,[5,50,95]).tolist(),'coverage':coverage,'directCoverage':direct,'intendedCoverage':intendedCoverage,'scope':'new artistic source-bound down/table, side-pier and ceiling-bounce analytic reference, no fixture geometry/stock/source/photometric/electrical or quality admission; no render'},ensure_ascii=False,indent=2))
