"""Exact closeup A/B/A1 material-only harness. Must not run without root lane grant."""
import bpy,sys,ast,json,hashlib,pathlib,math,time,subprocess
from pathlib import Path
from mathutils.bvhtree import BVHTree
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent
assert H(P/'candidate.py')=='38a2cb98596d5a15dbb5c86e1453d3a9832a9b50a3ef4142098be16aecb01d86'
assert H(P/'audit.py')=='c3bfa5299f9643fc60c293e711adece987795aeff04913739f521aac59791af0' and H(P/'mask-prereg.json')=='650d6e9789f477484231d65f635ca3811ce2264455aae2bb813fbe6c5efb14c0'
sys.path.insert(0,str(P));import candidate as c
ORIG=Path('/tmp/mugi-shelf-dressing-close-prereg/studio-close.py')
HIST=Path('/tmp/mugi-shelf-dressing-close-actual-NEW')
assert H(ORIG)=='509d4277844f5731f30dbc42e10d1850c393cccc826b0c40add688a49af820c1' and H(HIST/'receipt.json')=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c' and H(HIST/'B.png')=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
old=json.loads((HIST/'receipt.json').read_text())
PYTHON='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python';assert H(PYTHON)=='ffa91f4fb142089dcfe1b2b874ce8641ef1a6f55c2505b8a81ca687ed7b8e796'
def masks(objects,bvh,axes,th,tv):
 # Independently regenerate all object triangles with original transforms.
 ids=sorted(x.name for x in objects);assert len(ids)==48
 vv=[];tt=[];owners=[];mats=[]
 for o in objects:
  me=o.data;me.calc_loop_triangles();base=len(vv);vv.extend(tuple(o.matrix_world@v.co)for v in me.vertices)
  for t in me.loop_triangles:
   tt.append(tuple(base+i for i in t.vertices));owners.append(ids.index(o.name)+1);mats.append(me.polygons[t.polygon_index].material_index)
 assert len(tt)==6208
 pb=BVHTree.FromPolygons(vv,tt,all_triangles=True);pos,forward,right,up=axes
 own=bytearray(640*360);mat=bytearray([255])*(640*360)
 for yy in range(360):
  for xx in range(640):
   h=(xx+.5)/640*2-1;v=1-(yy+.5)/360*2
   d=(forward+right*h*th+up*v*tv).normalized();a=bvh.ray_cast(pos,d,100);p=pb.ray_cast(pos,d,100);i=yy*640+xx
   if p[2]is not None and (a[2]is None or p[3]<a[3]):own[i]=owners[p[2]];mat[i]=mats[p[2]]
 counts={name:own.count(i+1)for i,name in enumerate(ids)if own.count(i+1)}
 assert counts==old['propEvidence']['allFirstPropHits']
 return ids,bytes(own),bytes(mat),counts
def config(scene):
 r=scene.render;v=scene.view_settings;z=scene.cycles
 return {'cameraMatrix':[list(x)for x in scene.camera.matrix_world],'lens':scene.camera.data.lens,'sensorWidth':scene.camera.data.sensor_width,'resolution':[r.resolution_x,r.resolution_y,r.resolution_percentage],'samples':z.samples,'seed':z.seed,'cpu':z.device,'threads':r.threads,'denoise':z.use_denoising,'adaptive':z.use_adaptive_sampling,'guiding':z.use_guiding,'minBounces':z.min_light_bounces,'maxBounces':z.max_bounces,'diffuse':z.diffuse_bounces,'glossy':z.glossy_bounces,'transmission':z.transmission_bounces,'AgX':[scene.display_settings.display_device,v.view_transform,v.look,v.exposure,v.gamma,v.use_curve_mapping],'PNG':[r.image_settings.file_format,r.image_settings.color_mode,r.image_settings.color_depth]}
