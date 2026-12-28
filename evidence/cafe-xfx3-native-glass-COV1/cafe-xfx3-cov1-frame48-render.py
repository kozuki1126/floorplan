#!/usr/bin/env python3
"""COV1 actual frame48 exact A0/B/A1 coverage factor only; strict HOLD, no native/quality/video admission."""
import argparse,hashlib,importlib.util,json,math,os,sys,time,struct,copy
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
CINEMATIC='2139598adeb5156f86aedede707523cb6aa50fc1d12518e72fcd0abdfcbf35a4';ADJ_METHOD='fe9fcfc7cbfdc5c1d3bcc799bc35ed3ecd523f28e7ca1c24ac3768c612daae24';STATIC='5142d1e470f6c4be168580bb4b8a45c43f80709b5d397820c0385f4d6e39c645';HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS';W=640;HH=360
AUDIT='d0b7cc997bc5fa00045cf34038ba05cf68e1cf76040c04f26408db64aee91def'
IMPORT='8d26e19cea526bc3715fd6a96e1002d1a45e30d120eced4097509d3b5dbca194'
CANDIDATE='078192ef67382c9b57ba7abb6af1f513f7c26d89a5be19bb6d539fa2a1a8f56b'
CHECKPOINT='a5a38d6b148aeff2246530d6b0e83a5ab67114e71b1df8802fb897d22bc9edb6'
OLDPNG='186745b38d7915b38a105e3f30e5d02a74f5a452a4da980cca66b84fe366281e'
ROI_GIT='a47c4b43a2e4f3079d76b402fee63a94f9e01389'
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(v,why):
 if not v:raise ValueError(why)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def module(n,p,h):
 exact(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def live_snapshot(imported,au):
 rows={};mats={};targets={};tri=0
 for o in imported:
  row=dict(type=o.type,parent=o.parent.name if o.parent else None,matrix=[float(x)for r in o.matrix_world for x in r],hideRender=o.hide_render,props={k:au.cv(o[k])for k in sorted(o.keys())})
  if o.type=='MESH':
   gg=au.geo(o);tri+=gg['tris'];row['mesh']=gg;row['slots']=[s.material.name if s.material else None for s in o.material_slots]
   for s in o.material_slots:
    m=s.material
    if m:
     mats[m.name]=m
     if au.owner(o)in au.OWN and m.get('materialDefinitionId')=='mat_glass_clear':
      need(au.owner(o)not in targets and len(o.material_slots)==1 and gg['tris']==12,'one true native pane')
      targets[au.owner(o)]=(o,m)
  need(o.name not in rows,'source object IDs unique');rows[o.name]=row
 need(set(targets)==au.OWN and len({m.name for o,m in targets.values()})==2,'two unique target glass')
 info={};names=set()
 for k,(o,m)in targets.items():
  bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'native glass single BSDF');b=bs[0]
  vals={x:au.cv(b.inputs[x].default_value)for x in ('Base Color','Alpha','Transmission Weight','Roughness','Metallic','IOR')};links={x:b.inputs[x].is_linked for x in vals};need(not any(links.values()),'direct physical inputs only')
  info[k]=dict(object=o.name,material=m.name,shaderInputs=vals,shaderLinked=links,surface=m.surface_render_method,viewportAlpha=float(m.diffuse_color[3]),shader=au.material(m));names.add(m.name)
 need(all(sum(n==m.name for row in rows.values() for n in row.get('slots',[]))==1 for o,m in targets.values()),'target materials unique users')
 other={k:au.material(m)for k,m in mats.items()if k not in names}
 return dict(sourceSceneObjectCount=len(imported),sourceMeshCount=sum(o.type=='MESH'for o in imported),importedTriangleCount=tri,objectGeometryTransformFingerprint=au.digest(rows),allOtherMaterialFingerprint=au.digest(other),target=info,nonTargetMaterialCount=len(other)),targets
def rgba_chunks(b):
 chunks=[];i=8
 while i<len(b):
  size,kind=struct.unpack_from('>I4s',b,i);q=b[i+8:i+8+size];chunks.append((kind,q));i+=12+size
 need(i==len(b),'PNG parse');return chunks
