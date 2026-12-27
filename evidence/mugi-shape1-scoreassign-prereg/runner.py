"""SHAPE1 actual source-only prototype runner; CPU grant required."""
import bpy,sys,ast,json,hashlib,math,time,subprocess,os
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent
assert H(P/'audit.py')=='d1dfe2da79800f1151ad430ad4c4a6d3041f739379872b73270585e4251d0442' and H(P/'mask-prereg.json')=='53bc795cb9b8fff07c0c77142c07111b58d47c99183e49ca0c0540b20e0915cd' and H(P/'mask-prediction.json')=='03192c77ff56de3371034497bf11cf19630cdec0926114193979892874203bbb' and H(P/'static-roi-receipt.json')=='873411cd49b012190f0a8a8993c7eb412d947d7739cf66aa6a2a21a25da6291f'
assert H(P/'blender_candidate.py')=='6d78825ad17dbf47ad0e0d82b77ea8c55cb474bfccf9d109eb9d2e535b3d9314' and H(P/'full_support_score.py')=='bec1963790b57ef2c48ffd78f47ac82625be138161ad479791bb86c18e155b7f'
BASE=Path('/tmp/mugi-close-shape1-prereg')
NX,NY,X0,Y0,VW,VH=168,90,760,420,1280,720
assert H(BASE/'shape1.py')=='56a237ba1bf153c754cf88be6eb674399e0665b5deeaa180cfd82fb0b1f541b2' and H(BASE/'blender_candidate.py')=='f5cc3757dfd8d163291cd7f8d60eb51776b4318b2eb68969e17fee791deedd9b' and H(BASE/'static-receipt.json')=='4d46dd717b8dd87772a4daa19d141eab9ff12dc15bea84a2144b35ca84dca70b'
sys.path.insert(0,str(BASE));import blender_candidate as c
from shape1 import geom
import importlib.util
specs=importlib.util.spec_from_file_location('score_candidate',P/'blender_candidate.py');score=importlib.util.module_from_spec(specs);specs.loader.exec_module(score)
from full_support_score import candidate as score_fields
HDC=Path('/tmp/mugi-shape1-HDcrop-actual')
assert H(HDC/'B.png')=='f1433b6bb5c9510e0a0f40c5766e773054e9490960ac5bf6a1cd3966a034f911' and H(HDC/'receipt.json')=='e17b62f2a4618b69a314ad9aba0944393879d9ae259c0a514a1a4298267c7a57'
assert H(HDC/'comparison.json')=='9490c8e1583bc71e18acd517db7758ccf52ee0f3d6cdb74441f342c710659922'
historic=json.loads((HDC/'receipt.json').read_text())
assert json.loads((HDC/'comparison.json').read_text())['terminal']=='HOLD_HDCROP_SHAPE_VISIBILITY_STRICT'

ORIG=Path('/tmp/mugi-shelf-dressing-close-prereg/studio-close.py');HIST=Path('/tmp/mugi-shelf-dressing-close-actual-NEW')
assert H(ORIG)=='509d4277844f5731f30dbc42e10d1850c393cccc826b0c40add688a49af820c1' and H(HIST/'receipt.json')=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c' and H(HIST/'B.png')=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
old=json.loads((HIST/'receipt.json').read_text())
PYTHON='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python';assert H(PYTHON)=='ffa91f4fb142089dcfe1b2b874ce8641ef1a6f55c2505b8a81ca687ed7b8e796'
# Prior independently exercised CRUST1 snapshot captures full original PBR graphs.
M=Path('/tmp/mugi-close-crust1-prereg/candidate.py');assert H(M)=='38a2cb98596d5a15dbb5c86e1453d3a9832a9b50a3ef4142098be16aecb01d86'
import importlib.util
spec=importlib.util.spec_from_file_location('crust_snapshot',M);cs=importlib.util.module_from_spec(spec);spec.loader.exec_module(cs)
def config(scene):
 r=scene.render;v=scene.view_settings;z=scene.cycles
 return {'cameraMatrix':[list(x)for x in scene.camera.matrix_world],'lens':scene.camera.data.lens,'sensorWidth':scene.camera.data.sensor_width,'resolution':[r.resolution_x,r.resolution_y,r.resolution_percentage],'samples':z.samples,'seed':z.seed,'cpu':z.device,'threads':r.threads,'denoise':z.use_denoising,'adaptive':z.use_adaptive_sampling,'guiding':z.use_guiding,'minBounces':z.min_light_bounces,'maxBounces':z.max_bounces,'diffuse':z.diffuse_bounces,'glossy':z.glossy_bounces,'transmission':z.transmission_bounces,'AgX':[scene.display_settings.display_device,v.view_transform,v.look,v.exposure,v.gamma,v.use_curve_mapping],'PNG':[r.image_settings.file_format,r.image_settings.color_mode,r.image_settings.color_depth],'border':[r.use_border,r.use_crop_to_border,r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y]}
