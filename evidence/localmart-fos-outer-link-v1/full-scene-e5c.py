"""Root-authorized actual Blender preflight/optional fixed E5C isolated source reference capture.
Exact full private FOS6 B source GLB, old inner204 prior mesh and same validated outer34 only.
No native/stock/price/physical/route/public use. No A/B visual comparison because camera changed.
"""
import bpy,numpy as np,sys,json,hashlib,math,time,ast,collections,argparse,struct
from pathlib import Path
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from io_scene_gltf2.blender.imp.node import BlenderNode
D=Path(__file__).resolve().parent;S=Path('/tmp/localmart-fos-outer-module-v1')
sys.path.insert(0,str(S));from geometry import build
A=argparse.ArgumentParser();A.add_argument('--out',required=True);A.add_argument('--root-authorized-preflight',action='store_true');A.add_argument('--root-authorized-render96',action='store_true')
a=A.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.root_authorized_preflight or a.root_authorized_render96
O=Path(a.out);assert not O.exists();O.mkdir()
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
R=D/'restore/tmp/localmart-fos6-merch-inner-v1-B/receipt.json';G=D/'restore/localmart-fos6-raw-v1/B/offline-diagnostic.glb';C=D/'restore/localmart-fos6-raw-v1/B/canonical-source.json';GR=D/'restore/localmart-fos6-raw-v1/B/receipt.json'
assert sha(R)=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f' and sha(G)=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'
assert sha(C)=='4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d' and sha(GR)=='81f1927e3c3c146da54a4eb2cfbe6d4816783b456193764296088547dfbdc29f'
assert sha(D/'exact-raw-camera.json')=='e80c722a4e43aafa76ee89da2bfe1977e164e6264c9fb4b879a415c5fa465e9c'
assert sha(S/'module-static.json')=='70cfa664fa0e8660dabc8c45344ebc61c6245e0c69d800586bebba4a7aa8086e' and sha(S/'static-props-receipt.json')=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'
assert sha(S/'render.py')=='fa8790ad70c026be46b2aa5aea549b00e5b6416313ed7a900802e9a03579667f'
rr=json.loads(R.read_bytes());prior=rr['merchScope'];pm=json.loads((S/'static-props-receipt.json').read_bytes());module=json.loads((S/'module-static.json').read_bytes());cp=json.loads((D/'exact-raw-camera.json').read_bytes())
assert cp['terminal'].startswith('PASS_')and cp['newVisiblePropCount']==32 and cp['newFirstHitSamples']==130
assert bpy.app.version_string=='4.3.2'
# Reuse frozen previous raw parser only and original isolated studio package materials.
def extract(file,names,namespace):
 root=ast.parse(file.read_text());f=[q for q in root.body if isinstance(q,ast.FunctionDef)and q.name in names];assert len(f)==len(names);exec(compile(ast.Module(body=f,type_ignores=[]),str(file),'exec'),namespace)
L=D/'render_industry_source_stills_hibiki.py';assert sha(L)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
extract(L,{'need','bounds','quat','localmat','owner_props','glb_raw','pack','vec'},globals())
extract(D/'exact-raw-camera.py',{'world'},globals())
def oldgeo(kind):
 w,d,h=pm['geometryTypes'][kind]['sizeMm']
 if kind=='bottle':
  n=12;vv=[(rr*math.cos(2*math.pi*k/n),rr*math.sin(2*math.pi*k/n),zz)for rr,zz in [(35,0),(35,145),(15,h)]for k in range(n)]
  ff=[tuple(reversed(range(n)))]
  for j0 in range(2):
   for k in range(n):ff.append((n*j0+k,n*j0+(k+1)%n,n*(j0+1)+(k+1)%n,n*(j0+1)+k))
  ff.append(tuple(range(2*n,3*n)))
 else:
  top=.8 if kind=='pouch'else 1.
  vv=[(x,y,z)for z,m in [(0,1.),(h,top)]for x,y in [(-w*m/2,-d*m/2),(w*m/2,-d*m/2),(w*m/2,d*m/2),(-w*m/2,d*m/2)]]
  ff=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
 return [tuple(vv0/1000 for vv0 in q)for q in vv],ff
palette=pm['paletteLinearCGEstimates'];material_cache={};mesh_cache={}
extract(S/'render.py',{'math_node','make_mat','mat'},globals())
j,nodes,raw,labels,pts=glb_raw(G.read_bytes());assert len(raw)==99710 and len(nodes)==1018
bpy.ops.wm.read_factory_settings(use_empty=True);mapping={};orig=BlenderNode.create_object
def capture(gl,i):
 ob=orig(gl,i)
 if isinstance(i,int):assert i not in mapping;mapping[i]=ob
 return ob
