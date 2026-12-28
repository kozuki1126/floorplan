import json,struct,hashlib,pathlib,itertools,math
import numpy as np
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
native=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json');raw=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');poses=P('/tmp/cafe-xfx3-cinematography-v3/source-camera-math.json');st=P('/tmp/cafe-xfx3-cinematic264-static-actual.json');snap=P('/tmp/cafe-xfx3-cinematic264-stills-v1/frame48-checkpoint/receipt-checkpoint.json');image=P('/tmp/cafe-xfx3-cinematic264-representative-stills-actual/candidate-frame-000048.png')
prior=P('/tmp/E-MUGI-kitchen-front-native-design/exterior-prereg/E-KPA2-B2-context.json');pr=P('/tmp/E-KPA2-EX1-B-actual/preflight.json')
assert h(native)=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8' and h(raw)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0' and h(poses)=='c91f3e31fcba6aaec51d03ff8409e9c59a0fe997b901d1393e086ba15a194bff' and h(st)=='5142d1e470f6c4be168580bb4b8a45c43f80709b5d397820c0385f4d6e39c645' and h(image)=='186745b38d7915b38a105e3f30e5d02a74f5a452a4da980cca66b84fe366281e' and h(pr)=='8f79563ae748377a240f446533d81cdd51b36be2fc1205aa7f0fbc9b6fd45b14'
a=json.loads(native.read_text());s=json.loads(st.read_text());p=json.loads(poses.read_text())['frames'];q=json.loads(pr.read_text());old=json.loads(prior.read_text());r=json.loads(snap.read_text())
assert q['terminal']=='PASS_EX1_ACTUAL_SOURCE_CONTEXT_GEOMETRY_ONLY' and all(q['checks'].values()) and h(prior)==q['descriptorSHA'];assert s['terminal']=='XFX3_CINEMATIC264_STATIC_FRAMING_REFERENCE_PASS_ONLY' and r['frames'][0]['index']==48 and r['frames'][0]['png']['fileSha256']==h(image)
assert a['project']['frontage']==9 and a['project']['depth']==11.5 and a['project']['floorElevation']==0 and 'siteContext'not in a['project']
e=next(x for x in a['openings']if x['id']=='opening-fictional-cafe-morning-light-entry');assert (e['offset'],e['width'],e['height'],e['sillHeight'])==(5.05,1.6,2.1,0) and e['operation']=='sliding'
wall=next(x for x in a['walls']if x['id']==e['hostWallId'])
b=raw.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);buf=b[28+n:];nodes=j['nodes'];par={k:i for i,o in enumerate(nodes)for k in o.get('children',[])};wm={};mc={}
def mat(i):
 if i not in wm:
  o=nodes[i];assert not any(k in o for k in ('translation','rotation','scale'));m=np.array(o.get('matrix',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),float).reshape(4,4).T;wm[i]=mat(par[i])@m if i in par else m
 return wm[i]
def prop(i,k):
 while True:
  o=nodes[i].get('extras',{})
  if k in o:return o[k]
  if i not in par:return None
  i=par[i]
