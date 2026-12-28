"""ATELIER L2 nonrender exact original gate diagnostic; no source or threshold change."""
import bpy,sys,json,pathlib,hashlib,importlib.util,math,collections,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
GS='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba';NS='464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0';RS='35b9c8a3fade50a4f1ed2cd49fb47d7ff0c4b1be82c54f65cfb640d38308cb89';SS='8bc4b71edbe9b2d7214afc6edfa1f5f5ed6710cdad39b550ec0425cc7d0e39cb';TS='9178fcbf7c52e5e61c3c87d32c95e225890490512eb4de2b5ec61b568ea20310';BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704';EPS=2e-5
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'SHA '+p.name);return b
def rec(p,r):
 t=p.with_suffix('.tmp');t.write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(t,p)
def vec(x):return list(map(float,x))
def owner(o):
 p={};n=o
 while n:
  for k in ('selectableType','selectableId','facadeElementId','facadeRole','sourceOpeningId','facadeEdgeId'):
   if k in n and k not in p:p[k]=str(n[k])
  n=n.parent
 return p.get('selectableId')or p.get('facadeElementId')or p.get('facadeRole')or o.name,p
def build(meshes):
 vs=[];tri=[];own=[];names=[];group=collections.defaultdict(list);counts=collections.Counter()
 for o in meshes:
  o.data.calc_loop_triangles();a=[o.matrix_world@v.co for v in o.data.vertices];role,props=owner(o);off=len(vs);vs.extend(a);tri.extend(tuple(off+i for i in t.vertices)for t in o.data.loop_triangles);own.extend([role]*len(o.data.loop_triangles));names.extend([o.name]*len(o.data.loop_triangles))
  if props.get('selectableType')=='fixture':group[role]+=a;counts[role]+=len(o.data.loop_triangles)
 return BVHTree.FromPolygons(vs,tri,all_triangles=True),own,names,len(tri),group,counts
def hit(tree,e,d,limit=100):
 p,n,i,l=tree[0].ray_cast(e,d.normalized(),limit);return None if p is None else dict(owner=tree[1][i],object=tree[2][i],pointM=vec(p),distanceM=float(l))