def supports(objects,bvh,owners,ancestor):
 rows=old['propEvidence']['rows'];expected={x['id']:x for x in rows};out={};boxes={}
 for o in objects:
  a=c.box(o);e=expected[o.name];assert all(abs(x-y)<2e-6 for x,y in zip(a,e['bbox'][0]+e['bbox'][1]));boxes[o.name]=a
  x,y,z=o.location;w,d=a[3]-a[0],a[4]-a[1];rs=[]
  for u in (-.4,0,.4):
   for v in(-.4,0,.4):
    ray=bvh.ray_cast(Vector((x+w*u,y+d*v,a[2]+.001)),Vector((0,0,-1)),.005)
    assert ray[2]is not None and ancestor(owners[ray[2]],'selectableId')==e['host'] and 'wood' in owners[ray[2]].name.lower()
    rs.append(ray[3]*1000)
  assert all(abs(a-b)<.002 for a,b in zip(rs,e['supportRayDistancesMm']));out[o.name]=rs
 assert sum(len(x)for x in out.values())==432
 for i,a in enumerate(boxes.values()):
  for b in list(boxes.values())[:i]:assert not all(min(a[k+3],b[k+3])-max(a[k],b[k])>1e-7 for k in range(3))
 return {'rays':out,'boxes':boxes,'rayCount':432,'positiveVolumeAABBOverlapCount':0}
def mesh_audit(o):
 m=o.data;m.calc_loop_triangles();v=[tuple(x.co)for x in m.vertices];f=[tuple(t.vertices)for t in m.loop_triangles]
 assert len(v)==1602 and len(f)==3200 and all(len(set(t))==3 for t in f)
 edges={};vol=0.;minarea=1.
 for t in f:
  a,b,c0=[Vector(v[i])for i in t];area=(b-a).cross(c0-a).length/2;minarea=min(minarea,area);vol+=a.dot(b.cross(c0))/6
  for x,y in zip(t,t[1:]+t[:1]):edges.setdefault(tuple(sorted((x,y))),[]).append((x,y))
 assert minarea>1e-10 and vol>0 and all(len(q)==2 and q[0]==q[1][::-1]for q in edges.values())
 # Blender BVH triangle intersection query; only pairs sharing genuine mesh vertex are incident.
 bv=BVHTree.FromPolygons(v,f,all_triangles=True,epsilon=0.);pairs=bv.overlap(bv);nonincident=[]
 for i,j in pairs:
  if i<j and not set(f[i])&set(f[j]):nonincident.append((i,j))
 assert not nonincident,('nonincident triangle intersections',nonincident[:20])
 return {'triangleCount':len(f),'minArea':minarea,'positiveVolumeM3':vol,'manifold':True,'nonincidentBVHOverlapPairs':0,'incidentPairsExcluded':True,'scope':'actual BVH overlaps excluding shared vertices; not structural/food compliance'}
