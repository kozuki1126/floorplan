#!/usr/bin/env python3
"""TREC1 actual frame228 exact A0/B/A1 apron material assignment only; strict HOLD, no native/quality/video admission."""
import argparse,hashlib,importlib.util,json,math,os,sys,time,struct,copy
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
CINEMATIC='2139598adeb5156f86aedede707523cb6aa50fc1d12518e72fcd0abdfcbf35a4';ADJ_METHOD='fe9fcfc7cbfdc5c1d3bcc799bc35ed3ecd523f28e7ca1c24ac3768c612daae24';STATIC='5142d1e470f6c4be168580bb4b8a45c43f80709b5d397820c0385f4d6e39c645';HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS';W=640;HH=360
AUDIT='d0b7cc997bc5fa00045cf34038ba05cf68e1cf76040c04f26408db64aee91def'
IMPORT='cebf65bdd8e13793c6ca2b5160a452e10053e734cfe82c0f0b97830ee9b3e998'
CANDIDATE='aa259d8dc776c79a34d23b0b3f215f9b86cf8208bec369b1251856b19bb00479'
CHECKPOINT='8b1010a6ed76db7a1cf55df0a641aac5c9e52ff07c8a85d55dff946530ed6964'
OLDPNG='2db4ed65e6d3987160730800f0a1f6e3ba502f8b6133d42e0bb788faf658e8c9'
ROI_GIT='37f93c0c1b6ef518a2df50ad9329560b0f2c2916'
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
OWNER='fixture-fictional-cafe-morning-light-pickup-table-reference';FRAME='Satin steel frame and round legs';TOP='Satin SUS430 worktop reference'
def key(q):
 z=tuple(q);return min(z,z[1:]+z[:1],z[2:]+z[:2])