def inspect_candidate(state):
 o,m,A,row=state;nt=m.node_tree;noise=nt.nodes['CRUST1 browning field'];ramp=nt.nodes['CRUST1 bounded linear reflectance'];tex=nt.nodes['CRUST1 local metres'];n=nt.nodes['Principled BSDF']
 assert noise.noise_dimensions=='3D' and abs(noise.inputs['Scale'].default_value-80)<1e-6 and abs(noise.inputs['Detail'].default_value-1)<1e-6 and abs(noise.inputs['Roughness'].default_value-.5)<1e-6 and noise.inputs['Distortion'].default_value==0
 expect=((.15,c.LOW),(.50,c.BASE),(.85,c.HIGH));got=[(x.position,list(x.color))for x in ramp.color_ramp.elements]
 assert ramp.color_ramp.interpolation=='LINEAR' and len(got)==3 and all(abs(p-q)<1e-6 and all(abs(x-y)<1e-6 for x,y in zip(a,b))for (p,a),(q,b)in zip(got,expect))
 links={(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in nt.links}
 assert {(tex.name,'Object',noise.name,'Vector'),(noise.name,'Fac',ramp.name,'Fac'),(ramp.name,'Color',n.name,'Base Color')}<=links
 return {**row,'ramp':got,'noiseDimensions':noise.noise_dimensions,'allLinks':sorted(links)}
def run(scene,out,objects,proof,bvh,axes,th,tv,digest,initial,scene_lights,rig):
 assert all(json.loads(json.dumps(proof[k]))==old[k]for k in proof if k!='terminal')
 base=c.snapshot(objects);c0=config(scene);assert c0['resolution']==[640,360,100] and c0['samples']==32 and c0['seed']==17 and c0['threads']==1 and c0['lens']==35 and c0['cpu']=='CPU' and not any(c0[k]for k in('denoise','adaptive','guiding')) and c0['minBounces']==0 and c0['maxBounces']==6 and c0['diffuse']==3 and c0['glossy']==3 and c0['transmission']==4 and c0['AgX'][1]=='AgX'
 ids,own,mat,counts=masks(objects,bvh,axes,th,tv)
 assert counts[c.TARGET]==722 and [counts[k]for k in c.CONTROLS]==[710,687,1039]
 proof.update({'terminal':'CRUST1_MASK_GATE_PENDING','config':c0,'propSnapshotSHA':c.digest(base),'historicalReceiptSHA':H(HIST/'receipt.json'),'historicalImageSHA':H(HIST/'B.png'),'candidateSHA':H(P/'candidate.py'),'preregSHA':H(P/'mask-prereg.json'),'propIds':ids,'maskCounts':counts,'arms':[]})
 def save():(out/'receipt.json').write_text(json.dumps(proof,indent=2)+'\n')
 def write_mask(arm,own,mat):
  for suffix,data in [('owners',own),('materials',mat)]:
   f=out/(arm+'-'+suffix+'.bin');assert not f.exists();f.write_bytes(data)
 write_mask('A0',own,mat);save()
 def audit(mode):subprocess.run([PYTHON,str(P/'audit.py'),mode,str(out)],check=True,env={**__import__('os').environ,'PYTHONDONTWRITEBYTECODE':'1'})
 audit('mask')
 proof['terminal']='CRUST1_ACTUAL_MASK_GATE_PASS_RENDER_PENDING';save()
 def render(arm):
  assert config(scene)==c0 and digest()==initial and scene_lights()==rig
  pp=out/(arm+'.png');assert not pp.exists();scene.render.filepath=str(pp);t=time.monotonic();bpy.ops.render.render(write_still=True)
  assert pp.is_file() and config(scene)==c0 and digest()==initial and scene_lights()==rig
  row={'arm':arm,'pngSHA':H(pp),'elapsedSeconds':round(time.monotonic()-t,3),'ownerMaskSHA':H(out/(arm+'-owners.bin')),'materialMaskSHA':H(out/(arm+'-materials.bin')),'snapshotSHA':c.digest(c.snapshot(objects))};proof['arms'].append(row);save()
 render('A0');audit('A0')
 state=c.attach(objects);proof['candidateEvidence']=inspect_candidate(state);save()
 ids1,o1,m1,count1=masks(objects,bvh,axes,th,tv);assert (ids1,o1,m1,count1)==(ids,own,mat,counts);write_mask('B',o1,m1)
 render('B')
 c.detach(objects,state);assert c.snapshot(objects)==base
 ids2,o2,m2,count2=masks(objects,bvh,axes,th,tv);assert (ids2,o2,m2,count2)==(ids,own,mat,counts);write_mask('A1',o2,m2)
 render('A1');proof['terminal']='CRUST1_ACTUAL_THREE_ARMS_COMPARE_PENDING';save()
src=ORIG.read_text();start=src.index("file=out/'B.png';scene.render.filepath=str(file);");end=src.index("remove_props(scene,collection,objects);",start)
assert src[start:end].count('bpy.ops.render.render')==1
src=src[:start]+"RUN(scene,out,objects,proof,bvh,(pos,forward,right,up),th,tv,digest,initial,scene_lights,rig)\n"+src[end:]
last="print(proof['terminal'],proof['elapsedSeconds'],proof['propEvidence']['targetVisibleObjects'],proof['propEvidence']['targetFirstHitPixels'],flush=True)"
assert src.count(last)==1;src=src.replace(last,"print(proof['terminal'],flush=True)")
ast.parse(src);exec(compile(src,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','RUN':run})