def pixel_stats(rgb,rect):
 x0,y0,x1,y1=rect;a=np.frombuffer(rgb,np.uint8).reshape(HH,W,3)[y0:y1+1,x0:x1+1].astype(float);v=a@np.array([.2126,.7152,.0722])
 hp=np.abs(v[1:-1,1:-1]-(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4)
 return dict(medianLuma=float(np.median(v)),medianRGB=np.median(a,axis=(0,1)).tolist(),medianLocalHighpass=float(np.median(hp)),p90LocalHighpass=float(np.percentile(hp,90)),nearWhite=int(np.sum(np.all(a>=245,axis=2))),whitemask=np.all(a>=245,axis=2))
def main():
 raw=sys.argv[sys.argv.index('--')+1:];cin=module('cinematic_exact',Path(raw[raw.index('--cinematic-gate')+1]),CINEMATIC);g=cin.module(Path(raw[raw.index('--prior48-gate')+1]));adj=module('adjacent_exact',Path(raw[raw.index('--adjacent-method')+1]),ADJ_METHOD)
 p=argparse.ArgumentParser()
 for k in ('cinematic-gate','prior48-gate','adjacent-method'):p.add_argument('--'+k,type=Path,required=True)
 g.add_args(p)
 for k in ('old48-static','cinematic-sidecar','cinematic-math','cinematic-source-receipt','raw-projection','raw-rays','static-receipt','checkpoint','checkpoint-png','coverage-audit','import-receipt','candidate','roi-receipt','out'):p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args(raw);need(not a.out.exists()and not a.out.is_symlink(),'new private output');a.out.mkdir();rp=a.out/'receipt.json';o={'terminal':'HOLD','scope':'Two native pane coverage diagnostic only; fixed frame48, no source/native/ordinary/physical/site/visual/producer acceptance. Prior HOLD retained.','visualFidelity':HOLD,'frames':[],**FLAGS};adj.receipt(rp,o)
 try:
  au=module('coverage_exact_import_audit',a.coverage_audit,AUDIT);imp=json.loads(exact(a.import_receipt,IMPORT));exact(a.candidate,CANDIDATE);need(imp['terminal']=='PASS_ACTUAL_CAFE_TWO_NATIVE_GLASS_COVERAGE_IMPORT_ONLY_NOT_RENDERED' and imp['sourceA']==g.SCENE and imp['sourceB']==CANDIDATE and imp['allGeometryAndNonTargetMaterialExact'] and imp['allTargetGraphLinksAndPhysicalParametersExactExceptCoverage'],'actual import evidence')
  roi_b=a.roi_receipt.read_bytes();need(gitsha(roi_b)==ROI_GIT,'source fixed ROI exact');rr=json.loads(roi_b);need(rr['imageSha']==OLDPNG and rr['sourceSceneSha']==g.SCENE and len(rr['roiSourceWitnesses'])==4,'ROI source scope')
  cp=json.loads(exact(a.checkpoint,CHECKPOINT));oldpng=exact(a.checkpoint_png,OLDPNG);need(cp['frames'][0]['index']==48 and cp['visualFidelity']==HOLD,'historical frame48 checkpoint')
  old=json.loads(exact(a.static_receipt,STATIC));fresh,base,imported,poses=cin.static_gate(a,g);need(canonical(fresh)==canonical(old),'fresh exact full static camera/source gate')
  prior=json.loads(exact(a.local_light_receipt,g.REFERENCE_PINS['localLightReceipt']));oldimport=json.loads(exact(a.import_reference,g.REFERENCE_PINS['importReference']));emit=adj.emitter_recheck(imported,base,prior,oldimport);scene=bpy.context.scene;initial=base.digest(imported);need(initial==g.FP==cp['importedFingerprint'],'source baseline import exact');mesh_count=sum(x.type=='MESH'for x in imported)
  baseline,targets=live_snapshot(imported,au);need(baseline==imp['A'],'fresh actual source full imported audit exact A')
  # Independent actual geometric first-hit witness for all fixed target corners/center. Native glass opaque coverage change does not change BVH.
  def build_tree():
   verts=[];tris=[];roles=[]
   for obj in imported:
    if obj.type!='MESH':continue
    obj.data.calc_loop_triangles();start=len(verts);verts.extend(tuple(obj.matrix_world@v.co)for v in obj.data.vertices);tris.extend(tuple(start+i for i in t.vertices)for t in obj.data.loop_triangles);roles.extend([obj.name]*len(obj.data.loop_triangles))
   tree=BVHTree.FromPolygons(verts,tris,all_triangles=True);need(len(tris)==imp['A']['importedTriangleCount'],'exact actual geometry BVH')
   return tree,roles
  tree,roles=build_tree()
  pose=poses['frames'][48];need(pose==cp['frames'][0]['pose'],'exact historical pose');E=Vector(pose['blenderEyeM']);F=Vector(pose['blenderForward']);U=Vector(pose['blenderUp']);R=F.cross(U);HF=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);VF=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
  def ray(x,y):
   d=(F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF).normalized();p,n,j,dist=tree.ray_cast(E,d,100)
   return None if p is None else dict(object=roles[j],pointM=adj.vec(p),distanceM=float(dist))
  rays=[]
  for z in rr['roiSourceWitnesses']:
   owner='opening-fictional-cafe-morning-light-left'if z['material']==168 else 'opening-fictional-cafe-morning-light-right';obj=targets[owner][0]
   for q in z['samples']:
    x,y=q['pixel'];h=ray(x,y);rawhit=q['firstHit'];need(h and h['object']==obj.name and max(abs(a-b)for a,b in zip(h['pointM'],rawhit['pointM']))<=.00002,'target actual role/point exact source ray')
    rays.append(dict(roi=z['name'],pixel=[x,y],hit=h))
  need(len(rays)==20,'exact 20 target witnesses')
  controls=[]
  for x,y in [(30,30),(610,30),(330,196),(370,195),(180,245),(280,115)]:
   controls.append(dict(center=[x,y],firstHits=[dict(pixel=[xx,yy],hit=ray(xx,yy))for yy in range(y-1,y+2)for xx in range(x-1,x+2)]))
  o.update({'targetSourceRays':rays,'fixedControls':controls,'referenceImportSHA':IMPORT,'rawCandidateSHA':CANDIDATE,'oldCheckpointSHA':CHECKPOINT})
  scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))];proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))]
  fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies];need(fixed==prior['settings']['oldW1Lights']==cp['priorReferenceRig']['lights'] and pr==prior['analyticProxies']==cp['priorReferenceRig']['proxies'],'prior rig exact')
  adj.configure(scene);scene.cycles.samples=64;need(not scene.cycles.use_denoising and scene.cycles.samples==64,'raw64spp exact')
  cd=bpy.data.cameras.new('XFX3 cinematic representative still');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;actual=adj.set_camera(scene,cam,pose);need(actual==cp['frames'][0]['actualCamera'],'actual camera exact checkpoint')
  def world_state():
   b=scene.world.node_tree.nodes['Background'];return [adj.vec(b.inputs[0].default_value),float(b.inputs[1].default_value)]
  def render_state():return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  def camera_state():return (tuple(tuple(r)for r in cam.matrix_world),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  wf=world_state();rf=render_state();cf=camera_state()
  def guard(arm):
   ss,_=live_snapshot(imported,au);need(ss==imp[arm],'actual complete material/geometry snapshot equals pinned import '+arm)
   if arm=='A':need(base.digest(imported)==initial==g.FP,'restored original exact source digest')
   need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and sum(x.type=='MESH'for x in scene.objects)==mesh_count and sum(x.type=='LIGHT'for x in scene.objects)==6 and scene.frame_current==1 and world_state()==wf and render_state()==rf and scene.camera==cam and camera_state()==cf,'source rig/camera/renderer exact')
   need(sha(a.scene.read_bytes())==g.SCENE and sha(a.candidate.read_bytes())==CANDIDATE,'original source and candidate raw unchanged')
  def apply(arm):
   # Use actual imported target B material snapshot semantics, no reimport of modified non-target objects.
   for k,(obj,m)in targets.items():
    want=imp[arm]['target'][k];b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Alpha'].default_value=want['shaderInputs']['Alpha'];m.surface_render_method=want['surface'];dc=list(m.diffuse_color);dc[3]=want['viewportAlpha'];m.diffuse_color=dc
   bpy.context.view_layer.update();guard(arm)
   fresh_tree,fresh_roles=build_tree()
   def fresh_ray(x,y):
    d=(F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF).normalized();pp,nn,jj,dd=fresh_tree.ray_cast(E,d,100)
    return None if pp is None else dict(object=fresh_roles[jj],pointM=adj.vec(pp),distanceM=float(dd))
   need(all(fresh_ray(*q['pixel'])==q['hit']for q in rays) and all(fresh_ray(*q['pixel'])==q['hit']for z in controls for q in z['firstHits']),'fresh A/B actual target/control rays exact '+arm)
  o.update({'priorReferenceRig':cp['priorReferenceRig'],'settings':cp['settings'],'source':fresh['source'],'oldVisualHold':HOLD,'materialCGOnlyMapping':'Applied direct A/B coverage values to original isolated two materials and required full live snapshot exact actual import receipt A/B; no change to raw/native source.'});adj.receipt(rp,o)
  import walkthrough_frame_ledger_v1 as ledger
  def render(arm,name):
   apply(arm);png=a.out/(name+'.png');need(not png.exists(),'fresh image');scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard(arm);b=ledger.safe_read(png,ledger.PNG_MAX);st=ledger.png_structure(b,W,HH);rgb=adj.decode_rgb(b);o['frames'].append(dict(arm=name,png=st,decodedRGBSHA256=sha(rgb),elapsedSeconds=dt));adj.receipt(rp,o);return rgb,b
  AR,AP=render('A','A0-original-coverage');need(AR==adj.decode_rgb(oldpng),'fresh A0 exact historical frame48 decoded RGB')
  BR,BP=render('B','B-two-native-panes-full-coverage')
  rows=[]
  for z in rr['roiSourceWitnesses']:
   q=z['roi13x13'];x=pixel_stats(AR,q);y=pixel_stats(BR,q);new=int(np.sum(y.pop('whitemask')&~x.pop('whitemask')))
   ratio=y['medianLuma']/x['medianLuma'];gain=1-y['p90LocalHighpass']/x['p90LocalHighpass']
   rows.append(dict(name=z['name'],material=z['material'],ROI=q,A0=x,B=y,relativeP90Reduction=gain,medianLumaRatio=ratio,newNearWhitePixels=new,patchPass=.75<=ratio<=1.25 and new<=1))
  windows={str(mi):float(np.median([q['relativeP90Reduction']for q in rows if q['material']==mi]))for mi in (168,170)}
  aa=np.frombuffer(AR,np.uint8).reshape(HH,W,3);bb=np.frombuffer(BR,np.uint8).reshape(HH,W,3);cs=[]
  for z in controls:
   x,y=z['center'];q=aa[y-1:y+2,x-1:x+2];v=bb[y-1:y+2,x-1:x+2];cs.append(dict(center=[x,y],exactRGB=bool(np.array_equal(q,v)),changedPixels=int(np.sum(np.any(q!=v,axis=2)))))
  local=all(q['patchPass']for q in rows)and all(v>=.2 for v in windows.values())and all(q['exactRGB']for q in cs)
  o['localAudit']=dict(ROIs=rows,windowMedianP90Reduction=windows,controls=cs,allLocalPASS=local,scope='Highpass diagnostic only, no optical/quality claim');adj.receipt(rp,o)
  need(local,'fixed glass/control local gate HOLD')
  A1R,A1P=render('A','A1-original-restored');need(A1R==AR,'A0/A1 decoded RGB exact');aa=rgba_chunks(AP);bb=rgba_chunks(A1P);need([q for q in aa if q[0]==b'IDAT']==[q for q in bb if q[0]==b'IDAT'],'A0/A1 IDAT exact')
  o.update(terminal='PASS_LOCAL_COV1_GLASS_COVERAGE_ONLY_WHOLE_VISUAL_HOLD',a0a1DecodedRGBExact=True,a0a1IDATExact=True)
 except Exception as e:o.update(terminal='HOLD_COV1_ACTUAL_GLASS_OR_CONTROL',issue=str(e))
 adj.receipt(rp,o);print(o['terminal'],o.get('issue'));return 0 if o['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
