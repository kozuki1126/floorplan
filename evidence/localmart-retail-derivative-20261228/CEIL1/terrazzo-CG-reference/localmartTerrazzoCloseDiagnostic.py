#!/usr/bin/env python3
"""LOCAL MART close material-only CG reference diagnostic, probe or A0/B/A1.
No native changes, no SKU/physical finish or whole visual certification."""
import bpy,sys,pathlib,json,hashlib,math,os,struct,zlib,statistics,time,importlib.util,argparse,copy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();W=512;HH=512
SOURCE_IMPORT='dc943f59cffaf714fc3bfe660d0aa76a171b6fbe4b91fddf7eda423aa6645d6d'
STATIC='fab8bf1fb361b5840b8937175e97431df4b4a037c3cf7c42d641976b4ad76727'
LIT='165f28626a8120703517a450ad676cc8cd6e43d2eb16de7640fe7d96c82c7a10'
HELPER='79e3f0a0b518c83acd2a08dfdfb4bca65a85eeda0b96a20fe4aa3974d1522b72'
CAMS='cdb829128b99fa46dd860c89f0dcc5340d683b516470ae12a557a080d3167c43'
DIAG='9cf669064494ca02fc96fcd2a9078f6fd1254ce59578eaa92d5c9ffcfdbac527'
DIAG_ACTUAL='de27e5cbcb137650c03202dbf3a6fc48795de53870b6f2558f5e9925372d070f'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
PREREG='04313efe7b11530b7a72803395dfce79d81c1c8ea841ab2fde58a1aa0011dab0'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def obj(p,h):return json.loads(read(p,h))
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(v):return list(map(float,v))
def atomic(p,x):
 t=p.with_suffix('.tmp')
 with t.open('xb')as f:f.write((json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n').encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def light(scene,n,loc,power,size,target):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1)
 o=bpy.data.objects.new(n,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def lightrow(o):
 return {'name':o.name,'locationM':vec(o.location),'rotationRad':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'colorLinear':vec(o.data.color)}


def decode_rgb(b):
 # PNG structure independently checked by pinned ledger before decoding.
 # Standard RGB8 lossless row reconstruction; no gamma transforms or filters.
 off=8;idata=[]
 while off<len(b):
  n,kind=struct.unpack_from('>I4s',b,off);p=b[off+8:off+8+n]
  if kind==b'IHDR':need(struct.unpack('>2I5B',p)==(W,HH,8,2,0,0,0),'PNG exact RGB8')
  if kind==b'IDAT':idata.append(p)
  off+=12+n
 raw=zlib.decompress(b''.join(idata));stride=W*3;need(len(raw)==HH*(stride+1),'RGB exact scanline size');out=bytearray();prev=bytearray(stride)
 for y in range(HH):
  at=y*(stride+1);f=raw[at];row=bytearray(raw[at+1:at+1+stride]);need(f<=4,'PNG filter type')
  for x in range(stride):
   a=row[x-3]if x>=3 else 0;c=prev[x-3]if x>=3 else 0;u=prev[x]
   if f==1:v=a
   elif f==2:v=u
   elif f==3:v=(a+u)//2
   elif f==4:
    t=a+u-c;pa=abs(t-a);pb=abs(t-u);pc=abs(t-c);v=a if pa<=pb and pa<=pc else u if pb<=pc else c
   else:v=0
   row[x]=(row[x]+v)&255
  out.extend(row);prev=row
 return bytes(out)
def color(b,x,y):return list(b[(y*W+x)*3:(y*W+x)*3+3])
def Y(p):return .2126*p[0]+.7152*p[1]+.0722*p[2]


def qtile(v,p):
 v=sorted(v);i=(len(v)-1)*p;j=math.floor(i);return v[j]*(1-i+j)+v[min(j+1,len(v)-1)]*(i-j)
def floor_audit(A,B,rect):
 x0,y0,x1,y1=rect;delta=[];newWhite=0
 for y in range(y0,y1+1):
  for x in range(x0,x1+1):
   a=color(A,x,y);b=color(B,x,y);delta.append(Y(b)-Y(a));newWhite+=all(v>=250 for v in b)and not all(v>=250 for v in a)
 med=statistics.median(delta);p95=qtile([abs(x)for x in delta],.95);frac=sum(x<=-3 for x in delta)/len(delta)
 gates={'signedMedianBounded':-5<=med<=1,'p95AbsoluteBounded':3<=p95<=25,'darkenedThreeDNFractionBounded':.05<=frac<=.25,'noNewNearWhite':newWhite==0}
 return {'floorRoiInclusive':rect,'pixels':len(delta),'signedMedianDN':med,'p95AbsDN':p95,'darkenedAtLeast3DNFraction':frac,'newNearWhite':newWhite,'gates':gates,'pass':all(gates.values())}
def proxy_row(o):return {'id':o['cgReferenceId'],'posM':vec(o.location),'rotationRad':vec(o.rotation_euler),'shape':o.data.shape,'sizeM':[float(o.data.size),float(o.data.size_y)],'energyIllustrativeW':float(o.data.energy),'linearColor':vec(o.data.color)}
def graph_contract(floor,source,helper,diag,old_mat_snapshot,original,variant,meta):
 need(diag.mat(original)==old_mat_snapshot,'original actual floor shader untouched')
 old=copy.deepcopy(old_mat_snapshot);new=diag.mat(variant);new['name']=old['name'];oldlinks=old['links'];oldnames={n['name']for n in old['nodes']}
 need(len(new['nodes'])==len(oldnames)+len(meta['createdNodes']) and {n['name']for n in new['nodes'] if n['name'] not in oldnames}==set(meta['createdNodes']),'exact created nodes only')
 newlinks=new['links'];new['nodes']=[n for n in new['nodes']if n['name']in oldnames];new['links']=[l for l in newlinks if l[0]in oldnames and l[2]in oldnames]
 oldlink=['Mix','Result_Color','Principled BSDF','Base Color'];need(oldlink in oldlinks,'exact imported BaseColor original link');old['links']=[l for l in oldlinks if l!=oldlink]
 need(new==old,'all original shader nodes/values/packed images and links exact except single BaseColor link')
 nt=variant.node_tree;pre='CG_TERRAZZO_'
 def node(k):return nt.nodes[pre+k]
 def value(k,s):return float(node(k).inputs[s].default_value)
 def close(x,y):return abs(x-y)<=1e-7
 expected=[('domain_warp','Scale',85),('domain_warp','Detail',2),('domain_warp','Roughness',.5),('warp_metres','Scale',.004),('aggregate_cell_31_25mm','Scale',32),('aggregate_cell_31_25mm','Randomness',1),('radius_fraction_12_to_24','To Min',.12),('radius_fraction_12_to_24','To Max',.24),('smooth_half_mm_edge','From Min',-.015),('smooth_half_mm_edge','From Max',.015)]
 need(all(close(value(k,s),v)for k,s,v in expected),'exact actual source physical node numeric parameters')
 need(node('aggregate_cell_31_25mm').voronoi_dimensions=='2D' and node('aggregate_cell_31_25mm').feature=='F1' and node('aggregate_cell_31_25mm').distance=='EUCLIDEAN' and node('domain_warp').noise_dimensions=='2D','actual procedural dimensions/modes')
 need(node('strict_top_face').operation=='GREATER_THAN'and close(node('strict_top_face').inputs[1].default_value,.99)and node('strict_source_top_fl_0').operation=='LESS_THAN'and close(node('strict_source_top_fl_0').inputs[1].default_value,.00001),'actual geometric mask scalar gates')
 need(node('geometric_top_and_exact_fl').operation=='MULTIPLY' and node('top_only_chip_mask').operation=='MULTIPLY','top conjunct mask')
 def edge(a,ao,b,bi):
  return any(l.from_node.name==a and l.from_socket.name==ao and l.to_node.name==b and l.to_socket==nt.nodes[b].inputs[bi]for l in nt.links)
 need(edge(pre+'world_surface','True Normal',pre+'geometric_normal_z',0) and edge(pre+'geometric_normal_z','Z',pre+'strict_top_face',0)and edge(pre+'world_surface','Position',pre+'position_xy',0)and edge(pre+'position_xy','Z',pre+'position_fl_zero_abs',0) and edge(pre+'position_fl_zero_abs','Value',pre+'strict_source_top_fl_0',0)and edge(pre+'strict_top_face','Value',pre+'geometric_top_and_exact_fl',0)and edge(pre+'strict_source_top_fl_0','Value',pre+'geometric_top_and_exact_fl',1)and edge(pre+'geometric_top_and_exact_fl','Value',pre+'top_only_chip_mask',1)and edge(pre+'top_only_chip_mask','Value',pre+'one_basecolor_socket',0),'actual exact non-target top/FL mask wiring')
 bs=nt.nodes['Principled BSDF'];need(bs.inputs['Base Color'].links[0].from_node==node('one_basecolor_socket')and node('one_basecolor_socket').inputs[1].links[0].from_node.name=='Mix'and node('one_basecolor_socket').inputs[2].links[0].from_node==node('existing_source_chip_palette'),'exact one source BaseColor splice only')
 ramp=node('existing_source_chip_palette').color_ramp;need(ramp.interpolation=='CONSTANT'and len(ramp.elements)==4,'exact old palette')
 for i,q in enumerate(ramp.elements):
  need(close(q.position,i*.25)and all(close(x,y)for x,y in zip(q.color,helper.color(helper.PALETTE[i]))),'exact old source palette linear conversion')
 need([o.name for o in source if o.type=='MESH' and any(s.material==variant for s in o.material_slots)]==['Shell_Floor'],'only source target owner cloned')
 return {'createdNodes':meta['createdNodes'],'sourceBaseColorLinkRemovedOnly':oldlink,'oldShaderOtherwiseExact':True,'originalMaterialUntouched':True,'oneTargetOwner':True,'actualTopMaskWiringExact':True,'paletteSrgb8':meta['paletteSrgb8'],'paletteLinearAfterExactOriginalFactor':meta['paletteLinearAfterExactOriginalFactor'],'variantLinks':sorted(newlinks),'variantName':variant.name}
def prepare(a,r):
 read(a.prereg,PREREG);src=mod('src',a.importDriver,SOURCE_IMPORT);helper=mod('helper',a.materialHelper,HELPER);diag=mod('diag',a.materialDiagnostic,DIAG)
 st=obj(a.staticReceipt,STATIC);lit=obj(a.lightingReceipt,LIT);camdoc=obj(a.cameraReceipt,CAMS);oldImport=obj(a.materialDiagnosticActual,DIAG_ACTUAL)
 need(st['terminal']=='LOCALMART_XFX12_ACTUAL_OFF_IMPORT_AND_RAYS_PASS_REFERENCE_ONLY' and lit['terminal']=='LOCALMART_XFX12_REFERENCE_LIGHT_LOCAL_NUMERIC_PASS_VISUAL_REVIEW_PENDING'and lit['a0a1DecodedRgbExact'] and lit['frames'][1]['referenceLightCount']==12 and camdoc['terminal']=='LOCALMART_TERRAZZO_CG_CAMERA_SOURCE_REFERENCE_PASS_ONLY','exact prior actuals and source camera plan')
 proof={'terminal':'HOLD','scope':st['scope']};scene,source,actors,base,refs,masks,prior,plan,proof=src.load_scene(a,proof);proof['terminal']=st['terminal'];need(proof==st,'fresh all XFX12 source/actor/rays exact to actual')
 floor=[o for o in source if o.name=='Shell_Floor'];need(len(floor)==1,'sole target floor');floor=floor[0];orig=floor.material_slots[0].material
 oldSnap=oldImport['b']['materials']['Material_0'];geom=diag.geometry(floor);need(diag.mat(orig)==oldSnap and geom==oldImport['b']['objects']['Shell_Floor']['geometry'],'actual source floor original geometry and all source PBR maps exact')
 need({x['image']['packedSha']for x in oldSnap['nodes']if x.get('image')}=={'598daf2ff8940118aa9acf36079a61b26f7becbbb69336aa3148b0a9762a4ec6','4a249e33fe7c3497915be9f20255bdb24a8131a07d5f7b370fea0ae58c21cea9','710c2e0bcb4560df5c2487d9198ac239b5bc53fcf0b6578a533790619ca7c71c'},'exact source texture bytes')
 floor.data.calc_loop_triangles();faces=[]
 for tri in floor.data.loop_triangles:
  p=[floor.matrix_world@floor.data.vertices[i].co for i in tri.vertices];normal=(p[1]-p[0]).cross(p[2]-p[0]);area=normal.length/2;normal.normalize()
  isTop=normal.z>.99 and all(abs(q.z)<.00001 for q in p)
  faces.append({'normalZ':float(normal.z),'zM':[float(q.z)for q in p],'areaM2':area,'maskTopEligible':isTop})
 need(len(faces)==12 and sum(q['maskTopEligible']for q in faces)==2 and abs(sum(q['areaM2']for q in faces if q['maskTopEligible'])-103.68)<=.0001,'actual top mask exactly two floor top triangles and source area')
 sourcefp=base.digest(source);actorfp=base.digest(actors);othersfp=base.digest([o for o in source if o!=floor]);images=set(bpy.data.images)
 original,variant,meta=helper.install_floor_variant(floor,source);need(original==orig,'original known target')
 graph=graph_contract(floor,source,helper,diag,oldSnap,original,variant,meta)
 need(diag.geometry(floor)==geom and base.digest([o for o in source if o!=floor])==othersfp and base.digest(actors)==actorfp and set(bpy.data.images)==images,'pre-render only target material graph, no geometry/channels/images mutation')
 helper.restore_floor(floor,original,variant);need(variant.users==0,'restored original slot only');bpy.data.materials.remove(variant);need(base.digest(source)==sourcefp,'pre-render exact original source material restoration')
 # Independent close camera static actual ray proof on exact source+actors.
 v=[];tris=[];roles=[]
 for o in source+actors:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();off=len(v);v.extend(tuple(o.matrix_world@q.co)for q in o.data.vertices)
  tris.extend(tuple(off+j for j in t.vertices)for t in o.data.loop_triangles);roles.extend([o.name]*len(o.data.loop_triangles))
 need(len(tris)==103406,'same source+actor triangulated geometry');tree=BVHTree.FromPolygons(v,tris,all_triangles=True)
 cp=next(q for q in camdoc['cameraProofs']if q['camera']['id']=='close-material-inspection');shot=cp['camera'];eye=src.V(shot['eyeMm']);target=src.V(shot['targetMm']);f=(target-eye).normalized();rr=f.cross(Vector((0,0,1))).normalized();up=rr.cross(f).normalized();h=36/(2*shot['lensMm']);vv=h
 def hit(x,y):
  dd=(f+rr*((x+.5)/(W/2)-1)*h+up*(1-(y+.5)/(HH/2))*vv).normalized();p,n,i,t=tree.ray_cast(eye,dd,100)
  return None if p is None else {'object':roles[i],'normalZ':float(n.z),'pointMmFL':src.plan(p),'distanceMm':float(t)*1000}
 actual=[]
 for q in cp['floorSamples']:
  g=hit(*q['pixelXY']);exp=q['hit'];need(g and g['object']=='Shell_Floor' and abs(g['normalZ']-1)<=1e-6 and abs(g['distanceMm']-exp['distanceMm'])<=.02 and all(abs(x-y)<=.02 for x,y in zip(g['pointMmFL'],exp['planMmFL'])),'exact actual close floor source ray '+str(q['pixelXY']));actual.append({'pixelXY':q['pixelXY'],'hit':g})
 near=[]
 for x,y in [(W//2,HH//2),(0,0),(0,HH-1),(W-1,0),(W-1,HH-1)]:
  g=hit(x,y);need(g and g['distanceMm']>100,'actual near 100mm clear');near.append({'pixelXY':[x,y],'firstHit':g})
 p,n,i,t=tree.find_nearest(eye);need(p is not None and t>=.10,'actual eye nearest ≥100mm')
 r['preRender']={'sourceFp':sourcefp,'actorFp':actorfp,'nonTargetFp':othersfp,'sourceFloorGeometry':geom,'sourceFloorMaterial':oldSnap,'topGeometryFaces':faces,'graphWitness':graph,'actualCloseFloorRays':actual,'actualNearFrustumRays':near,'eyeNearest':{'object':roles[i],'distanceMm':float(t)*1000,'pointMmFL':src.plan(p)},'camera':shot,'allSourceRestoredAfterGraphProbe':True,'noNewImages':True,'closeVisualNonTargetRois':'none, full close frame floor; all non-target geometry/material source fingerprint verified. Medium independent controls deferred.'}
 return scene,source,actors,base,refs,lit,src,helper,diag,oldSnap,geom,floor,original,shot,r
def main():
 p=argparse.ArgumentParser()
 for n in ['raw','asset','actors','masks','prior','plan','nearest','base','out','importDriver','staticReceipt','lightingReceipt','materialHelper','cameraReceipt','materialDiagnostic','materialDiagnosticActual','prereg','ledger']:p.add_argument('--'+n,type=P,required=True)
 p.add_argument('--mode',choices=['probe','render'],required=True);p.add_argument('--probeReceipt',type=P);p.add_argument('--probeSha')
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh path');r={'terminal':'HOLD','scope':'CG-only one-material top-face fine aggregate; fictional material reference, no actual product/physical finish/installation/AAA adoption','frames':[]}
 if a.mode=='render':a.out.mkdir(parents=True)
 try:
  scene,source,actors,base,refs,lit,src,helper,diag,oldSnap,geom,floor,orig,shot,r=prepare(a,r)
  if a.mode=='probe':r['terminal']='LOCALMART_TERRAZZO_CLOSE_ACTUAL_GRAPH_AND_CAMERA_PROBE_PASS_ONLY'
  else:
   need(a.probeReceipt and a.probeSha and len(a.probeSha)==64,'exact previous actual probe receipt required');prior=obj(a.probeReceipt,a.probeSha);need(prior['terminal']=='LOCALMART_TERRAZZO_CLOSE_ACTUAL_GRAPH_AND_CAMERA_PROBE_PASS_ONLY' and prior['preRender']==r['preRender'],'fresh complete actual pre-render graph/camera proof exact')
   ledger=mod('ledger',a.ledger,LEDGER)
   scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('LM reference neutral world');scene.world.use_nodes=True
   bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
   lights=[light(scene,'LM reference exterior key',(5.4,-8.16,5.67),2600,8,(0,0,1)),light(scene,'LM reference overhead fill',(-3.78,1.92,8.1),1800,9,(0,0,0)),light(scene,'LM reference rear fill',(4.32,6.72,5.4),1100,7,(0,0,1))]
   frozen=[lightrow(o)for o in lights];need(frozen==lit['settings']['lights'],'same old lights')
   proxies=[]
   for q in refs['refs']:
    t=q['analyticReference'];n='CG ONLY LM XFX12 reference '+q['id'];d0=bpy.data.lights.new(n,'AREA');d0.energy=36.;d0.shape='RECTANGLE';d0.size=1.210;d0.size_y=.076;d0.color=(1,1,1)
    o=bpy.data.objects.new(n,d0);scene.collection.objects.link(o);o.location=src.V(t['centerMmFL']);o.rotation_euler=(0,0,math.radians(t['rotationDeg']));o['cgReferenceId']=q['id'];proxies.append(o)
   pf=[proxy_row(o)for o in proxies];need(pf==lit['frames'][1]['referenceLights'],'exact accepted illustrative 12 reference emitters')
   d=bpy.data.cameras.new('LM close material inspection');cam=bpy.data.objects.new('LM close material inspection',d);scene.collection.objects.link(cam);scene.camera=cam;d.type='PERSP';d.sensor_fit='HORIZONTAL';d.sensor_width=36.;d.sensor_height=36.;d.clip_start=.1;d.clip_end=1000.;cam.rotation_mode='QUATERNION';d.lens=shot['lensMm'];cam.location=src.V(shot['eyeMm']);cam.rotation_quaternion=(src.V(shot['targetMm'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update()
   camera={'locationM':vec(cam.matrix_world.translation),'quaternionWXYZ':vec(cam.rotation_quaternion),'lensMm':float(d.lens),'sensorWidthMm':float(d.sensor_width),'sensorHeightMm':float(d.sensor_height)}
   scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=128;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
   scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=W;scene.render.resolution_y=HH;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1
   scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
   need(scene.view_settings.look==lit['settings']['look'],'identical accepted AgX look')
   pre=r['preRender'];r['settings']={'camera':camera,'resolution':[W,HH],'samples':128,'engine':'Cycles','device':'CPU','threads':1,'seed':17,'denoise':False,'adaptive':False,'lights':frozen,'xfx12':pf,'worldColor':[.65,.65,.65],'worldStrength':.45,'viewTransform':'AgX','look':scene.view_settings.look,'gamma':1,'exposure':0,'separateCloseDiagnostic':True}
   def unchanged(target):
    need(base.digest([o for o in source if o!=floor])==pre['nonTargetFp']and base.digest(actors)==pre['actorFp']and diag.geometry(floor)==geom and diag.mat(orig)==oldSnap,'all source geometry/material/non-target exact')
    if target is None:need(floor.material_slots[0].material==orig and base.digest(source)==pre['sourceFp'],'original source restore')
    else:need(floor.material_slots[0].material==target,'sole CG clone target')
    need([lightrow(o)for o in lights]==frozen and [proxy_row(o)for o in proxies]==pf and len([o for o in scene.objects if o.type=='MESH'])==1012 and len([o for o in scene.objects if o.type=='LIGHT'])==15,'all source actors and fixed illumination exact')
    need(vec(cam.matrix_world.translation)==camera['locationM']and vec(cam.rotation_quaternion)==camera['quaternionWXYZ']and scene.cycles.samples==128 and scene.cycles.seed==17,'same camera/render')
   def frame(arm,variant=None):
    unchanged(variant);path=a.out/(arm+'.png');need(not path.exists(),'fresh PNG');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);b=path.read_bytes();png=ledger.png_structure(b,W,HH);rgb=decode_rgb(b);unchanged(variant);r['frames'].append({'arm':arm,'png':png,'decodedSha':H(rgb),'elapsed':time.monotonic()-t});atomic(a.out/'receipt.json',r);return rgb
   atomic(a.out/'receipt.json',r);A=frame('A0-existing-terrazzo')
   original,variant,meta=helper.install_floor_variant(floor,source);need(original==orig,'original source owner');need(graph_contract(floor,source,helper,diag,oldSnap,original,variant,meta)==pre['graphWitness'],'exact previously admitted node graph')
   B=frame('B-fine-aggregate',variant);r['pixelAudit']=floor_audit(A,B,shot['floorRoi']);atomic(a.out/'receipt.json',r);need(r['pixelAudit']['pass'],'fixed close color/aggregate difference gates; no threshold change')
   helper.restore_floor(floor,original,variant);need(variant.users==0,'restored sole owner');bpy.data.materials.remove(variant)
   A1=frame('A1-restored-original');need(A==A1,'A0/A1 decoded exact');r['a0a1Exact']=True;r['terminal']='LOCALMART_TERRAZZO_CLOSE_LOCAL_COLOR_PASS_VISUAL_REVIEW_PENDING'
 except Exception as e:r['error']=str(e)
 if a.mode=='probe':atomic(a.out,r)
 else:atomic(a.out/'receipt.json',r)
 print(r['terminal'],r.get('error'));return 0 if r['terminal'].endswith(('PROBE_PASS_ONLY','VISUAL_REVIEW_PENDING'))else 2
if __name__=='__main__':sys.exit(main())