BlenderNode.create_object=staticmethod(capture)
try:bpy.ops.import_scene.gltf(filepath=str(G))
finally:BlenderNode.create_object=staticmethod(orig)
s=bpy.context.scene;bpy.context.view_layer.update();src=[o for o in s.objects if o.type=='MESH'];owners={}
actnodes={x['node']:x for x in rr['import']['nodes']};assert set(nodes)==set(actnodes)
for i,q in nodes.items():
 ob=mapping[i];assert ob.type=='MESH'and not ob.hide_render
 m=ob.data;m.calc_loop_triangles();assert len(m.loop_triangles)==q['triangles']
 vs=np.asarray([ob.matrix_world@v.co for v in m.vertices]);bb=bounds(vs);assert np.max(abs(np.asarray(bb)-actnodes[i]['actualBoundsM']))<=2e-5
 owners[ob]=q['owner']
assert len(src)==len(owners)==1018 and len(set(owners))==1018
def frozen_mesh_signature(objs):
 hh=hashlib.sha256()
 for ob in sorted(objs,key=lambda x:x.name):
  me=ob.data;v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v)
  loops=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',loops)
  pp=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',pp)
  hh.update(pack({'name':ob.name,'parent':ob.parent.name if ob.parent else None,'matrix':[vec(row)for row in ob.matrix_world],'hideRender':ob.hide_render,'materials':[x.name if x else None for x in me.materials],'polygons':len(me.polygons)}));hh.update(v.tobytes());hh.update(loops.tobytes());hh.update(pp.tobytes())
 return hh.hexdigest()
source_sig=frozen_mesh_signature(src);assert source_sig==prior['sourceMeshSignatureAfter'],(source_sig,prior['sourceMeshSignatureAfter'])
def bt(objs,names):
 vs=[];faces=[];owners0=[];roles=[]
 for o in objs:
  m=o.data;m.calc_loop_triangles();k=len(vs);vs.extend([o.matrix_world@v.co for v in m.vertices])
  for t in m.loop_triangles:faces.append(tuple(k+v for v in t.vertices));owners0.append(names[o]);roles.append(o.name)
 return BVHTree.FromPolygons(vs,faces,all_triangles=True,epsilon=0.0),owners0,roles,len(faces)
def hit(tree,o,d,maxd=100):
 pt,no,ix,dist=tree[0].ray_cast(o,d.normalized(),maxd)
 return None if ix is None else (tree[1][ix],tree[2][ix],pt,dist)
def coord(o,p):
 rr0=pm['sourceRoots'][o];m=rr0['rootMatrixColumnMajor'];sc=rr0['wrapperMatrixColumnMajor'][0]
 u=[p[0]*sc/1000,p[2]*sc/1000,-p[1]*sc/1000,1.]
 z=[sum(m[k*4+i]*u[k]for k in range(4))for i in range(4)]
 return Vector((z[0],-z[2],z[1]))
def pose(o,owner,center):
 origin=coord(owner,[0,0,0]);basis=[coord(owner,[1000 if i==j else 0 for i in range(3)])-origin for j in range(3)];b=coord(owner,center)
 o.matrix_world=Matrix([[basis[0][j],basis[1][j],basis[2][j],b[j]]for j in range(3)]+[[0,0,0,1]])
old=[];old_cache={};oldmat={};layer=bpy.data.collections.new('CG_ONLY_FOS6_INNER_SYNTHETIC_PROPS_NOT_STOCK');s.collection.children.link(layer)
oldrows={x['id']:x for x in prior['actualInstanceRows']}
for v in pm['props']:
 if v['id']not in oldrows:continue
 t=v['template'];key=(t['archetype'],t['material']);kind,mc=key
 if mc not in oldmat:
  mat0=bpy.data.materials.new('CG_ONLY_PROP_'+mc);mat0.use_nodes=True;col=tuple(palette[mc])+(1.,);mat0.diffuse_color=col
  bs=mat0.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=col;bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.65;oldmat[mc]=mat0
 if key not in old_cache:
  vv,ff=oldgeo(kind);me=bpy.data.meshes.new('CG_ONLY_'+kind+'_'+mc);me.from_pydata(vv,[],ff);me.update();assert not me.validate(verbose=True);me.materials.append(oldmat[mc]);me.calc_loop_triangles();old_cache[key]=me
 ob=bpy.data.objects.new(v['id'],old_cache[key]);layer.objects.link(ob);ob['cgPropId']=v['id'];ob['cgSourceOwner']=v['fixtureOwnerId'];ob['cgScope']='synthetic illustration only, not stock/fixture/SKU';pose(ob,v['fixtureOwnerId'],t['centerLocalMm']);old.append(ob)