def masks(objects,bvh,axes,th,tv,arm):
 ids=sorted(x.name for x in objects);vv=[];tt=[];owners=[];mats=[];groups=[]
 ds=geom()[3];support_fields=score_fields()[5];supportGroups=[]
 for o in objects:
  me=o.data;me.calc_loop_triangles();base=len(vv);vv.extend(tuple(o.matrix_world@v.co)for v in me.vertices)
  for t in me.loop_triangles:
   tt.append(tuple(base+i for i in t.vertices));owners.append(ids.index(o.name)+1);mats.append(me.polygons[t.polygon_index].material_index);group=0
   if ds is not None and o.name==c.TARGET and max(ds[i]for i in t.vertices)>=.0005:group=1 if sum(me.vertices[i].co.x for i in t.vertices)<0 else 2
   groups.append(group)
   supportGroups.append(support_fields[t.polygon_index] if o.name==c.TARGET else 0)
 assert len(tt)==9252
 pb=BVHTree.FromPolygons(vv,tt,all_triangles=True);pos,forward,right,up=axes
 nearest=pb.find_nearest(pos);assert nearest[0]is not None and nearest[3]>=1.79
 for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:assert pb.ray_cast(pos,(forward+right*h*th+up*v*tv).normalized(),.35)[0]is None
 own=bytearray(NX*NY);mat=bytearray([255])*(NX*NY);score=bytearray(NX*NY);supportmap=bytearray(NX*NY)
 for y in range(NY):
  for x in range(NX):
   h=(X0+x+.5)/VW*2-1;v=1-(Y0+y+.5)/VH*2;d=(forward+right*h*th+up*v*tv).normalized();a=bvh.ray_cast(pos,d,100);p=pb.ray_cast(pos,d,100);i=y*NX+x
   if p[2]is not None and (a[2]is None or p[3]<a[3]):own[i]=owners[p[2]];mat[i]=mats[p[2]];score[i]=groups[p[2]];supportmap[i]=supportGroups[p[2]]
 counts={name:own.count(i+1)for i,name in enumerate(ids)if own.count(i+1)}

 return ids,bytes(own),bytes(mat),bytes(score),bytes(supportmap),counts
