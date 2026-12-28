import pathlib,json,hashlib,struct,numpy as np,collections
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json');raw=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');old=P('/tmp/cafe-SITE3-oblique40-V2-render-actual');prior=P('/tmp/ex1-door-source/B-D1-explicit-glazing-reference-only.glb');priorComp=P('/tmp/ex1-door-actual/comparison.json')
assert H(native)=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'and H(raw)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'and H(old/'receipt.json')=='e2c980b113b9977554716a4eef045cd77269a6cba30287c70f7e6e07a66cdf73'and H(old/'B.png')=='63c8d605036f286e73cd23ef4c7889b7fcfca8e4be34d708958de32460de7cb3'and H(prior)=='ff2fd8beaec005ddc6243b34567d5a59b9338fd131f4450546e3538d928a581f'
doc=json.loads(native.read_text());door=next(q for q in doc['openings']if q['id']=='opening-fictional-cafe-morning-light-entry');assert (door['width'],door['height'],door['leafCount'],door['sillHeight'],door['operation'])==(1.6,2.1,2,0,'sliding') and not any(k in door for k in ('material','materialId','style','finish'))
materials=doc['materials'];glass=next(q for q in materials if q['id']=='mat_glass_clear');assert glass['baseColor']=='#bfe8ee'and glass['opacity']==.28 and glass['roughness']==.12
def load(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
j,b=load(raw);q,oldbin=load(prior)
assert j['materials'][168]==j['materials'][170]==q['materials'][168] and j['materials'][168]['extras']['materialDefinitionId']=='mat_glass_clear'
assert j['materials'][167]['pbrMetallicRoughness']['roughnessFactor']==.62
lin=json.loads(P('/tmp/cafe-xfx3-mode-aware-lineage-actual.json').read_text());assert lin['importedFingerprint']=='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1';maps={r['nodeIndex']:r for r in lin['rows']}
def data(j,b,k):
 a=j['accessors'][k];v=j['bufferViews'][a['bufferView']];dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];cnt={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];item=np.dtype(dt).itemsize;return np.ndarray((a['count'],cnt),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',item*cnt),item)).copy()
def parentmap(j):return {k:i for i,n in enumerate(j['nodes'])for k in n.get('children',[])}
def wm(j,i,pa):
 o=j['nodes'][i];assert not any(k in o for k in ('translation','rotation','scale'));m=np.array(o.get('matrix',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),float).reshape(4,4).T;return wm(j,pa[i],pa)@m if i in pa else m
leaf=[];keep=[]
for i,n in enumerate(j['nodes']):
 if 'mesh'not in n:continue
 pr=j['meshes'][n['mesh']]['primitives']
 if any(t.get('material')==167 for t in pr):keep.append(i)
assert keep==[174,175]
for i in keep:
 n=j['nodes'][i];pr=j['meshes'][n['mesh']]['primitives'];o=q['nodes'][i];qr=q['meshes'][o['mesh']]['primitives'];assert n['name']==o['name'] and len(pr)==len(qr)==1 and pr[0]['material']==167 and qr[0]['material']==168 and set(pr[0]['attributes'])==set(qr[0]['attributes'])
 assert np.array_equal(wm(j,i,parentmap(j)),wm(q,i,parentmap(q)))
 attrs={k:hashlib.sha256(data(j,b,v).tobytes()).hexdigest()for k,v in pr[0]['attributes'].items()}
 for k,v in pr[0]['attributes'].items():assert np.array_equal(data(j,b,v),data(q,oldbin,qr[0]['attributes'][k]))
 assert ('indices'in pr[0])==('indices'in qr[0]);idx=data(j,b,pr[0]['indices'])if 'indices'in pr[0] else np.arange(len(data(j,b,pr[0]['attributes']['POSITION'])),dtype='<u4');oidx=data(q,oldbin,qr[0]['indices'])if 'indices'in qr[0] else np.arange(len(data(q,oldbin,qr[0]['attributes']['POSITION'])),dtype='<u4');assert np.array_equal(idx,oidx)
 xyz=data(j,b,pr[0]['attributes']['POSITION']);m=wm(j,i,parentmap(j));world=(xyz@m[:3,:3].T+m[:3,3]);leaf.append({'node':i,'mesh':n['mesh'],'object':maps[i]['object'],'sourceRole':maps[i]['sourceRole'],'oldMaterialName':maps[i]['materialNamesImported'][0],'attributesSHA':attrs,'indicesSHA':hashlib.sha256(idx.tobytes()).hexdigest(),'worldBoundsM':[world.min(0).tolist(),world.max(0).tolist()],'priorD1LeafGeometryAndTransformExact':True})
assert len(leaf)==2 and maps[179]['materialNamesImported']==['透明ガラス'] and maps[187]['materialNamesImported']==['透明ガラス.001']
prev=json.loads(priorComp.read_text());assert prev['terminal']=='PASS_D1_LOCAL_OPTICAL_VISUAL_DIAGNOSTIC_PENDING_HUMAN_REVIEW'and all(prev['checks'].values())
# Actual current geometry/owner mask from SKY1 probe, not its unadmitted world or B pixels.
mask=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual');assert H(mask/'source-masks.npz')=='d82271337c72e58cdb8f2111a05780653de37c091edc3391267c8bc7877f7df3'and H(mask/'source-mask-receipt.json')=='37748dbe60570bc505c742c9e9a65f655078f740f95cb4b331832318684bb420';M=json.loads((mask/'source-mask-receipt.json').read_text());Z=np.load(mask/'source-masks.npz')
# Exact independent raw source triangle construction from previous static oblique proof, no render or pixels-based selection.
s=P('/tmp/cafe-SITE3-oblique40-V2-source/static.py');assert H(s)=='03cf6f4b6d8caf7e1d7b8230d1f23531c84c9a638fd0ac386ce738f72e940d14';g={'__file__':str(s)};exec(compile(s.read_text().split('g={k:project')[0],str(s),'exec'),g)
T=g['T'];own=g['own'];eye=g['eye'];fw=g['fw'];right=g['right'];up=g['up'];hf=g['hf'];vf=g['vf'];nodes=g['nodes'];prop=g['prop']
def build(T,own):
 v0=T[:,0];e1=T[:,1]-v0;e2=T[:,2]-v0
 def cast(d):
  pv=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,pv);good=abs(det)>1e-10;inv=np.zeros_like(det);inv[good]=1/det[good];tv=eye-v0;u=np.einsum('ij,ij->i',tv,pv)*inv;q=np.cross(tv,e1);v=np.einsum('ij,j->i',q,d)*inv;t=np.einsum('ij,ij->i',e2,q)*inv;valid=good&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(t>1e-6)&(t<=100)
  if not np.any(valid):return None
  k=int(np.argmin(np.where(valid,t,np.inf)));i=int(own[k]);return {'node':i,'object':nodes[i].get('name'),'sourceId':prop(i,'selectableId')or prop(i,'sourceOpeningId'),'role':prop(i,'selectableType')or prop(i,'facadeRole')or 'unclassified','pointM':(eye+d*t[k]).tolist(),'distanceM':float(t[k])}
 return cast