def live_snapshot(imported,arm,h):
 objects=list(imported);rows={};mats={};target=[];tri=0
 for o in objects:
  row=dict(type=o.type,parent=o.parent.name if o.parent else None,matrix=[float(v)for u in o.matrix_world for v in u],hideRender=o.hide_render,props={k:h.cv(o[k])for k in sorted(o.keys())})
  if o.type=='MESH':
   geo=h.geo(o);tri+=geo['tris'];slots=[s.material.name if s.material else None for s in o.material_slots];row['mesh']=geo;row['slots']=slots
   for s in o.material_slots:
    if s.material:mats[s.material.name]=s.material
   if h.owner(o)==OWNER and o.name.startswith('Batch_Satin_steel_frame_and_round_legs'):
    need(FRAME in slots,'frame bound source material');target.append((o,row))
    continue
  need(o.name not in rows,'unique source object names');rows[o.name]=row
 need(len(target)==1 and not any(o.type in ('CAMERA','LIGHT')for o in objects),'one frame source target object')
 obj,row=target[0];d=obj.data;d.calc_loop_triangles();need(len(d.loop_triangles)==808,'actual target triangle count')
 slots=row.pop('slots');row.pop('mesh')
 need(set(slots)==({FRAME}if arm=='A'else {FRAME,TOP}),'exact expected target slot material roster')
 alltri=[];apron=[];others=[];sourceComponents=[]
 for t in d.loop_triangles:
  p=[obj.matrix_world@d.vertices[i].co for i in t.vertices];z=[v[2]for v in p]
  selected=min(z)>=.809999 and max(z)<=.848601
  mat=obj.material_slots[d.polygons[t.polygon_index].material_index].material.name
  need(mat==(TOP if selected and arm=='B'else FRAME),'only exact apron faces may change material')
  cr=[]
  for v,loop in zip(p,t.loops):
   n=d.corner_normals[loop].vector
   uv=tuple(tuple(float(c)for c in l.data[loop].uv)for l in d.uv_layers)
   cr.append((tuple(float(c)for c in v),tuple(float(c)for c in n),uv))
  k=key(cr);alltri.append(k)
  if selected:apron.append(k)
  else:others.append(k)
 need(len(apron)==48 and len(others)==760,'exact 48/760 faces')
 # Physical apron four-box identity in actual world coordinates, geometric-only. Weld split vertices.
 groups=[];seen={};par=list(range(len(apron)))
 def rep(i):
  while par[i]!=i:par[i]=par[par[i]];i=par[i]
  return i
 for i,t in enumerate(apron):
  for x in t:
   k=x[0]
   if k in seen:par[rep(i)]=rep(seen[k])
   else:seen[k]=i
 dct={}
 for i in range(len(apron)):dct.setdefault(rep(i),[]).append(i)
 need(sorted(map(len,dct.values()))==[12,12,12,12],'four exact closed box triangle groups')
 for ix in dct.values():
  q=[v[0]for i in ix for v in apron[i]];groups.append(dict(triangles=len(ix),boundsM=[[min(p[k]for p in q)for k in range(3)],[max(p[k]for p in q)for k in range(3)]]))
 groups=sorted(groups,key=lambda q:q['boundsM'])
 allmats={k:h.material(m)for k,m in mats.items()}
 need(set((FRAME,TOP))<=set(allmats),'both existing source materials')
 return dict(objects=len(objects),meshObjects=sum(o.type=='MESH'for o in objects),sourceTriangles=tri,nonTargetObjectFingerprint=h.digest(rows),allMaterialGraphFingerprint=h.digest(allmats),allMaterialCount=len(allmats),targetObject=obj.name,targetObjectIdentity=h.digest(row),targetTriangles=len(alltri),targetLocalNormalWorldTriangleFingerprint=h.digest(sorted(alltri)),targetApronGeometryFingerprint=h.digest(sorted(apron)),targetOtherFrameGeometryFingerprint=h.digest(sorted(others)),targetApronBoxes=groups,apronTriangles=len(apron),otherFrameTriangles=len(others),targetAssignment={'apron':TOP if arm=='B'else FRAME,'other':FRAME},sourceTopMaterial=allmats[TOP],sourceFrameMaterial=allmats[FRAME])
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
 for k in ('old48-static','cinematic-sidecar','cinematic-math','cinematic-source-receipt','raw-projection','raw-rays','static-receipt','checkpoint','checkpoint-png','geometry-audit','import-receipt','candidate','roi-receipt','out'):p.add_argument('--'+k,type=Path,required=True)
 for k in ('previous-hold','previous-a0','previous-b'):p.add_argument('--'+k,type=Path,required=True)
 args=p.parse_args(raw);need(not args.out.exists()and not args.out.is_symlink(),'new private output');args.out.mkdir();rp=args.out/'receipt.json';o={'terminal':'HOLD','scope':'48 original apron assignments diagnostic only; fixed frame228, no source/native/ordinary/physical/site/visual/producer acceptance. Prior HOLD retained.','visualFidelity':HOLD,'frames':[],**FLAGS};adj.receipt(rp,o)
 try:
  au=module('geometry_exact_import_audit',args.geometry_audit,AUDIT);imp=json.loads(exact(args.import_receipt,IMPORT));exact(args.candidate,CANDIDATE);need(imp['terminal']=='PASS_ACTUAL_TREC_48_APRON_ASSIGNMENTS_ONLY_NOT_RENDERED' and imp['sourceA']==g.SCENE and imp['sourceB']==CANDIDATE and imp['allNonTargetObjectsAndAllMaterialsExact'] and imp['targetGeometryAndTransformsExact'],'actual import evidence')
  roi_b=args.roi_receipt.read_bytes();need(gitsha(roi_b)==ROI_GIT,'source fixed ROI exact');rr=json.loads(roi_b);need(rr['imageSha']==OLDPNG and rr['sourceSceneSha']==g.SCENE and len(rr['apronTopFixedPatches'])==6,'ROI source scope')
  cp=json.loads(exact(args.checkpoint,CHECKPOINT));oldpng=exact(args.checkpoint_png,OLDPNG);need(cp['frames'][2]['index']==228 and cp['visualFidelity']==HOLD,'historical frame228 checkpoint')
  old=json.loads(exact(args.static_receipt,STATIC));fresh,base,imported,poses=cin.static_gate(args,g);need(canonical(fresh)==canonical(old),'fresh exact full static camera/source gate')
  prior=json.loads(exact(args.local_light_receipt,g.REFERENCE_PINS['localLightReceipt']));oldimport=json.loads(exact(args.import_reference,g.REFERENCE_PINS['importReference']));emit=adj.emitter_recheck(imported,base,prior,oldimport);scene=bpy.context.scene;initial=base.digest(imported);need(initial==g.FP==cp['importedFingerprint'],'source baseline import exact');mesh_count=sum(x.type=='MESH'for x in imported)
  baseline=live_snapshot(imported,'A',au);need(baseline==imp['A'],'fresh actual source full imported audit exact A')
  target=next(o for o in imported if o.name==baseline['targetObject']);top=[o for o in imported if o.type=='MESH' and au.owner(o)==OWNER and len(o.material_slots)==1 and o.material_slots[0].material.name==TOP];need(len(top)==1,'one source top object');top=top[0]
  target.data.calc_loop_triangles();selected={t.polygon_index for t in target.data.loop_triangles if min((target.matrix_world@target.data.vertices[i].co).z for i in t.vertices)>=.809999 and max((target.matrix_world@target.data.vertices[i].co).z for i in t.vertices)<=.848601};need(len(selected)==48 and all(len(target.data.polygons[i].vertices)==3 for i in selected),'48 exact source apron polygon indices');slots_before=[s.material for s in target.material_slots];need(len(slots_before)==1 and slots_before[0].name==FRAME,'one initial material slot');top_mat=top.material_slots[0].material
  # Independent actual geometric first-hit witness for all fixed target corners/center. Face material assignment does not change BVH.
  def build_tree():
   verts=[];tris=[];roles=[]
   for obj in imported:
    if obj.type!='MESH':continue
    obj.data.calc_loop_triangles();start=len(verts);verts.extend(tuple(obj.matrix_world@v.co)for v in obj.data.vertices);tris.extend(tuple(start+i for i in t.vertices)for t in obj.data.loop_triangles);roles.extend([(obj.name,t.polygon_index) for t in obj.data.loop_triangles])
   tree=BVHTree.FromPolygons(verts,tris,all_triangles=True);need(len(tris)==imp['A']['sourceTriangles'],'exact actual geometry BVH')
   return tree,roles
  tree,roles=build_tree()
  pose=poses['frames'][228];need(pose==cp['frames'][2]['pose'],'exact historical pose');E=Vector(pose['blenderEyeM']);F=Vector(pose['blenderForward']);U=Vector(pose['blenderUp']);R=F.cross(U);HF=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);VF=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
  def ray(x,y):
   d=(F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF).normalized();p,n,j,dist=tree.ray_cast(E,d,100)
   return None if p is None else dict(object=roles[j][0],polygon=roles[j][1],pointM=adj.vec(p),distanceM=float(dist))
  rays=[];controls=[]
  for z in rr['apronTopFixedPatches']:
   for role,obj in [('target',target),('topControl',top)]:
    q=z[role];hits=[]
    for v in q['rays']:
     x,y=v['pixel'];h=ray(x,y);need(h and h['object']==obj.name and (role!='target' or h['polygon'] in selected) and max(abs(a-b)for a,b in zip(h['pointM'],v['pointM']))<=.00002,'fixed source first hit exact '+role)
     hits.append(dict(pixel=[x,y],hit=h))
    if role=='target':rays.extend(hits)
    else:controls.append(dict(center=q['center'],firstHits=hits))
  need(len(rays)==54 and sum(len(v['firstHits']) for v in controls)==54,'108 exact target and top source rays')
  for x,y in [(125,265),(70,270),(210,250),(490,306),(300,306),(350,128)]:
   controls.append(dict(center=[x,y],firstHits=[dict(pixel=[xx,yy],hit=ray(xx,yy))for yy in range(y-1,y+2)for xx in range(x-1,x+2)]))
  o.update({'targetSourceRays':rays,'fixedControls':controls,'referenceImportSHA':IMPORT,'rawCandidateSHA':CANDIDATE,'oldCheckpointSHA':CHECKPOINT})
  scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))];proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))]
  fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies];need(fixed==prior['settings']['oldW1Lights']==cp['priorReferenceRig']['lights'] and pr==prior['analyticProxies']==cp['priorReferenceRig']['proxies'],'prior rig exact')
  adj.configure(scene);scene.cycles.samples=64;need(not scene.cycles.use_denoising and scene.cycles.samples==64,'raw64spp exact')
  cd=bpy.data.cameras.new('XFX3 cinematic representative still');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;actual=adj.set_camera(scene,cam,pose);need(actual==cp['frames'][2]['actualCamera'],'actual camera exact checkpoint')
  def world_state():
   b=scene.world.node_tree.nodes['Background'];return [adj.vec(b.inputs[0].default_value),float(b.inputs[1].default_value)]
  def render_state():return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  def camera_state():return (tuple(tuple(r)for r in cam.matrix_world),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  wf=world_state();rf=render_state();cf=camera_state()
  def guard(arm):
   ss=live_snapshot(imported,arm,au);need(ss==imp[arm],'actual complete material/geometry snapshot equals pinned import '+arm)
   if arm=='A':need(base.digest(imported)==initial==g.FP,'restored original exact source digest')
   need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and sum(x.type=='MESH'for x in scene.objects)==mesh_count and sum(x.type=='LIGHT'for x in scene.objects)==6 and scene.frame_current==1 and world_state()==wf and render_state()==rf and scene.camera==cam and camera_state()==cf,'source rig/camera/renderer exact')
   need(sha(args.scene.read_bytes())==g.SCENE and sha(args.candidate.read_bytes())==CANDIDATE,'original source and candidate raw unchanged')
  def apply(arm):
   # One-factor live assignment; no geometry/material graph changes. Restore A slot exactly.
   if arm=='B':
    need(len(target.data.materials)==1,'B begins at original slot roster')
    target.data.materials.append(top_mat)
    for i in selected:target.data.polygons[i].material_index=1
   elif len(target.data.materials)==2:
    for i in selected:target.data.polygons[i].material_index=0
    target.data.materials.pop(index=1)
   need([s.material for s in target.material_slots]==(slots_before+[top_mat] if arm=='B' else slots_before),'exact live slot roster')
   bpy.context.view_layer.update();guard(arm)
   fresh_tree,fresh_roles=build_tree()
   def fresh_ray(x,y):
    d=(F+R*((x+.5)/320-1)*HF+U*(1-(y+.5)/180)*VF).normalized();pp,nn,jj,dd=fresh_tree.ray_cast(E,d,100)
    return None if pp is None else dict(object=fresh_roles[jj][0],polygon=fresh_roles[jj][1],pointM=adj.vec(pp),distanceM=float(dd))
   need(all(fresh_ray(*q['pixel'])==q['hit']for q in rays) and all(fresh_ray(*q['pixel'])==q['hit']for z in controls for q in z['firstHits']),'fresh A/B actual target/control rays exact '+arm)
  o.update({'priorReferenceRig':cp['priorReferenceRig'],'settings':cp['settings'],'source':fresh['source'],'oldVisualHold':HOLD,'materialCGOnlyMapping':'Applied 48 original apron triangle assignments to pre-existing top material and checked full live snapshots against actual import receipt A/B; no geometry, source/native, lighting or material graph changes.'});adj.receipt(rp,o)
  import walkthrough_frame_ledger_v1 as ledger
  def render(arm,name):
   apply(arm);png=args.out/(name+'.png');need(not png.exists(),'fresh image');scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard(arm);b=ledger.safe_read(png,ledger.PNG_MAX);st=ledger.png_structure(b,W,HH);rgb=adj.decode_rgb(b);o['frames'].append(dict(arm=name,png=st,decodedRGBSHA256=sha(rgb),elapsedSeconds=dt));adj.receipt(rp,o);return rgb,b
  prior_hold=json.loads(exact(args.previous_hold,'53db47880737794f833f0442472e4c6884a00a081fce1a93fe9d89b21f38a613'))
  need(prior_hold['terminal']=='HOLD_TREC1_ACTUAL_APRON_OR_CONTROL' and prior_hold['issue']=="'numpy.ndarray' object has no attribute 'scene'" and len(prior_hold['frames'])==2 and prior_hold['localAudit']['allLocalPASS'],'exact prior local actual with runner-only restore HOLD')
  AP=exact(args.previous_a0,'eeb87edeed30f29e3fa6df8ad54702abd196eb4e47f2b422e156ac15f014632f');BP=exact(args.previous_b,'5db37e306980522d24bd3c483643bc4ae28da399a6526690300aec2c04891cd1')
  AR=adj.decode_rgb(AP);BR=adj.decode_rgb(BP)
  need(AR==adj.decode_rgb(oldpng) and sha(AR)==prior_hold['frames'][0]['decodedRGBSHA256'] and sha(BR)==prior_hold['frames'][1]['decodedRGBSHA256'],'prior A0/B literal decoded exact and historical A0')
  need(all(o[k]==prior_hold[k]for k in ('targetSourceRays','fixedControls','referenceImportSHA','rawCandidateSHA','oldCheckpointSHA','priorReferenceRig','settings','source','oldVisualHold')),'fresh exact source/rig/ray controls against prior A0/B')
  o['frames']=prior_hold['frames'];o['previousHOLDReceiptSHA']='53db47880737794f833f0442472e4c6884a00a081fce1a93fe9d89b21f38a613';o['resumedScope']='Previous actual A0/B exact retained; fresh process replay B live assignments then restore A1 and render only A1; original same-process HOLD remains.'
  apply('A');apply('B');adj.receipt(rp,o)
  aa=np.frombuffer(AR,np.uint8).reshape(HH,W,3);bb=np.frombuffer(BR,np.uint8).reshape(HH,W,3)
  def patch(a,c):
   x,y=c;return a[y-1:y+2,x-1:x+2].astype(float)
  def stats(p):
   m=np.median(p,axis=(0,1));return dict(rgb=m.tolist(),luma=float(np.median(p@np.array([.2126,.7152,.0722]))),chrom=(m/m.sum()).tolist())
  rows=[]
  for z in rr['apronTopFixedPatches']:
   c=z['target']['center'];u=z['topControl']['center'];a=patch(aa,c);b=patch(bb,c);t=patch(aa,u);sa=stats(a);sb=stats(b);st=stats(t)
   d0=float(np.linalg.norm(np.array(sa['chrom'])-np.array(st['chrom'])));d1=float(np.linalg.norm(np.array(sb['chrom'])-np.array(st['chrom'])))
   ratio=sb['luma']/sa['luma'];newwhite=int(np.sum(np.all(b>=245,axis=2)&~np.all(a>=245,axis=2)));newclip=int(np.sum(np.any((b==0)|(b==255),axis=2)&~np.any((a==0)|(a==255),axis=2)))
   rows.append(dict(center=c,topCenter=u,A0=sa,B=sb,top=st,medianMaxAbsRgbDelta=float(np.median(np.max(np.abs(a-b),axis=2))),chromDistanceA0=d0,chromDistanceB=d1,lumaRatio=ratio,newNearWhite=newwhite,newClipped=newclip,contrastA0=abs(st['luma']-sa['luma']),contrastB=abs(st['luma']-sb['luma'])))
  cs=[]
  for z in controls:
   c=z['center'];a=patch(aa,c);b=patch(bb,c);cs.append(dict(center=c,exactRGB=bool(np.array_equal(a,b)),changedPixels=int(np.sum(np.any(a!=b,axis=2)))))
  med=lambda k:float(np.median([v[k]for v in rows]))
  need(med('chromDistanceA0')>0 and med('contrastA0')>0,'nondegenerate fixed baseline')
  metrics=dict(changedPatchCount=sum(v['medianMaxAbsRgbDelta']>=3 for v in rows),medianChromaticityReduction=1-med('chromDistanceB')/med('chromDistanceA0'),medianContrastRetention=med('contrastB')/med('contrastA0'),allLumaClipPASS=all(.75<=v['lumaRatio']<=1.25 and v['newNearWhite']==0 and v['newClipped']==0 for v in rows),allControlsExact=all(v['exactRGB']for v in cs))
  local=metrics['changedPatchCount']>=4 and metrics['medianChromaticityReduction']>=.10 and metrics['medianContrastRetention']>=.50 and metrics['allLumaClipPASS'] and metrics['allControlsExact']
  o['localAudit']=dict(ROIs=rows,controls=cs,metrics=metrics,allLocalPASS=local,scope='Source material continuity diagnostic only; no physical finish/whole quality claim');adj.receipt(rp,o)
  need(local and o['localAudit']==prior_hold['localAudit'],'fixed actual apron material continuity/control exactly recomputed from original A0/B or HOLD')
  A1R,A1P=render('A','A1-original-restored');need(A1R==AR,'A0/A1 decoded RGB exact');aa=rgba_chunks(AP);bb=rgba_chunks(A1P);need([q for q in aa if q[0]==b'IDAT']==[q for q in bb if q[0]==b'IDAT'],'A0/A1 IDAT exact')
  o.update(terminal='PASS_TREC1_INDEPENDENT_RESTORATION_REPLAY_LOCAL_ONLY_ORIGINAL_HOLD_RETAINED',a0a1DecodedRGBExact=True,a0a1IDATExact=True)
 except Exception as e:o.update(terminal='HOLD_TREC1_INDEPENDENT_RESTORATION_REPLAY',issue=str(e))
 adj.receipt(rp,o);print(o['terminal'],o.get('issue'));return 0 if o['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
