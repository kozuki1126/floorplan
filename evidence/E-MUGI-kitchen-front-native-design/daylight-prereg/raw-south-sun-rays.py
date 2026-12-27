"""Exact passive KPA2 raw geometry, synthetic south 35deg direction. Not optical or actual sun/site validation."""
import pathlib,importlib.util,hashlib,numpy as np,math,json
root=pathlib.Path('/tmp/E-MUGI-kitchen-front-native-design/prereg-v3');q=root/'verify-reference.py';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(q)=='c2a83d5f14decee0e747b5c593b895790e9b2583955766bd70db67176848907e';spec=importlib.util.spec_from_file_location('v',q);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
p=pathlib.Path('/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb');pr=pathlib.Path('/tmp/E-MUGI-kitchen-front-native-design/cafe-E-KPA2-MUGI-native-front-design.floorplan.json');assert H(p)=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1' and H(pr)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc';source=json.loads(pr.read_bytes());wall=source['walls'][0];assert wall['id']=='wall-fictional-cafe-morning-light-front' and wall['name']=='南側・仮定ファサード壁'and wall['start']=={'x':0,'y':11.5}and wall['end']=={'x':9,'y':11.5};assert source['project']['facade']['glassType']=='clear-low-e'
assert 'siteContext' not in source and 'tenantContext' not in source
j,b=v.read(p);tri=[];mids=[];nodes=[];parents={}
for i,n,m,pa in v.walk(j,v.scene_roots(j)):
 for child in n.get('children',[]):parents[child]=i
 if 'mesh'not in n:continue
 for pp in j['meshes'][n['mesh']]['primitives']:
  if pp.get('mode',4)!=4:continue
  q=v.trans(v.accessor(j,b,pp['attributes']['POSITION']).astype(float),m);ii=v.accessor(j,b,pp['indices']).ravel()if 'indices'in pp else np.arange(len(q));t=q[ii].reshape(-1,3,3);tri.append(t);nodes.extend([i]*len(t));mids.extend([pp['material']]*len(t))
T=np.concatenate(tri);e1=T[:,1]-T[:,0];e2=T[:,2]-T[:,0];direction=np.array([0.,-math.sin(math.radians(35)),-math.cos(math.radians(35))]);result={}
for label,x,fl in [('L1',1.2,1.475),('L2',2.,1.475),('L3',2.8,1.475),('E1',5.05,1.05),('R1',6.8,1.475),('R2',7.4,1.475),('R3',8.,1.475)]:
 o=np.array([x-4.5,fl,5.75])-direction*.6;h=np.cross(direction,e2);det=np.einsum('ij,ij->i',e1,h);g=np.abs(det)>1e-12;iv=np.zeros_like(det);iv[g]=1/det[g];s=o-T[:,0];u=iv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);vv=iv*np.einsum('j,ij->i',direction,q);tt=iv*np.einsum('ij,ij->i',e2,q);hits=np.flatnonzero(g&(u>=-1e-8)&(vv>=-1e-8)&(u+vv<=1+1e-8)&(tt>=0)&(tt<=4));chain=[];seen=set()
 for k in hits[np.argsort(tt[hits])]:
  idx=nodes[k];n=j['nodes'][idx];m=j['materials'][mids[k]];key=(idx,round(float(tt[k]),5));
  if key in seen:continue
  seen.add(key);parent=idx;sid=None
  while parent is not None:
   sid=j['nodes'][parent].get('extras',{}).get('selectableId');
   if sid:break
   parent=parents.get(parent)
  chain.append({'distanceM':round(float(tt[k]),6),'node':idx,'name':n.get('name',''),'sourceId':sid,'material':mids[k],'materialName':m.get('name'),'transmissionFactor':m.get('extensions',{}).get('KHR_materials_transmission',{}).get('transmissionFactor',0),'alphaMode':m.get('alphaMode','OPAQUE')})
 assert chain
 if label=='E1':assert chain[0]['sourceId']=='opening-fictional-cafe-morning-light-entry' and chain[0]['transmissionFactor']==0 and chain[0]['alphaMode']=='OPAQUE' and chain[0]['name']=='Opening_DoorSlidingLeaf_0'
 else:
  side='left'if label[0]=='L'else'right';assert chain[0]['sourceId']==chain[1]['sourceId']=='opening-fictional-cafe-morning-light-'+side and chain[0]['material']==chain[1]['material']==(168 if side=='left'else 170) and chain[0]['transmissionFactor']==chain[1]['transmissionFactor']==.9047999999999999
  first_opaque=next(x for x in chain if x['alphaMode']=='OPAQUE');assert first_opaque['name']==('Material_batch_Dark_polypropylene_shell'if label=='L3'else'Shell_Floor')
 result[label]={'planFrontIntersectionMm':[round(x*1000),11500,round(fl*1000)],'rayOriginGLTF':o.tolist(),'chain':chain}
print(json.dumps({'terminal':'KPA2_PROPOSED_SOUTH35_NATIVE_GLAZING_RAY_GEOMETRY_PASS_ONLY','sourceProjectSHA':H(pr),'sourceGLBSHA':H(p),'triangles':len(T),'directionGLTF':direction.tolist(),'namedSouthFacade':wall['name'],'glazingRayCount':6,'firstOpaqueFloorAfterGlass':5,'firstOpaqueSeatAfterGlass':1,'opaqueClosedDoorRay':1,'rows':result,'scope':'Seven fixed 4m raw geometric rays intersect actual material-assigned surface triangles; no refraction, attenuation, photometry, legal orientation/site or physical daylight claim.'},indent=2,ensure_ascii=False))
