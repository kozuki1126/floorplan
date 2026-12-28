#!/usr/bin/env python3
"""Reusable source-bound fictional industry still diagnostic (Blender4.3.2 CPU1). No placement/material changes, no video."""
import argparse,collections,hashlib,importlib.util,json,math,os,struct,sys,time
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from io_scene_gltf2.blender.imp.node import BlenderNode
P=Path;H=lambda b:hashlib.sha256(b).hexdigest();EPS=2e-5
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'source pin '+str(p));return b
def pack(v):return json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def save(p,v):
 t=p.with_suffix('.tmp');need(not t.exists(),'fresh temporary');t.write_bytes(json.dumps(v,indent=2,ensure_ascii=False,allow_nan=False).encode()+b'\n');os.replace(t,p)
def vec(v):return list(map(float,v))
def bounds(v):return [v.min(axis=0).tolist(),v.max(axis=0).tolist()]
def quat(q):
 x,y,z,w=q;need(abs(x*x+y*y+z*z+w*w-1)<1e-5,'unit GLTF quaternion');return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def localmat(node):
 if 'matrix'in node:return np.array(node['matrix'],float).reshape(4,4,order='F')
 m=np.eye(4);m[:3,:3]=quat(node.get('rotation',[0,0,0,1]))@np.diag(node.get('scale',[1,1,1]));m[:3,3]=node.get('translation',[0,0,0]);return m
def owner_props(p,fallback):
 return str(p.get('selectableId')or p.get('facadeElementId')or p.get('sourceOpeningId')or p.get('facadeRole')or fallback)
def actual_owner(o):
 props={};n=o
 while n is not None:
  for k in ('selectableType','selectableId','facadeElementId','facadeRole','sourceOpeningId'):
   if k in n and k not in props:props[k]=str(n[k])
  n=n.parent
 return owner_props(props,o.name),props
def glb_raw(b):
 magic,ver,size=struct.unpack_from('<III',b,0);need(magic==0x46546c67 and ver==2 and size==len(b),'GLB header')
 n,t=struct.unpack_from('<II',b,12);need(t==0x4e4f534a,'GLB JSON');j=json.loads(b[20:20+n]);bn,bt=struct.unpack_from('<II',b,20+n);need(bt==0x004e4942 and 28+n+bn==len(b),'GLB binary');raw=b[28+n:]
 def acc(i):
  a=j['accessors'][i];need('sparse'not in a and a.get('bufferView')is not None,'no unsupported accessor');v=j['bufferViews'][a['bufferView']];need(v.get('buffer',0)==0,'one binary')
  dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);dim={'VEC3':3,'SCALAR':1}[a['type']];stride=v.get('byteStride',dt.itemsize*dim);off=v.get('byteOffset',0)+a.get('byteOffset',0)
  need(off+(a['count']-1)*stride+dim*dt.itemsize<=len(raw),'accessor range');return np.ndarray((a['count'],dim),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize)).copy()
 rows={};triangles=[];labels=[];allpts=[]
 def visit(i,parent,anc):
  need(i not in rows,'unique active source node');nd=j['nodes'][i];need('EXT_mesh_gpu_instancing'not in nd.get('extensions',{}),'no unsupported instancing')
  world=parent@localmat(nd);props={**anc,**nd.get('extras',{})};own=owner_props(props,nd.get('name',str(i)));rows[i]=None
  if 'mesh'in nd:
   pts=[];nt=0;nl=0
   for p in j['meshes'][nd['mesh']]['primitives']:
    need('targets'not in p and 'POSITION'in p['attributes'],'static raw primitive');v=acc(p['attributes']['POSITION']).astype(np.float64);v=v@world[:3,:3].T+world[:3,3];v=v[:,[0,2,1]]*np.array([1,-1,1]);pts.append(v);allpts.append(v)
    ids=acc(p['indices']).reshape(-1).astype(int)if 'indices'in p else np.arange(len(v));need(len(ids)>0 and ids.min()>=0 and ids.max()<len(v),'primitive indices')
    mode=p.get('mode',4)
    if mode==4:
     need(len(ids)%3==0,'triangle mode');tri=v[ids.reshape(-1,3)];triangles.append(tri);labels.extend([own]*len(tri));nt+=len(tri)
    elif mode==1:need(len(ids)%2==0,'line mode');nl+=len(ids)//2
    else:raise ValueError('unsupported non-triangle/line primitive mode')
   vv=np.concatenate(pts);rows[i]={'node':i,'name':nd.get('name'),'owner':own,'props':props,'triangles':nt,'lineSegments':nl,'boundsM':bounds(vv)}
  for ch in nd.get('children',[]):visit(ch,world,props)
 for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,np.eye(4),{})
 return j,{i:v for i,v in rows.items()if v is not None},np.concatenate(triangles),np.array(labels,dtype=object),np.concatenate(allpts)
