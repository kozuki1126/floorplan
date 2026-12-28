#!/usr/bin/env python3
"""LOCAL MART exact raw fixed-camera technical stills V1; not app/video/quality admission."""
import argparse,hashlib,importlib.util,json,math,pathlib,sys,time,os,struct
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
STATIC='bb757db65b663a74f51e5ccf3b7a439dfe8b222c2853f7072ce0b9d9f036da35'
DRIVER='c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
IMPORTED='311fa408c38c4bbc9e4f90c8f157f05dfca38754490c6ca18d60e63fce967858'
IDS=['I-central','I-refrigeration','I-checkout']
def H(b):return hashlib.sha256(b).hexdigest()
def need(p,msg):
 if not p:raise ValueError(msg)
def read(p,h):
 need(p.is_file() and not p.is_symlink(),'regular file '+str(p));b=p.read_bytes();need(H(b)==h,'SHA '+str(p));return b
def module(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def atomic(p,x):
 t=p.with_suffix('.tmp')
 with t.open('wb')as f:f.write((json.dumps(x,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def vec(v):return [float(x)for x in v]
def light(scene,n,loc,power,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1)
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def lightrow(o):
 return {'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'colorLinear':vec(o.data.color)}
def projection(scene,cam,objects,base,sid):
 pts=[];behind=0;meshes=0
 for o in objects:
  if o.type!='MESH'or base.object_role(o)['sourceId']!=sid:continue
  meshes+=1
  for v in o.data.vertices:
   q=world_to_camera_view(scene,cam,o.matrix_world@v.co)
   if q.z<=cam.data.clip_start:behind+=1
   else:pts.append(vec(q))
 need(meshes and pts,'target source projection')
 mn=[min(v[i]for v in pts)for i in range(3)];mx=[max(v[i]for v in pts)for i in range(3)]
 return {'sourceId':sid,'meshObjects':meshes,'verticesBehindNear':behind,'bboxBottomLeft':[mn[:2],mx[:2]],'projectedSizePx':[(mx[0]-mn[0])*640,(mx[1]-mn[1])*360],'fullyWithinImage':behind==0 and min(mn[:2])>=0 and max(mx[:2])<=1,'scope':'geometric bounds only, not pixel visibility/readability'}
def cv(x):
 if isinstance(x,(str,int,float,bool))or x is None:return x
 if hasattr(x,'keys'):return {str(k):cv(x[k])for k in sorted(x.keys())}
 if hasattr(x,'__iter__'):return [cv(v)for v in x]
 return str(x)
def sig(x):return H(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
def img(i):
 if not i:return None
 p=i.packed_file
 return {'name':i.name,'size':list(i.size),'colorspace':i.colorspace_settings.name,'alphaMode':i.alpha_mode,'packedSha':H(p.data)if p else None}
def mat(m):
 if m is None:return None
 nodes=[]
 if m.node_tree:
  for n in sorted(m.node_tree.nodes,key=lambda x:x.name):
   sockets=[]
   for sock in n.inputs:
    if hasattr(sock,'default_value'):sockets.append([sock.identifier,cv(sock.default_value)])
   attrs={k:cv(getattr(n,k))for k in ['operation','blend_type','extension','interpolation','projection','projection_blend','uv_map','attribute_name','space','vector_type']if hasattr(n,k)}
   nodes.append({'name':n.name,'type':n.bl_idname,'sockets':sockets,'attrs':attrs,'image':img(getattr(n,'image',None))})
 return {'name':m.name,'diffuse':list(m.diffuse_color),'useNodes':m.use_nodes,'nodes':nodes,'links':sorted([[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in m.node_tree.links])if m.node_tree else [],'surfaceRenderMethod':getattr(m,'surface_render_method',None),'props':{k:cv(m[k])for k in sorted(m.keys())}}
def geometry(o):
 d=o.data;d.calc_loop_triangles();h=hashlib.sha256()
 for v in d.vertices:h.update(struct.pack('<3d',*v.co))
 for p in d.polygons:h.update(struct.pack('<II',p.material_index,len(p.vertices)));h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices));h.update(bytes([p.use_smooth]))
 for l in d.uv_layers:
  h.update(l.name.encode())
  for v in l.data:h.update(struct.pack('<2d',*v.uv))
 for v in d.corner_normals:h.update(struct.pack('<3d',*v.vector))
 return {'sha':h.hexdigest(),'vertices':len(d.vertices),'polys':len(d.polygons),'tris':len(d.loop_triangles),'uvLayers':[l.name for l in d.uv_layers],'dataName':d.name}
def snapshot_live(base,oo,tri,n,ceiling):
 rows={};excluded=[];materials={}
 for o in oo:
  r=base.object_role(o)
  if r['sourceId']=='ceiling-mart-fitout-reference-ceil1':
   excluded.append({'name':o.name,'type':o.type,'role':r,'geometry':geometry(o)if o.type=='MESH'else None});continue
  x={'type':o.type,'parent':o.parent.name if o.parent else None,'matrix':[float(v)for row in o.matrix_world for v in row],'hideRender':o.hide_render,'role':r,'props':{k:cv(o[k])for k in sorted(o.keys())}}
  if o.type=='MESH':
   x['geometry']=geometry(o);x['materials']=[s.material.name if s.material else None for s in o.material_slots]
   for q in o.material_slots:
    if q.material and q.material.name not in materials:materials[q.material.name]=mat(q.material)
  need(o.name not in rows,'unique object name');rows[o.name]=x
 need(len(excluded)==(1 if ceiling else 0),'single ceiling only')
 return {'objects':rows,'materials':materials,'excluded':excluded,'triangles':tri,'meshCount':n,'baseFingerprint':base.digest([o for o in oo if base.object_role(o)['sourceId']!='ceiling-mart-fitout-reference-ceil1'])}
def main():
 p=argparse.ArgumentParser()
 for n in ['raw','native','canonical','compare','phase0','plan','static','driver','ledger','out','braw','bnative','v4','historical','historicalPng','importDifferential','importProof','priorHold','nearestReceipt','priorV2Hold']:p.add_argument('--'+n,type=pathlib.Path,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output directory')
 r={'terminal':'HOLD','scope':'one fixed CEIL1 source still; historical A image reuse, not fresh A render; no browser/production/physical/visual certification','rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','frames':[]}
 try:
  need(bpy.app.version_string=='4.3.2','exact Blender version')
  base=module('localmart_static',a.driver,DRIVER);sys.path.insert(0,str(a.ledger.parent));ledger=module('localmart_ledger',a.ledger,LEDGER)
  raw=read(a.raw,base.RAW);doc=json.loads(read(a.native,base.NATIVE));read(a.canonical,base.CANON);compare=json.loads(read(a.compare,base.COMPARE));phase0=json.loads(read(a.phase0,base.PHASE0));plan=json.loads(read(a.plan,base.PLAN));st=json.loads(read(a.static,STATIC))
  need(compare['terminal']=='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY'and compare['wholeGlbByteExact']and phase0['canonicalSha']==base.CANON and phase0['importPass']==21,'raw lineage')
  need(st['terminal']=='LOCALMART_FIXED_CAMERA_STATIC_PROBES_PASS_ONLY'and all(st['gates'].values())and st['geometryMaterialUnchanged']and st['source']=={'rawSha':base.RAW,'nativeSha':base.NATIVE,'canonicalSha':base.CANON,'planSha':base.PLAN,'compareSha':base.COMPARE,'phase0ReceiptSha':base.PHASE0},'static lineage')
  need(st['import']['geometryMaterialFingerprint']==IMPORTED and st['import']['totalImportedTriangles']==86690 and st['import']['meshObjects']==975,'static imported fingerprint')
  need([x['id']for x in st['shots']]==IDS and [x['id']for x in plan['shots']]==IDS and all(x['pass'] for x in st['shots']),'fixed shot roster')
  need(doc['project']['id']=='fiction-localmart'and len(doc['fixtures'])==21 and not doc['ceilings'] and plan['entryTransition']['reason']=='closed-door-reference'and base.raw_opening(raw)==st['entry'],'native geometry and closed-entry reference')
  bvh,role,tri,nmesh,objects=base.init_bvh(a.raw);scene=bpy.context.scene;initial=base.digest(objects)
  rt,rs=base.fixture_role_triangles(objects)
  need(initial==IMPORTED and tri==86690 and nmesh==975 and rt==st['import']['fixtureRoleTriangles']and rs==st['import']['fixtureRoleSourceSha'],'import exact')
  # Recompute full fresh actual A snapshot using same exact diagnostic witness algorithm.
  diagnostic=json.loads(read(a.importDifferential,'de27e5cbcb137650c03202dbf3a6fc48795de53870b6f2558f5e9925372d070f'))
  oldhold=json.loads(read(a.priorHold,'16e767b0997b57722a60cc4afe9c901e88bc8f6f69a4b193e7ce5ec583183eeb'));need(oldhold['error']=='all non-ceiling imported geometry/material fingerprint exact' and not oldhold['frames'],'original first actual HOLD preserved')
  freshA=snapshot_live(base,objects,tri,nmesh,False);need(freshA==diagnostic['a'],'fresh actual A complete diagnostic snapshot exact')
  # Exact historical A import and old image receipt; no fresh A rendering.
  need([base.probes(s,plan,bvh,role)for s in plan['shots']]==st['shots'],'fixed camera static witness exact')
  hist=json.loads(read(a.historical,'f9edc4d2c713772fe69887fd623d1971cb78b070a4fdca8b5fc90dd82ccb5d3e'))
  oldpng=read(a.historicalPng,'557311646c2708145920bfebf1d198fe3be168909ef8c62616d61107948c3969')
  need(hist['terminal']=='LOCALMART_THREE_FIXED_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING' and hist['frames'][0]['png']==ledger.png_structure(oldpng,640,360),'historical A exact PNG and receipt')
  v4=json.loads(read(a.v4,'da0051adb6d9df5b5a0b2a2b31075380e037c53858cc6de0208b8653208adc9f'))
  need(v4['terminal']=='LOCALMART_CEIL1_RAW_A0_B_A1_SOURCE_REFERENCE_PASS_ONLY' and v4['A0A1ByteExact'] and v4['nonCeilingRootGraphExactAfterSourceDerivedFacadeIdentityBijection'] and len(v4['facadeIdentityWitnesses'])==1169 and v4['ceiling']['passiveEmission']==0,'strict V4 raw source proof')
  braw=read(a.braw,'474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283')
  bdoc=json.loads(read(a.bnative,'ae5564a9bbc851220c07d8283f5c2d4a3c373b31be3bf3296df51cfe1d61228b'))
  need(bdoc['project']['id']=='fiction-localmart-ceil1-reference-v1' and len(bdoc['ceilings'])==1 and bdoc['fixtures']==doc['fixtures'] and bdoc['openings']==doc['openings'] and bdoc['walls']==doc['walls'],'exact native physical ceiling variant')
  bvh,role,tri,nmesh,objects=base.init_bvh(a.braw);scene=bpy.context.scene;initial=base.digest(objects)
  rt,rs=base.fixture_role_triangles(objects)
  need(tri==86702 and nmesh==976 and rt==st['import']['fixtureRoleTriangles'] and rs==st['import']['fixtureRoleSourceSha'],'B exact actual +12 triangles and +1 mesh')
  added=[o for o in objects if base.object_role(o)['sourceId']=='ceiling-mart-fitout-reference-ceil1'];need(len(added)==1 and added[0].type=='MESH','one actual physical ceiling owner')
  ceil=added[0];ceil.data.calc_loop_triangles();need(len(ceil.data.loop_triangles)==12,'actual ceiling twelve triangles')
  vv=[ceil.matrix_world@v.co for v in ceil.data.vertices];lo=[min(v[i]for v in vv)for i in range(3)];hi=[max(v[i]for v in vv)for i in range(3)]
  need(all(abs(x-y)<=1e-5 for x,y in zip(lo+hi,[-5.4,-4.8,2.64,5.4,4.8,2.7])),'actual exact ceiling bounds')
  freshB=snapshot_live(base,objects,tri,nmesh,True);need(freshB==diagnostic['b'],'fresh actual B complete diagnostic snapshot exact')
  proof=module('localmart_index_lineage',a.importProof,'e12f61c226a4de5c286fee1e5034fcd83b40ba9bdb421e028f767893ece8f4b8')
  lineage=proof.verify({'terminal':diagnostic['terminal'],'a':freshA,'b':freshB},raw,braw)
  need(lineage['terminal']=='LOCALMART_CEIL1_IMPORT_INDEX_LINEAGE_PASS_REFERENCE_ONLY' and H((json.dumps(lineage,indent=2,ensure_ascii=False)+'\n').encode())=='74468906e37b61e505cabec552c4026545cec0210c3323be5a87f32833f3400f','exact prior source-derived all-index lineage witness')
  r['importIndexLineage']={'receiptSha':'74468906e37b61e505cabec552c4026545cec0210c3323be5a87f32833f3400f','freshAAndBFullyExact':True,'declaredNameIndexUses':lineage['changedIndexUses'],'sourceProofSha':H(a.importProof.read_bytes()),'priorHoldSha':H(a.priorHold.read_bytes())}
  # Existing central probes must remain byte-semantically exact after ceiling only.
  nearestProof=json.loads(read(a.nearestReceipt,'7dda44243acb3cff719eb2e153a43934893589c6b8806e9eb3cbb1cedf918db3'))
  v2hold=json.loads(read(a.priorV2Hold,'b62e0a5d3efbe79b0e77e23e54943da155fa75058870540b4fc76922d2c78dd0'))
  need(nearestProof['terminal']=='LOCALMART_CEIL1_CENTRAL_ONLY_NEAREST_CEILING_REFERENCE_PASS'and nearestProof['A']==st['shots'][0] and nearestProof['differingFields']==['nearest'] and v2hold['error']=='central fixed rays unchanged'and not v2hold['frames'],'exact V2 HOLD and separate actual ceiling-only geometry witness')
  witness=base.probes(plan['shots'][0],plan,bvh,role)
  need(witness==nearestProof['B'] and [k for k in witness if witness[k]!=st['shots'][0][k]]==['nearest'],'fresh B full exact proven camera witness; only nearest changes')
  need(witness['nearest']['role']['sourceId']=='ceiling-mart-fitout-reference-ceil1' and abs(witness['nearest']['distanceM']-1.020)<=2e-6 and all(abs(x-y)<=2e-6 for x,y in zip(witness['nearest']['pointM'],[-.187,-2.8,2.64])) and all(witness['gates'].values()),'actual authored ceiling nearest and all original camera gates')
  r['nearestCeilingWitness']={'receiptSha':H(a.nearestReceipt.read_bytes()),'priorV2HoldSha':H(a.priorV2Hold.read_bytes()),'priorNearest':nearestProof['A']['nearest'],'newNearest':witness['nearest'],'allOtherBvhFieldsExact':True}
  r['actualCeiling']={'sourceId':'ceiling-mart-fitout-reference-ceil1','triangleCount':12,'boundsBlenderM':lo+hi,'nonCeilingImportedFingerprintExactAfterExplicitSourceDerivedIndexLineage':True,'centralProbesExactExceptDeclaredCeilingNearest':True}
  r['historicalA']={'freshRender':False,'receiptSha':H(a.historical.read_bytes()),'pngSha':H(oldpng),'sourceRawSha':base.RAW}
  r['bSource']={'rawSha':H(braw),'nativeSha':H(a.bnative.read_bytes()),'v4Sha':H(a.v4.read_bytes())}
  scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
  # One disclosed neutral diagnostic studio preset, not actual installed lighting.
  # No geometry, ceiling, exterior site, stock, signage or material adjustments.
  scene.world=bpy.data.worlds.new('LM reference neutral world');scene.world.use_nodes=True
  bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[light(scene,'LM reference exterior key',(5.4,-8.16,5.67),2600,8,(0,0,1)),light(scene,'LM reference overhead fill',(-3.78,1.92,8.1),1800,9,(0,0,0)),light(scene,'LM reference rear fill',(4.32,6.72,5.4),1100,7,(0,0,1))]
  frozen=[lightrow(o)for o in lights]
  need([(x['name'],x['powerW'],x['sizeM'],x['shape'])for x in frozen]==[('LM reference exterior key',2600.,8.,'DISK'),('LM reference overhead fill',1800.,9.,'DISK'),('LM reference rear fill',1100.,7.,'DISK')],'light literal gate')
  d=bpy.data.cameras.new('LM fixed source camera');cam=bpy.data.objects.new('LM fixed source camera',d);scene.collection.objects.link(cam);scene.camera=cam
  d.type='PERSP';d.sensor_fit='HORIZONTAL';d.sensor_width=36.;d.sensor_height=20.25;d.clip_start=.1;d.clip_end=1000.;cam.rotation_mode='QUATERNION'
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
  scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
  scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
  scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
  def unchanged():
   need(base.digest(objects)==initial and len([o for o in scene.objects if o.type=='MESH'])==nmesh and len([o for o in scene.objects if o.type=='LIGHT'])==3 and [lightrow(o)for o in lights]==frozen and H(a.raw.read_bytes())==base.RAW and H(a.braw.read_bytes())==r['bSource']['rawSha'],'source/rig changed')
  unchanged()
  r.update({'source':st['source'],'staticReceiptSha':STATIC,'importedFingerprintBefore':initial,'meshCount':nmesh,'triangles':tri,'fixtureCount':21,'sourceGeometryAdditionCount':1,'nativeLimitations':['架空物理天井のみ追加・実照明・敷地・陳列商品は未登録','閉扉・冷蔵・会計・荷重・施工・避難・実通行は未確認','CG照明は電気・照度・設置仕様ではない'],'settings':{'resolution':[640,360],'samples':32,'sourceStaticPlanRenderNote':'16spp initial note superseded by explicitly approved new 32spp technical diagnostic, camera/probe gates unchanged','engine':'Cycles','device':'CPU','threads':1,'seed':17,'denoise':False,'adaptive':False,'maxBounces':6,'diffuseBounces':3,'glossyBounces':3,'transmissionBounces':4,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':0,'gamma':1,'worldColor':[.65,.65,.65],'worldStrength':.45,'lights':frozen,'nearClipM':.1,'farClipM':1000},'entry':st['entry'],'visualReview':'PENDING'})
  a.out.mkdir(parents=True);atomic(a.out/'receipt.json',r)
  need(json.loads(json.dumps(r['settings']))==hist['settings'],'same historical render settings and lights')
  for s,w in zip(plan['shots'][:1],st['shots'][:1]):
   cam.location=base.xyz(s['eyeMm']);cam.rotation_quaternion=(base.xyz(s['targetMm'])-cam.location).to_track_quat('-Z','Y');d.lens=s['lensMm'];bpy.context.view_layer.update()
   fw=cam.matrix_world.to_quaternion()@Vector((0,0,-1));up=cam.matrix_world.to_quaternion()@Vector((0,1,0));h=math.degrees(2*math.atan(d.sensor_width/(2*d.lens)));v=math.degrees(2*math.atan(d.sensor_width*360/640/(2*d.lens)))
   need((cam.matrix_world.translation-Vector(w['eyeBlenderM'])).length<=2e-6 and (fw-Vector(w['forward'])).length<=2e-6 and (up-Vector(w['up'])).length<=2e-6 and abs(h-w['hFovDegrees'])<1e-8 and abs(v-w['vFovDegrees'])<1e-8,'camera exact transform/FOV')
   projected=projection(scene,cam,objects,base,s['targetFixtureId']);need(projected==hist['frames'][0]['targetProjection'],'exact historical target projection');unchanged()
   file=s['id']+'.png';o=a.out/file;need(not o.exists(),'fresh image');scene.render.filepath=str(o)
   start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
   png=ledger.png_structure(o.read_bytes(),640,360);unchanged()
   r['frames'].append({'id':s['id'],'file':file,'png':png,'elapsedSeconds':elapsed,'sourceCamera':s,'actualCamera':{'locationM':vec(cam.matrix_world.translation),'quaternionWXYZ':vec(cam.rotation_quaternion),'hFovDeg':h,'vFovDeg':v},'targetProjection':projected,'staticTargetHits':w['targetHitCount'],'importedFingerprintAfter':initial,'visualReview':'PENDING'})
   atomic(a.out/'receipt.json',r)
  need([f['id']for f in r['frames']]==['I-central'],'one exact B still');unchanged();r['importedFingerprintAfter']=base.digest(objects)
  r['terminal']='LOCALMART_CEIL1_CENTRAL_B_STILL_ONLY_VISUAL_REVIEW_PENDING'
 except Exception as e:r['error']=str(e)
 if not a.out.exists():a.out.mkdir(parents=True)
 atomic(a.out/'receipt.json',r);print(r['terminal'],r.get('error'));return 0 if r['terminal']=='LOCALMART_CEIL1_CENTRAL_B_STILL_ONLY_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':sys.exit(main())
