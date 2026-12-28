#!/usr/bin/env python3
"""Frame144 precise lighting-only A0/B/A1, no fixture geometry or renderer/quality admission."""
import argparse,hashlib,importlib.util,json,math,os,sys,time,re,struct,statistics
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
CINEMATIC='2139598adeb5156f86aedede707523cb6aa50fc1d12518e72fcd0abdfcbf35a4';ADJ_METHOD='fe9fcfc7cbfdc5c1d3bcc799bc35ed3ecd523f28e7ca1c24ac3768c612daae24';STATIC='5142d1e470f6c4be168580bb4b8a45c43f80709b5d397820c0385f4d6e39c645';HOLD='HOLD_INVERSE_WINDING_AND_LINE_RENDER_SEMANTICS';INDICES=[144];W=640;H=360;RIG='xfx3-historical-local-b-three-w1-plus-three-kitchen-reference-v1';PROFILE='xfx3-cinematic-frame144-lighting-only-64spp-v1';FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(v,why):
 if not v:raise ValueError(why)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def module(name,p,h):
 exact(p,h);s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
PREFLIGHT='af5654eaacb49684fa5d69b236896308ab7c0b28e6a87d8d6d23a7fc25f8893a'
PLAN='d46d193142e0fa1b0489deedede2454ad91d1a0c58c78fa2336999c44c015e16'
HIST='32f11c3f955795becad75ff845e6b15b7c0a6b5cb2cc268bf94de9ca4e6475bc'
HIST_PNG='967623059a80568f1d93b332ade180f3d4636f0a4105b81de71a0058083ba740'
HIST_RGB='a81fc61ccc28e308baa63755c561092e4295ee02644f08dfea7a5eff45acd487'
ACCEPTED_V2='cb1b2caa585877b39cd5426fa652440b52ba9c42e7f33117b02327fea49e77fb'
ACCEPTED_PNG='d36c1f7186d9b494b852d78cfd9a22eadeeb51078a7911ebae92921238ec97cf'
ACCEPTED_RGB='a132ebed9bc093481fb498471ec45ed215d1cadc5a40082a5604528293549028'
PARENT_DRIVER='f3c85627be7165d4a074ca0e81b1455c1f680f41fc09e30eb0a05d771dc46811'
COLOR_PLAN='83780dcb49f4f3cbc30fa4244e0f7c0524f5573c176b2b1b559059c16d613d0b'
COLOR_AUDIT='4f8bcb491c2e4657d4bc88b5eb909ed5b08351af7769c1f32238b762ce428dd5'
COLOR_ACCEPTED='f71ae25e66a7cbc917b1dd7ff551138f3374a8ec502800310098e919b6ab7817'
COLOR_PNG='b310cbb8a098378c865af11c9a869d71a088143cab54b61f5ead952e9208154d'
COLOR_RGB='c4b25355cab5e2736c6d368241dd7f2ad98c6918a3528568d5fc3d74b9fecdb8'
COLOR_DRIVER='c53205a1a045a684140a4bdbb1a39c6f1758cedcdfc82222b240921ac8ff4cd1'
WIDTH_PLAN='199155bb5e373934b74975194c3f70c1cc4aea55e4e3c66e0208d40f3b4735af'
WIDTH_SOURCE='2a7133aad2ba5b491fc342171d3b0b8afa2819a1ba09b6ab3e4ffcb078134f64'
WIDTH_PROOF='e02a035b2f8a83595f0d854e8d60537b8bbc01644980e6088440de82ca487b8c'
OLD3500_RESTORE='5baab8444ddf83bc164804754ef64bc6ad1f1dc766d039e7868242af895551b4'
BOUNCE_IDS=['virtual-ceiling-bounce-1','virtual-ceiling-bounce-2']
def actual_width_proof(imported,base,wp,adj):
 need(wp['terminal']=='FRAME144_BOUNCE_WIDTH_SOURCE_ONLY_PASS' and wp['sourceRawSha']=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0' and wp['acceptedColorReceiptSha']==COLOR_ACCEPTED and wp['sourceTriangleCount']==191286,'raw expansion proof pinned')
 v=[];tri=[];roles=[];names=[]
 for o in imported:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();rr=base.object_role(o);k=rr['role']+'|'+str(rr['sourceId']);n=len(o.data.loop_triangles)
  if not n:continue
  off=len(v);v.extend(tuple(o.matrix_world@q.co)for q in o.data.vertices);tri.extend(tuple(off+j for j in t.vertices)for t in o.data.loop_triangles);roles.extend([k]*n);names.extend([o.name]*n)
 need(len(tri)==191222,'actual imported triangle count');tree=BVHTree.FromPolygons(v,tri,all_triangles=True);out=[]
 for q in wp['expanded']:
  need(q['id'] in BOUNCE_IDS and q['sizeBeforeMm']==[1200,250]and q['sizeAfterMm']==[1200,1500]and q['temperatureK']==4500 and q['illustrativeEnergyW']==18 and q['actualSourcePlaneIntersections']==[] and q['candidateTriangleBoundsCrossPlane']==0,'exact expanded geometric hypothesis')
  lo,hi=q['planeXYM'];e=adj.V(q['centerMmFL']);candidate=[]
  # Conservative no triangle bounding box intersects newly broadened actual plane, even tolerance envelope.
  for i,ii in enumerate(tri):
   a,b,c=(v[j]for j in ii);mins=[min(a[j],b[j],c[j])for j in range(3)];maxs=[max(a[j],b[j],c[j])for j in range(3)]
   if mins[2]<=e.z+.00002 and maxs[2]>=e.z-.00002 and all(maxs[j]>=lo[j]-.00002 and mins[j]<=hi[j]+.00002 for j in (0,1)):candidate.append(i)
  need(candidate==[],'actual expanded plane bounding boxes cross source')
  rays=[]
  for row in q['sourceUpRays']:
   u,w=row['offset'];o=e+Vector((u*1.2,w*1.5,0));need(all(abs(x-y)<=.00002 for x,y in zip(o,row['originM'])),'expanded plane exact source origin')
   point,n,i,t=tree.ray_cast(o,Vector((0,0,1)),100);expected=row['up']
   need(point is not None and roles[i]==expected['role'] and same_name(names[i],expected['name']) and abs(t-expected['distanceM'])<=.00002 and all(abs(x-y)<=.00002 for x,y in zip(point,expected['pointM'])),'expanded actual source upward ray exact')
   rays.append({'offset':row['offset'],'originM':adj.vec(o),'role':roles[i],'name':names[i],'pointM':adj.vec(point),'distanceM':float(t)})
  need(len(rays)==25,'exact 25 rays per actual expanded plane');out.append({'id':q['id'],'actualBoundingBoxCandidates':candidate,'upRays':rays})
 need([r['id']for r in out]==BOUNCE_IDS,'both exact actual width planes')
 return out
def width_audit(a,b,m,accepted_old):
 # Compare all unchanged fixed existing source patches against fresh accepted 4500K, not image filtered.
 def pix(x,y):return (y*W+x)*3
 def pw(x,y):return [pix(xx,yy)for yy in range(y-1,y+2)for xx in range(x-1,x+2)]
 def patch(c,p):return statistics.median(yint(c,i)for i in p)/10000
 def warmth(c,i):
  r,g,z=c[i:i+3];return (r-z)/max(1,r+g+z)
 groups={};gates={}
 for k,rows in m.items():
  qs=[q for q in rows if q['eligible']];pp=[pw(*q['pixelXY'])for q in qs];allpix=[i for p in pp for i in p];ix=set(allpix);aa=[patch(a,p)for p in pp];bb=[patch(b,p)for p in pp]
  luma=statistics.median(y-x for x,y in zip(aa,bb));chroma=statistics.median(warmth(b,i)for i in allpix)-statistics.median(warmth(a,i)for i in allpix);new=sum(clip(b,i)and not clip(a,i)for i in ix)
  g={'medianLumaPreserved':abs(luma)<=15,'medianWarmthPreserved':abs(chroma)<=.025,'noNewWhite':new==0};groups[k]={'medianLumaDelta':luma,'medianWarmthDelta':chroma,'newWhite':new,'gates':g};gates[k]=all(g.values())
  if k=='ceiling':
   lookup={tuple(q['pixelXY']):(x,y)for q,x,y in zip(qs,aa,bb)}
   need(len(lookup)==10 and abs(max(aa)-min(aa)-109.9794)<1e-8 and abs(statistics.median(aa)-147.924)<1e-8,'accepted fixed ceiling patch distribution exact')
   hot=[lookup[(220,65)],lookup[(460,35)]];dark=[lookup[(100,65)],lookup[(580,65)],lookup[(460,65)]]
   spread=max(bb)-min(bb);hotdelta=statistics.mean(y for x,y in hot)-statistics.mean(x for x,y in hot);darkdelta=statistics.median(y for x,y in dark)-statistics.median(x for x,y in dark);med=statistics.median(bb)
   spot={'baselineSpread':max(aa)-min(aa),'candidateSpread':spread,'hotFixedMeanDelta':hotdelta,'darkFixedMedianDelta':darkdelta,'ceilingMedianBaseline':statistics.median(aa),'ceilingMedianCandidate':med}
   gates.update({'ceilingSpreadAtLeast15PercentBetter':spread<=93.48249,'fixedHotspotsDecreaseAtLeast8DN':hotdelta<=-8,'fixedDarkPatchesLoseAtMost3DN':darkdelta>=-3,'ceilingMedianWithin8DN':abs(med-147.924)<=8})
 aY=[yint(a,i)for i in range(0,len(a),3)];bY=[yint(b,i)for i in range(0,len(b),3)];gates['globalMedianPreserved']=abs(statistics.median(bY)-statistics.median(aY))<=150000;gates['globalNewWhiteBounded']=sum(clip(b,i) and not clip(a,i)for i in range(0,len(b),3))*100<=W*H
 edges={'table1-top-edge':([(320,y)for y in range(205,208)],[(320,y)for y in range(208,211)]),'table3-top-edge':([(480,y)for y in range(216,219)],[(480,y)for y in range(219,222)]),'right-window-left':([(x,180)for x in range(357,360)],[(x,180)for x in range(361,364)]),'right-window-right':([(x,180)for x in range(381,384)],[(x,180)for x in range(384,387)])};er={}
 for k,(p,q) in edges.items():
  x=patch(a,[pix(*c)for c in p])-patch(a,[pix(*c)for c in q]);y=patch(b,[pix(*c)for c in p])-patch(b,[pix(*c)for c in q]);need(abs(x-accepted_old['colorAudit']['edgeContrast'][k]['contrast4500K'])<1e-8 and abs(x)>0,'accepted fixed edge exact');ratio=y/x;er[k]={'baselineContrast':x,'candidateContrast':y,'ratio':ratio,'pass':ratio>=.8}
 gates['fourFixedEdgeContrasts']=all(x['pass']for x in er.values())
 return {'terminal':'FRAME144_BOUNCE_WIDTH_LOCAL_PASS_VISUAL_REVIEW_PENDING'if all(gates.values())else 'HOLD_FRAME144_BOUNCE_WIDTH_LOCAL','groups':groups,'hotspots':spot,'edges':er,'gates':gates}
def color_module(p):
 # Only move optional CLI decoder import into decode(); actual uses raw decoded bytes.
 src=exact(p,COLOR_AUDIT).decode('utf8')
 need(src.count('from PIL import Image\n')==1 and src.count('def decode(p):\n')==1,'exact color audit import placement')
 src=src.replace('from PIL import Image\n','').replace('def decode(p):\n','def decode(p):\n from PIL import Image\n')
 ns={'__name__':'fixed_color_audit_bytes_only'};exec(compile(src,str(p),'exec'),ns);return ns['audit']
COVERAGE={'table1':6,'table3':7,'wall':10,'ceiling':10,'floor':13,'kitchen-control':8,'window-control':12}
THRESHOLDS={'groupMedianGainDN':{'table1':12,'table3':12,'wall':15,'ceiling':10,'floor':10},'gainFraction':.70,'gainMinDN':5,'globalMedianGainDN':20,'globalP95MaxDN':220,'newNearWhiteFractionMax':.01,'kitchenControlMedianDeltaDN':[-3,25],'windowControlMedianAbsoluteDeltaMaxDN':12,'a0a1DecodedExact':True}
def supplemental(objects):
 h=hashlib.sha256()
 for o in sorted(objects,key=lambda z:z.name):
  if o.type!='MESH':continue
  h.update(o.name.encode());d=o.data;h.update(struct.pack('<I',len(d.corner_normals)))
  for q in d.corner_normals:h.update(struct.pack('<3d',*q.vector))
  for l in d.uv_layers:
   h.update(l.name.encode())
   for x in l.data:h.update(struct.pack('<2d',*x.uv))
 mats={s.material for o in objects if o.type=='MESH'for s in o.material_slots if s.material}
 for mat in sorted(mats,key=lambda z:z.name):
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda z:z.name):
    im=getattr(node,'image',None)
    if im:
     h.update(im.name.encode());h.update(im.colorspace_settings.name.encode());h.update(im.alpha_mode.encode())
     for f in im.packed_files:h.update(sha(f.packed_file.data).encode())
 return h.hexdigest()
