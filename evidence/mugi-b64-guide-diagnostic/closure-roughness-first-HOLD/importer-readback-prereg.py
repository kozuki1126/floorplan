#!/usr/bin/env python3
"""Readback-only importer diagnosis of first closure pre-render HOLD. No render or source mutation."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/mugi-glass-closure-roughness-driver-v1.py');assert H(prev)=='82bae8d8986d6cfe0c45b0395874af11fd1032acc456964fff22191a8d45056a'
outer=prev.read_text();end="exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})";assert outer.count(end)==1
# Compose only original source strings, never execute original render until reduced to readback.
env={};exec(compile(outer.replace(end,'composed=s'),str(prev),'exec'),env);s=env['composed']
marker="mat=target.material_slots[0].material;assert mat.name=='透明ガラス' and mat.use_nodes and mat.node_tree is not None";assert s.count(marker)==1
prefix=s[:s.index(marker)]
readback=r"""mat=target.material_slots[0].material
# Original strict failure stays preserved: read all three conjuncts and other unattempted preflight facts only.
assert H(pathlib.Path('/tmp/mugi-glass-closure-roughness-proc-v1/child.log'))=='7e3157a7a1d3ced1a7b438f77d5991433f0c6186f942889fd9eb23162d52e49f'
assert H(pathlib.Path('/tmp/mugi-glass-closure-roughness-actual-v1/receipt.json'))=='a6698f4ddbaa94fa4f5e5cba917a5a4dd052f0932e1a2b25cf76ec59f8d3f5a3'
assert H(pathlib.Path('/tmp/mugi-glass-closure-roughness-actual-v1/source-ray-pixels.json'))==H(out/'source-ray-pixels.json')=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
assert digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
users=sorted([(o.name,i,ancestor_value(o,'selectableId'))for o in bpy.data.objects if o.type=='MESH'for i,sl in enumerate(o.material_slots)if sl.material==mat])
mesh_users=sorted([(me.name,i,me.users)for me in bpy.data.meshes for i,mm in enumerate(me.materials)if mm==mat])
nt=mat.node_tree
nodes=[];links=[];candidateSockets=[]
if nt is not None:
 for n in sorted(nt.nodes,key=lambda q:q.name):
  ins=[]
  for q in n.inputs:
   dct={'name':q.name,'linked':bool(q.is_linked)}
   if hasattr(q,'default_value'):dct['defaultValue']=stable(q.default_value)
   ins.append(dct)
   if n.bl_idname=='ShaderNodeBsdfPrincipled' and q.name=='Roughness':
    v=float(q.default_value)if hasattr(q,'default_value')else None
    candidateSockets.append({'node':n.name,'socket':q.name,'isLinked':bool(q.is_linked),'float32Hex':struct.pack('<f',v).hex()if v is not None else None,'value':v,'linkSources':[(l.from_node.name,l.from_socket.name)for l in nt.links if l.to_socket==q]})
  nodes.append({'name':n.name,'nodeType':n.bl_idname,'inputs':ins})
 links=sorted([(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in nt.links])
raw_named=[i for i,m in enumerate(gj['materials'])if m.get('name')=='透明ガラス'];assert raw_named==[180,182,200]
bindings=[]
for mi in raw_named:
 meshes=[i for i,m in enumerate(gj['meshes'])if any(p.get('material')==mi for p in m['primitives'])]
 for meshidx in meshes:
  for ni,n in enumerate(gj['nodes']):
   if n.get('mesh')!=meshidx:continue
   parents=[i for i,q in enumerate(gj['nodes'])if ni in q.get('children',[])]
   ob=bpy.data.objects.get('Mesh_'+str(meshidx))
   slots=[]if ob is None or ob.type!='MESH'else[{'index':si,'actualMaterialName':sl.material.name if sl.material else None,'sameActualMatAsTarget':sl.material==mat,'link':sl.link}for si,sl in enumerate(ob.material_slots)]
   bindings.append({'rawMaterial':mi,'rawMesh':meshidx,'rawNode':ni,'rawParentIndices':parents,'rawParentOwners':[gj['nodes'][x].get('extras',{}).get('selectableId')for x in parents],'actualObjectName':ob.name if ob else None,'actualOwner':ancestor_value(ob,'selectableId')if ob else None,'actualSlotCount':len(slots),'actualSlots':slots})
assert any(x['rawMaterial']==200 and x['rawMesh']==815 and x['rawNode']==837 and x['actualObjectName']=='Mesh_815' and x['actualOwner']==window_id and x['actualSlots']==[{'index':0,'actualMaterialName':mat.name,'sameActualMatAsTarget':True,'link':target.material_slots[0].link}]for x in bindings)
guards={'originalNameExact':mat.name=='透明ガラス','useNodes':bool(mat.use_nodes),'nodeTreePresent':nt is not None,'uniqueTargetObjectSlot':users==[('Mesh_815',0,window_id)],'uniqueTargetMeshMaterialSlot':mesh_users==[(target.data.name,0,1)],'uniquePrincipled':len([n for n in nt.nodes if n.bl_idname=='ShaderNodeBsdfPrincipled'])==1 if nt else False,'uniqueRoughnessSocket':len(candidateSockets)==1,'roughnessUnlinked':len(candidateSockets)==1 and not candidateSockets[0]['isLinked']and not candidateSockets[0]['linkSources'],'roughnessF32Source012':len(candidateSockets)==1 and candidateSockets[0]['float32Hex']==struct.pack('<f',.12).hex()}
r={'terminal':'MUGI_CLOSURE_IMPORTER_READBACK_ONLY_NO_RENDER','scope':'original V1 pre-render strict HOLD remains; diagnostic actual readback only, no changed graph/material or rendering, no V2 admission','originalHoldLogSHA':'7e3157a7a1d3ced1a7b438f77d5991433f0c6186f942889fd9eb23162d52e49f','sourceRawSHA':H(glb),'sourceDigestExact':digest()==initial,'supplementaryDigestExact':supplementary(imported)==supp_initial,'rigExact':scene_lights()==actual_rig,'originalPreflightConjuncts':guards,'rawSameNameMaterialBindings':bindings,'targetMatName':mat.name,'targetMatUseNodes':bool(mat.use_nodes),'targetMatNodeTree':nt.name if nt else None,'targetUsers':users,'targetMeshUsers':mesh_users,'materialUsersRNA':mat.users,'targetMatExtras':{str(k):str(mat[k])for k in mat.keys()},'actualTargetGraphNodes':nodes,'actualTargetGraphLinks':links,'roughnessSocketReadbacks':candidateSockets,'noRender':True,'noSourceMutations':True}
assert H(glb)==priorGuideRec['sourceGLBSHA'] and digest()==initial and supplementary(imported)==supp_initial and scene_lights()==actual_rig
(out/'importer-readback.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],flush=True)
"""
s=prefix+readback;ast.parse(s)
assert "bpy.ops.render.render(" not in s
exec(compile(s,str(env['old']),'exec'),{'__name__':'__main__','__file__':str(env['old'])})