def raw_ray(tris,labels,e,d,maxdist=100.):
 e=np.asarray(e,float);d=np.asarray(d,float);d=d/np.linalg.norm(d);a=tris[:,0];e1=tris[:,1]-a;e2=tris[:,2]-a;h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h);ok=np.abs(det)>1e-12;t=e-a;u=np.divide(np.einsum('ij,ij->i',t,h),det,out=np.zeros_like(det),where=ok);q=np.cross(t,e1);v=np.divide(q@d,det,out=np.zeros_like(det),where=ok);z=np.divide(np.einsum('ij,ij->i',e2,q),det,out=np.zeros_like(det),where=ok)
 hit=ok&(u>=-1e-9)&(v>=-1e-9)&(u+v<=1+1e-9)&(z>1e-8)&(z<=maxdist)
 if not hit.any():return None
 zmin=float(z[hit].min());owners=sorted(set(labels[hit&(abs(z-zmin)<=EPS)].tolist()))
 return {'distanceM':zmin,'pointM':(e+d*zmin).tolist(),'coNearestSourceOwners':owners,'uniqueSourceOwner':owners[0]if len(owners)==1 else None}
def actual_tree(meshes,ownerByPtr):
 vs=[];tt=[];owners=[];names=[];fixtures=collections.defaultdict(list);counts=collections.Counter()
 for o in meshes:
  o.data.calc_loop_triangles();v=[o.matrix_world@x.co for x in o.data.vertices];actualOwn,props=actual_owner(o);own=ownerByPtr[o.as_pointer()];off=len(vs);vs+=v;tt.extend(tuple(off+i for i in t.vertices)for t in o.data.loop_triangles);owners.extend([own]*len(o.data.loop_triangles));names.extend([o.name]*len(o.data.loop_triangles))
  if props.get('selectableType')=='fixture':fixtures[own]+=v;counts[own]+=len(o.data.loop_triangles)
 return BVHTree.FromPolygons(vs,tt,all_triangles=True),owners,names,len(tt),fixtures,counts
def actual_ray(t,e,d,l=100.):
 p,n,i,z=t[0].ray_cast(e,d.normalized(),l);return None if p is None else {'owner':t[1][i],'object':t[2][i],'pointM':vec(p),'distanceM':float(z)}
def same_ray(raw,actual):
 return raw is None and actual is None or bool(raw and actual and actual['owner']in raw['coNearestSourceOwners']and abs(raw['distanceM']-actual['distanceM'])<=EPS and np.linalg.norm(np.array(raw['pointM'])-np.array(actual['pointM']))<=EPS)