def plane(q,adj):
 e=adj.V(q['centerMmFL']);n=(adj.V(q['aimMmFL'])-e).normalized()
 if q['kind']=='side-wall':rx=n.cross(Vector((0,0,1))).normalized();ry=rx.cross(n).normalized()
 else:rx=Vector((1,0,0));ry=Vector((0,1,0))
 return e,n,rx,ry
def same_name(actual,raw):
 # Exact role/point/distance checked independently; Blender appends numeric instance suffixes
 # or truncates glTF long names to 63 UTF8 bytes. No arbitrary name equivalence.
 if actual==raw:return True
 if actual.startswith(raw+'.')and re.fullmatch(r'\d{3,}',actual[len(raw)+1:]):return True
 base=re.sub(r'\.\d{3,}$','',actual)
 return len(base.encode('utf-8'))>=59 and raw.startswith(base)
def unnamed_source_binding(imported,base,pf,raw_path):
 # Only source-proven unnamed-node identities, no arbitrary names or tolerance.
 exact(Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp/node.py'),'1ae1b9339efc7f4137af9d7eaf31b2dc4ccd51da4e2324bc9d52871f3f815891')
 exact(Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp/mesh.py'),'809519d2b00ccc17646f9747d4d8de8f518ecedd4d7c4e4ab498fc2f93b69978')
 prior=json.loads(exact(Path('/tmp/cafe-frame144-lighting-actual/receipt.json'),'d17f0195d9de54c1db1dcfaa1b5e049bc890a2567a75c02a84e44ba906a625ff'))
 need(prior['terminal']=='HOLD_CAFE_FRAME144_LIGHTING_REFERENCE_OR_CAPTURE' and prior['frames']==[] and 'direct virtual-dining-task-seat0 kitchen-control [20, 150]' in prior['issue'],'immutable initial literal HOLD')
 b=exact(raw_path,pf['sourceRawSha']);n,t=struct.unpack_from('<II',b,12);need(t==0x4e4f534a,'source raw JSON');j=json.loads(b[20:20+n]);want={850:832,853:834};counts={};mapping={}
 def visit(x):
  if isinstance(x,dict):
   if all(k in x for k in ('node','name','role')) and not x['name']:counts[x['node']]=counts.get(x['node'],0)+1
   for v in x.values():visit(v)
  elif isinstance(x,list):
   for v in x:visit(v)
 visit(pf);need(counts=={850:8,853:34},'all exact 42 unnamed source ray witnesses')
 for i,m in want.items():
  node=j['nodes'][i];e=node['extras'];need('name' not in node and node['mesh']==m and 'name' not in j['meshes'][m] and [k for k,v in enumerate(j['nodes']) if v.get('mesh')==m]==[i],'raw unnamed unique mesh identity')
  name='Mesh_%d'%m;need(not any(v.get('name')==name for v in j['nodes']+j['meshes']),'no authored name collision')
  matches=[q for q in imported if q.type=='MESH' and q.name==name and q.data.name==name];need(len(matches)==1,'actual unique importer object and data identity')
  r=base.object_role(matches[0]);role=r['role']+'|'+str(r['sourceId']);need(role==e['selectableType']+'|'+e['selectableId'],'actual source role exact')
  mapping[i]={'rawNode':i,'rawMesh':m,'rawNameAbsent':True,'actualObjectName':name,'actualDataName':name,'role':role,'sourceWitnessCount':counts[i]}
 return mapping
def actual_preflight(imported,base,pf,pose,adj,raw_path):
 unnamed=unnamed_source_binding(imported,base,pf,raw_path)
 v=[];tri=[];roles=[];names=[]
 for o in imported:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();r=base.object_role(o);k=r['role']+'|'+str(r['sourceId']);n=len(o.data.loop_triangles)
  if not n:continue
  off=len(v);v.extend(tuple(o.matrix_world@q.co)for q in o.data.vertices);tri.extend(tuple(off+j for j in t.vertices)for t in o.data.loop_triangles);roles.extend([k]*n);names.extend([o.name]*n)
 need(len(tri)==191222,'actual-mode-aware-source-triangle-count');tree=BVHTree.FromPolygons(v,tri,all_triangles=True)
 def hit(e,d):
  p,n,j,t=tree.ray_cast(e,d.normalized(),100)
  return None if p is None else {'role':roles[j],'mesh':names[j],'pointM':adj.vec(p),'distanceM':float(t)}
 def compare(g,x,where):
  if x is None:need(g is None,'unanticipated-actual-hit:'+where);return
  need(g and g['role']==x['role']and (same_name(g['mesh'],x['name']) if x['name'] else (x['node'] in unnamed and g['mesh']==unnamed[x['node']]['actualObjectName'] and x['role']==unnamed[x['node']]['role'])) and abs(g['distanceM']-x['distanceM'])<=.00002 and all(abs(u-v)<=.00002 for u,v in zip(g['pointM'],x['pointM'])),'raw-to-actual-source-role/point:'+where+' '+str((g,x)))
 lights=pf['newVirtualLights'];need(len(lights)==8 and sum(q['illustrativeEnergyW']for q in lights)==216,'exact artistic 8 light roster')
 anchor=[]
 for q,r in zip(lights,pf['anchorProof']):
  need(q['id']==r['id']and len(r['witnesses'])==5,'exact aperture anchor roster');e,n,rx,ry=plane(q,adj);rows=[]
  for a in r['witnesses']:
   dx,dy=a['offset'];o=e+rx*(dx*q['sizeMm'][0]/1000)+ry*(dy*q['sizeMm'][1]/1000)
   need(all(abs(x-y)<=.02 for x,y in zip(adj.plan(o),a['originMmFL'])),'actual source plane positions')
   row={'offset':a['offset'],'originMmFL':adj.plan(o)}
   if 'down'in a:row['down']=hit(o,Vector((0,0,-1)));compare(row['down'],a['down'],q['id']+' down')
   if 'up'in a:row['up']=hit(o,Vector((0,0,1)));compare(row['up'],a['up'],q['id']+' up')
   if 'opaqueTarget'in a:row['opaqueTarget']=hit(o,adj.V(q['aimMmFL'])-o);compare(row['opaqueTarget'],a['opaqueTarget'],q['id']+' opaque')
   rows.append(row)
  anchor.append({'id':q['id'],'actualWitnesses':rows})
 eye=Vector(pose['blenderEyeM']);f=Vector(pose['blenderForward']);up=Vector(pose['blenderUp']);right=f.cross(up).normalized();hh=36/(2*24);vv=hh*360/640
 masks={};directCoverage={};intended={'table1':'table-task','table3':'table-task','wall':'side-wall','ceiling':'ceiling-bounce','floor':'table-task'}
 for k,rows in pf['fixedPatchSourceRays'].items():
  out=[];directCount=0
  for q in rows:
   vals=[]
   for z in q['samples']:
    x,y=z['xy'];g=hit(eye,f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv)
    compare(g,z['hit'],'fixed-mask '+k+' '+str(z['xy']));vals.append({'xy':z['xy'],'actualHit':g})
   drows=[]
   if q['sourceRoleEligible']:
    centre=vals[0]['actualHit'];goal=Vector(centre['pointM'])
    for l,w in zip(lights,q['directLights']):
     need(l['id']==w['lightId'],'exact declared emitter order');o,n,_,_=plane(l,adj);d=goal-o;cos=n.dot(d.normalized());g=hit(o,d)
     # Raw direction reprojected from actual camera hit; source geometric equality is strict at fixed 0.02mm.
     compare(g,w['firstHit'],'direct '+l['id']+' '+k+' '+str(q['pixelXY']))
     match=bool(g and g['role']==centre['role'] and g['mesh']==centre['mesh'] and abs(g['distanceM']-d.length)<=.00003 and cos>0)
     need(abs(cos-w['emitterCosine'])<=.00001 and match==w['sourceReceiverDirect'],'actual direct source witness exact '+l['id'])
     drows.append({'lightId':l['id'],'lightKind':l['kind'],'emitterCosine':float(cos),'direct':match,'actualHit':g})
    if k in intended and any(z['direct']and z['lightKind']==intended[k] for z in drows):directCount+=1
   out.append({'pixelXY':q['pixelXY'],'eligible':q['sourceRoleEligible'],'actualSamples':vals,'directWitnesses':drows})
  masks[k]=out
  if k in intended:directCoverage[k]=directCount
 need({k:sum(q['eligible']for q in v)for k,v in masks.items()}==COVERAGE and directCoverage==pf['intendedCoverage']and all(directCoverage[k]==COVERAGE[k]for k in intended),'exact intended 46 direct eligible target coverage')
 return {'sourceTriangleCount':len(tri),'unnamedSourceIdentityWitness':unnamed,'actualAnchorProof':anchor,'actualMasks':masks,'intendedDirectCoverage':directCoverage,'coverage':COVERAGE}
def new_light(scene,q,adj):
 n0='CG ONLY frame144 '+q['id'];d=bpy.data.lights.new(n0,'AREA');d.shape='RECTANGLE';d.size=q['sizeMm'][0]/1000;d.size_y=q['sizeMm'][1]/1000;d.spread=math.pi;d.color=(1,1,1);d.use_nodes=True
 nt=d.node_tree;em=[n for n in nt.nodes if n.type=='EMISSION'];ou=[n for n in nt.nodes if n.type=='OUTPUT_LIGHT'];need(len(em)==len(ou)==1,'virtual native light nodes')
 em=em[0];em.inputs['Strength'].default_value=1.;bb=nt.nodes.new('ShaderNodeBlackbody');bb.inputs['Temperature'].default_value=q['colorTemperatureK'];nt.links.new(bb.outputs['Color'],em.inputs['Color']);d.energy=q['illustrativeEnergyW']
 o=bpy.data.objects.new(n0,d);scene.collection.objects.link(o);e,n,rx,ry=plane(q,adj)
 # Upward plane has same physical rectangle at +/-Y, flip local Y to enforce a right-handed frame.
 if rx.cross(ry).dot(-n)<0:ry=-ry
 basis=Matrix((rx,ry,-n)).transposed();o.location=e;o.rotation_mode='QUATERNION';o.rotation_quaternion=basis.to_quaternion();o['cgVirtualReferenceId']=q['id'];bpy.context.view_layer.update()
 return o
def light_row(o,q,adj):
 d=o.data;e,n,rx,ry=plane(q,adj);Q=o.matrix_world.to_quaternion();actualNormal=Q@Vector((0,0,-1));bb=[n for n in d.node_tree.nodes if n.type=='BLACKBODY'];em=[n for n in d.node_tree.nodes if n.type=='EMISSION']
 need((o.location-e).length<=.000002 and (actualNormal-n).length<=.000002 and d.shape=='RECTANGLE' and abs(d.size-q['sizeMm'][0]/1000)<1e-6 and abs(d.size_y-q['sizeMm'][1]/1000)<1e-6 and abs(d.spread-math.pi)<1e-6 and abs(d.energy-q['illustrativeEnergyW'])<1e-6 and len(bb)==len(em)==1 and len(d.node_tree.links)==2 and float(bb[0].inputs['Temperature'].default_value)==q['colorTemperatureK'] and float(em[0].inputs['Strength'].default_value)==1. and any(l.from_node==bb[0]and l.to_node==em[0]and l.to_socket.identifier=='Color'for l in d.node_tree.links),'exact virtual analytic reference light '+q['id'])
 return {'id':q['id'],'locationM':adj.vec(o.location),'actualNormal':adj.vec(actualNormal),'quaternion':adj.vec(o.rotation_quaternion),'shape':d.shape,'sizeM':[float(d.size),float(d.size_y)],'illustrativeEnergyW':float(d.energy),'temperatureK':q['colorTemperatureK'],'spreadRad':float(d.spread),'emissionNodeStrength':1,'scope':'no native fixture geometry/actual photometry'}
def yint(rgb,i):return rgb[i]*2126+rgb[i+1]*7152+rgb[i+2]*722
def clip(rgb,i):return all(v>=250 for v in rgb[i:i+3])
def local_audit(A,B,masks):
 def patch(c,x,y):return statistics.median(yint(c,(yy*W+xx)*3)for yy in range(y-1,y+2)for xx in range(x-1,x+2))/10000
 groups={};gates={}
 for k,rows in masks.items():
  out=[];pix=set()
  for q in rows:
   if not q['eligible']:continue
   x,y=q['pixelXY'];aa=patch(A,x,y);bb=patch(B,x,y);out.append({'pixelXY':[x,y],'A0MedianDN':aa,'BMedianDN':bb,'deltaDN':bb-aa});pix.update((yy*W+xx)*3 for yy in range(y-1,y+2)for xx in range(x-1,x+2))
  med=statistics.median(z['deltaDN']for z in out);newClip=sum(clip(B,i)and not clip(A,i)for i in pix);g={'noNewClippedWhite':newClip==0}
  if k in THRESHOLDS['groupMedianGainDN']:
   g['medianGain']=med>=THRESHOLDS['groupMedianGainDN'][k];g['gain70Percent']=sum(z['deltaDN']>=5 for z in out)*10>=7*len(out);g['noAllBlackCenter']=all(any(B[(z['pixelXY'][1]*W+z['pixelXY'][0])*3:(z['pixelXY'][1]*W+z['pixelXY'][0])*3+3])for z in out)
  elif k=='kitchen-control':g['medianChangeBounded']=-3<=med<=25
  else:g['medianAbsoluteChangeBounded']=statistics.median(abs(z['deltaDN'])for z in out)<=12
  groups[k]={'rows':out,'n':len(out),'medianDeltaDN':med,'newClip':newClip,'gates':g};gates[k]=all(g.values())
 aY=[yint(A,i)for i in range(0,len(A),3)];bY=sorted(yint(B,i)for i in range(0,len(B),3));p=.95*(len(bY)-1);i=math.floor(p);p95=(bY[i]*(1-p+i)+bY[i+1]*(p-i))/10000;ma=statistics.median(aY)/10000;mb=statistics.median(bY)/10000;new=sum(clip(B,i)and not clip(A,i)for i in range(0,len(A),3))
 gates.update({'globalMedianGain':mb-ma>=20,'globalP95Bounded':p95<=220,'globalNewWhiteBounded':new*100<=W*H})
 return {'patchStatistic':'3x3 median of integer-weighted display luma; no source image filtering','groups':groups,'globalMedianA0':ma,'globalMedianB':mb,'globalP95B':p95,'globalNewNearWhite':new,'gates':gates,'allLocalPass':all(gates.values())}
def main():
 raw=sys.argv[sys.argv.index('--')+1:];need('--cinematic-gate'in raw and '--prior48-gate'in raw and '--adjacent-method'in raw,'driver-args');cin=module('cinematic_exact',Path(raw[raw.index('--cinematic-gate')+1]),CINEMATIC);g=cin.module(Path(raw[raw.index('--prior48-gate')+1]));adj=module('adjacent_exact_lighting_camera_method',Path(raw[raw.index('--adjacent-method')+1]),ADJ_METHOD);p=argparse.ArgumentParser();p.add_argument('--cinematic-gate',type=Path,required=True);p.add_argument('--prior48-gate',type=Path,required=True);p.add_argument('--adjacent-method',type=Path,required=True);g.add_args(p)
 for k in ('old48-static','cinematic-sidecar','cinematic-math','cinematic-source-receipt','raw-projection','raw-rays','static-receipt','permit','out','reference-preflight','reference-plan','historical-checkpoint','historical-png','accepted-receipt','accepted-png','parent-driver','color-plan','color-audit','accepted-color-receipt','accepted-color-png','color-driver','width-plan','width-source','width-proof','old3500-restored'):p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--expected-permit-sha256',required=True);a=p.parse_args(raw);need(not a.out.exists()and not a.out.is_symlink(),'fresh-output');outpath=a.out.resolve();need(all(q.resolve()!=outpath and q.resolve()not in outpath.parents for q in (a.producer_dir,a.scripts_root,a.native.parent,a.scene.parent,a.sidecar.parent,a.cinematic_sidecar.parent)),'private-output-only')
 old=json.loads(exact(a.static_receipt,STATIC));need(old['terminal']=='XFX3_CINEMATIC264_STATIC_FRAMING_REFERENCE_PASS_ONLY'and old['visualFidelity']==HOLD and all(old[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission','qualityAdmission')) and len(old['actualFiniteTargetRays'])==60 and all(x['ok']for x in old['actualFiniteTargetRays']) and len(old['actualProjectedBounds'])==18 and all(x['allInside']and x['widthGate']for x in old['actualProjectedBounds']),'actual-cinematic-static-proof')
 pf=json.loads(exact(a.reference_preflight,PREFLIGHT));exact(a.reference_plan,PLAN);hist=json.loads(exact(a.historical_checkpoint,HIST));historical_png=exact(a.historical_png,HIST_PNG);need(pf['terminal']=='CAFE_FRAME144_ARTISTIC_DINING_REFERENCE_SOURCE_PLAN_ONLY'and pf['coverage']==COVERAGE and pf['frame144CheckpointReceiptSha']==HIST and pf['frame144RawSha']==HIST_PNG,'exact declared lighting source plan');oldframe=next(q for q in hist['frames']if q['index']==144);need(oldframe['decodedRgbSha256']==HIST_RGB and oldframe['png']['fileSha256']==HIST_PNG and pf['cameraPose']==oldframe['pose'],'exact historical frame144 and pose');accepted=json.loads(exact(a.accepted_receipt,ACCEPTED_V2));accepted_png=exact(a.accepted_png,ACCEPTED_PNG);exact(a.parent_driver,PARENT_DRIVER);exact(a.color_plan,COLOR_PLAN);audit_color=color_module(a.color_audit);need(accepted['terminal']=='CAFE_FRAME144_LOCAL_LIGHTING_REFERENCE_PASS_VISUAL_REVIEW_PENDING' and accepted['localAudit']['allLocalPass'] and accepted['a0a1DecodedRgbExact'] and len(accepted['frames'])==3 and accepted['frames'][1]['decodedRgbSha256']==ACCEPTED_RGB and accepted['frames'][1]['png']['fileSha256']==ACCEPTED_PNG and accepted['frames'][1]['referenceLightCount']==8 and accepted['frames'][1]['referenceLights'] and all(x['temperatureK']==3500 for x in accepted['frames'][1]['referenceLights']),'immutable accepted local B source proof');prior_b=accepted['frames'][1];color=json.loads(exact(a.accepted_color_receipt,COLOR_ACCEPTED));color_png=exact(a.accepted_color_png,COLOR_PNG);old3500restore=exact(a.old3500_restored,OLD3500_RESTORE);exact(a.color_driver,COLOR_DRIVER);exact(a.width_plan,WIDTH_PLAN);exact(a.width_source,WIDTH_SOURCE);wp=json.loads(exact(a.width_proof,WIDTH_PROOF));need(color['terminal']=='FRAME144_COLOR_REFERENCE_LOCAL_PASS_VISUAL_REVIEW_PENDING' and color['b0b1DecodedRgbExact'] and color['temperatureOnlyFieldsExact'] and all(color['colorAudit']['newGates'].values())and all(color['colorAudit']['unchangedOldLighting10Gates'].values()) and color['frames'][1]['png']['fileSha256']==COLOR_PNG and color['frames'][1]['decodedRgbSha256']==COLOR_RGB and len(color['frames'][1]['referenceLights'])==8,'accepted 4500K actual source proof');prior_c=color['frames'][1];permit=json.loads(exact(a.permit,a.expected_permit_sha256));expected={'schema':'floorplan-frame144-bounce-width-private-local-permit-v1','action':'render-A0-B-A1-frame144-bounce-width-only','scope':'one-frame-two-artistic-rectangles-short-side-only-no-encoding-no-denoise-no-geometry-change-quality-hold','visualFidelityAcknowledgement':HOLD,'nativeSha256':g.NATIVE,'canonicalSha256':g.CANON,'sidecarSha256':cin.SIDECAR,'poseSetSha256':cin.POSESET,'sceneSha256':g.SCENE,'lineageReceiptSha256':g.LINEAGE,'staticReceiptSha256':STATIC,'rendererDriverSha256':g.hashfile(Path(__file__)),'blenderBinarySha256':g.BINARY,'frameIndices':INDICES,'settings':{'width':W,'height':H,'samples':64,'threads':1,'denoise':False},'lightingPreset':RIG,'profile':PROFILE,'referencePreflightSha256':PREFLIGHT,'referencePlanSha256':PLAN,'historicalCheckpointSha256':HIST,'historicalPngSha256':HIST_PNG,'newLightCountB':8,'illustrativeEnergyTotalB':216,'thresholds':THRESHOLDS,'acceptedV2ReceiptSha256':ACCEPTED_V2,'acceptedBFileSha256':ACCEPTED_PNG,'acceptedBRgbSha256':ACCEPTED_RGB,'parentDriverSha256':PARENT_DRIVER,'colorPlanSha256':COLOR_PLAN,'colorAuditSha256':COLOR_AUDIT,'temperatureK':4500,'shortSideBeforeMm':250,'shortSideAfterMm':1500,'shortSideRestoreMm':250,'acceptedColorReceiptSha256':COLOR_ACCEPTED,'acceptedColorFileSha256':COLOR_PNG,'acceptedColorRgbSha256':COLOR_RGB,'colorDriverSha256':COLOR_DRIVER,'widthPlanSha256':WIDTH_PLAN,'widthSourceSha256':WIDTH_SOURCE,'widthProofSha256':WIDTH_PROOF,'old3500RestoreSha256':OLD3500_RESTORE};need(canonical(permit)==canonical(expected),'permit-exact')
 a.out.mkdir();rp=a.out/'receipt.json';o={'terminal':'HOLD','scope':'single frame144 A0/B/A1, only short dimension of two upward artistic rectangles 250→1500→250mm, all 4500K; exact accepted C raw replay; no geometry, source, stock, photometry, denoise, video or whole quality admission','visualFidelity':HOLD,'permitSha256':a.expected_permit_sha256,'staticReceiptSha256':STATIC,'frames':[],**FLAGS};adj.receipt(rp,o)
 try:
  fresh,base,imported,poses=cin.static_gate(a,g);need(canonical(fresh)==canonical(old),'fresh-full-cinematic-static-exact');prior=json.loads(exact(a.local_light_receipt,g.REFERENCE_PINS['localLightReceipt']));oldimport=json.loads(exact(a.import_reference,g.REFERENCE_PINS['importReference']));emit=adj.emitter_recheck(imported,base,prior,oldimport);scene=bpy.context.scene;initial=base.digest(imported);mesh_count=sum(x.type=='MESH'for x in imported);scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))];proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))];fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies];need(fixed==prior['settings']['oldW1Lights'] and pr==prior['analyticProxies'],'prior-rig-exact');adj.configure(scene);scene.cycles.samples=64;need(scene.cycles.use_denoising is False and scene.cycles.samples==64,'raw-64spp-profile');cd=bpy.data.cameras.new('XFX3 cinematic representative still');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
  def world_state():
   b=scene.world.node_tree.nodes['Background'];return [adj.vec(b.inputs[0].default_value),float(b.inputs[1].default_value)]
  def render_state():return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  def camera_state():return (tuple(tuple(r)for r in cam.matrix_world),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  world_fixed=world_state();settings_fixed=render_state();newlights=[];newfrozen=[];active_specs=[];supplemental_fixed=supplemental(imported)
  def guard():need(base.digest(imported)==initial==g.FP and [adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and sum(x.type=='MESH'for x in scene.objects)==mesh_count and sum(x.type=='LIGHT'for x in scene.objects)==6+len(newlights) and [light_row(z,q,adj)for z,q in zip(newlights,active_specs)]==newfrozen and supplemental(imported)==supplemental_fixed and scene.frame_current==1 and world_state()==world_fixed and render_state()==settings_fixed and scene.camera==cam,'source-and-rig-immutable')
  o.update({'source':fresh['source'],'importedFingerprint':initial,'priorReferenceRig':{'worldColor':[.65,.65,.65],'worldStrength':.45,'lights':fixed,'proxies':pr},'emitterRaysExact':len(emit),'settings':{'profile':PROFILE,'width':W,'height':H,'samples':64,'seed':17,'threads':1,'denoise':False,'adaptive':False,'motionBlur':False,'look':'None','exposure':0,'gamma':1,'view':'AgX','encoding':'none'},'stage':'BEFORE_RENDER','visualAuditPlan':{'48':'whole source façade and sign, blank/floating site risk, glass/white clipping and materials','144':'far-side tables, seating/ceiling and window light, foreground cropping and noise','228':'order and pickup fully framed, kitchen relation, counter material/lighting/noise'}});adj.receipt(rp,o)
  import walkthrough_frame_ledger_v1 as ledger
  p=poses['frames'][144];need(p==oldframe['pose']==pf['cameraPose'],'exact frame144 source camera');actual=adj.set_camera(scene,cam,p);need(actual==oldframe['actualCamera'],'actual historical pose exact');camera_fixed=camera_state();guard();proof=actual_preflight(imported,base,pf,p,adj,a.scene);need(canonical(proof)==canonical(accepted['actualLightingPreflight']) and supplemental_fixed==accepted['sourceSupplementalFingerprint'] and actual==prior_b['actualCamera'] and p==prior_b['pose'],'fresh source/ray/camera proof exact accepted B');o['actualLightingPreflight']=proof;o['sourceSupplementalFingerprint']=supplemental_fixed;o['thresholds']=THRESHOLDS;o['referencePreflightSha256']=PREFLIGHT;need(all(canonical(o[k])==canonical(color[k]) and canonical(color[k])==canonical(accepted[k]) for k in ('source','importedFingerprint','priorReferenceRig','emitterRaysExact','settings','actualLightingPreflight','sourceSupplementalFingerprint','thresholds','referencePreflightSha256')),'all accepted source/setup/geometry/rays/settings fields exact');adj.receipt(rp,o)
  sync_guard=lambda:need(camera_state()==camera_fixed,'fixed camera during every arm')
  def render(arm):
   guard();sync_guard();png=a.out/(arm+'.png');need(not png.exists(),'fresh-still');scene.render.filepath=str(png);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard();sync_guard();b=ledger.safe_read(png,ledger.PNG_MAX);st=ledger.png_structure(b,W,H);rgb=adj.decode_rgb(b)
   o['frames'].append({'arm':arm,'index':144,'file':png.name,'png':st,'decodedRgbSha256':sha(rgb),'durationSecondsObserved':dt,'pose':p,'actualCamera':actual,'referenceLightCount':len(newlights),'referenceLights':list(newfrozen),'sourceFingerprint':initial,'sourceSupplementalFingerprint':supplemental_fixed});adj.receipt(rp,o);return rgb
  # New width source geometry witnesses, additive and exact; no prior gate replaced.
  o['actualExpandedWidthProof']=actual_width_proof(imported,base,wp,adj);o['acceptedColorReceiptSha256']=COLOR_ACCEPTED;o['widthProofSha256']=WIDTH_PROOF;adj.receipt(rp,o)
  A=adj.decode_rgb(historical_png);old3500=adj.decode_rgb(accepted_png);old3500B1=adj.decode_rgb(old3500restore);need(sha(A)==HIST_RGB and sha(old3500)==ACCEPTED_RGB and old3500B1==old3500,'archived unlit/3500K reference images exact (not current restoration)')
  active_specs[:]=[dict(q,colorTemperatureK=4500)for q in pf['newVirtualLights']]
  for q in active_specs:newlights.append(new_light(scene,q,adj))
  newfrozen[:]=[light_row(z,q,adj)for z,q in zip(newlights,active_specs)]
  need(len(newlights)==8 and sum(z['illustrativeEnergyW']for z in newfrozen)==216 and canonical(newfrozen)==canonical(prior_c['referenceLights']),'eight exact accepted 4500K lights')
  stable=[dict(x)for x in newfrozen]
  def change_width(k):
   need(k in (250,1500),'only preregistered width')
   for i,(obj,spec) in enumerate(zip(newlights,active_specs)):
    if spec['id'] in BOUNCE_IDS:
     need(abs(obj.data.size_y-spec['sizeMm'][1]/1000)<1e-6 and spec['sizeMm'][0]==1200,'existing exact short side')
     obj.data.size_y=k/1000;active_specs[i]=dict(spec,sizeMm=[1200,k])
   bpy.context.view_layer.update();rows=[light_row(z,q,adj)for z,q in zip(newlights,active_specs)]
   expected=[dict(x,sizeM=[x['sizeM'][0],rows[i]['sizeM'][1]])if x['id'] in BOUNCE_IDS else x for i,x in enumerate(stable)]
   need(len(rows)==8 and canonical(rows)==canonical(expected) and all(abs(x['sizeM'][1]-k/1000)<1e-6 for x in rows if x['id']in BOUNCE_IDS),'only exact two short dimensions changed')
   newfrozen[:]=rows;guard();sync_guard()
  def stable_frame(r):return {k:v for k,v in r.items()if k not in ('arm','file','png','decodedRgbSha256','durationSecondsObserved')}
  A0=render('A0-4500K-width250')
  need(sha(A0)==COLOR_RGB and A0==adj.decode_rgb(color_png) and canonical(stable_frame(o['frames'][-1]))==canonical(stable_frame(prior_c)),'fresh accepted 4500K width250 decoded and source stable exact')
  o['acceptedColorReplayExact']=True;adj.receipt(rp,o)
  change_width(1500);B=render('B-4500K-width1500')
  o['oldLightingAuditB']=local_audit(A,B,proof['actualMasks']);o['oldColorAuditB']=audit_color(A,old3500,B,old3500B1,accepted);o['widthAudit']=width_audit(A0,B,proof['actualMasks'],color);adj.receipt(rp,o)
  need(o['oldLightingAuditB']['allLocalPass'] and o['oldColorAuditB']['terminal']=='FRAME144_COLOR_REFERENCE_LOCAL_PASS_VISUAL_REVIEW_PENDING','unchanged original ten lighting and twelve color gates; first HOLD preserve')
  need(o['widthAudit']['terminal']=='FRAME144_BOUNCE_WIDTH_LOCAL_PASS_VISUAL_REVIEW_PENDING','fixed bounce width distribution gate; first HOLD preserve')
  change_width(250);need(canonical(newfrozen)==canonical(stable),'all exact restored width250 light records')
  A1=render('A1-4500K-width250-restored')
  need(A1==A0 and canonical(stable_frame(o['frames'][-1]))==canonical(stable_frame(prior_c)),'A1 exact A0 decoded and source frame stable')
  o['a0a1DecodedRgbExact']=True;o['widthOnlyFieldsExact']=True
  guard();sync_guard();g.inputs(a);exact(a.cinematic_sidecar,cin.SIDECAR);exact(a.cinematic_math,cin.MATH);exact(a.static_receipt,STATIC);exact(a.accepted_receipt,ACCEPTED_V2);exact(a.accepted_png,ACCEPTED_PNG);exact(a.parent_driver,PARENT_DRIVER);exact(a.color_plan,COLOR_PLAN);exact(a.color_audit,COLOR_AUDIT);exact(a.accepted_color_receipt,COLOR_ACCEPTED);exact(a.accepted_color_png,COLOR_PNG);exact(a.color_driver,COLOR_DRIVER);exact(a.width_plan,WIDTH_PLAN);exact(a.width_source,WIDTH_SOURCE);exact(a.width_proof,WIDTH_PROOF);exact(a.old3500_restored,OLD3500_RESTORE)
  o.update({'terminal':'FRAME144_BOUNCE_WIDTH_LOCAL_PASS_VISUAL_REVIEW_PENDING','stage':'AFTER_RENDER','sourceGeometryUnchanged':True,'visualReview':'PENDING independent whole visual critique; source inverse winding/line semantics and overall quality HOLD. No geometry, photometry, color, energy, exposure, material, video or denoise changes.'})
 except Exception as e:o.update({'terminal':'HOLD_FRAME144_BOUNCE_WIDTH_OR_CAPTURE','issue':str(e)})
 adj.receipt(rp,o);print(o['terminal']);return 0 if o['terminal']=='FRAME144_BOUNCE_WIDTH_LOCAL_PASS_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())