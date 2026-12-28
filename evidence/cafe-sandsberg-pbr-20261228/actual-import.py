"""Actual private CEIL1 powdercoat admission (nonrender), source A/B only."""
import bpy,sys,pathlib,json,hashlib,argparse,importlib.util,copy
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A='53f97f966f79e120da14a54c94ea6d3b676e07988eada0f6c7cc5a08ca3e72ab';B='1c6f4453230a36aa63fc7553c9797ccde67829e85b5104601316c91f0f802ed9';HELPER='d0b7cc997bc5fa00045cf34038ba05cf68e1cf76040c04f26408db64aee91def'
NAMES={'Black powder coated steel':(16,760),'Black powder-coated steel':(4,1504)}
def need(v,w):
 if not v:raise ValueError(w)
def exact(p,h):
 b=p.read_bytes();need(H(b)==h,'exact '+str(p));return b
def helper(p):
 exact(p,HELPER);s=importlib.util.spec_from_file_location('source_material_audit',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def snapshot(objects,h,arm):
 rows={};materials={};users={n:[]for n in NAMES};target={};tris=0
 for o in objects:
  row=dict(type=o.type,parent=o.parent.name if o.parent else None,matrix=[float(x)for r in o.matrix_world for x in r],hideRender=o.hide_render,props={k:h.cv(o[k])for k in sorted(o.keys())})
  if o.type=='MESH':
   geo=h.geo(o);tris+=geo['tris'];row['mesh']=geo;row['slots']=[s.material.name if s.material else None for s in o.material_slots]
   for s in o.material_slots:
    m=s.material
    if m is None:continue
    materials[m.name]=m
    if m.name in NAMES:
     need(len(o.material_slots)==1 and geo['tris']==NAMES[m.name][1],'target single material mesh count');users[m.name].append(dict(object=o.name,owner=h.owner(o),triangles=geo['tris']))
  need(o.name not in rows,'unique object name');rows[o.name]=row
 prefix='fixture-fictional-cafe-morning-light-seat';wants={'Black powder coated steel':{prefix+str(i)+'-c'+str(j)+k for i in range(4)for j in range(2)for k in ('n','s')},'Black powder-coated steel':{prefix+str(i)+'-t'for i in range(4)}}
 for k,n in NAMES.items():
  need(len(users[k])==n[0] and {x['owner']for x in users[k]}==wants[k],'exact target ownership')
  users[k]=sorted(users[k],key=lambda q:q['owner']);m=materials[k];bs=[x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'];need(len(bs)==1 and not bs[0].inputs['Metallic'].is_linked,'direct metallic only');v=float(bs[0].inputs['Metallic'].default_value);need(v==(.11999999731779099 if arm=='A'else 0.),'actual metallic factor')
  target[k]=h.material(m)
 other={k:h.material(m)for k,m in materials.items()if k not in NAMES}
 need(tris==191286,'restored actual triangle count')
 return dict(objects=len(objects),meshObjects=sum(o.type=='MESH'for o in objects),sourceTriangles=tris,objectGeometryTransformFingerprint=h.digest(rows),allOtherMaterialFingerprint=h.digest(other),allOtherMaterialCount=len(other),targetMaterials=target,sourceUsers=users),{k:materials[k]for k in NAMES}
def main():
 p=argparse.ArgumentParser()
 for k in ('a','b','helper','out'):p.add_argument('--'+k,type=P,required=True)
 args=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not args.out.exists(),'fresh receipt');r=dict(terminal='HOLD_POWDERCOAT_ACTUAL_IMPORT',scope='CG-only two opaque coating metallic scalars; no render, no source or product calibration claim.')
 try:
  need(bpy.app.version_string=='4.3.2','Blender version');exact(args.a,A);exact(args.b,B);h=helper(args.helper)
  for arm,path in [('A',args.a),('B',args.b)]:
   bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update();r[arm],_=snapshot(list(bpy.context.scene.objects),h,arm)
  aa=r['A'];bb=copy.deepcopy(r['B'])
  for k in NAMES:
   n=[x for x in bb['targetMaterials'][k]['nodes']if x['type']=='ShaderNodeBsdfPrincipled'];need(len(n)==1 and n[0]['sockets']['Metallic']==0,'B direct metallic');n[0]['sockets']['Metallic']=.11999999731779099
  need(aa==bb,'only two scalar input values changed; all geometry, normals, UV, object props, materials and graph links intact')
  r.update(terminal='PASS_ACTUAL_CEIL1_POWDERCOAT_TWO_METALLIC_SCALARS_ONLY_NOT_RENDERED',sourceA=A,sourceB=B,allOtherSourceAndGraphsExact=True,rendered=False)
 except Exception as e:r['issue']=str(e)
 args.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('issue'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
