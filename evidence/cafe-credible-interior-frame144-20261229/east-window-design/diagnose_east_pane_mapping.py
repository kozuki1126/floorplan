#!/usr/bin/env python3
"""Diagnostic only: new east court actual pane ownership & numeric world bounds. No rendering."""
import argparse,hashlib,importlib.util,json,sys,struct
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from io_scene_gltf2.blender.imp.node import BlenderNode
from mathutils import Matrix
RAW='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30';PRIVATE='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755';OPENINGS='cde8e124a204d3e2b7bfd9066a9d42383f533d185449331edd65d8c41cdf9576';BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4';BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
def sha(b):return hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=Path(p).read_bytes();assert sha(b)==h,p;return b
def need(v,m):
 if not v:raise ValueError(m)
def box(o):
 q=np.array([tuple(o.matrix_world@v.co)for v in o.data.vertices]);q=q[:,[0,2,1]];q[:,2]*=-1;return q.min(0),q.max(0)
def main():
 ap=argparse.ArgumentParser()
 for k in ('raw','private','opening-receipt','geometry-helper','out'):ap.add_argument('--'+k,type=Path,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh diagnostic output')
 need(bpy.app.version_string=='4.3.2'and sha(Path(bpy.app.binary_path).read_bytes())==BINARY,'Blender binary')
 raw=exact(a.raw,RAW);exact(a.private,PRIVATE);op=json.loads(exact(a.opening_receipt,OPENINGS));exact(a.geometry_helper,BASE)
 n,t=struct.unpack_from('<II',raw,12);need(t==0x4e4f534a,'GLB');j=json.loads(raw[20:20+n]);nodes=j['nodes'];parents={c:i for i,n in enumerate(nodes)for c in n.get('children',[])};wm={}
 def world(i):
  if i not in wm:
   q=nodes[i];need(not any(k in q for k in ('translation','rotation','scale')),'matrix only')
   m=np.array(q.get('matrix',np.eye(4).flatten().tolist())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
  return wm[i]
 spec=importlib.util.spec_from_file_location('exact_base_geometry',a.geometry_helper);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
 bpy.ops.wm.read_factory_settings(use_empty=True);mapping={};old=BlenderNode.create_object
 def hook(gltf,vnode_id):
  obj=old(gltf,vnode_id)
  if isinstance(vnode_id,int):need(vnode_id not in mapping,'duplicate node');mapping[vnode_id]=obj
  return obj
 BlenderNode.create_object=staticmethod(hook)
 try:r=bpy.ops.import_scene.gltf(filepath=str(a.private))
 finally:BlenderNode.create_object=staticmethod(old)
 bpy.context.view_layer.update();need(r=={'FINISHED'}and len(mapping)==len(nodes),'mapping')
 C=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]])
 rows=[]
 for row in op['b']['east']:
  id=row['id'];want=row['pane'];index=want['node'];ob=mapping[index];need(ob.type=='MESH','source node mapped mesh')
  lo,hi=box(ob);ld=lo-np.array(want['min']);hd=hi-np.array(want['max']);md=np.array(ob.matrix_world)-C@world(index)@np.linalg.inv(C)
  candidate=[]
  for i,o in mapping.items():
   if o.type!='MESH' or base.object_role(o)['sourceId']!=id:continue
   l,h=box(o);candidate.append({'node':i,'object':o.name,'min':l.tolist(),'max':h.tolist(),'maxAbsDeltaM':float(max(np.max(abs(l-np.array(want['min']))),np.max(abs(h-np.array(want['max'])))))})
  mats=[]
  for slot in ob.material_slots:
   m=slot.material;pr=[p for p in m.node_tree.nodes if p.bl_idname=='ShaderNodeBsdfPrincipled']if m and m.use_nodes else []
   mats.append({'name':m.name if m else None,'principled':len(pr),'inputs':{k:{'value':float(pr[0].inputs[k].default_value),'linked':bool(pr[0].inputs[k].is_linked)}for k in ('Transmission Weight','Alpha','Roughness','IOR')if len(pr)==1 and k in pr[0].inputs}})
  rows.append({'id':id,'sourceNodeIndex':index,'mappedObject':ob.name,'mappedOwner':base.object_role(ob),'mappedRawWorldMin':want['min'],'mappedRawWorldMax':want['max'],'actualMin':lo.tolist(),'actualMax':hi.tolist(),'minDeltaM':ld.tolist(),'maxDeltaM':hd.tolist(),'maxAbsDeltaM':float(max(np.max(abs(ld)),np.max(abs(hd)))),'old1umGate':bool(max(np.max(abs(ld)),np.max(abs(hd)))<=1e-6),'exactRawMatrixWorldDeltaMaxM':float(np.max(abs(md))),'actualMappedCandidates':candidate,'materialReadback':mats,'actualPolygons':len(ob.data.polygons)})
 out={'terminal':'EAST_COURT_PANE_MAPPING_BOUNDS_DIAGNOSTIC_ONLY','scope':'actual exact source raw/private pane object mapping diagnostic, no geometry or admission changes','rows':rows,'originalV1HoldRetained':True,'sourceSha':RAW,'privateSha':PRIVATE,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
 with a.out.open('x')as f:json.dump(out,f,indent=2);f.write('\n')
 print(out['terminal'])
if __name__=='__main__':main()
