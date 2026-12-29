"""Exact FOS6 materialized scene contract; no rendering or scene writes."""
from pathlib import Path as P
import hashlib,json,ast,importlib.util,math
import bpy,numpy as np
D=P('/tmp/fos6-inner204-material-v1');B=P('/tmp/localmart-fos-outer-link-v1');E=P('/tmp/east34-entry-source-v1')
V1=D/'carton-material-actual.py';LOADER=B/'full-scene-e5c.py';PARSER=B/'render_industry_source_stills_hibiki.py';EC=E/'v5-scene-contract.py'
def sha_file(p):
 h=hashlib.sha256()
 with P(p).open('rb')as f:
  for x in iter(lambda:f.read(1024*1024),b''):h.update(x)
 return h.hexdigest()
def jd(p):return json.loads(P(p).read_bytes())
def canon(v):return json.loads(json.dumps(v,sort_keys=True,ensure_ascii=False,allow_nan=False))
def same(a,b):return canon(a)==canon(b)
def load_exact(p,h):
 assert sha_file(p)==h,(p,sha_file(p),h)
 sp=importlib.util.spec_from_file_location('fos6_exact_'+p.stem,p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
def contract_helpers(scene):
 assert sha_file(V1)=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0'and sha_file(LOADER)=='bcb78ef1d4efbde9ddb2baefb05a74d7cdac52f5226b0ce01a704d52da1521da'and sha_file(PARSER)=='7987daac13deb5caf08f4a6aff2ebd27ad510ebfd543e7c95ffa13ff32776ad8'
 ec=load_exact(EC,'b407027746e006fd69620de9c2ab671e0e7285e178c6013952ffdc8aa5dbdb9d')
 ns={'np':np,'hashlib':hashlib,'json':json,'H':lambda b:hashlib.sha256(b).hexdigest(),'s':scene,'cam':scene.camera,'cd':scene.camera.data,'bg':scene.world.node_tree.nodes.get('Background')}
 def bind(src,expected):
  f=[x for x in ast.walk(ast.parse(src))if isinstance(x,ast.FunctionDef)and x.name in expected];assert len(f)==len(expected)and {x.name for x in f}==expected
  exec(compile(ast.fix_missing_locations(ast.Module(body=f,type_ignores=[])),'exact existing FOS6 functions','exec'),ns)
 bind(PARSER.read_text(),{'pack','vec','owner_props','actual_owner'})
 bind(LOADER.read_text(),{'frozen_mesh_signature'})
 root=ast.parse(V1.read_text());tail=next(x.value.value for x in root.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets));bind(tail,{'geom','mat_sig','render_cfg','rig_state'})
 return ec,ns
def groups_scene(scene,srcNames,propNames):
 obs={o.name:o for o in scene.objects};assert len(obs)==len(scene.objects)
 src=[obs[n]for n in srcNames];props=[obs[n]for n in propNames];empty=[o for o in obs.values()if o.type=='EMPTY'];lights=[o for o in obs.values()if o.type=='LIGHT'];cam=[o for o in obs.values()if o.type=='CAMERA']
 groups={'sourceMesh':src,'oldInnerProps':props,'sourceEmpties':empty,'lights':lights,'camera':cam};flat=[o.name for a in groups.values()for o in a]
 assert set(flat)==set(obs)and len(flat)==len(set(flat)) and len(src)==1018 and len(props)==204 and len(lights)==15 and len(cam)==1 and scene.camera==cam[0]
 assert all(o.type=='MESH'and not o.hide_render for o in src+props)
 for o in src+props:o.data.calc_loop_triangles()
 assert sum(len(o.data.loop_triangles)for o in src)==99710 and sum(len(o.data.loop_triangles)for o in props)==4128
 return groups
def roster(groups,helpers):
 out=[]
 for group,obs in groups.items():
  for o in sorted(obs,key=lambda x:x.name):
   rid,props=helpers['actual_owner'](o);r={'group':group,'name':o.name,'type':o.type,'parent':o.parent.name if o.parent else None,'data':o.data.name if o.data else None,'matrix':list(map(list,o.matrix_world)),'hideRender':bool(o.hide_render),'hideViewport':bool(o.hide_viewport),'ancestorActualOwner':rid,'ancestorSourceProps':props}
   if o.type=='MESH':
    r.update(triangles=len(o.data.loop_triangles),vertices=len(o.data.vertices),materials=[m.name if m else None for m in o.data.materials])
   if group=='oldInnerProps':
    assert all(k in o for k in ('cgPropId','cgSourceOwner','cgScope'))and not any(k in o for k in ('selectableType','selectableId','assetPresetId','sku','price'))
    r['cgPropId']=str(o['cgPropId']);r['cgSourceOwner']=str(o['cgSourceOwner']);r['cgScope']=str(o['cgScope'])
   out.append(r)
 return out
def capture(scene,groups,targetIDs,rawOwnerMap,helpers,ec,static):
 src=groups['sourceMesh'];old=groups['oldInnerProps'];target=[o for o in old if o.name in targetIDs];other=[o for o in old if o.name not in targetIDs]
 assert len(target)==42 and len(other)==162 and set(rawOwnerMap)=={o.name for o in src}
 contract={'sourceGeometrySHA':helpers['geom'](src),'sourceMaterialSHA':helpers['mat_sig'](src),'sourceFrozenMeshSignature':helpers['frozen_mesh_signature'](src),'allPropGeometrySHA':helpers['geom'](old),'nonTargetMaterialSHA':helpers['mat_sig'](other),'targetMaterialSHA':helpers['mat_sig'](target),'rig':helpers['rig_state'](),'settings':helpers['render_cfg'](),'sourceOwnerMap':rawOwnerMap,'sourceAndPropPackedImageClosure':ec.image_closure(src+old),'roster':roster(groups,helpers),'cameraMatrix':list(map(list,scene.camera.matrix_world))}
 for k in ('sourceGeometrySHA','sourceMaterialSHA','sourceFrozenMeshSignature','allPropGeometrySHA','nonTargetMaterialSHA','rig','settings'):assert same(contract[k],static[k]),k
 return contract
def expected_baseline(B,slots,originalSHA):
 out=canon(B);out['targetMaterialSHA']=originalSHA
 by={x['mesh']:x for x in slots};changed=0
 for row in out['roster']:
  if row['group']=='oldInnerProps'and row['data']in by:
   m=by[row['data']];assert row['materials']==[m['variant']];row['materials']=[m['original']];changed+=1
 assert changed==42
 # Only carton-specific meshes use the variant, which is image-free, so packed-image closure does not change.
 return out
def exact_slots(groups,targetIDs,slotRows,active):
 old=groups['oldInnerProps'];target=[o for o in old if o.name in targetIDs];other=[o for o in old if o.name not in targetIDs]
 mesh={o.data.name:o.data for o in target};assert set(mesh)=={x['mesh']for x in slotRows}and len(mesh)==2 and not set(mesh)&{o.data.name for o in other}
 for q in slotRows:
  m=mesh[q['mesh']];assert len(m.materials)==1 and m.materials[0].name==q['variant'if active else'original']
  a=bpy.data.materials.get(q['original']);b=bpy.data.materials.get(q['variant']);assert a and b and not any(getattr(n,'image',None)for n in b.node_tree.nodes)
 return mesh