CTX='2f5efa36768cd13ec8bf2c10309d110aaa6e92e280827aa4f0b398c30ae2ad0a'
HIST='f750f1d9518582944a8462163772b8905b9be56fa0270a6abd2911bfad3d8904'
def c_linear(v):return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def c_overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i]) for i in range(3)]
def c_build(s,desc,source_rows):
 col=bpy.data.collections.new("HIBIKI_FICTIONAL_SITE_ONLY");s.collection.children.link(col)
 objs=[];proof=[];boxes=[]
 for row in desc['roles']:
  role=row['id'];name='HIBIKI_SITE_'+role;need(bpy.data.objects.get(name)is None and bpy.data.materials.get(name)is None,'context role collision')
  vs=[];fs=[];parts=[];num=4 if row['shape']=='plane'else 8
  for mm in row['boundsMm']:
   x,y,z=map(lambda v:v/1000,mm[0]);X,Y,Z=map(lambda v:v/1000,mm[1]);i=len(vs)
   if num==4:need(z==Z and x<X and y<Y,'plane');vs.extend([(x,y,z),(X,y,z),(X,Y,z),(x,Y,z)]);fs.append(tuple(i+j for j in (0,1,2,3)))
   else:
    need(x<X and y<Y and z<Z,'positive site box');vs.extend([(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]);fs.extend(tuple(i+j for j in f)for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
  m=bpy.data.meshes.new(name+'__mesh');m.from_pydata(vs,[],fs);m.update();m.calc_loop_triangles();o=bpy.data.objects.new(name,m);col.objects.link(o);o['presentationContextOnly']=True;o['sourceRole']=role
  mat=bpy.data.materials.new(name);mat.use_nodes=True;p=mat.node_tree.nodes.get('Principled BSDF');c=row['color'];rgb=tuple(c_linear(int(c[i:i+2],16)/255)for i in (1,3,5));p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=row['roughness'];p.inputs['Metallic'].default_value=0.;mat.diffuse_color=(*rgb,1);m.materials.append(mat)
  for j,want in enumerate(row['boundsMm']):
   b=bounds(np.array([vec(m.vertices[k].co)for k in range(j*num,(j+1)*num)]))
   need(max(abs(a*1000-c)for a,c in zip(sum(b,[]),sum(want,[])))<.01,'exact site bounds .01mm');parts.append(b)
   if num==8:boxes.append((role,b))
  need(len(m.loop_triangles)==(2 if num==4 else 12)*len(parts),'exact site topology')
  if num==4:need(all(t.normal.z>.9999 for t in m.loop_triangles),'ground upward winding')
  else:
   for j,t in enumerate(parts):
    c=Vector([(a+b)/2 for a,b in zip(t[0],t[1])])
    for poly in list(m.polygons)[j*6:(j+1)*6]:need(poly.normal.dot(poly.center-c)>0,'box outward face')
  need(max(abs(a-b)for a,b in zip(p.inputs['Base Color'].default_value,(*rgb,1)))<1e-6 and abs(p.inputs['Roughness'].default_value-row['roughness'])<1e-6 and p.inputs['Metallic'].default_value==0.,'actual site material')
  objs.append(o);proof.append({'role':role,'partsWorldM':parts,'triangles':len(m.loop_triangles),'explicitLinearColor':vec(p.inputs['Base Color'].default_value),'roughness':float(p.inputs['Roughness'].default_value)})
 bpy.context.view_layer.update()
 need(len(objs)==6 and len(boxes)==6 and sum(x['triangles']for x in proof)==74,'site budget')
 contacts=[]
 for q in source_rows:
  for role,b in boxes:
   ov=c_overlap(q['actualBoundsM'],b)
   if min(ov)>0:
    need(q['owner']=='Shell_Floor'and ((role=='site-apron'and ov[2]<.00001)or(role in ('sidewalk','entrance-approach')and ov[1]<.00001)),'forbidden source site physical overlap');contacts.append((q['node'],role,ov))
 for i,(role,a) in enumerate(boxes):
  for role2,b in boxes[i+1:]:need(min(c_overlap(a,b))<=0,'site solid overlap')
 return objs,{'actualRoles':proof,'sourceBoxPairs':len(source_rows)*len(boxes),'numericDeclaredFloorSeamContacts':contacts}
def c_visibility(src,site,sh):
 e=Vector(sh['eyeWorldM']);q=sh['quaternionWXYZ'];from mathutils import Quaternion
 q=Quaternion(q);f=q@Vector((0,0,-1));right=q@Vector((1,0,0));up=q@Vector((0,1,0));scale=18/sh['lensMm']
 counts=collections.Counter();rolecounts=collections.Counter();sourcecount=0
 for j in range(54):
  for i in range(96):
   x=2*(i+.5)/96-1;y=2*(j+.5)/54-1;di=f+x*scale*right+y*scale*9/16*up;a=actual_ray(src,e,di);b=actual_ray(site,e,di)
   if b and (a is None or b['distanceM']<a['distanceM']):
    rolecounts[b['owner']]+=1
    if a is None:counts['newContextOnBackground']+=1
    else:
     need(a['owner']=='Shell_Floor'and a['pointM'][2]<0,'forbidden source primary occlusion');counts['declaredSubFloorOnly']+=1
   elif a:counts['sourcePrimaryRetained']+=1
   else:counts['worldBackground']+=1
 need(sum(counts.values())==5184 and counts['newContextOnBackground']>=300,'visible context grid coverage')
 targetRows=[]
 for role,xyz in [('sidewalk',[0,-9500,-20]),('entrance-approach',[5150,-9500,-20]),('road',[0,-15000,-100])]:
  p=Vector([v/1000 for v in xyz]);di=p-e;dep=di.dot(f);xx=di.dot(right)/(dep*scale);yy=di.dot(up)/(dep*scale*9/16)
  need(dep>.05 and abs(xx)<.95 and abs(yy)<.95,'context marker in frame');a=actual_ray(src,e,di);b=actual_ray(site,e,di)
  need(b and b['owner']==role and (a is None or a['distanceM']>b['distanceM']) and (Vector(b['pointM'])-p).length<.00002,'context fixed marker exact')
  targetRows.append({'role':role,'worldMm':xyz,'ndc':[float(xx),float(yy)],'actual':b})
 for tw in sh['targetWitness']:
  p=Vector(tw['pointM']);a=actual_ray(src,e,p-e);b=actual_ray(site,e,p-e)
  need(a and a['owner']==tw['owner'] and (b is None or b['distanceM']>a['distanceM']),'source aperture target preserved')
 return {'fixedGrid96x54':dict(counts),'visibleContextRoleCount':dict(rolecounts),'contextMarkerWitness':targetRows,'sourceTargetCountPreserved':len(sh['targetWitness'])}
def c_remove(objs):
 mats=[o.data.materials[0]for o in objs];meshes=[o.data for o in objs];col=bpy.data.collections['HIBIKI_FICTIONAL_SITE_ONLY']
 for o in objs:bpy.data.objects.remove(o,do_unlink=True)
 for m in meshes:need(m.users==0,'site mesh ownership');bpy.data.meshes.remove(m)
 for m in mats:need(m.users==0,'site material ownership');bpy.data.materials.remove(m)
 bpy.data.collections.remove(col);bpy.context.view_layer.update()

def main():
 ap=argparse.ArgumentParser()
 for k in ('native','canonical','glb','raw-receipt','plan','out'):ap.add_argument('--'+k,type=P,required=True)
 for k in ('independent-raw-receipt','camera-receipt','import-glb','import-receipt'):ap.add_argument('--'+k,type=P)
 ap.add_argument('--context',type=P,required=True);ap.add_argument('--previous-render-receipt',type=P,required=True);ap.add_argument('--expected-plan-sha',required=True);ap.add_argument('--static-only',action='store_true');a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(a.out.parent==P('/tmp')and a.out.resolve()==a.out and not a.out.exists(),'fresh output')
 plan=json.loads(exact(a.plan,a.expected_plan_sha));need(plan['schema']=='industry-source-bound-still-plan-v1'and plan['sourceAuthority']=='fictional-native-reference-only','explicit source scope')
 desc=json.loads(exact(a.context,CTX));previous=json.loads(exact(a.previous_render_receipt,HIST));need(desc['schema']=='hibiki-fictional-exterior-site-context-v1' and desc['source']['planSha256']==a.expected_plan_sha and previous['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING','exact fictional site and historical source evidence');a.out.mkdir();rp=a.out/'receipt.json';r={'terminal':'HOLD_INDUSTRY_STILL','scope':'actual fictional site-only context A0/B/A1; source geometry, OFF fixture material and lighting unchanged; no photometry, civil, native mutation, package/video/AAA admission','planSHA':a.expected_plan_sha,'driverSHA':H(P(__file__).read_bytes()),'nativeAdmission':False,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'frames':[]};save(rp,r)
 try:
  need(bpy.app.version_string=='4.3.2'and H(P(bpy.app.binary_path).read_bytes())==BINARY,'exact Blender build')
  src=plan['source'];doc=json.loads(exact(a.native,src['nativeSha256']));exact(a.canonical,src['canonicalSha256']);glb=exact(a.glb,src['glbSha256']);raw=json.loads(exact(a.raw_receipt,src['rawReceiptSha256']))
  need(raw['terminal']==src['expectedRawTerminal']and raw['nativeSha']==src['nativeSha256']and raw['canonicalSha']==src['canonicalSha256']and raw['output']['fileSha']==src['glbSha256'],'actual raw receipt lineage')
  if 'sourceInventory'in src:need(raw['sourceInventory']==src['sourceInventory'],'frozen worker source inventory')
  else:need('sourcePins'in src and raw['sourcePins']==src['sourcePins'],'frozen worker source pins exact')
  if 'independentRaw'in src:
   ar=json.loads(exact(a.independent_raw_receipt,src['independentRaw']['sha256']));need(ar['terminal']==src['independentRaw']['terminal']and ar['sourceRawSha']==src['glbSha256']and ar['sourceNativeSha']==src['nativeSha256']and ar[src['independentRaw'].get('canonicalField','cadCanonicalSha')]==src['canonicalSha256']and ar['physicalTriangles']==plan['expectedRawTriangleCount'],'independent actual raw audit')
  if 'cameraProof'in src:
   cr=json.loads(exact(a.camera_receipt,src['cameraProof']['sha256']));need(cr['terminal']==src['cameraProof']['terminal']and cr['sourceRawSha']==src['glbSha256']and cr['sourceIndependentReceiptSha']==src['independentRaw']['sha256'],'independent actual source camera proof')
   sh=plan['shots'][0];need([sh['eyePlanMmFL'],sh['aimPlanMmFL'],sh['lensMm']]==[cr['eyePlanMmFL'],cr['targetPlanMmFL'],cr['lensMm']],'exact first camera plan')
   if src['cameraProof'].get('allShotsExact'):
    need(len(plan['shots'])==len(cr['shots']),'all source camera shots exact')
    for sh,w in zip(plan['shots'],cr['shots']):need([sh['id'],sh['eyePlanMmFL'],sh['aimPlanMmFL'],sh['lensMm']]==[w['id'],w['eyePlanMmFL'],w['aimPlanMmFL'],w['lensMm']]and sh['targets']==[{'ownerId':z['ownerId'],'pointPlanMmFL':z['pointPlanMmFL']}for z in w['targets']],'all fixed source shot/targets exact')
  importPath=a.glb
  if 'privateImport'in src:
   pv=src['privateImport'];need(a.import_glb is not None and a.import_receipt is not None,'explicit private original source correction proof')
   exact(a.import_glb,pv['derivativeSha256']);ir=json.loads(exact(a.import_receipt,pv['auditReceiptSha256']));need(ir['terminal']==pv['terminal']and ir[pv['rawField']]==src['glbSha256']and ir[pv['derivativeField']]==pv['derivativeSha256']and ir[pv['triangleCountField']]==plan['expectedRawTriangleCount']and ir[pv['restoredCountField']]==pv['expectedRestoredCount'],'private derivative actual independent directed audit')
   importPath=a.import_glb;r['privateImportEvidence']=pv
  else:need(a.import_glb is None and a.import_receipt is None,'no unadmitted alternate import')
  project=doc['project'];need(project['id']==plan['projectId'],'native project ID')
  levels={l['id']:l for l in doc['levels']};ids={z['id']for z in doc['fixtures']};need(ids=={z['id']for z in raw['fixtureRows']}and len(ids)==plan['fixtureCount'],'exact native/raw fixture roster')
  root=P('/tmp/W5-camera-static-lineage/static-bvh-probe.py');exact(root,BASE);spec=importlib.util.spec_from_file_location('base',root);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
  j,nodes,tris,labels,rawPoints=glb_raw(glb);need(len(tris)==plan['expectedRawTriangleCount'],'raw expanded triangle count source exact')
  bpy.ops.wm.read_factory_settings(use_empty=True);orig=BlenderNode.create_object;mapping={}
  def capture(gl,i):
   ob=orig(gl,i)
   if isinstance(i,int):need(i not in mapping,'unique imported node');mapping[i]=ob
   return ob
  BlenderNode.create_object=staticmethod(capture)
  try:bpy.ops.import_scene.gltf(filepath=str(importPath))
  finally:BlenderNode.create_object=staticmethod(orig)
  bpy.context.view_layer.update();s=bpy.context.scene;native=list(s.objects);meshes=[o for o in native if o.type=='MESH'];need(not any(o.type in ('LIGHT','CAMERA')for o in native)and all(not o.hide_render for o in meshes),'no hidden native or unauthorized light/camera')
  nodeProof=[];ownerByPtr={}
  for i,q in nodes.items():
   o=mapping.get(i);need(o is not None and o.type=='MESH','geometry source node import '+str(i));o.data.calc_loop_triangles();vv=np.array([vec(o.matrix_world@v.co)for v in o.data.vertices]);bb=bounds(vv)
   need(len(o.data.loop_triangles)==q['triangles'] and max(abs(x-y)for x,y in zip(sum(bb,[]),sum(q['boundsM'],[])))<=EPS,'source node triangle/bounds exact '+str(i))
   own,props=actual_owner(o);semanticKeys=('selectableId','facadeElementId','sourceOpeningId','facadeRole');hasSemantic=any(k in q['props'] for k in semanticKeys)
   if hasSemantic:need(own==q['owner'],'source node semantic owner '+str(i))
   else:need(not any(k in props for k in semanticKeys),'source node fallback only '+str(i))
   ownerByPtr[o.as_pointer()]=q['owner']
   nodeProof.append({'node':i,'owner':q['owner'],'actualImportedOwnerReadback':own,'ownerByExactNodeImportMapping':True,'triangles':q['triangles'],'rawLineSegments':q['lineSegments'],'actualBoundsM':bb})
  need({mapping[i].as_pointer()for i in nodes}=={o.as_pointer()for o in meshes},'actual geometry node roster')
  tree=actual_tree(meshes,ownerByPtr);need(tree[3]==len(tris)and set(tree[4])==ids,'actual full imported triangles/fixture roster')
  fixture=[]
  for q in raw['fixtureRows']:
   v=np.asarray([vec(x)for x in tree[4][q['id']]]);bb=bounds(v);mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];expected=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]]
   need(max(abs(x-y)for x,y in zip(sum(bb,[]),expected))<=EPS and tree[5][q['id']]==q['triangleCount'],'actual fixture geometry '+q['id'])
   fixture.append({'id':q['id'],'actualTriangleCount':tree[5][q['id']],'actualBoundsM':bb,'sourceAssetSha':q.get('sha')})
  fp=base.digest(native);need(fp==previous['import']['sourceFingerprint'],'historical exact source geometry fingerprint');r['import']={'sourceFingerprint':fp,'rawTriangles':len(tris),'actualTriangles':tree[3],'rawLineSegments':sum(q['lineSegments']for q in nodes.values()),'lineRenderSemanticsNotCertified':True,'nodeCount':len(nodes),'nodes':nodeProof,'fixtures':fixture,'scope':'raw/actual source node triangle counts, bounds, owners; not full directed tuple/material physical equivalence'};save(rp,r)
  def world(point,level):
   x,y,z=map(float,point);return Vector((x/1000-project['frontage']/2,project['depth']/2-y/1000,levels[level]['elevation']+z/1000))
  def rayproof(e,d,l=100.):
   aa=raw_ray(tris,labels,vec(e),vec(d),l);bb=actual_ray(tree,e,d,l);need(same_ray(aa,bb),'raw/actual camera ray agreement');return {'raw':aa,'actual':bb}
  shots=[];need(1<=len(plan['shots'])<=3,'bounded still shots')
  for sh in plan['shots']:
   e=world(sh['eyePlanMmFL'],sh['levelId']);t=world(sh['aimPlanMmFL'],sh['levelId']);lens=float(sh['lensMm']);need(lens in (24,26,28,35,40,50),'predeclared lens')
   f=(t-e).normalized();q=f.to_track_quat('-Z','Y');right=q@Vector((1,0,0));u=q@Vector((0,1,0));scale=18/lens
   nearest=tree[0].find_nearest(e);need(nearest[0]is not None and nearest[3]>=.23,'camera nearest geometry')
   near=[rayproof(e,f+x*scale*right+y*scale*9/16*u,.35)for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]];need(all(v['raw']is None and v['actual']is None for v in near),'camera near5 clear')
   grid=[]
   for x,y in [(x,y)for y in [-.66,0,.66]for x in [-.8,-.4,0,.4,.8]]:
    z=rayproof(e,f+x*scale*right+y*scale*9/16*u);grid.append({'ndc':[x,y],**z,'coNearestSourceAmbiguity':bool(z['raw']and len(z['raw']['coNearestSourceOwners'])>1)})
   targets=[]
   for tar in sh['targets']:
    pt=world(tar['pointPlanMmFL'],sh['levelId']);delta=pt-e;dep=delta.dot(f);need(dep>.05 and abs(delta.dot(right)/(dep*scale))<=.95 and abs(delta.dot(u)/(dep*scale*9/16))<=.95,'source target in framed margin')
    z=rayproof(e,delta,delta.length+.03);need(z['raw']and z['raw']['uniqueSourceOwner']==tar['ownerId']and z['actual']['owner']==tar['ownerId'],'explicit unique target first hit '+tar['ownerId']);targets.append({'owner':tar['ownerId'],'pointM':vec(pt),**z})
   need(len(targets)>=1,'each shot explicit visible source target')
   shots.append({'id':sh['id'],'label':sh['label'],'eyeWorldM':vec(e),'aimWorldM':vec(t),'lensMm':lens,'quaternionWXYZ':vec(q),'nearestM':float(nearest[3]),'near5':near,'grid':grid,'targetWitness':targets,'sourceCameraContext':sh['sourceCameraContext']})
  r['cameraProof']=shots;save(rp,r);need(base.digest(native)==fp,'source immutable before rendering');sh=next(q for q in shots if q['id']==desc['camera']['id']);need(sh['lensMm']==40 and len(sh['targetWitness'])==3,'exact storefront context camera');r['siteDescriptorSHA']=CTX;r['priorRenderReceiptSHA']=HIST
  prospective,siteProof=c_build(s,desc,nodeProof)
  prospectiveTree=actual_tree(prospective,{o.as_pointer():o['sourceRole']for o in prospective});need(prospectiveTree[3]==74,'site BVH')
  preSite={**siteProof,**c_visibility(tree,prospectiveTree,sh)};r['preRenderSiteProof']=preSite
  c_remove(prospective);need(base.digest(native)==fp and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'static site rollback exact')
  save(rp,r)
  if a.static_only:r['terminal']='HIBIKI_FICTIONAL_SITE_STATIC_GEOMETRY_PASS_ONLY';save(rp,r);return 0
  rule=plan['lighting'];need(rule['scope']=='illustrative-neutral-CG-only-not-photometry'and len(rule['areaLights'])<=8,'explicit bounded illustrative lighting')
  s.world=bpy.data.worlds.new('Illustrative neutral world, no physical light claim');s.world.use_nodes=True;bg=s.world.node_tree.nodes['Background'];bg.inputs[0].default_value=tuple(rule['worldColor'])+(1,);bg.inputs[1].default_value=float(rule['worldStrength'])
  rig=[]
  for x in rule['areaLights']:
   loc=Vector(x['locationWorldM']);tar=Vector(x['targetWorldM']);near=tree[0].find_nearest(loc);need(near[0]is not None and near[3]>=.015,'illustrative light not inside known surface')
   ld=bpy.data.lights.new(x['id'],'AREA');ld.shape=x['shape'];ld.energy=float(x['illustrativeEnergyW']);ld.color=tuple(x['colorRGB']);ld.size=float(x['sizeM'])
   if x['shape']=='RECTANGLE':ld.size_y=float(x['sizeYM'])
   ob=bpy.data.objects.new(ld.name,ld);s.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(tar-loc).to_track_quat('-Z','Y').to_euler();rig.append(ob)
  camd=bpy.data.cameras.new('Explicit source frame');cam=bpy.data.objects.new(camd.name,camd);s.collection.objects.link(cam);s.camera=cam;camd.type='PERSP';camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.sensor_height=20.25;camd.clip_start=.05
  w,h=plan['profile']['resolution'];spp=plan['profile']['samples'];need([w,h]in ([640,360],[960,540],[1280,720])and spp in (16,32,64,128),'bounded actual profile');s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=spp;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=4;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.pixel_aspect_x=1;s.render.pixel_aspect_y=1;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.use_compositing=False;s.render.use_sequencer=False;s.render.use_motion_blur=False;s.render.use_persistent_data=False;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
  r['lighting']=rule;r['profile']=plan['profile'];r['sourceGeometryUnchanged']=True;save(rp,r)
  def rig_signature():
   return [(o.name,vec(o.location),vec(o.rotation_euler),o.data.energy,o.data.shape,o.data.size,vec(o.data.color))for o in rig]
  frozenRig=rig_signature()
  cam.location=sh['eyeWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternionWXYZ'];camd.lens=sh['lensMm'];bpy.context.view_layer.update()
  context=[]
  for arm in ('A0','B','A1'):
   if arm=='B':
    context,siteProof=c_build(s,desc,nodeProof)
    st=actual_tree(context,{o.as_pointer():o['sourceRole']for o in context});need(st[3]==74,'site BVH')
    r['siteProof']={**siteProof,**c_visibility(tree,st,sh)};need(r['siteProof']==preSite,'actual B context exact pre-render frozen proof');save(rp,r)
   elif arm=='A1':c_remove(context);context=[]
   need(base.digest(native)==fp and rig_signature()==frozenRig and len([o for o in s.objects if o.type=='MESH'])==len(meshes)+len(context),'original source and rig immutable')
   dst=a.out/(arm+'.png');need(not dst.exists(),'fresh output image');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True)
   need(base.digest(native)==fp and rig_signature()==frozenRig and dst.exists(),'original source after render exact')
   b=dst.read_bytes();need(b[:8]==bytes.fromhex('89504e470d0a1a0a') and struct.unpack_from('>II',b,16)==(w,h) and b[24:26]==bytes([8,2]),'actual RGB8 PNG dimensions')
   r['frames'].append({'id':arm,'file':dst.name,'bytes':len(b),'sha256':H(b),'secondsObserved':time.monotonic()-t0});save(rp,r)
  need(not context and len([o for o in s.objects if o.type=='MESH'])==len(meshes),'context rolled back exact scene roster')
  exact(a.glb,src['glbSha256']);
  if 'privateImport'in src:exact(importPath,src['privateImport']['derivativeSha256'])
  exact(a.native,src['nativeSha256']);exact(a.canonical,src['canonicalSha256']);r['terminal']='HIBIKI_FICTIONAL_SITE_STILLS_CAPTURED_PIXEL_AUDIT_PENDING'
 except Exception as e:r['error']=str(e)
 save(rp,r);print(r['terminal']);return 0 if r['terminal']=='HIBIKI_FICTIONAL_SITE_STILLS_CAPTURED_PIXEL_AUDIT_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
