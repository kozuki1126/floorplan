"""Root-only separate East34 tabletop detail static/causal render. Historical wide still not requalified."""
import bpy,sys,json,hashlib,importlib.util,collections,math,os,time,traceback,shutil,struct
import numpy as np
from pathlib import Path as P
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from io_scene_gltf2.blender.imp.node import BlenderNode
D=P('/tmp/cafe-tabletop-context-v1');E=D/'east-current';R=E/'offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb';N=P('/tmp/cafe-asset-lane/east34.floorplan.json')
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
def load(p,h):
 assert H(p)==h,(p,H(p),h);s=importlib.util.spec_from_file_location('exact_'+P(p).stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def jd(p):return json.loads(P(p).read_bytes())
def put(p,v):p.write_text(json.dumps(v,indent=2,allow_nan=False)+'\n')
def mem():
 a=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));assert a>=4500000 and shutil.disk_usage(D).free>=300*1024**2,('RESOURCE_HOLD',a,shutil.disk_usage(D).free)
def bvh(objects):
 verts=[];tris=[];owners=[];src=[]
 for o in objects:
  if o.type!='MESH':continue
  d=o.data;d.calc_loop_triangles();off=len(verts);vv=[tuple(o.matrix_world@v.co)for v in d.vertices];verts.extend(vv)
  for t in d.loop_triangles:
   ix=tuple(int(i)for i in t.vertices);tris.append(tuple(off+i for i in ix));owners.append(o);src.append([vv[i]for i in ix])
 return BVHTree.FromPolygons(verts,tris,all_triangles=True),owners,np.asarray(src,dtype=np.float64)
def own(o):
 if o is None:return 'world'
 if o.get('cgOnlyTabletopRole'):return str(o['cgOnlyTabletopRole'])
 if o.get('presentationContextOnly'):return 'context:'+str(o.get('sourceRole'))
 r=base.object_role(o)
 return str(r['sourceId'] or r['sourceProps'].get('facadeRole') or o.name)
