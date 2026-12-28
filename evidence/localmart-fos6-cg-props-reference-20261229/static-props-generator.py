#!/usr/bin/env python3
"""Read-only LOCAL MART FOS6 exact-source CG prop placement reference.
No Blender, mesh writes, native mutation, SKU/stock or physical admission.
"""
import pathlib,hashlib,json,struct,math,collections,itertools
P=pathlib.Path('/tmp')
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,expected):
 b=p.read_bytes();assert sha(b)==expected,(p,sha(b));return b
native=json.loads(read(P/'localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'))
rawAudit=json.loads(read(P/'localmart-fos6-raw-v1-independent-audit.json','e21e030a24b311a6367890044acad1807279e64ed7485c1400257d97fd2d8f6c'))
sourceReceipt=json.loads(read(P/'fos-double-actual-v1/raw-independent-receipt.json','f59ceab99ba9436e606ead172f0205b4fa7ac3e60a9ccd842be34c176e046c53'))
plan=json.loads(read(P/'localmart-fos6-camera-v1/B-plan.json','2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965'))
camera=json.loads(read(P/'localmart-fos6-camera-v1/B-camera.json','ae852c4ee86f0865ba559f7a93ea7dd7b6893b0d6334f0856ff2803ec64bdf9e'))
assert rawAudit['terminal']=='LOCALMART_FOS6_RAW_A0_B_A1_STRICT_REFERENCE_PASS_ONLY' and rawAudit['all27FixtureRawSubtreesExact'] and rawAudit['allRemainingRawGraphExact']
assert sourceReceipt['terminal']=='FOS_DOUBLE_9999_8181rk1512_RAW_REFERENCE_PASS_ONLY'
zone,=[z for z in native['zones'] if z['name']=='日用品・常温棚']
assert zone['id']=='zone-fiction-localmart-3' and len(plan['xfxActors'])==12
ids=[f'fx-mart-gondola{i}-{j}' for i in (1,2) for j in (1,2,3)]
assert {x['id'] for x in rawAudit['customSix']}==set(ids)
assert all(x['sourceLocalDirectedTrianglesExact'] for x in rawAudit['customSix'])
fixtures={x['id']:x for x in native['fixtures']};assert len(fixtures)==33
assert all(fixtures[i]['rotation']==90 and [fixtures[i][k] for k in ('width','depth','height')]==[1.2,.88,1.5] for i in ids)
def decode(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';j=json.loads(b[20:20+n]);m,t=struct.unpack_from('<I4s',b,20+n);assert t==b'BIN\0' and len(b)==28+n+m
 return j,b[28+n:]
def readacc(j,data,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0 and not a.get('sparse')
 fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];sz={'SCALAR':1,'VEC3':3}[a['type']]
 w=struct.calcsize('<'+fmt*sz);stride=v.get('byteStride',w);start=v.get('byteOffset',0)+a.get('byteOffset',0)
 assert stride>=w and start+max(a['count']-1,0)*stride+w<=v.get('byteOffset',0)+v['byteLength']<=len(data)
 return [struct.unpack_from('<'+fmt*sz,data,start+k*stride) for k in range(a['count'])]
def tris(j,data,node):
 ts=[]
 for pr in j['meshes'][node['mesh']]['primitives']:
  assert pr.get('mode',4)==4
  v=readacc(j,data,pr['attributes']['POSITION']);v=[(1000*x,-1000*z,1000*y) for x,y,z in v]
  ind=[r[0] for r in readacc(j,data,pr['indices'])]
  assert len(ind)%3==0
  ts.extend(tuple(v[k] for k in ind[i:i+3]) for i in range(0,len(ind),3))
 return ts
def canon(T):
 return sorted(min(tuple(t[j:]+t[:j]) for j in range(3)) for t in [[tuple(round(x,3) for x in p) for p in t] for t in T])
S,sd=decode(read(P/'fos-double-actual-v1/fos-double-near.glb','0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'))
B,bd=decode(read(P/'localmart-fos6-raw-v1/B/offline-diagnostic.glb','e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'))
roles=['bracket','deck','frame','panel','rail']
sr={x['name']:tris(S,sd,x) for x in S['nodes'] if x.get('name') in roles}
assert set(sr)==set(roles) and sum(map(len,sr.values()))==492
def identity(n):return not any(k in n for k in ('matrix','translation','rotation','scale'))
roots={};actualT=None
for i in ids:
 n,=[n for n in B['nodes'] if n.get('name','').endswith('_'+i) and n.get('extras',{}).get('importedAssetId')=='asset_private_fos_double_0745b2915d4b']
 w,=[B['nodes'][k] for k in n['children']];r,=[B['nodes'][k] for k in w['children']]
 assert identity(r) and all(identity(B['nodes'][k]) for k in r['children'])
 assert 'matrix' in n and 'matrix' in w
 m=n['matrix'];wm=w['matrix'];scale=wm[0]
 assert 0.9999999<scale<=1.0000001 and wm==[scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1]
 assert abs(m[0])<1e-12 and m[2]==1 and m[5]==1 and m[8]==-1
 br={B['nodes'][k]['name']:tris(B,bd,B['nodes'][k]) for k in r['children']}
 assert set(br)==set(roles) and all(canon(br[k])==canon(sr[k]) for k in roles)
 if actualT is None:actualT=br
 else:assert all(canon(br[k])==canon(actualT[k]) for k in roles)
 roots[i]={'rootMatrixColumnMajor':m,'wrapperMatrixColumnMajor':wm}
def aabb(T):return [min(p[k] for t in T for p in t) for k in range(3)]+[max(p[k] for t in T for p in t) for k in range(3)]
# Read actual role geometry components independently from raw triangle graph,
# using 1um weld only for component connectivity; retain actual positions.
def component_boxes(T):
 by=collections.defaultdict(list)
 for i,t in enumerate(T):
  for p in t:by[tuple(round(x,3) for x in p)].append(i)
 seen=set();out=[]
 for i in range(len(T)):
  if i in seen:continue
  q=[i];seen.add(i);idx=[]
  while q:
   k=q.pop();idx.append(k)
   for p in T[k]:
    for z in by[tuple(round(x,3) for x in p)]:
     if z not in seen:seen.add(z);q.append(z)
  out.append(aabb([T[j] for j in idx]))
 return out
roleBoxes={k:component_boxes(actualT[k]) for k in roles}
assert all(len(roleBoxes[k])==sourceReceipt['lods']['near']['roles'][k]['components'] for k in roles)
# Synthetic prop types, not sourced products nor actual stock. Dimensions are
# original CG objects. Shared material palette, no textures/brands/prices.
types={'case':{'sizeMm':[145,145,205],'triBudget':12,'geometry':'cuboid'},
       'carton':{'sizeMm':[100,110,170],'triBudget':12,'geometry':'cuboid'},
       'pouch':{'sizeMm':[105,70,145],'triBudget':16,'geometry':'tapered closed prism, full bottom footprint'},
       'bottle':{'sizeMm':[70,70,180],'triBudget':72,'geometry':'opaque 12-sided cylinder/neck, closed bottom'},
       'lowbox':{'sizeMm':[130,100,105],'triBudget':12,'geometry':'cuboid'}}
palette={'cream':[.52,.48,.34],'sage':[.18,.28,.20],'slate':[.19,.29,.40],'ochre':[.45,.25,.095]}
def templates():
 for face in (-1,1):
  for h in (100,650,1200):
   if h==100:
    for row,u in enumerate((125,285)):
     for j,x in enumerate((-450,-270,-90,90,270,450)):yield face,h,row,j,x,face*u,'case',('cream','ochre','sage')[j//2]
   elif h==650:
    for row,u in enumerate((115,275)):
     for j,x in enumerate((-480,-320,-160,0,160,320,480)):
      if row==0 and j in (3,6):continue
      kind='carton' if j<2 else ('bottle' if j<5 else 'pouch')
      yield face,h,row,j,x,face*u,kind,('slate' if kind=='carton' else 'sage' if kind=='bottle' else 'ochre')
   else:
    for row,u in enumerate((115,265)):
     for j,x in enumerate((-450,-270,-90,90,270,450)):
      if row==0 and j in (1,4):continue
      kind='lowbox' if j<2 else ('pouch' if j<4 else 'carton')
      yield face,h,row,j,x,face*u,kind,('cream' if kind=='lowbox' else 'slate' if kind=='pouch' else 'ochre')
def ov(a,b):return [min(a[k+3],b[k+3])-max(a[k],b[k]) for k in range(3)]
def overlap(a,b):return all(x>.002 for x in ov(a,b))
def xyhit(t,x,y):
 a,b,c=t;u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-a[0],c[1]-a[1]);dx=x-a[0];dy=y-a[1];det=u[0]*v[1]-u[1]*v[0]
 if abs(det)<1e-9:return None
 q=(dx*v[1]-dy*v[0])/det;r=(u[0]*dy-u[1]*dx)/det
 if q>=-1e-7 and r>=-1e-7 and q+r<=1+1e-7:return a[2]+q*(b[2]-a[2])+r*(c[2]-a[2])
def support_ray(x,y,top):
 hits=[]
 for k,T in actualT.items():
  for t in T:
   z=xyhit(t,x,y)
   if z is not None and top-.1<=z<=top+1.0:hits.append((z,k))
 assert hits
 highest=max(z for z,k in hits);owners={k for z,k in hits if abs(z-highest)<=.002}
 assert owners=={'deck'} and abs(highest-top)<=.002,(x,y,top,highest,owners)
 return round(highest,8)
local=[];minGap=1e9
for face,h,row,slot,x,y,kind,material in templates():
 deck,=[a for a in roleBoxes['deck'] if abs(a[5]-h)<.002 and (a[1]>0 if face==1 else a[4]<0)]
 # Use actual exported local top (not integer nominal FL).
 top=deck[5];w,d,H=types[kind]['sizeMm'];bb=[x-w/2,y-d/2,top,x+w/2,y+d/2,top+H]
 assert bb[0]>deck[0] and bb[1]>deck[1] and bb[3]<deck[3] and bb[4]<deck[4] and bb[5]<1500
 assert not any(overlap(bb,z) for k,zs in roleBoxes.items() for z in zs)
 footprint=[(0,0),(w*.4,0),(-w*.4,0),(0,d*.4),(0,-d*.4)] if kind=='bottle' else [(0,0),(-w*.4,-d*.4),(w*.4,-d*.4),(-w*.4,d*.4),(w*.4,d*.4)]
 rayhits=[support_ray(x+dx,y+dy,top) for dx,dy in footprint]
 for old in local:
  assert not overlap(bb,old['localAabbMm'])
  if old['face']==face and old['tierFLReferenceMm']==h:
   # At least one positive planar separation between all same-tier objects.
   gap=max(-v for v in ov(bb,old['localAabbMm'])[:2]);assert gap>0;minGap=min(minGap,gap)
 # Preserve front shelf rail and rear panel clearances, exact source component boundaries.
 frontEdge=max(abs(bb[1]),abs(bb[4]));rearEdge=min(abs(bb[1]),abs(bb[4]))
 railDepth=440 if h==100 else 390
 assert frontEdge<=railDepth-5-30 and rearEdge>=24+20
 local.append({'face':face,'tierFLReferenceMm':h,'row':row,'slot':slot,'archetype':kind,'material':material,'centerLocalMm':[x,y,top],'localAabbMm':bb,'supportRole':'deck','supportRayHitLocalZmm':rayhits,'frontRailClearMm':railDepth-5-frontEdge,'rearPanelClearMm':rearEdge-24,'actualDeckLocalAabbMm':deck})
assert len(local)==68 and sum(len(x['supportRayHitLocalZmm']) for x in local)==340
def world(owner,p):
 R=roots[owner];m=R['rootMatrixColumnMajor'];s=R['wrapperMatrixColumnMajor'][0];u=[p[0]*s/1000,p[2]*s/1000,-p[1]*s/1000,1]
 q=[sum(m[k*4+i]*u[k] for k in range(4)) for i in range(4)]
 return [q[0],-q[2],q[1]]
def corners(b):return list(itertools.product(*[(b[i],b[i+3]) for i in range(3)]))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return [x-y for x,y in zip(a,b)]
eye=[-.187,-3.7,1.62];aim=[-.187,.5,.9];forward=sub(aim,eye);length=math.sqrt(dot(forward,forward));forward=[x/length for x in forward];right=[1,0,0];up=[0,-forward[2],forward[1]]
def ndc(p):
 d=sub(p,eye);z=dot(d,forward);return [dot(d,right)/(z*.75),dot(d,up)/(z*.75*9/16)] if z>0 else None
props=[];probes=[]
for owner in ids:
 src=next(x for x in rawAudit['customSix'] if x['id']==owner);minX,minY,minZ,maxX,maxY,maxZ=src['worldAabbM']
 # audit x,y,z are glTF coordinates; convert actual fixture envelope to Blender.
 wb=[minX,-maxZ,minY,maxX,-minZ,maxY];inner=1 if 'gondola1-' in owner else -1
 for x in local:
  c=[world(owner,p) for p in corners(x['localAabbMm'])];bb=[min(v[k] for v in c) for k in range(3)]+[max(v[k] for v in c) for k in range(3)]
  assert all(wb[k]-.000002<=bb[k] and bb[k+3]<=wb[k+3]+.000002 for k in range(3))
  ident=f'CG_ONLY_FOS6_PROP_{owner}_{x["face"]}_{x["tierFLReferenceMm"]}_{x["row"]}_{x["slot"]}'
  pos=world(owner,x['centerLocalMm']);s=ndc(world(owner,[(x['localAabbMm'][k]+x['localAabbMm'][k+3])/2 for k in range(3)]));inF=s is not None and all(abs(v)<=1 for v in s)
  props.append({'id':ident,'fixtureOwnerId':owner,'faceContext':'aisle-inner' if x['face']==inner else 'outer','template':{k:x[k] for k in ('face','tierFLReferenceMm','row','slot','archetype','material','centerLocalMm','localAabbMm')},'worldBottomCenterM':pos,'worldAabbM':bb,'centerNDC':s,'centerInFrustum':inF})
  if x['face']==inner and x['row']==1 and x['slot']==2:
   b=x['localAabbMm'];front=b[4] if inner==1 else b[1];point=world(owner,[(b[0]+b[3])/2,front,(b[2]+b[5])/2])
   probes.append({'id':ident,'owner':owner,'tierFLReferenceMm':x['tierFLReferenceMm'],'plannedFrontPointWorldM':point,'ndc':ndc(point),'expectedScope':'future actual first-hit/occlusion observation; out-of-frame or occluded explicitly retained'})
assert len(props)==408 and len(probes)==18
budget=sum(types[p['template']['archetype']]['triBudget'] for p in props);assert budget<=16000
print(json.dumps({'terminal':'LOCALMART_FOS6_SYNTHETIC_CG_PROPS_STATIC_SOURCE_REFERENCE_ONLY','sourceNativeSha':'7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25','sourceBRawSha':'e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d','sourceFosNearSha':'0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc','zoneId':zone['id'],'zoneName':zone['name'],'rawSourceRolesAllSixExact':True,'sourceRoots':roots,'geometryTypes':types,'paletteLinearCGEstimates':palette,'localTemplateCount':len(local),'localSupportRays':340,'transformedSupportWitnessCount':2040,'sourceSupportPhysicalAdmission':False,'allLocalPropAabbOverlapZero':True,'allSourceRolePositiveOverlapZero':True,'allInsideOriginalRawFixtureEnvelopes':True,'minSameShelfPlanGapMm':minGap,'minFrontRailClearMm':min(x['frontRailClearMm'] for x in local),'minRearPanelClearMm':min(x['rearPanelClearMm'] for x in local),'propInstanceCountIllustrativeOnly':len(props),'propTriangleBudgetAllInstances':budget,'materialCountCap':4,'textureCount':0,'archetypeCountsIllustrativeOnly':dict(collections.Counter(p['template']['archetype'] for p in props)),'centerProjectionFrustumOnly':dict(collections.Counter(p['faceContext'] for p in props if p['centerInFrustum'])),'localProof':local,'props':props,'visibilityProbeRoster':probes,'actualVisibilityUnverified':True,'actualGeometryGenerated':False,'nativeMutation':False,'stockAdmission':False,'priceAdmission':False,'registryAdmission':False,'rendererAdmission':False},indent=2))