allhit=build(T,own);s2=~np.isin(own,[174,175]);behind=build(T[s2],own[s2]);rays=[]
for i,row in enumerate(M['ownerRows']):
 if row[0] not in [z['object']for z in leaf]:continue
 n=next(z['node']for z in leaf if z['object']==row[0]);ys,xs=np.where(Z['door']&(Z['owner']==i));assert len(xs)>1000;ind=np.linspace(0,len(xs)-1,32,dtype=int)
 for y,x in zip(ys[ind],xs[ind]):
  d=fw+right*((x+.5)/320-1)*hf+up*(1-(y+.5)/180)*vf;d/=np.linalg.norm(d);hit=allhit(d);bh=behind(d);assert hit and hit['node']==n
  ok=bh is not None and bh['distanceM']>hit['distanceM']+.01 and bh['pointM'][2]<5.75
  rays.append({'pixelXY':[int(x),int(y)],'actualMaskOwner':row[0],'sourceFirstHit':hit,'geometricBehindLeafOnlyExcluded':bh,'interiorGeometryWitness':bool(ok)})
assert len(rays)==64
behindN=sum(x['interiorGeometryWitness']for x in rays);counts=collections.Counter((x['geometricBehindLeafOnlyExcluded']or{}).get('role','none')for x in rays)
out={'terminal':'PASS_ENTRY_GLASS_R1_CURRENT_SOURCE_REFERENCE_ONLY'if behindN>=32 else'HOLD_ENTRY_GLASS_R1_SOURCE_BEHIND_GEOMETRY','sourceGLBSHA':H(raw),'nativeSHA':H(native),'currentObliqueNeutralImageSHA':H(old/'B.png'),'currentObliqueReceiptSHA':H(old/'receipt.json'),'priorD1CandidateSHA':H(prior),'priorD1LocalComparisonSHA':H(priorComp),'previousLocalChecks':prev['checks'],'nativeDoor':door,'registeredGlassMaterial':glass,'rawGlassMaterial168':j['materials'][168],'rawGlassMaterial170Exact':True,'leafSource':leaf,'exactWindowOwner179':maps[179],'exactWindowOwner187':maps[187],'currentSourceActualMaskSHA':H(mask/'source-masks.npz'),'proposedChange':'private Blender only, bind both exact leaf single slots to existing material from Mesh_171 verified raw168; no geometry/project/hidden leaf or other material changes','actualCurrentDoorPureCount':int(Z['door'].sum()),'fixedRayCount':64,'interiorGeometryWitnessCount':behindN,'behindRoleCounts':dict(counts),'rays':rays,'scope':'fictional optional closed-door finish concept; raw source geometry and behind-leaf oracle only, not actual optical transmission/product/operation/egress or native design choice'}
(D/'static.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'],behindN,counts)
