"""Read-only raw projection / contact / ray source check, no Blender."""
import pathlib as pl,hashlib,json,importlib.util,numpy as np,struct,collections
P=pl.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();HERE=P(__file__).parent
SOURCE=P('/tmp/atelier-facility-raw-source/atelier-facility-reference-v1.floorplan.json');RAW=P('/tmp/atelier-facility-raw-ref/offline-diagnostic.glb')
assert H(SOURCE)=='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0'
assert H(RAW)=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba'
d=json.loads(SOURCE.read_text());p=d['project'];ct=p['tenantContext'];common=ct['commonAreas'][0]
assert common['id']=='atelier-common' and common['evidence']['state']=='reference' and common['evidence']['documentRef']=='FIC-A-02'
assert common['polygon']==[{'x':0,'y':10.8},{'x':8.4,'y':10.8},{'x':8.4,'y':14.0},{'x':0,'y':14.0}]
assert d['levels'][0]['elevation']==4.2 and p['frontage']==8.4 and p['depth']==10.8 and len(d['ceilings'])==1
assert ct['heightLimits'][0]['maxFlM'] is None and ct['utilityHandoffs'][0]['capacity'] is None
cmp=P('/tmp/atelier-facility-raw-source/compare-facility-raw.py');spec=importlib.util.spec_from_file_location('raw',cmp);raw=importlib.util.module_from_spec(spec);spec.loader.exec_module(raw);r=raw.Raw(RAW);walls=raw.walls(r)
assert [3000,2250,10740,5400,2800,10860]in walls['wall-atelier-front']
# Reuse independent raw parser transformation; build all true source triangles in Blender coordinates.
def acc(i):
 a=r.j['accessors'][i];v=r.j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];sz=dt.itemsize*k
 return np.ndarray((a['count'],k),dtype=dt,buffer=r.bin,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',sz),dt.itemsize)).copy()
Ts=[];ids=[];names=[]
for i,n in enumerate(r.nodes):
 if 'mesh'not in n:continue
 props={};o=i
 while True:
  for k,v in r.nodes[o].get('extras',{}).items():props.setdefault(k,v)
  if o not in r.parent:break
  o=r.parent[o]
 owner=props.get('selectableId')or props.get('facadeElementId')or props.get('facadeRole')or n.get('name','')
 for q in r.j['meshes'][n['mesh']]['primitives']:
  if q.get('mode',4)!=4:continue
  v=acc(q['attributes']['POSITION']).astype(float);m=np.array(r.world(i)).reshape(4,4);v=v@m[:3,:3].T+m[:3,3];v=v[:,[0,2,1]];v[:,1]*=-1
  ii=acc(q['indices']).ravel().reshape(-1,3)if 'indices'in q else np.arange(len(v)).reshape(-1,3)
  Ts.append(v[ii]);ids.extend([len(names)]*len(ii));names.append(owner)
T=np.concatenate(Ts);ids=np.asarray(ids);assert len(T)==47624
def V(x,y,z):return np.array([x-4.2,5.4-y,4.2+z])
def unit(v):return v/np.linalg.norm(v)
def ray(e,d,tr=T,oi=ids,nm=names):
 d=unit(d);a=tr[:,1]-tr[:,0];b=tr[:,2]-tr[:,0];p=np.cross(d,b);det=np.sum(a*p,axis=1);ok=np.abs(det)>1e-10;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=e-tr[:,0];uu=inv*np.sum(s*p,axis=1);q=np.cross(s,a);vv=inv*np.sum(d*q,axis=1);dist=inv*np.sum(b*q,axis=1);ok&=(uu>=-1e-9)&(vv>=-1e-9)&(uu+vv<=1+1e-9)&(dist>=1e-5)
 i=np.where(ok)[0]
 if not len(i):return None
 k=i[np.argmin(dist[i])];return {'owner':nm[oi[k]],'distanceM':float(dist[k]),'pointM':(e+dist[k]*d).tolist()}
# Different explicit goal: customer inside looking back to known exit, no facade sign or common floor.
E=V(4.2,2.8,1.62);A=V(4.2,10.8,1.35);f=unit(A-E);rt=unit(np.cross(f,[0,0,1]));u=unit(np.cross(rt,f));hf=18/24;vf=hf*9/16
# Key source roles projected entirely with margin, nearer hanger row may be cropped deliberately.
targets=['fx-atelier-left3','fx-atelier-windowdisplay','fx-atelier-checkout','fx-atelier-sign']
proj={}
for owner in targets:
 t0=T[np.array([names[j]==owner for j in ids])];assert len(t0)>0;v=t0.reshape(-1,3);xy=[]
 for x in [v[:,0].min(),v[:,0].max()]:
  for y in [v[:,1].min(),v[:,1].max()]:
   for z in [v[:,2].min(),v[:,2].max()]:
    dd=np.array([x,y,z])-E;dep=dd@f;assert dep>.35;xy.append([.5+dd@rt/(2*dep*hf),.5+dd@u/(2*dep*vf)])
 box=[np.min(xy,0).tolist(),np.max(xy,0).tolist()];proj[owner]=box
# Existing source near5, floor support eye witness, both clear/closed glazing distinctions.
near=[]
for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
 q=ray(E,f+x*hf*rt+y*vf*u);near.append(q)
foot=ray(E,np.array([0,0,-1]))
counts=collections.Counter();aperture=0;through=0;fail=[]
for iy in range(24):
 for ix in range(40):
  D=f+(2*(ix+.5)/40-1)*hf*rt+(1-2*(iy+.5)/24)*vf*u;g=ray(E,D);counts[g['owner']if g else'world']+=1
  if D[1]<0:
   tt=(-5.4-E[1])/D[1];p=E+tt*D
   if tt>0 and -1.2+.02<p[0]<1.2-.02 and 4.22<p[2]<6.43:
    aperture+=1
    if g is None or g['distanceM']>tt*np.linalg.norm(D)+.06:through+=1
    else:fail.append([ix,iy,g])
gates={'nearFive':all(q is None or q['distanceM']>.35 for q in near),'sourceFloorUnderEye':foot is not None and foot['owner']=='Shell_Floor' and abs(foot['distanceM']-1.62)<2e-5,'sourceTargetMargin5Pct':all(.05<=x<=.95 for b in proj.values()for q in b for x in q),'windowDisplayFirstHitAtLeast10':counts['fx-atelier-windowdisplay']>=10,'checkoutFirstHitAtLeast10':counts['fx-atelier-checkout']>=10,'offSignFirstHitAtLeast2':counts['fx-atelier-sign']>=2,'farRackFirstHitAtLeast1':counts['fx-atelier-left3']>=1,'bothGlazingOwnersVisible':min(counts['opening-atelier-left-glass'],counts['opening-atelier-right-glass'])>=10,'apertureThroughAtLeast50':through>=50}
out={'terminal':'PASS_ATELIER_INTERIOR_EXIT_VIEW_STATIC_SOURCE_ONLY'if all(gates.values())else'HOLD_ATELIER_INTERIOR_EXIT_VIEW_STATIC_SOURCE','sourceNativeSHA':H(SOURCE),'sourceRawSHA':H(RAW),'triangleCount':len(T),'camera':{'eyePlanMmFL':[4200,2800,1620],'aimPlanMmFL':[4200,10800,1350],'eyeM':E.tolist(),'aimM':A.tolist(),'lensMm':24,'sensorWidthMm':36,'nearM':.05},'projection':proj,'sourceFirstHitCounts':dict(counts),'apertureRays':aperture,'straightThroughRays':through,'apertureObstructions':fail,'near5':near,'foot':foot,'gates':gates,'scope':'new distinct visitor exit view within existing authored fictional facility; no floor/sign context, no new objects; actual facility outside entrance unknown, no physical passage or visual claim','sourceMutation':False,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
(HERE/'static-receipt.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'],gates,counts,'aperture',aperture,'through',through)