def run(scene,out,objects,proof,bvh,sourceOwners,ancestor,axes,th,tv,digest,initial,scene_lights,rig):
 assert all(json.loads(json.dumps(proof[k]))==old[k]for k in proof if k!='terminal')
 base=cs.snapshot(objects);c0=config(scene);assert c0['resolution']==[640,360,100] and c0['samples']==32 and c0['seed']==17 and c0['threads']==1 and c0['lens']==35 and c0['cpu']=='CPU' and not any(c0[k]for k in ('denoise','adaptive','guiding')) and c0['minBounces']==0 and c0['maxBounces']==6 and c0['diffuse']==3 and c0['glossy']==3 and c0['transmission']==4 and c0['AgX'][1]=='AgX'
 scene.render.resolution_x=VW;scene.render.resolution_y=VH;scene.cycles.samples=256
 scene.render.use_border=True;scene.render.use_crop_to_border=True
 r=scene.render;eps=1e-7
 r.border_min_x=X0/VW+eps;r.border_max_x=(X0+NX)/VW+eps;r.border_min_y=(VH-Y0-NY)/VH+eps;r.border_max_y=(VH-Y0)/VH+eps
 assert [math.floor(r.border_min_x*VW),math.floor(r.border_max_x*VW),math.floor(r.border_min_y*VH),math.floor(r.border_max_y*VH)]==[X0,X0+NX,VH-Y0-NY,VH-Y0]
 c0=config(scene);assert c0['resolution']==[VW,VH,100] and c0['samples']==256 and c0['border'][:2]==[True,True]
 proof.update({'virtualResolution':[VW,VH],'cropTopDown':[X0,Y0,X0+NX,Y0+NY],'cropSize':[NX,NY],'cropBottomUp':[X0,VH-Y0-NY,X0+NX,VH-Y0],'oldResolutionSamples':[640,360,32],'historicalComparison':'same HDcrop resolution+samples; historical SHAPE1 B and new A0/A1 decoded exact required'})
 assert c0==historic['config']
 shape_state=c.attach(objects);proof['shapeEvidence']=shape_state[-1];proof['actualMeshAudit']=mesh_audit(shape_state[0]);shaped=cs.snapshot(objects);assert cs.digest(shaped)==historic['candidateSnapshotSHA'] and shaped['materials']==base['materials']
 proof.update({'terminal':'SCOREASSIGN_V3_MASK_A0_PENDING','config':c0,'baseSnapshotSHA':cs.digest(shaped),'historicHDcropReceiptSHA':H(HDC/'receipt.json'),'historicHDcropImageSHA':H(HDC/'B.png'),'historicalReceiptSHA':H(HIST/'receipt.json'),'historicalImageSHA':H(HIST/'B.png'),'preregSHA':H(P/'mask-prereg.json'),'arms':[]})
 def save():(out/'receipt.json').write_text(json.dumps(proof,indent=2)+'\n')
 def mask_arm(arm):
  ids,o,m,g,sg,counts=masks(objects,bvh,axes,th,tv,arm)
  if 'propIds'not in proof:proof['propIds']=ids
  else:assert proof['propIds']==ids
  proof[arm+'Counts']=counts;proof[arm+'Support']=supports(objects,bvh,sourceOwners,ancestor)
  for k,data in [('owners',o),('materials',m),('grooves',g),('support',sg)]:
   f=out/(arm+'-'+k+'.bin');assert not f.exists();f.write_bytes(data)
  save()
 def audit(mode):subprocess.run([PYTHON,str(P/'audit.py'),mode,str(out)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 def render(arm):
  assert config(scene)==c0 and digest()==initial and scene_lights()==rig and cs.snapshot(objects)['materials']==base['materials']
  p=out/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);assert p.is_file() and digest()==initial and scene_lights()==rig and config(scene)==c0
  proof['arms'].append({'arm':arm,'pngSHA':H(p),'elapsedSeconds':round(time.monotonic()-t,3),'snapshotSHA':cs.digest(cs.snapshot(objects)),'masksSHA':{k:H(out/(arm+'-'+k+'.bin'))for k in('owners','materials','grooves','support')}});save()
 mask_arm('A0');audit('maskA0');render('A0');audit('RGB0')
 state=score.attach(objects);proof['candidateEvidence']=state[-1];B=cs.snapshot(objects);assert B['materials']==shaped['materials'];proof['candidateSnapshotSHA']=cs.digest(B)
 mask_arm('B');audit('maskB');render('B')
 score.detach(objects,state);assert cs.snapshot(objects)==shaped
 mask_arm('A1');audit('maskA1');render('A1');proof['terminal']='SCOREASSIGN_V3_ACTUAL_THREE_ARMS_COMPARE_PENDING';save()
 c.detach(objects,shape_state);assert cs.snapshot(objects)==base
src=ORIG.read_text();i=src.index("file=out/'B.png';scene.render.filepath=str(file);");j=src.index("remove_props(scene,collection,objects);",i);assert src[i:j].count('bpy.ops.render.render')==1
src=src[:i]+"RUN(scene,out,objects,proof,bvh,triangle_owners,ancestor_value,(pos,forward,right,up),th,tv,digest,initial,scene_lights,rig)\n"+src[j:]
last="print(proof['terminal'],proof['elapsedSeconds'],proof['propEvidence']['targetVisibleObjects'],proof['propEvidence']['targetFirstHitPixels'],flush=True)";assert src.count(last)==1;src=src.replace(last,"print(proof['terminal'],flush=True)")
ast.parse(src);exec(compile(src,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','RUN':run})