def rb(t,o):return own(o[t[2]])if t[2]is not None else 'world'
def config(sc):
 return [sc.render.engine,sc.cycles.device,sc.cycles.samples,sc.cycles.seed,sc.cycles.use_denoising,sc.cycles.use_adaptive_sampling,sc.cycles.max_bounces,sc.cycles.diffuse_bounces,sc.cycles.glossy_bounces,sc.cycles.transmission_bounces,sc.render.threads_mode,sc.render.threads,sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage,sc.render.pixel_aspect_x,sc.render.pixel_aspect_y,sc.render.image_settings.file_format,sc.render.image_settings.color_mode,sc.render.image_settings.color_depth,sc.render.use_motion_blur,sc.render.use_persistent_data,sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure,sc.view_settings.gamma]
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('static','render')
mode=args[0];out=D/('detail-actual-'+mode);assert not out.exists();out.mkdir()
report={'terminal':'HOLD_EAST34_DETAIL_'+mode.upper(),'scope':'Separate fictional tabletop detail insert of unmodified East34 B-new-court scene. Not wide, real SKU, merchandise, stock, price, installation, physical support, optical, route or full video/quality approval.','nativeMutation':False,'historicalWideSourceHOLDsRetained':True,'frames':[]}
restore=None;original_fp=None
try:
 mem();assert bpy.app.version_string=='4.3.2'and H(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
 pins=jd(D/'detail-actual-pins.json')
 for p,h in pins.items():assert H(p)==h,(p,H(p),h)
 old=jd(E/'context-receipt.json');proof0=jd(E/'directed-import-receipt.json');pre=jd(D/'detail-seat2-source-screen.json');recipe=jd(D/'fictional-tabletop-recipe.json');assert pre['terminal']=='PASS_EAST34_SEPARATE_DETAIL_SEAT2_SOURCE_ONLY_SCREEN' and all(pre['candidates'][0]['gates'].values())and pre['originalNativeFixtures']==34
 assert all(jd(D/x)['terminal'].startswith('HOLD')for x in ('current-east-source-screen.json','foreground-seat2-source-screen.json','wide-signage-source-screen.json'))
 base=load(E/'static-bvh-probe.py',pins[str(E/'static-bvh-probe.py')]);audit=load(E/'audit_east_court_private_import.py',pins[str(E/'audit_east_court_private_import.py')]);precision=load(E/'apply_east_pane_precision.py',pins[str(E/'apply_east_pane_precision.py')]);ctx=load(E/'realize_east_context.py',pins[str(E/'realize_east_context.py')]);adj=load(E/'xfx3_adjacent23_25_diagnostic.py',pins[str(E/'xfx3_adjacent23_25_diagnostic.py')]);light=load(E/'render-lighting-v2.py',pins[str(E/'render-lighting-v2.py')])
 raw=R.read_bytes();j,buf=audit.raw.decode(raw);priv,lin=audit.raw.build(raw);assert lin==jd(E/'directed-raw-lineage.json')or json.loads(json.dumps(lin))==jd(E/'directed-raw-lineage.json');assert hashlib.sha256(priv).hexdigest()==pre['privateDirectedSourceSHA'];p=out/'private-import-only.glb';p.write_bytes(priv);del priv,lin
 original=BlenderNode.create_object;mapping={}
 def capture(g,vnode_id):
  o=original(g,vnode_id)
  if isinstance(vnode_id,int):assert vnode_id not in mapping;mapping[vnode_id]=o
  return o
 BlenderNode.create_object=staticmethod(capture)
 try:actual=audit.imported(p,j)
 finally:BlenderNode.create_object=staticmethod(original)
 refs={x['node']:x for x in proof0['rows']};lines={x['node']:x for x in proof0['lineRows']};assert set(actual)==set(refs)|set(lines)
 for i,x in actual.items():
  if i in lines:assert audit.digest(x['edges'])==lines[i]['B']==lines[i]['rawEndpointSha256']and x['materialSource']==lines[i]['materialSource']
  else:assert audit.digest(x['faces'])==refs[i]['B']and audit.digest(x['positions'])==refs[i]['rawDirectedPosition']and x['materialSource']==refs[i]['materialSource']
 del actual,raw
 imported=list(bpy.context.scene.objects);original_fp=base.digest(imported)
 pc,restore=precision.apply(imported,base,j,buf,audit.raw,mapping,E/'pane-diag.json',E/'opening.json')
 assert restore is not None and pc==jd(E/'pane-precision-receipt.json')['candidate']and base.digest(imported)==old['sourceFingerprint']==pc['newEvaluatedFingerprint']
 oldsite,newsite,ctxr=ctx.realize(imported,base,E/'site3-descriptor.json',E/'site3-context-geometry.json',E/'east-court-context-source-v1.json')
 assert ctxr['oldContextFingerprint']==old['priorContextFingerprint']and ctxr['newContextFingerprint']==old['newContextFingerprint']
 source=imported+oldsite+newsite;scene=bpy.context.scene;srcfp=base.digest(source);supp=light.supplemental(source);assert sum(o.type=='MESH'for o in source)==987 and not any(o.type in ('LIGHT','CAMERA')for o in source)
 # Historical exact anchor receipt is verified; this experiment reuses unchanged source+rig and separately checks detail camera/geometry, not rerunning prior route/anchor admission.
 a=jd(E/'light-anchors.json');assert a['sourceFingerprint']==old['sourceFingerprint'] and a['A1Exact']and a['sideAnchorsAllPass']and a['nonSideAnchorsAllPass']
 scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
 proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))];pf=jd(E/'source-preflight.receipt.json');q=pf['newVirtualLights'];added=[light.new_light(scene,x,adj)for x in q]
 def rig():return {'world':[.65,.65,.65,.45],'oldW1Lights':[adj.oldrecord(z)for z in lights],'kitchenProxies':[adj.proxyrecord(z)for z in proxies],'eightVirtual':[light.light_row(z,x,adj)for z,x in zip(added,q)]}
 assert rig()==old['referenceRig'];adj.configure(scene);scene.render.use_persistent_data=False;assert config(scene)==old['settingsTuple']
 eye=Vector(pre['cameraPose']['eyeWorldM']);aim=Vector(pre['cameraPose']['aimWorldM']);F=(aim-eye).normalized();RT=F.cross(Vector((0,0,1))).normalized();UP=RT.cross(F).normalized();tan=18/35
 cd=bpy.data.cameras.new('EAST34 separate fictional tabletop detail');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.lens=35;cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.clip_end=1000;cam.location=eye;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=F.to_track_quat('-Z','Y');bpy.context.view_layer.update()
 matcam=tuple(map(tuple,cam.matrix_world));lens=(cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.sensor_fit)
 assert (cam.matrix_world.translation-eye).length<=2e-6 and ((cam.matrix_world.to_quaternion()@Vector((0,0,-1)))-F).length<=2e-6
 target=pre['selected'];center=Vector(pre['candidates'][0]['sourceTrayCenterWorldM']);names=[v['name']for v in recipe['props']];assert target=='fixture-fictional-cafe-morning-light-seat2-t'
 # Original closed recipe geometry only, no textures or native metadata.
 col=bpy.data.collections.new('CG_ONLY_EAST34_FICTIONAL_TABLETOP');scene.collection.children.link(col);props=[]
 for v in recipe['props']:
  name=v['name'];assert bpy.data.objects.get(name)is None
  me=bpy.data.meshes.new(name+'__mesh');me.from_pydata(v['verticesLocalM'],[],v['faces']);me.update();me.calc_loop_triangles();assert len(me.loop_triangles)==v['triangleCount']
  ob=bpy.data.objects.new(name,me);col.objects.link(ob);ob.location=center;ob['cgOnlyTabletopRole']=name;ob['referenceHostId']=target;ob['presentationContextOnly']=True
  m=bpy.data.materials.new(name+'__mat');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');mr=v['material'];r=tuple(ctx.lin(int(mr['sRGB'][i:i+2],16)/255)for i in (1,3,5));bs.inputs['Base Color'].default_value=(*r,1);bs.inputs['Roughness'].default_value=mr['roughness'];bs.inputs['Metallic'].default_value=mr['metallic'];m.diffuse_color=(*r,1);me.materials.append(m)
  assert not any(getattr(node,'image',None)for node in m.node_tree.nodes)
  props.append(ob)
 bpy.context.view_layer.update();assert sum(len(o.data.loop_triangles)for o in props)==1344
 propfp=base.digest(props);prop_supp=light.supplemental(props)
 def guard(on):
  bpy.context.view_layer.update();assert config(scene)==old['settingsTuple']and rig()==old['referenceRig']and scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matcam and (cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.sensor_fit)==lens
  assert base.digest(source)==srcfp and light.supplemental(source)==supp and len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==991 and all(not o.hide_render for o in source)
  assert np.max(np.abs(np.array(bg.inputs[0].default_value)-[.65,.65,.65,1]))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6
  assert all(o.hide_render== (not on)for o in props)and light.supplemental(props)==prop_supp and base.digest(props)==(propfp if on else prop_hidden)
 sb,so,st=bvh(source);pb,po,pt=bvh(props);assert len(st)==190800 and len(pt)==1344
 support=[]
 for x in(-.10,0,.10):
  for y in(-.06,0,.06):
   hit=sb.ray_cast(center+Vector((x,y,.10)),Vector((0,0,-1)),.2);assert rb(hit,so)==target and abs(hit[0].z-.75)<=2e-5;support.append([list(hit[0]),rb(hit,so),float(hit[3])])
 # Physical contact not claimed: only same host coplanar geometric contacts.
 lo,hi=pt.min((0,1)),pt.max((0,1));volume=np.all(np.minimum(st.max(1),hi)-np.maximum(st.min(1),lo)>1e-6,axis=1);assert not volume.any()
 overlaps=sb.overlap(pb);assert all(own(so[i])==target and np.max(abs(st[i,:,2]-.75))<=2e-5 and np.min(pt[j,:,2])>=.75-2e-5 for i,j in overlaps)
 # Actual ordered mesh vertices, palette and round-trip source role check.
 for ob,v in zip(props,recipe['props']):
  expect=np.asarray(v['verticesLocalM'])+np.asarray(center);got=np.array([list(ob.matrix_world@x.co)for x in ob.data.vertices])
  assert np.max(abs(got-expect))<=2e-6 and [list(t.vertices)for t in ob.data.loop_triangles]==v['faces'] and own(ob)==v['name']
  bs=ob.data.materials[0].node_tree.nodes.get('Principled BSDF');rm=v['material'];assert max(abs(bs.inputs['Base Color'].default_value[k]-ctx.lin(int(rm['sRGB'][1+k*2:3+k*2],16)/255))for k in range(3))<1e-6 and abs(bs.inputs['Roughness'].default_value-rm['roughness'])<1e-6
 near=[sb.ray_cast(eye,d.normalized(),.35)[0]is None for d in [F,*[F+sx*RT*tan+sy*UP*tan*9/16 for sx in(-1,1)for sy in(-1,1)]]];nearest=sb.find_nearest(eye)[3]
 vv=pt.reshape(-1,3)-np.asarray(eye);dep=vv@np.asarray(F);assert dep.min()>.05;xy=np.column_stack(((1+vv@np.asarray(RT)/(dep*tan))*320,(1-vv@np.asarray(UP)/(dep*tan*9/16))*180));bounds=[xy.min(0).tolist(),xy.max(0).tolist()];margin=min(bounds[0][0],bounds[0][1],640-bounds[1][0],360-bounds[1][1])
 nativeNames=sorted({own(o)for o in so}|{'world'});ids={k:i for i,k in enumerate(nativeNames)};native=np.zeros((360,640),np.int16);new=np.full_like(native,-1);host=np.zeros_like(native,bool);protected=host.copy();floor=host.copy();intercept=collections.Counter()
 for y in range(360):
  for x in range(640):
   d=(F+RT*((x+.5)/320-1)*tan+UP*(1-(y+.5)/180)*tan*9/16).normalized();a=sb.ray_cast(eye,d,100);b=pb.ray_cast(eye,d,100);r=rb(a,so);native[y,x]=ids[r];host[y,x]=r==target;floor[y,x]=r=='Shell_Floor';protected[y,x]=r!=target and r.startswith(('fixture-','opening-'))
   if b[2]is not None and(a[2]is None or b[3]<a[3]-1e-6):new[y,x]=names.index(rb(b,po));intercept[r]+=1
 pix=new>=0;counts={n:int((new==i).sum())for i,n in enumerate(names)};ret=100*float((host&~pix).sum()/host.sum());gates={'support9':len(support)==9,'volumeOverlap0':not volume.any(),'sameTableOnly':set(intercept)=={target},'hostRetain90':ret>=90,'frameMargin12':margin>=12,'sourceNear5AndEye230':all(near)and nearest>=.23,'newMin100':int(pix.sum())>=100,'trayMin30':counts[names[0]]>=30,'saucerMin10':counts[names[1]]>=10,'cupMin20':counts[names[2]]>=20,'napkinMin8':counts[names[3]]>=8}
 vals={'support9':support,'coplanarOverlapPairs':len(overlaps),'volumeOverlapTriangles':int(volume.sum()),'newPixels':int(pix.sum()),'byProp':counts,'intercept':dict(intercept),'originalHostPixels':int(host.sum()),'hostRetainedPercent':ret,'frameBoundsPx':bounds,'frameMarginPx':margin,'nearFive':near,'actualNearestM':nearest,'protectedPixels':int(protected.sum()),'floorPixels':int(floor.sum())}
 # Source prediction not altered. Actual owner independent gates are authority; discrepancy quantified.
 prior=np.load(D/'detail-seat2-source-screen-masks.npz',allow_pickle=False);vals['sourcePredictionMaskDiffPixels']=int((prior[target]!=pix).sum())
 np.savez_compressed(out/'masks.npz',native=native,roleNames=np.asarray(nativeNames),new=new,propNames=np.asarray(names),host=host,protected=protected,floor=floor)
 report.update(actualStaticValues=vals,actualStaticGates=gates,maskSHA=H(out/'masks.npz'),sourceFingerprint=old['sourceFingerprint'],oldContextFingerprint=old['priorContextFingerprint'],newContextFingerprint=old['newContextFingerprint'],combinedSourceFingerprint=srcfp,sourceSupplementalFingerprint=supp,propFingerprint=propfp,settings=config(scene),rig=rig(),historicalWideSHA=H(E/'B-new-court.png'),camera=pre['cameraPose'])
 put(out/'receipt.json',report);assert all(gates.values())and protected.sum()>=100 and floor.sum()>=100
 for o in props:o.hide_render=True
 bpy.context.view_layer.update();prop_hidden=base.digest(props);guard(False)
 if mode=='render':
  pr=jd(D/'detail-actual-static/receipt.json');assert pr['terminal']=='PASS_EAST34_DETAIL_ACTUAL_STATIC_ONLY' and pr['actualStaticValues']==vals and pr['actualStaticGates']==gates and pr['combinedSourceFingerprint']==srcfp and pr['propFingerprint']==propfp
  z=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False);m=np.load(out/'masks.npz',allow_pickle=False);assert set(z.files)==set(m.files)and all(np.array_equal(z[k],m[k])for k in z.files)
  for arm,on in [('A0',False),('B',True),('A1',False)]:
   mem()
   for o in props:o.hide_render=not on
   guard(on);p=out/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard(on);raw=p.read_bytes();rgb=adj.decode_rgb(raw)
   report['frames'].append({'arm':arm,'bytes':len(raw),'pngSha256':H(p),'decodedRgbSha256':hashlib.sha256(rgb).hexdigest(),'seconds':dt});put(out/'receipt.json',report)
  assert report['frames'][0]['decodedRgbSha256']==report['frames'][2]['decodedRgbSha256']
  report['terminal']='CAPTURED_EAST34_DETAIL_TRIAD_PENDING_INDEPENDENT'
 else:report['terminal']='PASS_EAST34_DETAIL_ACTUAL_STATIC_ONLY'
 for p0,h in pins.items():assert H(p0)==h
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_DETAIL_'+mode.upper())
finally:
 if restore is not None:
  try:restore();assert base.digest(imported)==original_fp;report['privatePrecisionA1Exact']=True
  except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_DETAIL_'+mode.upper())
put(out/'receipt.json',report);print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith(('PASS_','CAPTURED_'))else 2)