bpy.context.view_layer.update()
for o in old:
 a0=oldrows[o.name];v=np.asarray([o.matrix_world@q.co for q in o.data.vertices]);assert np.max(abs(np.r_[v.min(0),v.max(0)]-a0['actualBoundsM']))<=2e-5 and len(o.data.loop_triangles)==a0['actualTriangleCount']
assert len(old)==204 and sum(len(o.data.loop_triangles)for o in old)==4128
old_sig=frozen_mesh_signature(old);assert old_sig==prior['merchMeshSignature'],(old_sig,prior['merchMeshSignature'])
# Add only same validated 34 outer props, same exact isolated geometry/shaders.
new=[];lay=bpy.data.collections.new('CG_ONLY_OUTER_MODULE_34_NOT_STOCK');s.collection.children.link(lay)
for q in module['matchedPriorStaticTemplateIDs']:
 t=q['template'];key=t['archetype'],t['material'];k,mc=key
 if key not in mesh_cache:
  vv,ff,mm=build(k,pm['geometryTypes'][k]['sizeMm']);m=bpy.data.meshes.new('CG_ONLY_'+k+'_'+mc);m.from_pydata(vv,[],ff);m.update();m.calc_loop_triangles();assert not m.validate(verbose=True)
  for slot in range(max(mm)+1):m.materials.append(mat(k,mc,slot))
  for f,idx in zip(m.polygons,mm):
   f.material_index=idx
   if k=='bottle'and len(f.vertices)==4:f.use_smooth=True
  mesh_cache[key]=m
 o=bpy.data.objects.new(q['id'],mesh_cache[key]);lay.objects.link(o);o['cgOnly']=True;o['sourceReferenceOwner']='fx-mart-gondola1-1';pose(o,'fx-mart-gondola1-1',t['centerLocalMm']);new.append(o)
bpy.context.view_layer.update()
p0={v['id']:v for v in pm['props']};ts=bt(src,owners);tb=bt(src+old,{**owners,**{o:o.name for o in old}});tn=bt(new,{o:o.name for o in new});tc=bt(src+old+new,{**owners,**{o:o.name for o in old+new}})
assert ts[3]==99710 and tb[3]==103838 and tn[3]==4968 and tc[3]==108806
for o in new:
 v=np.asarray([o.matrix_world@q.co for q in o.data.vertices]);assert np.max(abs(np.r_[v.min(0),v.max(0)]-p0[o.name]['worldAabbM']))<=2e-5
pairs=tb[0].overlap(tn[0]);bad=[(tb[1][i],tb[2][i],tn[1][k])for i,k in pairs if tb[1][i]!='fx-mart-gondola1-1'or tb[2][i].split('.')[0]!='deck'];assert not bad,bad
support=[]
for q in module['matchedPriorStaticTemplateIDs']:
 ob=next(o for o in new if o.name==q['id']);tr=bt([ob],{ob:ob.name})
 for w in q['support']:
  x=Vector(world('fx-mart-gondola1-1',[w['contactM']])[0]);srcHit=hit(ts,x+Vector((0,0,.001)),Vector((0,0,-1)),.003);newHit=hit(tr,x-Vector((0,0,.001)),Vector((0,0,1)),.003)
  assert srcHit and newHit and srcHit[0]=='fx-mart-gondola1-1'and srcHit[1].split('.')[0]=='deck'and (srcHit[2]-x).length<=2e-5 and (newHit[2]-x).length<=2e-5
  support.append([q['id'],list(x),srcHit[0],srcHit[1],srcHit[3],newHit[3]])
assert len(support)==170
def camBasis(eye,aim,lens):
 e=Vector(eye);f=(Vector(aim)-e).normalized();r=f.cross(Vector((0,0,1))).normalized();u=r.cross(f)
 return e,lambda x,y:(f+r*x*(18/lens)+u*y*(18/lens)*9/16).normalized()
oldcam=rr['cameraProof'][0];e,d=camBasis(oldcam['eyeWorldM'],oldcam['aimWorldM'],oldcam['lensMm'])
for h in cp['priorActualFixedGridCrosscheck120']:
 x,y=h['pixel'];v=hit(tb,e,d((x+.5)*2/640-1,1-(y+.5)*2/360))
 exp=h['historicalB'];assert (v is None and exp[0]is None)or(v and v[0]==exp[0]and abs(v[3]-exp[1])<=2e-5)
