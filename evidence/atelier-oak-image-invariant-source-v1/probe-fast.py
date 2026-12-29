"""Private actual one-frame analytic light addition only. No native or renderer admission."""
import bpy,sys,json,pathlib,hashlib,importlib.util,math,time,os,collections
import numpy as np
from mathutils import Vector,Quaternion
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
D=P('/tmp/atelier-oak-image-invariant-source-v1');OUT=P('/tmp/atelier-oak-image-invariant-fast-actual-v1')
S=P('/tmp/atelier-facility-xfx6-source-v1')
GLB=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb')
RAW=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/receipt.json')
FINAL=P('/tmp/atelier-xfx6-native-1317-v2-final-independent.json')
GS='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0'
RS='c6c06e90b20531d0079e3011b2168b4f1cf1190ab48de5cdd4f1f913c9d6e58c'
NS='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'
def need(ok,msg):
 if not ok:raise ValueError(msg)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'SHA '+str(p));return b
def module(p,h,name):
 read(p,h);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def rec(r):
 p=OUT/'receipt.json';q=p.with_suffix('.tmp');q.write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(q,p)
def erode(mask):
 a=np.pad(mask,2,constant_values=False)
 return np.logical_and.reduce([a[j:j+360,k:k+640] for j in range(5) for k in range(5)])
def material_rows_exact(a,b):
 def canonical(q):
  if not isinstance(q,list) or len(q)!=18:return None
  if any(not isinstance(x,dict) or set(x)!={'owner','material','emissionColor','emissionStrength'} for x in q):return None
  keys=[(x['owner'],x['material']) for x in q]
  if len(set(keys))!=18 or len(set(x[0] for x in keys))!=6:return None
  return sorted(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False) for x in q)
 x,y=canonical(a),canonical(b)
 return x is not None and y is not None and x==y
