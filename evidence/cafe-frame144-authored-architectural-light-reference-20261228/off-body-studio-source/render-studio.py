#!/usr/bin/env python3
"""FYY56024K body OFF studio only; exact raw source admission, two fixed orthographic views."""
import bpy,sys,argparse,json,hashlib,math,time
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
NEAR='a7d60973a55b79cf54db07d99198f7ce72eb7196915112f8d6e8a135718f2e30'
RAW='4a06c40d8e0cfeeb8a302b2776325207933ee550ad1fce3b4a182c0ed39c15e4'
CAM='1cfc2666c501cc579e2ef4431f2266a0f8ee399604d79391471b2eddc89fc77b'
CAM_SOURCE='005486483d9175c988f79edd4f4a2e0cfa82c71380d821b7e089f7686e1b4d22'
def sha(x):return hashlib.sha256(x).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=p.read_bytes();need(sha(b)==h,'source SHA:'+p.name);return b
def rec(p,r):p.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
def V(q):return Vector(q)
def area(scene,name,loc,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(V(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def main():
 p=argparse.ArgumentParser();p.add_argument('--near',type=Path,required=True);p.add_argument('--raw-receipt',type=Path,required=True);p.add_argument('--camera',type=Path,required=True);p.add_argument('--camera-source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);exact(a.near,NEAR);raw=json.loads(exact(a.raw_receipt,RAW));cp=json.loads(exact(a.camera,CAM));exact(a.camera_source,CAM_SOURCE);need(raw['terminal']=='FYY56024K_OFF_BODY_RAW_REFERENCE_PASS_ONLY' and cp['terminal']=='FYY56024K_OFF_STUDIO_RAW_CAMERA_SOURCE_PASS_ONLY' and len(cp['poses'])==2 and cp['sourceTriangleCount']==1748,'exact raw source/camera input')
 need(not a.out.exists() and not a.out.is_symlink(),'fresh output');a.out.mkdir(parents=True);rp=a.out/'receipt.json';o={'terminal':'HOLD','scope':'two fixed studio views, source-limited exact-envelope approximate body, static OFF; visual/physical installation/photometry/registration HOLD','nearSha256':NEAR,'rawReceiptSha256':RAW,'cameraReceiptSha256':CAM,'driverSha256':sha(Path(__file__).read_bytes()),'frames':[],'registration':False,'qualityAdmission':False,'appearanceAdmission':False,'installationVerified':False};rec(rp,o)
 try:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(a.near));scene=bpy.context.scene;mesh=[x for x in scene.objects if x.type=='MESH'];need(len(mesh)==5 and all(x.type in ('MESH','EMPTY')for x in scene.objects),'only source body meshes')
  exp=next(q for q in raw['rows']if q['lod']=='near')['roles'];roles={};v=[];tri=[];names=[];matrows=[]
  for ob in mesh:
   r=ob.get('physicalRoleReference');need(r in exp and r not in roles,'actual role exact');ob.data.calc_loop_triangles();n=len(ob.data.loop_triangles);need(n==exp[r]and len(ob.material_slots)==1 and ob.material_slots[0].material,'actual role triangles/material')
   m=ob.material_slots[0].material;nodes=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'];need(len(nodes)==1 and not any(x.type=='EMISSION'for x in m.node_tree.nodes),'OFF source material graph');q=nodes[0];need(float(q.inputs['Emission Strength'].default_value)==0 or all(x==0 for x in q.inputs['Emission Color'].default_value[:3]),'zero emission actual material')
   need(not q.inputs['Emission Color'].is_linked and not q.inputs['Emission Strength'].is_linked,'no hidden emissive inputs')
   roles[r]=n;matrows.append({'role':r,'name':m.name,'emissionStrength':float(q.inputs['Emission Strength'].default_value),'emissionColor':list(q.inputs['Emission Color'].default_value),'alpha':float(q.inputs['Alpha'].default_value)})
   off=len(v);v.extend(tuple(ob.matrix_world@x.co)for x in ob.data.vertices);tri.extend(tuple(off+j for j in q.vertices)for q in ob.data.loop_triangles);names.extend([r]*n)
  need(roles==exp and len(tri)==1748,'actual 1748 source triangle role parity');lo=[min(x[k]for x in v)for k in range(3)];hi=[max(x[k]for x in v)for k in range(3)];need(all(abs(x-y)<=.000002 for x,y in zip(lo,[-.578,-.134,0]))and all(abs(x-y)<=.000002 for x,y in zip(hi,[.578,.134,.061])),'actual exact body dimensions')
  tree=BVHTree.FromPolygons(v,tri,all_triangles=True)
  def first(o,d):
   q,n,i,t=tree.ray_cast(o,d,100);return None if q is None else {'role':names[i],'pointM':list(q),'distanceM':float(t)}
  # Independent actual Blender import recasts complete lower blade and gap + upper/end geometry.
  raw_near=next(q for q in raw['rows']if q['lod']=='near');rawr=[]
  for row in raw_near['actualRoleRays']:
   if 'bladeIndex'in row:o0=V([31.6*row['bladeIndex']/1000,0,-.005]);d=V([0,0,1])
   elif 'gapIndex'in row:o0=V([31.6*(row['gapIndex']+.5)/1000,0,-.005]);d=V([0,0,1])
   elif 'upperRefX'in row:o0=V([row['upperRefX'],0,.066]);d=V([0,0,-1])
   else:o0=V([row['endRefX'],0,.035]);d=V([1 if row['endRefX']<0 else -1,0,0])
   h=first(o0,d);need(h and h['role']==row['role']and abs(h['distanceM']-row['distance'])<=.00002,'actual imported full raw role rays exact');rawr.append(h)
  need(len(rawr)==73,'73 exact role rays')
  # Fixed neutral external studio illumination, not device emission or photometry.
  scene.world=bpy.data.worlds.new('STUDIO neutral gray');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.45
  rig=[area(scene,'STUDIO_KEY',(-.25,-.85,.85),80,1.4,(0,0,.03)),area(scene,'STUDIO_FILL',(.15,.6,-.6),45,1.2,(0,0,.03)),area(scene,'STUDIO_RIM',(.8,.55,.4),55,.8,(0,0,.03))]
  cd=bpy.data.cameras.new('STUDIO fixed');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam;cd.type='ORTHO';cd.sensor_fit='HORIZONTAL';cd.ortho_scale=1.65
  scene.render.engine='CYCLES';sc=scene.cycles;sc.device='CPU';sc.samples=64;sc.seed=17;sc.use_denoising=False;sc.use_adaptive_sampling=False;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=800;scene.render.resolution_y=480;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_motion_blur=False;scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
  o.update({'actualTriangleRoles':roles,'actualBoundsM':[lo,hi],'actualMaterials':matrows,'actualRaw73RoleRays':rawr,'settings':{'resolution':[800,480],'samples':64,'seed':17,'threads':1,'denoise':False,'adaptive':False,'view':'AgX','look':'None','exposure':0,'gamma':1,'worldColor':[.18,.18,.18],'worldStrength':.45,'externalStudioRig':[{'name':x.name,'loc':list(x.location),'energy':x.data.energy,'size':x.data.size}for x in rig]},'actualCameraProof':[]});rec(rp,o)
  for q in cp['poses']:
   cam.location=q['eyeM'];cam.rotation_euler=(V(q['targetM'])-cam.location).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update();m=cam.matrix_world.to_quaternion();f=m@V([0,0,-1]);right=m@V([1,0,0]);up=m@V([0,1,0])
   need(all((V(q[k])-vv).length<=.000002 for k,vv in [('forward',f),('right',right),('up',up)]),'actual ortho camera basis exact')
   xy=[world_to_camera_view(scene,cam,V(x))for x in v];bound=[min(p.x for p in xy),min(p.y for p in xy),max(p.x for p in xy),max(p.y for p in xy)];need(all(abs(x-y)<=.00002 for x,y in zip(bound,q['boundsNormalized']))and min(bound[:2])>=.06 and max(bound[2:])<=.94,'actual projection bound exact')
   def pixel(x,y):return first(cam.location+right*((x+.5)/800-.5)*1.65+up*(.5-(y+.5)/480)*1.65*480/800,f)
   sample={}
   for role,rows in q['roleSamples'].items():
    sample[role]=[]
    for x in rows:
     h=pixel(*x['xy']);need(h and h['role']==role and abs(h['distanceM']-x['distanceM'])<=.00002 and all(abs(a-b)<=.00002 for a,b in zip(h['pointM'],x['pointM'])),'actual fixed camera source role ray exact '+role);sample[role].append({'xy':x['xy'],**h})
   for x in q['backgroundSamples']:need(pixel(*x['xy'])is None,'actual source background ray empty')
   o['actualCameraProof'].append({'id':q['id'],'bounds':bound,'samples':sample,'backgroundSamples':q['backgroundSamples']});rec(rp,o)
  # Both cameras proven before any capture. Geometry no changes; two stills only.
  for q in cp['poses']:
   cam.location=q['eyeM'];cam.rotation_euler=(V(q['targetM'])-cam.location).to_track_quat('-Z','Y').to_euler();bpy.context.view_layer.update();need(len([x for x in scene.objects if x.type=='MESH'])==5 and len([x for x in scene.objects if x.type=='LIGHT'])==3,'source/studio roster exact')
   path=a.out/(q['id']+'.png');scene.render.filepath=str(path);start=time.monotonic();bpy.ops.render.render(write_still=True);b=path.read_bytes();need(len(b)>100 and b[:8]==b'\x89PNG\r\n\x1a\n','actual PNG');o['frames'].append({'id':q['id'],'file':path.name,'sha256':sha(b),'bytes':len(b),'durationSeconds':time.monotonic()-start});rec(rp,o)
  exact(a.near,NEAR);exact(a.raw_receipt,RAW);exact(a.camera,CAM);o['terminal']='FYY56024K_OFF_STUDIO_CAPTURE_PASS_REVIEW_PENDING'
 except Exception as e:o['terminal']='HOLD_FYY56024K_OFF_STUDIO';o['issue']=str(e)
 rec(rp,o);print(o['terminal']);return 0 if o['terminal']=='FYY56024K_OFF_STUDIO_CAPTURE_PASS_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