c=cp['selectedCamera'];eye,d=camBasis(c['eyeWorldM'],c['aimWorldM'],c['lensMm']);hits=collections.Counter();m=[]
for h in cp['exactGridWitnesses']:
 x,y=h['grid'];v=hit(tc,eye,d((x+.5)*2/64-1,1-(y+.5)*2/36))
 yes=bool(v and v[0]in p0 and p0[v[0]]['faceContext']=='outer')
 assert yes==h['newFirstHitStrict'],(h,v)
 if yes:
  assert v[0]==h['candidate'][0]and abs(v[3]-h['candidate'][1])<=2e-5;hits[v[0]]+=1
 m.append([x,y,v[0]if v else None,v[3]if v else None,yes])
assert len(hits)==32 and sum(hits.values())==130
assert frozen_mesh_signature(src)==source_sig and frozen_mesh_signature(old)==old_sig
# Exact original three exterior illustrative light parameters and twelve proxy lights.
world0=rr['lighting'];s.world=bpy.data.worlds.new('FOS6_REFERENCE_WORLD');s.world.use_nodes=True
bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(*world0['worldColor'],1);bg.inputs[1].default_value=world0['worldStrength']
for q in world0['areaLights']:
 l=bpy.data.lights.new(q['id'],'AREA');l.shape=q['shape'];l.size=q['sizeM'];l.energy=q['illustrativeEnergyW'];l.color=q['colorRGB'];o=bpy.data.objects.new(q['id'],l);s.collection.objects.link(o);o.location=q['locationWorldM'];o.rotation_euler=(Vector(q['targetWorldM'])-o.location).to_track_quat('-Z','Y').to_euler()
for q in rr['actorScope']['sourceLinkedAnalyticActorsON']:
 l=bpy.data.lights.new(q['name'],'AREA');l.shape='RECTANGLE';l.size,l.size_y=q['sizeM'];l.energy=q['energyReferenceUnits'];l.color=q['rgb'];o=bpy.data.objects.new(q['name'],l);s.collection.objects.link(o);o.location=q['locationM'];o.rotation_euler=q['rotationRad']
assert len([o for o in s.objects if o.type=='LIGHT'])==15
cd=bpy.data.cameras.new('E5C');cam=bpy.data.objects.new('E5C',cd);s.collection.objects.link(cam);cam.location=eye;cam.rotation_euler=(Vector(c['aimWorldM'])-eye).to_track_quat('-Z','Y').to_euler();cd.lens=c['lensMm'];cd.sensor_width=36;s.camera=cam
s.render.engine='CYCLES';s.cycles.samples=96;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.seed=17;s.cycles.device='CPU'
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.view_settings.view_transform='AgX';s.render.film_transparent=False
result={'terminal':'PASS_ACTUAL_BLENDER_E5C_FULL_PRIVATE_FOS6_SOURCE_PREFLIGHT_ONLY','sourceOriginalRawSHA':sha(G),'sourceOriginalMeshSignatureExact':source_sig,'sourceInner204MeshSignatureExact':old_sig,'sourceOriginalTriangles':ts[3],'priorInnerTriangles':4128,'newOuterTriangles':4968,'totalTriangles':tc[3],'originalFixtures':33,'sourceImportedNodes':len(src),'newProps':34,'newActualSupportRows':support,'unexpectedBvhOverlapCount':len(bad),'previousFixedCameraActualGridChecks':120,'E5CVisibleProps':len(hits),'E5CPropFirstHitSamples':sum(hits.values()),'actualE5CGridRows':m,'camera':c,'lightCount':15,'lightProfile':'original 15 illustrative source-backed actor/external lights; not actual photometry','existingImages':len(bpy.data.images),'newPropTextureImages':0,'renderProfile':{'640x360':True,'fixed96CPU1':True,'seed':17,'denoise':False,'rendered':False},'noNativeMutation':True,'physicalSupportAdmission':False,'actualRouteVerified':False,'wholeQualityAdmission':False}
def save(): (O/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
save()
if a.root_authorized_render96:
 s.render.filepath=str(O/'E5C.png');t=time.monotonic();bpy.ops.render.render(write_still=True);result['terminal']='CAPTURED_E5C_ACTUAL_PRIVATE_SOURCE_REFERENCE_ONLY_HUMAN_REVIEW_PENDING';result['renderProfile']['rendered']=True;result['imageSHA']=sha(O/'E5C.png');result['renderSeconds']=time.monotonic()-t;assert frozen_mesh_signature(src)==source_sig and frozen_mesh_signature(old)==old_sig;save()
print(result['terminal'],len(hits),sum(hits.values()),flush=True)