def main():
 args=sys.argv[sys.argv.index('--')+1:];need(len(args)==2 and len(args[0])==64 and args[1]=='A0','explicit final actual receipt SHA permit and arm');arm=args[1];global OUT;OUT=OUT/arm
 fsha=args[0];need(fsha=='3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c','exact actual final receipt pin');
 cad=json.loads(read(P('/tmp/atelier-xfx6-native-1317-v1-b-cad/receipt.json'),'e07f6040d2435116ef7fb9697c8cef63dea528edb551b65164950e9e2d6a2994'));need(cad['terminal']=='PASS_ATELIER_XFX6_CAD_ARM_ONLY' and cad['nativeSha']==NS and cad['arm']=='B','actual candidate CAD gate');final=json.loads(read(FINAL,fsha));need(final['terminal']=='PASS_ATELIER_XFX6_V2_PRIVATE_OFF_NATIVE_RAW_CAD_ONLY' and final['rawSHA'][1]==GS and final['rawSHA'][0]==final['rawSHA'][2]=='044d20fdfb298eff643519a5ca1d686860ffb363ae8ab87cb95dd3c8bd93e5ba' and final['sourceInventory']['sha256']=='08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5' and final['fixtureCount']==[13,19,13] and final['architectureExact'] and final['pricedSubtotalUnchanged'] and not final['rendererAdmission'],'actual joined native gate required')
 need(not OUT.exists(),'fresh actual output');OUT.mkdir();r={'terminal':'HOLD_ATELIER_XFX6_CG','rawFinalReceiptSHA':fsha,'rawSHA':GS,'nativeSHA':NS,'preregSHA':'8afd87182fb70b267108a1eda43f4cea1b147dc0e1ee355f38511b68cec19aaf','nativeMutation':False,'physicalInstallationAdmission':False,'luxAdmission':False,'videoAdmission':False,'wholeVisualAdmission':False,'frames':[]};rec(r)
 try:
  need(bpy.app.version_string=='4.3.2','Blender source version');read(GLB,GS);raw=json.loads(read(RAW,RS));read(S/'candidate-private-native-v2.floorplan.json',NS);pr=json.loads(read(S/'RENDER-PREREG.json',r['preregSHA']));st=json.loads(read(S/'actual-v2.json',pr['staticV2ReceiptSHA']))
  src=module(P('/tmp/atelier-facility-raw-source/render-facility-same-camera.py'),'e38eb3ef1671f99ad831c02909175aa466bf89479a28a3c90c196756d658f76b','source');base=module(P('/tmp/W5-camera-static-lineage/static-bvh-probe.py'),'bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704','digestbase')
  old=json.loads(read(P('/tmp/atelier-facility-same-camera-actual/receipt.json'),'c58c40992785ddc2d2af7b971744f6bb8288ff870edf9f6d0d45ae0828b683a3'))
  reuse=json.loads(read(P('/tmp/atelier-facility-garment-reuse-source/actual-v2.json'),'9e0de002dd04319b94986cc8eeccec20aae1f678c52ba5c73d95517b8874b0bd'))
  need(reuse['terminal']=='PASS_ATELIER_DISTINCT_FICTIONAL_FACILITY_GARMENT_REUSE_SOURCE_ONLY' and reuse['allFiveRawSubtreesExact'] and reuse['priorLightCenterRayBlockedCount']==12,'source reuse proof')
  dd=P('/tmp/atelier-garment-cg1-source');spec=json.loads(read(dd/'mesh-data.json',pr['priorCg1RecipeSHA']));audit=json.loads(read(dd/'mesh-audit.json','886841d06cdff9a083db6ed236bbdf249515c8dde8c25d0a0c26edcc6538fbb1'));props=json.loads(read(dd/'actual.json','92d39fb5af4f77e7cc7b0a8969044c04e5dc7b391bc3a43597612e75718e2152'))
  need(audit['terminal']=='PASS_ATELIER_GARMENT_RECIPE_GEOMETRY_CAMERA_ONLY' and all(audit['gates'].values()) and (spec['propCount'],spec['meshCount'],spec['triangleCount'])==(4,16,3760),'exact CG1 already-authored recipe')
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(GLB));bpy.context.view_layer.update();scene=bpy.context.scene;native=list(scene.objects);meshes=[o for o in native if o.type=='MESH'];need(not any(o.type in ('CAMERA','LIGHT')for o in native)and all(not o.hide_render for o in meshes),'source no camera/light/hidden');fp=base.digest(native);tree=src.build(meshes);need(tree[3]==55976 and len(tree[4])==19,'actual native triangle/owner count')
  for q in raw['fixtureRows']:
   v=tree[4][q['id']];lo=[min(w[j]for w in v)for j in range(3)];hi=[max(w[j]for w in v)for j in range(3)];mn=q['worldAabbM']['min'];mx=q['worldAabbM']['max'];ev=[mn[0],-mx[2],mn[1],mx[0],-mn[2],mx[1]];need(max(abs(x-y)for x,y in zip(lo+hi,ev))<=2e-5 and tree[5][q['id']]==q['triangleCount'],'actual source fixture bounds '+q['id'])
  off=final['newFixtureIds'];offrows=[]
  for rid in off:
   items=[o for o in meshes if src.owner(o)[0]==rid];need(items and sum(len(o.data.loop_triangles)for o in items)==1392,'new OFF exact role triangles')
   for m in {s.material for o in items for s in o.material_slots if s.material}:
    bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'exact source BSDF');ec=bs[0].inputs['Emission Color'];es=bs[0].inputs['Emission Strength'];need(not ec.is_linked and not es.is_linked and all(float(x)*float(es.default_value)==0 for x in ec.default_value[:3]),'actual native effective zero emission');offrows.append({'owner':rid,'material':m.name,'emissionColor':list(ec.default_value),'emissionStrength':float(es.default_value)})
  propbar=[]
  for q in props['candidateProps']:
   x,y,_=q['positionWorldM']
   for e,d,w in zip(([x,y,5.39],[x,y,5.30],[x,y-.065,5.345],[x,y+.065,5.345]),((0,0,-1),(0,0,1),(0,1,0),(0,-1,0)),q['barFourWitnesses']):
    hit=src.hit(tree,Vector(e),Vector(d));need(hit and hit['owner']=='fx-atelier-left2'and np.linalg.norm(np.array(hit['pointM'])-np.array(w['pointM']))<=2e-5,'16 old source bar rays');propbar.append(hit)
  actorrows=st['newCgActorsSeparate'];need(len(actorrows)==6 and sorted(x['sourceOwnerId']for x in actorrows)==off,'exact six source actor owners')
  rays=[]
  for q in actorrows:
   need(q['sizeM']==[1.21,.076] and q['illustrativeEnergyW']==36 and q['colorRGB']==[1,1,1] and q['rotationDeg']==0,'fixed actor physical size/reference budget')
   for w in q['witnesses']:
    e=Vector(w['positionWorldM'])
    for axis,key in [((0,0,1),'up'),((0,0,-1),'down')]:
     v=src.hit(tree,e,Vector(axis));oldhit=w[key];need(v and v['owner']==oldhit['owner'] and np.linalg.norm(np.array(v['pointM'])-np.array(oldhit['pointM']))<=2e-5,'source analytic ray '+q['sourceOwnerId']+' '+key);rays.append({'source':q['sourceOwnerId'],'direction':key,'actual':v})
  need(len(rays)==36,'18+18 source light rays')
  def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
  col=bpy.data.collections.new('CG_ONLY_ATELIER_FICTIONAL_GARMENTS_NOT_STOCK');scene.collection.children.link(col);oo=[]
  for q in spec['objects']:
   me=bpy.data.meshes.new(q['name']);me.from_pydata(q['verticesM'],[],q['triangles']);me.update();me.calc_loop_triangles();need(len(me.loop_triangles)==len(q['triangles']) and np.max(abs(np.array([tuple(v.co)for v in me.vertices])-np.array(q['verticesM'])))<5e-7,'CG1 exact vertices')
   ob=bpy.data.objects.new(me.name,me);col.objects.link(ob);ob['cgOnly']=True;ob['visualHostFixtureId']='fx-atelier-left2';mat=bpy.data.materials.new(q['name']+'_mat');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');ms=q['material'];c=ms['baseColorSrgb'];bs.inputs['Base Color'].default_value=tuple(linear(int(c[i:i+2],16)/255)for i in (1,3,5))+(1,);bs.inputs['Roughness'].default_value=ms['roughness'];bs.inputs['Metallic'].default_value=ms['metallic'];me.materials.append(mat);oo.append(ob)
  bpy.context.view_layer.update();allgeo=native+oo;geo=meshes+oo;t=src.build(geo);need(t[3]==59736 and len(oo)==16 and base.digest(native)==fp,'source plus exact CG1 geometry');fullfp=base.digest(allgeo)
  scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('DIAGNOSTIC neutral world no mall ceiling');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  def light(name,loc,target,power,size):
   da=bpy.data.lights.new(name,'AREA');da.energy=power;da.shape='DISK';da.size=size;da.color=(1,1,1);o=bpy.data.objects.new(name,da);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
  oldlights=[light(z['name'],z['location'],z['target'],z['powerIllustrative'],z['diameterM']) for z in old['settings']['lights']]
  cd=bpy.data.cameras.new('Fixed authority-HOLD camera');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.clip_end=1000
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=96;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_compositing=False;scene.render.use_sequencer=False;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
  sh=next(x for x in old['cameraProof']if x['id']=='interior-side-and-sales');need(sh['cameraWorldM']==pr['camera']['eyeWorldM'] and sh['aimWorldM']==pr['camera']['aimWorldM'] and sh['lens']==24,'fixed exact source camera')
  cam.location=sh['cameraWorldM'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=sh['quaternion'];cd.lens=24;bpy.context.view_layer.update()
  need(tuple(cam.rotation_quaternion)==tuple(sh['quaternion']),'exact source camera quaternion')
  def lighting(o):return (o.name,tuple(o.location),tuple(o.rotation_euler),float(o.data.energy),o.data.shape,float(o.data.size),tuple(o.data.color))
  def sig():
   return (tuple(map(tuple,cam.matrix_world)),cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.clip_end,scene.cycles.samples,scene.cycles.seed,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.resolution_x,scene.render.resolution_y,scene.render.threads,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma,tuple(bg.inputs[0].default_value),float(bg.inputs[1].default_value),tuple(lighting(o)for o in oldlights))
  signature=sig()
  def mask():
   m=np.zeros((360,640),np.uint8);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];left,right=min(xs),max(xs);bottom,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(360):
    for x in range(640):
     dr=mat@Vector((left+(x+.5)*(right-left)/640,top-(y+.5)*(top-bottom)/360,-1));p,n,i,l=t[0].ray_cast(e,dr.normalized(),100)
     if p is None:continue
     role=t[1][i]
     m[y,x]=1 if role=='Shell_Floor' else 2 if role.startswith('wall-atelier-') else 3 if role.startswith('CG_ONLY_ATELIER_GARMENT_')and role.endswith('_cloth') else 4
   return m
  owner=mask();masks=np.stack([erode(owner==k)for k in (1,2,3)]);counts=[int(x.sum())for x in masks]
  np.savez_compressed(OUT/'owner-mask.npz',owner=owner,masks=masks)
  r['preflight']={'nativeFingerprint':fp,'allGeoFingerprint':fullfp,'nativeTriangles':tree[3],'presentationTriangles':t[3],'nativeOFFMaterials':offrows,'sourceBarRays':propbar,'sourceActorRays':rays,'camera':sh,'signature':signature,'rawRolePixels':[int((owner==k).sum())for k in(1,2,3,4)],'erodedPixels':counts,'maskSHA':H((OUT/'owner-mask.npz').read_bytes())};rec(r);need(all(x>=y for x,y in zip(counts,[3000,3000,500])),'actual fixed role interior mask minimum')
  def gate(n):need(base.digest(native)==fp and base.digest(allgeo)==fullfp and sig()==signature and len([o for o in scene.objects if o.type=='LIGHT'])==3+n and len([o for o in scene.objects if o.type=='MESH'])==len(geo),'exact camera/world/old lighting/material and all geometry, expected new actor count')
  additions=[]
  for q in actorrows:
   name='CG_ONLY_ANALYTIC_'+q['sourceOwnerId'];da=bpy.data.lights.new(name,'AREA');da.shape='RECTANGLE';da.size=1.21;da.size_y=.076;da.energy=36;da.color=(1,1,1);ob=bpy.data.objects.new(name,da);scene.collection.objects.link(ob);ob.location=q['centerWorldM'];ob.rotation_euler=(0,0,0);ob['sourceOwnerId']=q['sourceOwnerId'];additions.append(ob)
  bpy.context.view_layer.update();need(len(additions)==6 and sum(x.data.energy for x in additions)==216 and all((x.matrix_world.to_3x3()@Vector((0,0,-1))).dot(Vector((0,0,-1)))>.999999 for x in additions),'six actual downward analytic only exact energy')
  def actor_signature():
   return [{'name':x.name,'owner':str(x['sourceOwnerId']),'location':list(x.location),'energyReference':x.data.energy,'size':[x.data.size,x.data.size_y],'type':x.data.shape,'rotation':list(x.rotation_euler)}for x in additions]
  r['analyticActors']=actor_signature();rec(r)
  history=json.loads(read(P('/tmp/atelier-facility-xfx6-cg-actual-v1/receipt.json'),'10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a'))
  hp=history['preflight'];p0=json.loads(json.dumps(r['preflight']));normalized=json.loads(json.dumps(p0['signature']));normalized[6]=32
  need(normalized==hp['signature'] and all(p0[k]==hp[k] for k in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels')) and material_rows_exact(p0['nativeOFFMaterials'],hp['nativeOFFMaterials']) and r['analyticActors']==history['analyticActors'],'historical B32 exact scene except samples; OFF rows unordered exact multiset')
  histmask=P('/tmp/atelier-facility-xfx6-cg-actual-v1/owner-mask.npz');read(histmask,'eb480dca8b23b38371fbb0812b0321dc39f1bd7dd325dde277e6611f9c266d38');hm=np.load(histmask,allow_pickle=False);need(np.array_equal(owner,hm['owner']) and np.array_equal(masks,hm['masks']),'historical B32 exact source mask')
  gate(6);need(np.array_equal(mask(),owner),'same full source role mask '+arm)
  oak=module(P('/tmp/atelier-oak-board-tone-source-v1/oak-board.py'),'cf50788bc4b5e1a1df9cd8407a3a04c3e79917e5ce3d3e8b6404a0ec42a456f4','oak')
  st=json.loads(read(P('/tmp/atelier-oak-board-tone-static-v1.json'),'c39899a2adaf73b97c7ec044448e50d4b1ce9e71315c0a7d860117b37c536f20'));need(st['terminal']=='PASS_STATIC_OAK_BOARD_ALBEDO_ONLY_NODE_GRAPH','exact static graph evidence')
  floor=next(o for o in native if o.name=='Shell_Floor');fm=floor.material_slots[0].material;need(len([o for o in geo if any(sl.material==fm for sl in o.material_slots)])==1,'one owner floor material')
  nf=[o for o in allgeo if o!=floor];nffp=base.digest(nf)
  def geom_sig():
   return H(repr([(o.name,tuple(map(tuple,o.matrix_world)),[(tuple(v.co))for v in o.data.vertices],[(tuple(p.vertices),p.material_index)for p in o.data.polygons])for o in geo]).encode())
  # Separate metadata lifecycle-only probe. Full baseline source already passed before this.
  previous_signature=signature;scene.cycles.samples=1;scene.render.resolution_x=64;scene.render.resolution_y=36;signature=sig()
  need([i for i,(x,y)in enumerate(zip(previous_signature,signature))if x!=y]==[6,12,13] and signature[6]==1 and signature[12:14]==(64,36),'only probe sample/dimensions differ')
  r['metadataProbeSettings']={'samples':1,'resolution':[64,36],'historicalImageParityClaim':False,'imageQualityClaim':False,'sourceFullPreflightPassed':True};rec(r)
  gfp=geom_sig();imgsig=sorted((x.name,tuple(x.size),x.colorspace_settings.name)for x in bpy.data.images)
  need(json.loads(json.dumps(oak.snap(fm)))==st['before'],'exact imported floor graph')
  if arm=='B':
   d=oak.apply(fm);need(json.loads(json.dumps(d['after']))==st['after'],'exact candidate graph')
  def roster():
   rows=[]
   for im in bpy.data.images:
    # Capture legacy property as originally checked, even if runtime enum has no value.
    row={'name':im.name,'pointer':int(im.as_pointer()),'type':im.type,'source':im.source,'size':list(im.size),'colorSpace':im.colorspace_settings.name,'packedSha256':H(bytes(im.packed_file.data))if im.packed_file else None}
    rows.append(row)
   links=sorted((ma.name,n.name,n.image.name,int(n.image.as_pointer()))for ma in bpy.data.materials if ma.use_nodes for n in ma.node_tree.nodes if getattr(n,'image',None))
   return {'rows':sorted(rows,key=lambda x:x['name']),'materialImageLinks':links}
  initial=roster();frozen_static=json.loads(read(P('/tmp/atelier-oak-image-roster-static-v1.json'),'b50f311253e6c43a7adbe8e891ba1549f0e1b750e8e9d93ebf685d834b159128'))
  need([dict((k,v)for k,v in x.items()if k!='pointer')for x in initial['rows']]==frozen_static['rows'],'exact actual pre-render packed image roster')
  def gate_oak(phase):
   current=roster();legacy=sorted((x['name'],tuple(x['size']),x['colorSpace'])for x in current['rows'])
   checks={'nonFloorDigest':base.digest(nf)==nffp,'geometryDigest':geom_sig()==gfp,'legacyAllImages':legacy==imgsig,'cameraSettingsSignature':sig()==signature,'analyticActors':actor_signature()==r['analyticActors'],'lightRoster':len([o for o in scene.objects if o.type=='LIGHT'])==9,'meshRoster':len([o for o in scene.objects if o.type=='MESH'])==len(geo),'floorGraphExact':json.loads(json.dumps(oak.snap(fm)))==st['after'if arm=='B'else'before']}
   original={x['name']:x for x in initial['rows']};now={x['name']:x for x in current['rows']};new=[now[k]for k in now.keys()-original.keys()];missing=sorted(original.keys()-now.keys());changed=sorted(k for k in original.keys()&now.keys()if original[k]!=now[k]);source_exact=not missing and not changed and initial['materialImageLinks']==current['materialImageLinks']
   # This is evidence only; do NOT substitute this proposed predicate for the old strict gate.
   runtime_only=(len(new)==1 and new[0]['name']=='Render Result' and new[0]['type']=='RENDER_RESULT' and new[0]['source']=='VIEWER' and new[0]['packedSha256'] is None and all(x[2]!='Render Result'for x in current['materialImageLinks']))
   diagnosis={'checks':checks,'sourceImageRowsExact':source_exact,'missingSourceImages':missing,'changedSourceImages':changed,'newImages':new,'allImageRows':current,'proposedRuntimeResultOnly':runtime_only,'oldCompoundAllTrue':all(checks.values()),'otherFieldsAllTrue':all(v for k,v in checks.items()if k!='legacyAllImages')}
   r.setdefault('imageInvariantDiagnostic',{})[phase]=diagnosis;rec(r)
   need(all(checks.values()),'original strict compound HOLD; instrumented exact components saved')
  gate_oak('before');r['boardTone']={'applied':arm=='B','otherGeometryMaterialExact':True,'geometryFingerprint':gfp,'nonFloorFingerprint':nffp,'addedNodes':st['addedNodes']if arm=='B'else 0,'addedImages':0,'linearMultiplierRange':[.82,1.18]if arm=='B'else[1,1],'staticReceiptSha256':H(P('/tmp/atelier-oak-board-tone-static-v1.json').read_bytes())};rec(r)
  p=OUT/(arm+'.png');scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);gate_oak('after');need(p.exists(),'actual PNG')
  r['frames'].append({'arm':arm,'file':p.name,'sha256':H(p.read_bytes()),'seconds':time.monotonic()-start,'samples':scene.cycles.samples});rec(r)
  read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);r['terminal']='CAPTURED_ATELIER_OAK_BOARD_TONE_PENDING_INDEPENDENT'
 except Exception as e:
  import traceback;r['failure']=str(e);r['traceback']=traceback.format_exc()
 rec(r);return 0 if r['terminal'].startswith('CAPTURED')else 2
if __name__=='__main__':raise SystemExit(main())
