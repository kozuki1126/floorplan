"""Root-only FOS6 historical stocked-scene material experiment. No outer additions or render unless arm specified."""
import os,hashlib
from pathlib import Path
S0=Path('/tmp/localmart-fos-outer-link-v1/full-scene-e5c.py');b=S0.read_bytes();assert hashlib.sha256(b).hexdigest()=='bcb78ef1d4efbde9ddb2baefb05a74d7cdac52f5226b0ce01a704d52da1521da'
arm0=os.environ.get('FOS6_CARTON_MATERIAL_ARM');assert arm0 in ('static','A0','B','A1')
m0=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));assert m0>=4500000
src0=b.decode();cut='# Add only same validated 34 outer props, same exact isolated geometry/shaders.';assert src0.count(cut)==1
prefix=src0.split(cut)[0]
# Existing exact historical source loader; no outer objects created.
light0='# Exact original three exterior illustrative light parameters and twelve proxy lights.';light1="cd=bpy.data.cameras.new('E5C')"
assert src0.count(light0)==src0.count(light1)==1;lights=src0.split(light0)[1].split(light1)[0]
tail=r'''
import gc,os
from mathutils import Quaternion
Q=Path('/tmp/fos6-inner204-material-v1');arm=os.environ['FOS6_CARTON_MATERIAL_ARM'];assert O==Q/('actual-'+arm)
roiPath=Q/'fixed-roi-source.json';assert sha(roiPath)=='320e560b45addc85ce5e64c722ada05c60a166340486f70aa5442ba6df885958'
roi=json.loads(roiPath.read_bytes());assert roi['terminal']=='PASS_HISTORICAL_ACTUAL_FIXED_SAMPLE_ROI_ONLY' and roi['sourceRawSHA']==sha(G) and roi['sourceMeshSignature']==source_sig and roi['priorMerchSignature']==old_sig
assert sha(Q/'historical-stock-B.png')==roi['priorImageSHA'] and sha(Q/'historical-stock-B-receipt.json')==roi['priorActualReceiptSHA']==sha(R)
res={'terminal':'HOLD_FOS6_CARTON_MATERIAL_'+arm,'scope':'Existing private FOS6 inner204 CG-only source; exactly42 existing cartons recolored procedurally, no product label/stock/price/physical/native/whole quality admission','arm':arm,'frames':[],'nativeMutation':False,'registeredInventoryMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportAdmission':False,'wholeQualityAdmission':False}
def saveR():(O/'receipt.json').write_text(json.dumps(res,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
saveR()
try:
 ts=bt(src,owners);tb=bt(src+old,{**owners,**{o:o.name for o in old}});assert ts[3]==99710 and tb[3]==103838 and len(old)==204
 oldmeta={v['id']:v for v in pm['props']if v['faceContext']=='aisle-inner'};target=set(roi['selectedCartonIDs']);assert len(target)==42 and all(oldmeta[v]['template']['archetype']=='carton'for v in target)
 assert {o.name for o in old}==set(oldmeta) and all(not any(k in o for k in ('selectableType','selectableId','assetPresetId','sku','price'))for o in old)
 # Original 2040 hypothetical support rays from all408 exact static placements; keep outer omitted.
 supports=[]
 for v in pm['props']:
  t=v['template'];owner=v['fixtureOwnerId'];kind=t['archetype'];x,y,z=t['centerLocalMm'];ww,dd,hh=pm['geometryTypes'][kind]['sizeMm']
  fp5=[(0,0),(ww*.4,0),(-ww*.4,0),(0,dd*.4),(0,-dd*.4)]if kind=='bottle'else[(0,0),(-ww*.4,-dd*.4),(ww*.4,-dd*.4),(-ww*.4,dd*.4),(ww*.4,dd*.4)]
  for dx,dy in fp5:
   p=coord(owner,[x+dx,y+dy,z]);h=hit(ts,p+Vector((0,0,.001)),Vector((0,0,-1)),.003)
   assert h and h[0]==owner and h[1].split('.')[0]=='deck'and (h[2]-p).length<=2e-5 and abs(h[3]-.001)<=2e-5
   supports.append([v['id'],owner,vec(p),h[1],float(h[3])])
 assert len(supports)==2040
 # Geometry and first-hit ownership must be unchanged from historical actual 4px grid.
 e=Vector(roi['camera']['eyeWorldM']);f=(Vector(roi['camera']['aimWorldM'])-e).normalized();rt=f.cross(Vector((0,0,1))).normalized();up=rt.cross(f).normalized()
 def ray(x,y):return (f+rt*((x+.5)*2/640-1)*.75+up*(1-(y+.5)*2/360)*.75*9/16).normalized()
 hist=prior['grid4'];assert len(hist)==14400
 actual=[];fail=[]
 for x,y,oldid,olddist,newid,newdist in hist:
  a0=hit(ts,e,ray(x,y));a1=hit(tb,e,ray(x,y))
  for side,h,id,distance in [('native',a0,oldid,olddist),('stocked',a1,newid,newdist)]:
   if not ((h is None and id is None)or(h and h[0]==id and abs(h[3]-distance)<=2e-5)):fail.append([x,y,side,id,h[0]if h else None,distance,h[3]if h else None])
  actual.append([x,y,a0[0]if a0 else None,round(a0[3],6)if a0 else None,a1[0]if a1 else None,round(a1[3],6)if a1 else None])
 res['historicalGridMismatchRows']=fail;saveR();assert not fail
 # Same target support and visibility geometry — only material nodes/slots may differ.
 by={(x,y):newid for x,y,_,_,newid,_ in actual}
 assert all(by[tuple(q['xy'])]==q['id']for q in roi['fixedTargetRows']) and all(by[tuple(q['xy'])]==q['firstOwner']for q in roi['fixedNonTargetControls'])
 assert len(roi['fixedTargetRows'])==785 and len(roi['fixedNonTargetControls'])==12565
 def geom(oos):
  hh=hashlib.sha256()
  for o in sorted(oos,key=lambda p:p.name):
   m=o.data;v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);l=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',l);pp=np.empty(len(m.polygons),np.int32);m.polygons.foreach_get('material_index',pp)
   hh.update(pack({'name':o.name,'parent':o.parent.name if o.parent else None,'matrix':[vec(t)for t in o.matrix_world],'hideRender':o.hide_render,'triangles':len(m.loop_triangles)}));hh.update(v.tobytes());hh.update(l.tobytes());hh.update(pp.tobytes())
  return hh.hexdigest()
 def mat_sig(oos):
  rows=[]
  mats={m for o in oos for m in o.data.materials if m}
  for m in sorted(mats,key=lambda x:x.name):
   n=[]
   if m.node_tree:
    for nd in sorted(m.node_tree.nodes,key=lambda x:x.name):
     inp=[]
     for x in nd.inputs:
      if hasattr(x,'default_value'):
       v=x.default_value;inp.append([x.name,str(tuple(v)if hasattr(v,'__len__')and not isinstance(v,str)else v)])
     n.append([nd.name,nd.bl_idname,inp,str(getattr(nd,'operation','')),str(getattr(nd,'blend_type','')),getattr(getattr(nd,'image',None),'name',None)])
    link=sorted([l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links)
   else:link=[]
   rows.append([m.name,n,link])
  return H(pack({'nodeRows':rows,'slots':[[o.name,[m.name if m else None for m in o.data.materials]]for o in sorted(oos,key=lambda p:p.name)]}))
 source_geo=geom(src);prop_geo=geom(old);source_mat=mat_sig(src);untarget=[o for o in old if o.name not in target];targetobs=[o for o in old if o.name in target];untouched_mat=mat_sig(untarget);target_before=mat_sig(targetobs)
 assert all(len(o.data.materials)==1 for o in targetobs)and len({o.data for o in targetobs})==2 and not {o.data for o in targetobs}&{o.data for o in untarget}
 variant={}
 for mc in ('slate','ochre'):
  m=bpy.data.materials.new('CG_ONLY_CARTON_PAPER_TONE_'+mc);m.use_nodes=True;col=tuple(pm['paletteLinearCGEstimates'][mc]);m.diffuse_color=(*col,1.);nt=m.node_tree;bs=nt.nodes.get('Principled BSDF');bs.inputs['Metallic'].default_value=0.;bs.inputs['Roughness'].default_value=.65;bs.inputs['Base Color'].default_value=(*col,1)
  tex=nt.nodes.new('ShaderNodeTexCoord');tex.name='Normalized carton coordinates';sep=nt.nodes.new('ShaderNodeSeparateXYZ');sep.name='Carton height';nt.links.new(tex.outputs['Generated'],sep.inputs[0])
  lo=nt.nodes.new('ShaderNodeMath');lo.name='Lower paper band';lo.operation='LESS_THAN';lo.inputs[1].default_value=.28;nt.links.new(sep.outputs['Z'],lo.inputs[0])
  hi=nt.nodes.new('ShaderNodeMath');hi.name='Upper paper band';hi.operation='GREATER_THAN';hi.inputs[1].default_value=.72;nt.links.new(sep.outputs['Z'],hi.inputs[0])
  lowfactor,highfactor=(.6,1.4)if mc=='slate'else(1.4,.6)
  ml=nt.nodes.new('ShaderNodeMixRGB');ml.name='Lower unbranded tint';ml.blend_type='MIX';ml.inputs[1].default_value=(*col,1.);ml.inputs[2].default_value=tuple(v*lowfactor for v in col)+(1.,);nt.links.new(lo.outputs[0],ml.inputs[0])
  mh=nt.nodes.new('ShaderNodeMixRGB');mh.name='Upper unbranded tint';mh.blend_type='MIX';mh.inputs[2].default_value=tuple(v*highfactor for v in col)+(1.,);nt.links.new(hi.outputs[0],mh.inputs[0]);nt.links.new(ml.outputs[0],mh.inputs[1]);nt.links.new(mh.outputs[0],bs.inputs['Base Color'])
  assert all(0<=v*highfactor<=1 and 0<=v*lowfactor<=1 for v in col)and not any(getattr(n,'image',None)for n in nt.nodes)
  variant[mc]=m
 # Freeze exact source material slots and non-target properties; B or static only assigns two shared target-specific meshes.
 on=arm in ('B','static')
 if on:
  for mc,m in variant.items():old_cache[('carton',mc)].materials[0]=m
 bpy.context.view_layer.update()
 target_after=mat_sig(targetobs);assert (target_after!=target_before)==on
 assert geom(src)==source_geo and geom(old)==prop_geo and mat_sig(src)==source_mat and mat_sig(untarget)==untouched_mat and frozen_mesh_signature(src)==source_sig
 if not on:assert frozen_mesh_signature(old)==old_sig
 assert len([o for o in s.objects if o.type=='MESH'])==1018+204 and len([o for o in s.objects if o.type=='LIGHT'])==15
 for o in targetobs:
  mc=oldmeta[o.name]['template']['material'];assert o.data.materials[0]==(variant[mc]if on else oldmat[mc])
 # Exact base camera pose and original source profile (fixed32, seed17, CPU1, no denoise, no image textures).
 cd=bpy.data.cameras.new('FOS6 central-six fixed material reference');cam=bpy.data.objects.new(cd.name,cd);s.collection.objects.link(cam);s.camera=cam;cam.location=e;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=Quaternion(roi['camera']['quaternionWXYZ']);cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.sensor_width=36;cd.sensor_height=20.25;cd.clip_start=.05;cd.lens=24
 s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False;s.cycles.max_bounces=6;s.cycles.diffuse_bounces=3;s.cycles.glossy_bounces=3;s.cycles.transmission_bounces=4;s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.render.pixel_aspect_x=1;s.render.pixel_aspect_y=1;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False;s.render.use_compositing=False;s.render.use_sequencer=False;s.render.use_motion_blur=False;s.render.use_persistent_data=False;s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
 bpy.context.view_layer.update();assert (cam.matrix_world.to_quaternion()@Vector((0,0,-1))-f).length<=2e-6
 def render_cfg():
  return [s.render.engine,s.cycles.device,s.cycles.samples,s.cycles.seed,s.cycles.use_adaptive_sampling,s.cycles.use_denoising,s.cycles.max_bounces,s.cycles.diffuse_bounces,s.cycles.glossy_bounces,s.cycles.transmission_bounces,s.render.threads_mode,s.render.threads,s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage,s.render.pixel_aspect_x,s.render.pixel_aspect_y,s.render.image_settings.file_format,s.render.image_settings.color_mode,s.render.image_settings.color_depth,s.render.film_transparent,s.render.use_compositing,s.render.use_sequencer,s.render.use_motion_blur,s.render.use_persistent_data,s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma]
 def rig_state():
  return {'world':[vec(bg.inputs[0].default_value),float(bg.inputs[1].default_value)],'lights':[[o.name,[vec(t)for t in o.matrix_world],o.data.shape,float(o.data.energy),float(o.data.size),float(o.data.size_y),vec(o.data.color)]for o in sorted([o for o in s.objects if o.type=='LIGHT'],key=lambda x:x.name)],'camera':[vec(cam.location),vec(cam.rotation_quaternion),cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start]}
 cfg=render_cfg();rig=rig_state();assert len(rig['lights'])==15
 def guard():
  bpy.context.view_layer.update()
  assert render_cfg()==cfg and rig_state()==rig and s.camera==cam and geom(src)==source_geo and geom(old)==prop_geo and frozen_mesh_signature(src)==source_sig and mat_sig(src)==source_mat and mat_sig(untarget)==untouched_mat and mat_sig(targetobs)==target_after and all(o.data.materials[0]==(variant[oldmeta[o.name]['template']['material']]if on else oldmat[oldmeta[o.name]['template']['material']])for o in targetobs)
  assert len([o for o in s.objects if o.type=='MESH'])==1222 and len([o for o in s.objects if o.type=='LIGHT'])==15 and sha(G)==roi['sourceRawSHA']
 report_static={'sourceGeometrySHA':source_geo,'sourceMaterialSHA':source_mat,'sourceFrozenMeshSignature':source_sig,'allPropGeometrySHA':prop_geo,'priorPropSignature':old_sig,'nonTargetMaterialSHA':untouched_mat,'targetOriginalMaterialSHA':target_before,'rig':rig,'settings':cfg,'sourceRawSHA':sha(G),'sourceNativeSHA':prior['sourceNativeSha'],'staticPlanSHA':prior['staticPlanSha'],'fixedROISHA':sha(roiPath),'sourceTriangles':99710,'propTriangles':4128,'innerProps':204,'targetCount':42,'nonTargetCount':162,'allFixtureOwners':6,'supportWitnessesSHA':H(pack(supports)),'supportWitnesses':len(supports),'grid4SHA':H(pack(actual)),'grid4Rows':len(actual),'grid4HistoricalMismatches':0,'allPropsNoPositiveGeometryChanges':True,'fixedROIGroupCounts':roi['fixedGroupCounts'],'additionalMaterials':2,'additionalTextureImages':0}
 res.update(static=report_static,targetMaterialSHA=target_after,variantActive=on);saveR();guard()
 if arm=='static':res['terminal']='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'
 else:
  priorStatic=json.loads((Q/'actual-static/receipt.json').read_bytes());assert priorStatic['terminal']=='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'and priorStatic['static']==report_static and (priorStatic['targetMaterialSHA']==target_after if on else target_after==target_before)
  # Release verification-only BVH and scratch arrays before original resource guard.
  del ts,tb,actual,supports,hist,fail,by,raw,labels,pts,nodes,actnodes,mapping;gc.collect();guard()
  mem=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));assert mem>=4500000,('RESOURCE_HOLD',mem)
  p=O/(arm+'.png');assert not p.exists();s.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();res['frames']=[{'arm':arm,'sha256':sha(p),'bytes':p.stat().st_size,'seconds':time.monotonic()-t,'preRenderMemAvailableKiB':mem}]
  res['terminal']='CAPTURED_FOS6_CARTON_MATERIAL_ARM_PENDING_INDEPENDENT'
except Exception as ex:
 import traceback
 res.update(error=repr(ex),traceback=traceback.format_exc(),terminal='HOLD_FOS6_CARTON_MATERIAL_'+arm)
saveR();print(res['terminal'],flush=True);sys.exit(0 if res['terminal'].startswith(('PASS','CAPTURED'))else 2)
'''
s=prefix+lights+tail;compile(s,str(S0),'exec')
exec(compile(s,str(S0),'exec'),{'__file__':str(S0),'__name__':'__main__'})
