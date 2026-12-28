"""Root-only actual native material/socket and through-pane BVH probe. No render or mutation."""
import bpy,sys,ast,json,hashlib,math,struct
from pathlib import Path
from mathutils import Vector
from collections import Counter
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(P/'prereg.json')=='51ced31455f74927a1d2a4508e694c691a2a3a5cca4671f18a8d4b78445fa728'
R=json.loads((P/'prereg.json').read_text());OLD=Path('/tmp/mugi-diffuser-hybrid-H1-S64-actual/receipt.json');assert H(OLD)==R['H1B64ReceiptSHA'];old=json.loads(OLD.read_text())
ORIG=Path('/tmp/mugi-shelf-dressing-HD-prereg/studio.py');assert H(ORIG)=='497eb8719eb47461e8d37c836a5df043a22ace9c420f4af808cb596c42dc875c'
assert H(ORIG.parent/'props.py')=='0dcc28bef864f9ef48ac5a385a2d04408d4d891b80afe53a6fa4a4d1d5ad5bb8' and H(ORIG.parent/'path.py')=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
I=Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp/pbrMetallicRoughness.py');assert H(I)==R['sourceImporterSHA']
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def run(scene,out,imported,objects,proof,bvh,verts,triangles,owners,ancestor,axes,HF,VF,digest,initial,scene_lights,rig):
 assert digest()==initial==old['sourceFingerprint'] and scene_lights()==rig and len(triangles)==100902 and json.loads(json.dumps(proof['propEvidence']))==old['propEvidence']
 # Do not resolve ambiguous same-name materials. Bind each exact raw role to imported mesh and unique pointer.
 roleRows=[]
 for row in R['priorProbeHOLD']['rawSourceRoles']:
  found=[o for o in imported if o.type=='MESH'and o.name==row['object'] and ancestor(o,'selectableId')==row['owner']]
  assert len(found)==1 and len(found[0].material_slots)==1 and found[0].material_slots[0].material is not None
  ob=found[0];mm=ob.material_slots[0].material;assert mm.name.startswith(R['rawMaterial']['name']) and mm.use_nodes
  allUsers=[o for o in scene.objects if o.type=='MESH'and any(slot.material==mm for slot in o.material_slots)]
  assert allUsers==[ob]
  roleRows.append((row,ob,mm))
 assert len({mm.as_pointer()for _,_,mm in roleRows})==3
 _,pane,m=next(z for z in roleRows if z[0]['rawMaterial']==R['rawMaterialIndex'])
 n=m.node_tree.nodes['Principled BSDF'];vol=[v for v in m.node_tree.nodes if v.bl_idname=='ShaderNodeVolumeAbsorption']
 alpha=n.inputs['Alpha'];tw=n.inputs['Transmission Weight'];rough=n.inputs['Roughness'];ior=n.inputs['IOR'];base=n.inputs['Base Color'];metal=n.inputs['Metallic'];raw=R['rawMaterial'];rp=raw['pbrMetallicRoughness'];rv=raw['extensions']['KHR_materials_volume']
 socket={'alpha':float(alpha.default_value),'alphaLinked':bool(alpha.is_linked),'transmission':float(tw.default_value),'transmissionLinked':bool(tw.is_linked),'roughness':float(rough.default_value),'roughnessLinked':bool(rough.is_linked),'ior':float(ior.default_value),'iorLinked':bool(ior.is_linked),'baseColor':list(base.default_value),'baseColorLinked':bool(base.is_linked),'metallic':float(metal.default_value),'metallicLinked':bool(metal.is_linked),'volumeNodes':[{'name':v.name,'color':list(v.inputs[0].default_value),'density':float(v.inputs[1].default_value),'colorLinked':bool(v.inputs[0].is_linked),'densityLinked':bool(v.inputs[1].is_linked)}for v in vol],'links':sorted([l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in m.node_tree.links),'surfaceRenderMethod':getattr(m,'surface_render_method',None)}
 # Material import uses raw glTF factors unchanged aside from native float32 representation.
 g={'singleOwner':pane.name==R['actualOwnerName'] and ancestor(pane,'selectableId')==R['owner'] and pane in imported,'importedTwelveTriangles':len(pane.data.polygons)==12 and all(len(p.vertices)==3 for p in pane.data.polygons),'alphaCoverageExact':socket['alpha']==f32(rp['baseColorFactor'][3]) and not socket['alphaLinked'],'physicalTransmissionExact':socket['transmission']==f32(raw['extensions']['KHR_materials_transmission']['transmissionFactor']) and not socket['transmissionLinked'],'roughnessExact':socket['roughness']==f32(rp['roughnessFactor']) and not socket['roughnessLinked'],'metallicExact':socket['metallic']==0 and not socket['metallicLinked'],'iorPhysicalDefaultUnchanged':socket['ior']==1.5 and not socket['iorLinked'],'surfaceTintExact':socket['baseColor'][:3]==[f32(x)for x in rp['baseColorFactor'][:3]] and not socket['baseColorLinked'],'volumeExact':len(vol)==1 and socket['volumeNodes'][0]['color']==[f32(x)for x in rv['attenuationColor']]+[1.] and socket['volumeNodes'][0]['density']==f32(1/rv['attenuationDistance']) and not socket['volumeNodes'][0]['colorLinked'] and not socket['volumeNodes'][0]['densityLinked'],'volumeOutputLinked':len(vol)==1 and any(l.from_node==vol[0] and l.to_node.bl_idname=='ShaderNodeOutputMaterial' and l.to_socket.name=='Volume' for l in m.node_tree.links)}
 # Continuous native pane crossing over the entire historic source-pure ROI.
 pos,forward,right,up=axes;X,Y,Z,W=R['pureGlassROI'];counts=Counter();behind=Counter();thickness=[];cosines=[];entries=[];rows=[]
 for yy in range(Y,W):
  for xx in range(X,Z):
   d=(forward+right*((xx+.5)/640*2-1)*math.tan(math.radians(HF)/2)+up*(1-(yy+.5)/360*2)*math.tan(math.radians(VF)/2)).normalized()
   a=bvh.ray_cast(pos,d,100);counts['total']+=1
   if a[2] is None or owners[a[2]]!=pane:counts['firstNotPane']+=1;continue
   counts['firstPane']+=1
   b=bvh.ray_cast(a[0]+d*.0001,d,100)
   if b[2]is None or owners[b[2]]!=pane:counts['secondNotPane']+=1;continue
   counts['secondPane']+=1;d1=float(a[1].dot(d));d2=float(b[1].dot(d));nd=float(a[1].dot(b[1]));gap=abs(float((b[0]-a[0]).dot(a[1])));thickness.append(gap);cosines.append([d1,d2,nd]);entries.append(float(a[3]))
   if d1<0 and d2>0 and nd<-.99:counts['oppositeFrontBack']+=1
   if abs(gap-R['rawPositionDimensionsM'][2])<=.0001:counts['thicknessWithin0p1mm']+=1
   c0=bvh.ray_cast(b[0]+d*.0001,d,100)
   if c0[2]is None:counts['noThird']+=1;continue
   ob=owners[c0[2]]
   if ob==pane:counts['thirdPane']+=1;continue
   counts['thirdOther']+=1;tag=ancestor(ob,'selectableId');behind[(ob.name,str(tag))]+=1
   rows.append([xx,yy,ob.name,tag,float(c0[3])])
 total=R['pureGlassPixels'];g.update({'allFirstPane':counts['firstPane']==total,'allSecondPane':counts['secondPane']==total,'allOppositeFrontBack':counts['oppositeFrontBack']==total,'allThicknessWithin0p1mm':counts['thicknessWithin0p1mm']==total,'noThirdPane':counts['thirdPane']==0,'backgroundNativeRoleAtLeast95pct':counts['thirdOther']>=.95*total,'sourcePristineAfterProbe':digest()==initial and scene_lights()==rig})
 result={'terminal':'PASS_COVER1_V2_ACTUAL_SOCKET_CONTINUOUS_PANE_RAYS_ONLY'if all(g.values())else'HOLD_COVER1_V2_ACTUAL_SOCKET_OR_PANE_RAYS','sourceGLBSHA':R['sourceGLBSHA'],'sourceFingerprint':initial,'material':m.name,'owner':ancestor(pane,'selectableId'),'object':pane.name,'socket':socket,'gates':g,'materialOwnerPointerRoles':[dict(row,importedMaterial=mm.name)for row,ob,mm in roleRows],'sourcePureROI':R['pureGlassROI'],'rayCounts':dict(counts),'normalThicknessRangeM':[min(thickness),max(thickness)]if thickness else [],'entryDistanceRangeM':[min(entries),max(entries)]if entries else [],'normalDotRanges':[[min(x[k]for x in cosines),max(x[k]for x in cosines)]for k in range(3)]if cosines else [],'backgroundRoles':[{'object':k[0],'owner':k[1],'count':v}for k,v in sorted(behind.items(),key=lambda z:-z[1])],'backgroundRayRows':rows,'scope':'native geometry through-pane straight rays, not refracted optical path or actual transmitted pixel content; no source or material edits, no render, no physical installation certification'}
 (out/'probe.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='backgroundRayRows'},indent=2,ensure_ascii=False));assert all(g.values())
# Exact source prefix and same actual H1 prop placement, but no candidate attach or render.
s=ORIG.read_text();start=s.index("for arm in ['A0','B','A1']:")
b=s.index('  collection,objects,rows=build_props',start);e=s.index(' else:\n',b);block=s[b:e]
assert block.count("proof['propEvidence']")==1
block='\n'.join(x[2:]if x.startswith('  ')else x for x in block.splitlines())+'\n'
s=s[:start]+block+"RUN(scene,out,imported,objects,proof,bvh,verts,triangles,triangle_owners,ancestor_value,camera_axes(sample),H_FOV,V_FOV,digest,initial,scene_lights,rig)\nremove_props(scene,collection,objects);assert digest()==initial and scene_lights()==rig\n"
ast.parse(s);exec(compile(s,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','RUN':run})