def position(k):
 if k not in mc:
  vv=[]
  for x in j['meshes'][k]['primitives']:
   a=j['accessors'][x['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3'and not a.get('sparse')
   vv.append(np.ndarray((a['count'],3),dtype='<f4',buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',12),4)).astype(float))
  mc[k]=np.concatenate(vv)
 return mc[k]
def bounds(v):return np.array([v.min(0),v.max(0)])
def inter(a,b):return np.minimum(a[1],b[1])-np.maximum(a[0],b[0])
src=[];groups={'sign':[],'entry':[]};allv=[]
for i,o in enumerate(nodes):
 if 'mesh'not in o:continue
 m=mat(i);v=(position(o['mesh'])@m[:3,:3].T+m[:3,3])*1000;bb=bounds(v);src.append((i,o.get('name'),bb));allv.append(v)
 if prop(i,'facadeRole') in ('signage-glyph','signage-glyph-return','sign-band','sign-reveal'):groups['sign'].append(v)
 if prop(i,'sourceOpeningId')==e['id'] or prop(i,'selectableId')==e['id']:groups['entry'].append(v)
allv=np.concatenate(allv);groups={k:np.concatenate(v)for k,v in groups.items()};floor=next(x[2]for x in src if x[1]=='Shell_Floor');assert np.max(np.abs(floor-np.array(old['sourceSlabReference']['nominalMinMm']+old['sourceSlabReference']['nominalMaxMm']).reshape(2,3)))<.01
roles=old['roles'];parts=[(r['role'],np.array(x,float))for r in roles if r['shape']=='closed-box-parts'for x in r['boundsMm']];plane=np.array(roles[0]['boundsMm'][0],float);assert len(parts)==6 and len(roles)==6 and np.min(allv[:,1])>=plane[0,1]-.01
seams=[];bad=[]
for i,n,b in src:
 for role,c in parts:
  d=inter(b,c)
  if np.all(d>0):
   allow=n=='Shell_Floor' and ((role=='site-apron'and d[1]<.01)or(role in('sidewalk','entrance-approach')and d[2]<.01))
   (seams if allow else bad).append({'node':i,'name':n,'role':role,'overlapMm':d.tolist()})
assert not bad,bad[:4]
assert all(not np.all(inter(x[1],y[1])>0)for x,y in itertools.combinations(parts,2))
apron=next(x[1]for x in parts if x[0]=='site-apron');approach=next(x[1]for x in parts if x[0]=='entrance-approach');assert abs(floor[0,1]-apron[1,1])<.01 and abs(approach[0,2]-floor[1,2])<.01
assert approach[0,0]<=550-800 and approach[1,0]>=550+800
# No source ray/visibility claim: vertical halfspace makes context geometrically incapable of occluding any elevated target point.
top=max(x[1,1] for _,x in parts);gb={k:bounds(v).tolist()for k,v in groups.items()}; assert all(v[0][1]>top for v in gb.values()),gb
C=np.array([[1,0,0],[0,0,-1],[0,1,0]],float);ext=p[:96];assert all(f['shotId']=='whole-facade' and f['lens']['focalLengthMm']==40 for f in ext)
def project(v,f):
 v=v@C.T/1000;eye=np.array(f['blenderEyeM']);d=v-eye;fw=np.array(f['blenderForward']);up=np.array(f['blenderUp']);right=np.cross(fw,up);z=d@fw;hf=math.tan(math.radians(f['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(f['lens']['verticalFovDeg'])/2);uv=np.column_stack((.5+.5*(d@right)/(z*hf),.5-.5*(d@up)/(z*vf)));return bounds(uv).tolist(),float(z.min())
# Source projection across exterior frames using bounding box corners (conservative) and target points.
def corners(b):return np.array(list(itertools.product(*zip(b[0],b[1]))))
# Project actual sign/entry vertices; bounding corners all source may be conservative; use convex AABB for whole screen.
cams=[];nearY=[];sourceBounds=bounds(allv);forbidden=[]
for f in ext:
 eye=np.array(f['blenderEyeM']);fw=np.array(f['blenderForward']);u=np.array(f['blenderUp']);right=np.cross(fw,u);hh=math.tan(math.radians(f['lens']['horizontalFovDeg'])/2);v=math.tan(math.radians(f['lens']['verticalFovDeg'])/2)
 # 0.35m actual near-frustum planning distance from old static proof; conservative corner box lower FL.
 near=[eye+.35*(fw+sx*hh*right+sy*v*u)for sx,sy in itertools.product([-1,1],repeat=2)];nearY.extend([float(t[2]*1000)for t in near]);assert eye[2]*1000>top and min(t[2]*1000 for t in near)>top
 prj={key:project(corners(np.array(bb)),f)for key,bb in {'allSource':sourceBounds.tolist(),**gb}.items()}
 for k,(box,z)in prj.items():
  if not(z>0 and min(box[0])>=0 and max(box[1])<=1):forbidden.append((f['index'],k,box,z))
 cams.append({'index':f['index'],'eyeGltfMm':(np.array(f['gltfEyeM'])*1000).tolist(),'projection':prj})
# Ground context shading is visible in source-free bottom view, analytical plane first intersection; no raster or source occlusion guarantee.
x=p[48];eye=np.array(x['gltfEyeM'])*1000;assert eye[2]==19000.0
out={'terminal':'PASS_CINEMATIC48_SITE2_STATIC_GEOMETRY_REFERENCE_ONLY'if not forbidden else'HOLD_CINEMATIC48_SITE2_CONSERVATIVE_FRAMING','source':{'native':h(native),'glb':h(raw),'poses':h(poses),'static':h(st),'checkpoint':h(snap),'frame48':h(image),'priorDescriptor':h(prior),'priorActualPreflight':h(pr)},'nativeFootprint':a['project']['footprint'],'registeredEntry':e,'hostWall':wall,'rawMeshNodes':len(src),'rawAllBoundsMm':sourceBounds.tolist(),'rawSlabMm':floor.tolist(),'roleBoundsMm':gb,'siteRoleMaxTopMm':top,'siteSourcePairChecks':len(src)*len(parts),'numericSeams':seams,'forbiddenSiteSourceIntersections':bad,'exteriorCameraFrames':len(cams),'cameraEyeMinFLMm':min(f['gltfEyeM'][1]*1000 for f in ext),'nearFrustumMinFLMm':min(nearY),'contextClearanceToEntryMinMm':gb['entry'][0][1]-top,'contextClearanceToSignMinMm':gb['sign'][0][1]-top,'projectionIssues':forbidden,'cameraProjections':cams,'scope':'static raw geometry, fixed prior fictional context reused exactly, no actual renderer/lighting/real site or video quality; no native mutation. Existing visual fidelity HOLD preserved.'}
descriptor={**old,'schema':'floorplan-fictional-presentation-context-cinematic48-site2-v1','source':{'projectSHA256':h(native),'cgGLBSHA256':h(raw),'sourceCameraMathSHA256':h(poses),'frame48CheckpointSHA256':h(snap),'coordinateUnit':'mm','axes':'glTF X right,Y up,Z outward; Blender X,-Z,Y /1000'},'referenceRoleSource':{'priorDescriptorSHA256':h(prior),'priorActualContextReceiptSHA256':h(pr),'referenceUse':'same six fictional roles and exact dimensions/materials; fresh raw current parity independent'},'scope':'fictional standalone café cinematic frame48 only; source design untouched; no real site/survey/tenant/accessibility/road safety'}
(D/'descriptor.json').write_text(json.dumps(descriptor,indent=2,ensure_ascii=False)+'\n');(D/'static.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(out['terminal'],len(src),len(bad),len(forbidden),gb,top,min(nearY),len(cams))
