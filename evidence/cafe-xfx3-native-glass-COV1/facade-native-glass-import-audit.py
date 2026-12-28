"""Nonrender exact frozen café alpha-coverage A/B importer audit. No actual Blender until grant."""
import bpy,sys,pathlib,json,hashlib,struct,argparse,copy,importlib.util
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
B='078192ef67382c9b57ba7abb6af1f513f7c26d89a5be19bb6d539fa2a1a8f56b'
OWN={'opening-fictional-cafe-morning-light-left','opening-fictional-cafe-morning-light-right'}
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact source '+str(p));return b
def cv(v):
 if isinstance(v,(str,int,float,bool))or v is None:return v
 if hasattr(v,'keys'):return {str(k):cv(v[k])for k in sorted(v.keys())}
 if hasattr(v,'__iter__'):return [cv(q)for q in v]
 return str(v)
def digest(v):return H(json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode())
def image_snapshot(im):
 if im is None:return None
 return dict(name=im.name,size=list(im.size),colorspace=im.colorspace_settings.name,alphaMode=im.alpha_mode,packed=[H(q.packed_file.data)for q in im.packed_files])
def material(m):
 ns=[]
 if m.node_tree:
  for n in sorted(m.node_tree.nodes,key=lambda q:q.name):
   sockets={s.identifier:cv(s.default_value)for s in n.inputs if hasattr(s,'default_value')}
   attrs={k:cv(getattr(n,k))for k in ['operation','blend_type','extension','interpolation','projection','projection_blend','uv_map','attribute_name','space','vector_type']if hasattr(n,k)}
   ns.append(dict(name=n.name,type=n.bl_idname,sockets=sockets,attrs=attrs,image=image_snapshot(getattr(n,'image',None))))
 return dict(name=m.name,diffuse=vec(m.diffuse_color),surface=m.surface_render_method,useNodes=m.use_nodes,backface=m.use_backface_culling,nodes=ns,links=sorted([[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in m.node_tree.links])if m.node_tree else [],props={k:cv(m[k])for k in sorted(m.keys())})
def vec(v):return list(map(float,v))
def geo(o):
 d=o.data;h=hashlib.sha256();d.calc_loop_triangles()
 for v in d.vertices:h.update(struct.pack('<3d',*v.co))
 for e in d.edges:h.update(struct.pack('<2I',*e.vertices))
 for p in d.polygons:h.update(struct.pack('<III',p.material_index,len(p.vertices),int(p.use_smooth)));h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices))
 for x in d.corner_normals:h.update(struct.pack('<3d',*x.vector))
 for l in d.uv_layers:
  h.update(l.name.encode())
  for x in l.data:h.update(struct.pack('<2d',*x.uv))
 return dict(name=d.name,vertices=len(d.vertices),edges=len(d.edges),polys=len(d.polygons),tris=len(d.loop_triangles),sha=h.hexdigest())
def owner(o):
 x=o
 while x is not None:
  if 'selectableId'in x:return x['selectableId']
  x=x.parent
 return None