def main():
 import argparse
 p=argparse.ArgumentParser()
 for k in ('glb','native','raw','static','targets','base','lightstatic','facilityreceipt','firsthold','l1receipt','l1pixel','l2firsthold','originalprobe','edgestatic','out'):p.add_argument('--'+k,type=P,required=True)
 p.add_argument('--static-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');a.out.mkdir()
 r=dict(terminal='HOLD',scope='Nonrender diagnostics of original ray gate only, all exact expected/actual ray witnesses; no render or light changes',driverSha=H(P(__file__).read_bytes()),source={'glb':GS,'native':NS,'raw':RS,'static':SS,'targets':TS},rendererAdmission=False,videoAdmission=False,nativeAdmission=False,qualityAdmission=False,frames=[])
 rec(a.out/'receipt.json',r)
 try:
  need(bpy.app.version_string=='4.3.2','Blender');read(a.glb,GS);d=json.loads(read(a.native,NS));raw=json.loads(read(a.raw,RS));s=json.loads(read(a.static,SS));targets=json.loads(read(a.targets,TS));read(a.base,BASE);spec=importlib.util.spec_from_file_location('base',a.base);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
  cmp=targets;prior=json.loads(read(P('/tmp/atelier-v2-authority-B-diagnostic-V2-actual/receipt.json'),'4483f1c2bacafb5e3b5ec9389c35dc2b109841261e31211eb8d21f1af477f666'));orig=json.loads(read(P('/tmp/atelier-v2-diagnostic-render-actual/receipt.json'),'e03dc11ec01432257294486113616199615303ace96cf0dcaf8a74c32659948d'));need(cmp['terminal']=='ATELIER_FICTIONAL_FACILITY_RAW_COMPARISON_PASS_ONLY' and cmp['referenceRawSha']==GS and cmp['fixturesOther12Exact'] and cmp['all4OpeningSubtreesExact'] and cmp['registeredCeilingPassiveEmission']==0 and prior['terminal']=='PASS_ATELIER_B_DIAGNOSTIC_STILLS_ONLY_UNKNOWN_BOUNDARIES_VISUAL_REVIEW_REQUIRED' and orig['terminal']=='PASS_ATELIER_DIAGNOSTIC_STILLS_ONLY_AUTHORITY_HOLD_VISUAL_REVIEW_REQUIRED','exact source comparator and previous actuals');r['unknownFacilityGeometryOmitted']=cmp['facilityUnknownsRetained'];need(raw['terminal']=='OFFLINE_ATELIER_FICTIONAL_FACILITY_RAW_ARM_PASS_ONLY'and not raw['roleAudit']['ordinaryAuthorityHold']and s['terminal']=='PASS_RAW_ATELIER_FICTIONAL_FACILITY_FIXED_CAMERA_RAYS_ONLY' and len(d['fixtures'])==13 and len(d['assets'])==8 and len(d['walls'])==6 and len(d['ceilings'])==1,'source exact')
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));bpy.context.view_layer.update();scene=bpy.context.scene;native=list(scene.objects);meshes=[o for o in native if o.type=='MESH'];need(not any(o.type in ('CAMERA','LIGHT')for o in native)and all(not o.hide_render for o in meshes),'source no hidden render or lights')
  fp=base.digest(native);tree=build(meshes);need(tree[3]==s['triangles']==47624 and len(tree[4])==13,'actual triangle/roster exact')
  rows=[]
  for q in raw['fixtureRows']:
   v=tree[4][q['id']];lo=[min(w[j]for w in v)for j in range(3)];hi=[max(w[j]for w in v)for j in range(3)];mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];ev=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]];need(max(abs(x-y)for x,y in zip(lo+hi,ev))<=EPS and tree[5][q['id']]==q['triangleCount'],'all native source fixture raw dimensions/triangles '+q['id']);rows.append(dict(id=q['id'],bounds=[lo,hi],triangles=tree[5][q['id']]))
  roleRows=[]
  for rid,boxes in list(cmp['wallCellsMm'].items())+[('ceiling-atelier-facility-fitout-reference',[cmp['registeredCeilingBoxMm']])]:
   os=[o for o in meshes if owner(o)[0]==rid];vs=[o.matrix_world@v.co for o in os for v in o.data.vertices];need(vs,'physical role actual '+rid);lo=[min(v[k]for v in vs)for k in range(3)];hi=[max(v[k]for v in vs)for k in range(3)];ev=[min(v[0]for v in boxes)/1000-4.2,5.4-max(v[5]for v in boxes)/1000,4.2+min(v[1]for v in boxes)/1000,max(v[3]for v in boxes)/1000-4.2,5.4-min(v[2]for v in boxes)/1000,4.2+max(v[4]for v in boxes)/1000];triangles=sum(len(o.data.loop_triangles)for o in os);need(max(abs(x-y)for x,y in zip(lo+hi,ev))<=EPS and triangles==12*len(boxes),'authored wall/ceiling actual bounds and role triangles '+rid);roleRows.append(dict(id=rid,bounds=[lo,hi],triangles=triangles))
  r['import']={'fingerprint':fp,'triangles':tree[3],'objects':len(native),'meshes':len(meshes),'fixtureRows':rows,'physicalRoles':roleRows};proof=[]
  for j,sh in enumerate(s['shots']):
   e=Vector(sh['cameraWorldM']);t=Vector(sh['aimWorldM']);f=(t-e).normalized();q=f.to_track_quat('-Z','Y');rt=q@Vector((1,0,0));up=q@Vector((0,1,0));scale=18/sh['lens'];n=tree[0].find_nearest(e);need(n[0]is not None and n[3]>=.23 and all(hit(tree,e,f+x*scale*rt+y*scale*9/16*up,.35)is None for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]),'actual camera nearest/near')
   foot=hit(tree,e,Vector((0,0,-1)));old=sh['floorBelow'];need((foot is None and old is None)or(foot and old and abs(foot['distanceM']-old['distanceM'])<=EPS and foot['owner'].startswith('Shell_Floor')),'actual source floor below (corridor absent)')
   grid=[];changed={tuple(z['ndc']):z for z in sh['changedRays']}
   for z in sh['grid']:
    x,y=z['ndc'];g=hit(tree,e,f+x*scale*rt+y*scale*9/16*up);old=z['hit'];need((not g and not old)or(g and old and abs(g['distanceM']-old['distanceM'])<=EPS),'raw to Blender grid distance')
    if old and old.get('props',{}).get('selectableId'):need(g['owner']==old['owner'],'actual typed source role first hit')
    if (x,y) in changed:need(g and g['owner']==changed[(x,y)]['new'],'actual new authored wall/ceiling first-hit role')
    grid.append(dict(ndc=z['ndc'],actual=g))
   proof.append(dict(id=sh['id'],cameraWorldM=vec(e),aimWorldM=vec(t),lens=sh['lens'],quaternion=vec(q),nearestM=float(n[3]),floorBelow=foot,grid=grid,changedRays=sh['changedRays']))
  need(all({k:a[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}=={k:b[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}for a,b in zip(proof,prior['cameraProof'])),'same actual B camera');need(len(s['changes'])==19 and sum(len(sh['changedRays'])for sh in proof)==19,'19 formerly empty rays exactly now authored wall/ceiling');need(all({k:a[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}=={k:b[k]for k in ('id','cameraWorldM','aimWorldM','lens','quaternion')}for a,b in zip(proof,orig['cameraProof'])),'same original actual camera');r['cameraProof']=proof;facility=json.loads(read(a.facilityreceipt,'c58c40992785ddc2d2af7b971744f6bb8288ff870edf9f6d0d45ae0828b683a3'));need(facility['terminal']=='PASS_ATELIER_B_DIAGNOSTIC_STILLS_ONLY_UNKNOWN_BOUNDARIES_VISUAL_REVIEW_REQUIRED' and facility['import']==r['import'] and facility['cameraProof']==r['cameraProof'],'exact prior actual source import and camera evidence')
  ls=json.loads(read(a.lightstatic,'2980cd49cb2117484247b026ae2a4089a7cd843b6d3339a08723e00880064c97'));need(ls['terminal']=='PASS_STATIC_ATELIER_ROOM_DIFFUSE_REFERENCE_GEOMETRY_ONLY' and ls['source']=={'glb':GS,'native':NS,'rawReceipt':RS} and len(ls['lights'])==5 and len(ls['patches'])==6 and ls['totalIllustrativeW']==2043.25,'exact five diffuse room sources')
  l1=json.loads(read(a.l1receipt,'1c4d65eb480dce24020593ae0490332e885db410ad8fa1edaaac2cae24f84742'));l1px=json.loads(read(a.l1pixel,'73ae7992a2f9269ceb733fd68c84b6ce12367c21c86f65dfd7466f556c3ef475'));need(l1['terminal']=='PASS_ATELIER_L1_THREE_ACTUAL_ARMS_AWAIT_PIXEL_GATE_ONLY' and l1['import']==r['import']and l1['cameraProof']==r['cameraProof'] and l1px['terminal']=='HOLD_L1_PIXEL_GATE' and l1px['actualReceiptSha']==H(a.l1receipt.read_bytes()) and l1px['A0A1DecodedExact'] and [p['passed']for p in l1px['patches']]==[True,True,False],'independent L1 HOLD retained');r['priorL1']={'actualReceiptSha':H(a.l1receipt.read_bytes()),'pixelGateSha':H(a.l1pixel.read_bytes()),'terminal':l1px['terminal']}
  first=json.loads(read(a.l2firsthold,'95d96f3743a9424d6e8c15bd8a8c17f7d2ca858ae8e0b9ae2335320b94009af1'));need(first['terminal']=='HOLD'and first['failure']=='actual virtual plane above/below raw witnesses'and not first['frames']and first['import']==r['import']and first['cameraProof']==r['cameraProof'],'exact first L2 HOLD');r['firstL2HoldSha']=H(a.l2firsthold.read_bytes());r['lightStaticSha']=H(a.lightstatic.read_bytes());sh=proof[1];e=Vector(sh['cameraWorldM']);target=Vector(sh['aimWorldM']);f=(target-e).normalized();q=f.to_track_quat('-Z','Y');rt=q@Vector((1,0,0));up=q@Vector((0,1,0));scale=18/sh['lens'];lightProof=[]
  actualAabbs=[]
  for obj in meshes:
   vs=[obj.matrix_world@v.co for v in obj.data.vertices];need(vs,'nonempty source mesh')
   actualAabbs.append((owner(obj)[0],[min(v[k]for v in vs)for k in range(3)],[max(v[k]for v in vs)for k in range(3)]))
  def sameRawHit(actual,expected):
   return actual and expected and actual['owner']==expected['owner'] and abs(actual['distanceM']-expected['distanceM'])<=EPS and (Vector(actual['pointM'])-Vector(expected['pointM'])).length<=EPS
  def dif(actual,expected):
   return dict(actual=actual,expected=expected,ownerExact=bool(actual and expected and actual['owner']==expected['owner']),distanceErrorM=abs(actual['distanceM']-expected['distanceM'])if actual and expected else None,pointErrorM=(Vector(actual['pointM'])-Vector(expected['pointM'])).length if actual and expected else None,sameRawHit=bool(sameRawHit(actual,expected)))
  for L in ls['lights']:
   lx,hx,ly,hy,z=L['virtualBoundsM'];need(all(not(lo[2]<=z<=hi[2] and min(hi[0],hx)>=max(lo[0],lx) and min(hi[1],hy)>=max(lo[1],ly))for _,lo,hi in actualAabbs),'actual no mesh AABB plane intersection '+L['id'])
   rr=[]
   for p0 in L['sourceReceiverSamples']:
    o=Vector(p0['worldPositionM']);a0=hit(tree,o,Vector((0,0,1)));b0=hit(tree,o,Vector((0,0,-1)))
    ok=bool(sameRawHit(a0,p0['above']) and a0['owner']=='ceiling-atelier-facility-fitout-reference' and abs(a0['distanceM']-.15)<=EPS and sameRawHit(b0,p0['below'])and b0['distanceM']>=.49);rr.append(dict(worldPositionM=vec(o),above=dif(a0,p0['above']),below=dif(b0,p0['below']),originalGatePass=ok))
   need(len(rr)==5,'actual center and four corners');lightProof.append(dict(id=L['id'],samples=rr,planeAabbNoIntersection=True))
  for i,a0 in enumerate(ls['lights']):
   x1,x2,y1,y2,z=a0['virtualBoundsM']
   for b0 in ls['lights'][i+1:]:
    X1,X2,Y1,Y2,Z=b0['virtualBoundsM'];need(not(min(x2,X2)>max(x1,X1)and min(y2,Y2)>max(y1,Y1)),'virtual plane distinct')
  patches=[];lm={L['id']:L for L in ls['lights']}
  for patch in ls['patches']:
   L=lm[patch['light']];o=Vector(L['worldLocationM']);rr=[]
   for p0 in patch['rays']:
    x,y=p0['pixelXY'];d=f+((x+.5)/320-1)*scale*rt+(1-(y+.5)/180)*scale*9/16*up;c=hit(tree,e,d)
    cExpected=dict(owner=p0['role'],pointM=p0['worldPointM'],distanceM=p0['cameraDistanceM']);cOK=bool(c and c['owner']==p0['role'] and (Vector(c['pointM'])-Vector(p0['worldPointM'])).length<=EPS and abs(c['distanceM']-p0['cameraDistanceM'])<=EPS)
    w=Vector(c['pointM'])if c else Vector(p0['worldPointM']);b=hit(tree,o,w-o);bExpected=dict(owner=p0['role'],pointM=p0['worldPointM'],distanceM=p0['lightDistanceM']);bOK=bool(c and b and b['owner']==p0['role'] and (Vector(b['pointM'])-w).length<=EPS and abs(b['distanceM']-p0['lightDistanceM'])<=EPS);rr.append(dict(pixelXY=[x,y],camera=dif(c,cExpected),light=dif(b,bExpected),cameraGatePass=cOK,lightGatePass=bOK))
   need(len(rr)==9,'nine actual room patch rays');patches.append(dict(lightId=L['id'],role=patch['role'],pixelCenterXY=patch['pixelCenterXY'],rays=rr))
  r['roomLightProof']={'emitterPlanes':lightProof,'patches':patches};need([p['pixelCenterXY']for p in patches]==[[80,150],[540,205],[350,90],[400,280],[570,320],[120,300]],'fixed six preregistered patches');rec(a.out/'receipt.json',r);need(base.digest(native)==fp,'source imported fingerprint exact')
  failedPlanes=[dict(id=L['id'],index=i,details=p)for L in lightProof for i,p in enumerate(L['samples'])if not p['originalGatePass']]
  failedPatches=[dict(light=P0['lightId'],pixel=p['pixelXY'],details=p)for P0 in patches for p in P0['rays']if not p['cameraGatePass']or not p['lightGatePass']]
  r['diagnosis']={'failedPlanePairs':failedPlanes,'failedPatchRays':failedPatches,'planePairsTotal':25,'patchRaysTotal':54,'originalEpsilonM':EPS,'sourceGeometryUnchanged':base.digest(native)==fp,'renderAttempted':False}
  oldProbe=json.loads(read(a.originalprobe,'fca7fe402e4b7f088aa1e34252547713aec891f0d4c74819397f06b994172b9f'));need(oldProbe['terminal']=='HOLD_L2_ORIGINAL_RAY_GATE_DIAGNOSED_NONRENDER_ONLY' and len(failedPlanes)==1 and not failedPatches and len(oldProbe['diagnosis']['failedPlanePairs'])==1 and not oldProbe['diagnosis']['failedPatchRays'] and failedPlanes==oldProbe['diagnosis']['failedPlanePairs'],'exact original failed corner retained, all other24/54 unchanged')
  rec(a.out/'receipt.json',r)
  edge=json.loads(read(a.edgestatic,'b18f3a5d1e5c65e58ae9747adb700d6632c9923c7f55bb6511c4a8ffaf0c97bc'));need(edge['terminal']=='PASS_RAW_CHECKOUT_ZERO_MEASURE_BOUNDARY_EDGE_PROOF_ONLY'and edge['source']=={'glb':GS,'native':NS,'rawReceipt':RS} and edge['rawNode']['owner']=='fx-atelier-checkout' and edge['rawNode']['node']==64 and len(edge['raw24Triangles'])==24 and edge['symmetricalSideOffsetMm']==1,'exact raw checkout edge witness')
  need(failedPlanes[0]['id']=='sales-east'and failedPlanes[0]['index']==4 and failedPlanes[0]['details']['above']['sameRawHit'] and failedPlanes[0]['details']['below']['actual']['owner']=='Shell_Floor'and failedPlanes[0]['details']['below']['expected']['owner']=='fx-atelier-checkout','exact old boundary mismatch retained')
  matches=[o for o in meshes if owner(o)[0]=='fx-atelier-checkout' and o.name.startswith('White_melamine')];need(len(matches)==1,'unique actual source checkout white melamine mesh');o=matches[0];o.data.calc_loop_triangles();verts=[o.matrix_world@q.co for q in o.data.vertices];actual=[[verts[i]for i in t.vertices]for t in o.data.loop_triangles];rawTriangles=[[Vector(v)for v in t]for t in edge['raw24Triangles']];need(len(actual)==len(rawTriangles)==24,'actual24/raw24 source triangles')
  from itertools import permutations
  def triDistance(a0,b0):return min(max((a0[k]-b0[j]).length for k,j in enumerate(perm))for perm in permutations(range(3)))
  costs=[[triDistance(x,y)for y in actual]for x in rawTriangles];chosen={};result={}
  def allocate(i,seen):
   for j in sorted(range(24),key=lambda j:costs[i][j]):
    if j in seen or costs[i][j]>EPS:continue
    seen.add(j)
    if j not in chosen or allocate(chosen[j],seen):chosen[j]=i;return True
   return False
  need(all(allocate(i,set())for i in range(24)) and len(chosen)==24,'strict bijective raw24/actual24 triangles existing EPS')
  for j,i in chosen.items():result[i]=j
  boundary=actual[result[edge['boundaryTriangleIndex']]];rawBoundary=edge['boundaryTriangle'];ey=max(q[1]for q in boundary);rawEy=edge['rawTopEdgeY'];origin=Vector(edge['boundaryWorldPointM'])
  need(abs(ey-rawEy)<=EPS and abs(ey-origin.y)<=EPS and max(abs(v.z-rawBoundary[0][2])for v in boundary)<=EPS,'actual source top geometric edge at exact native y, no move')
  two=[]
  for s0 in edge['samples']:
   o0=Vector(s0['worldPositionM']);a0=hit(tree,o0,Vector((0,0,1)));b0=hit(tree,o0,Vector((0,0,-1)));offset=s0['nativeOffsetYmm'];rec0=dict(offsetMm=offset,above=dif(a0,s0['above']),below=dif(b0,s0['below']))
   need(sameRawHit(a0,s0['above']),'all three exact up rays')
   if offset!=0:need(sameRawHit(b0,s0['below']),'both fixed ±1mm sides exact raw/Blender role, point and distance')
   else:need(b0==failedPlanes[0]['details']['below']['actual'] and not sameRawHit(b0,s0['below']),'original central ambiguity remains literal HOLD evidence')
   two.append(rec0)
  r['pairedEdge']={'originalCentralRayStillHold':True,'originalProbeSha':H(a.originalprobe.read_bytes()),'edgeStaticSha':H(a.edgestatic.read_bytes()),'scope':'Separate zero-measure boundary witness; exact emitter remains. Original 1.10m central first-hit mismatch explicitly retained. All24 source mesh triangles bijective; two fixed ±1mm side rays exact.', 'actualMesh':o.name,'triangleBijection':[{ 'rawIndex':i,'actualIndex':result[i],'distanceM':costs[i][result[i]] }for i in range(24)],'maxTriangleVertexErrorM':max(costs[i][result[i]]for i in range(24)),'actualBoundaryTriangleM':[vec(v)for v in boundary],'actualBoundaryY':ey,'rawBoundaryY':rawEy,'samples':two}
  r['terminal']='PASS_L2_PAIRED_EDGE_NONRENDER_REFERENCE_ONLY';rec(a.out/'receipt.json',r)
 except Exception as e:r['failure']=str(e)
 rec(a.out/'receipt.json',r);return 0 if r['terminal'].startswith('PASS')else 2
if __name__=='__main__':raise SystemExit(main())