def import_snapshot(path,arm):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update();objs=list(bpy.context.scene.objects)
 need(not any(o.type in ('CAMERA','LIGHT')for o in objs),'source geometry roster')
 rows={};mats={};targets={};tri=0
 for o in objs:
  row=dict(type=o.type,parent=o.parent.name if o.parent else None,matrix=[float(x)for r in o.matrix_world for x in r],hideRender=o.hide_render,props={k:cv(o[k])for k in sorted(o.keys())})
  if o.type=='MESH':
   g=geo(o);tri+=g['tris'];row['mesh']=g;row['slots']=[s.material.name if s.material else None for s in o.material_slots]
   for s in o.material_slots:
    m=s.material
    if m:
     mats[m.name]=m
     if owner(o)in OWN and m.get('materialDefinitionId')=='mat_glass_clear':
      need(owner(o)not in targets and len(o.material_slots)==1 and g['tris']==12,'exact one pane per native opening')
      targets[owner(o)]=(o,m)
  need(o.name not in rows,'object name unique');rows[o.name]=row
 need(set(targets)==OWN and len({m.name for o,m in targets.values()})==2,'two distinct native pane materials')
 info={};names=set()
 for k,(o,m) in targets.items():
  bs=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];need(len(bs)==1,'native pane single Principled');b=bs[0]
  vals={x:cv(b.inputs[x].default_value)for x in ('Base Color','Alpha','Transmission Weight','Roughness','Metallic','IOR')}
  links={x:b.inputs[x].is_linked for x in vals}
  want=.28 if arm=='A'else 1
  need(not any(links.values()) and abs(vals['Alpha']-want)<=1e-6 and abs(vals['Transmission Weight']-.9048)<=1e-6 and abs(vals['Roughness']-.12)<=1e-6 and abs(vals['Metallic'])<=1e-7 and abs(vals['IOR']-1.5)<=1e-6 and max(abs(x-y)for x,y in zip(vals['Base Color'],[.5209955731953768,.8069522576650873,.85499260812105,1]))<1e-6,'exact physical inputs unchanged apart from direct coverage')
  need(m.surface_render_method==('BLENDED'if arm=='A'else 'DITHERED') and abs(float(m.diffuse_color[3])-want)<=1e-6,'exact importer coverage/material preview alpha')
  info[k]=dict(object=o.name,material=m.name,shaderInputs=vals,shaderLinked=links,surface=m.surface_render_method,viewportAlpha=float(m.diffuse_color[3]),shader=material(m));names.add(m.name)
 need(all(sum(n==m.name for row in rows.values() for n in row.get('slots',[]))==1 for o,m in targets.values()),'target materials unique users')
 other={k:material(m)for k,m in mats.items()if k not in names}
 return dict(sourceSceneObjectCount=len(objs),sourceMeshCount=sum(o.type=='MESH'for o in objs),importedTriangleCount=tri,objectGeometryTransformFingerprint=digest(rows),allOtherMaterialFingerprint=digest(other),target=info,nonTargetMaterialCount=len(other))
def main():
 p=argparse.ArgumentParser()
 for k in ('a','b','out'):p.add_argument('--'+k,type=P,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');r=dict(terminal='HOLD',scope='Actual nonrender A/B material link/geometry isolation only, no physical optics, render, design/native export or overall quality approval; prior inverse-winding/line-render HOLD.')
 try:
  need(bpy.app.version_string=='4.3.2','exact Blender');read(a.a,A);read(a.b,B)
  aa=import_snapshot(a.a,'A');r['A']=aa;bb=import_snapshot(a.b,'B');r['B']=bb
  need({k:v for k,v in aa.items()if k!='target'}=={k:v for k,v in bb.items()if k!='target'},'all source geometry, matrix, extra attrs, non-target material exact')
  for k in OWN:
   x=aa['target'][k];y=copy.deepcopy(bb['target'][k]);need(x['material']==y['material'] and x['object']==y['object'],'target same object/material ID')
   y['shaderInputs']['Alpha']=x['shaderInputs']['Alpha'];y['surface']=x['surface'];y['viewportAlpha']=x['viewportAlpha'];y['shader']['surface']=x['shader']['surface'];y['shader']['diffuse'][3]=x['shader']['diffuse'][3]
   ns=[n for n in y['shader']['nodes']if n['type']=='ShaderNodeBsdfPrincipled'];need(len(ns)==1 and 'Alpha'in ns[0]['sockets'],'principled alpha socket');an=next(n for n in x['shader']['nodes']if n['type']=='ShaderNodeBsdfPrincipled');ns[0]['sockets']['Alpha']=an['sockets']['Alpha']
   need(y==x,'only direct alpha, surface method, viewport alpha differ; shader graph/links including volume exact '+k)
  r.update(terminal='PASS_ACTUAL_CAFE_TWO_NATIVE_GLASS_COVERAGE_IMPORT_ONLY_NOT_RENDERED',sourceA=A,sourceB=B,allGeometryAndNonTargetMaterialExact=True,allTargetGraphLinksAndPhysicalParametersExactExceptCoverage=True,rendered=False)
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
