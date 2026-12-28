#!/usr/bin/env python3
"""Nonrender actual imported scene differential diagnostic. No admission or rerender."""
import bpy,sys,pathlib,json,hashlib,struct,argparse,collections,importlib.util
from array import array
H=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise RuntimeError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact sha '+str(p));return b
def cv(x):
 if isinstance(x,(str,int,float,bool))or x is None:return x
 if hasattr(x,'keys'):return {str(k):cv(x[k])for k in sorted(x.keys())}
 if hasattr(x,'__iter__'):return [cv(v)for v in x]
 return str(x)
def sig(x):return H(json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
def img(i):
 if not i:return None
 p=i.packed_file
 return {'name':i.name,'size':list(i.size),'colorspace':i.colorspace_settings.name,'alphaMode':i.alpha_mode,'packedSha':H(p.data)if p else None}
def mat(m):
 if m is None:return None
 nodes=[]
 if m.node_tree:
  for n in sorted(m.node_tree.nodes,key=lambda x:x.name):
   sockets=[]
   for sock in n.inputs:
    if hasattr(sock,'default_value'):sockets.append([sock.identifier,cv(sock.default_value)])
   attrs={k:cv(getattr(n,k))for k in ['operation','blend_type','extension','interpolation','projection','projection_blend','uv_map','attribute_name','space','vector_type']if hasattr(n,k)}
   nodes.append({'name':n.name,'type':n.bl_idname,'sockets':sockets,'attrs':attrs,'image':img(getattr(n,'image',None))})
 return {'name':m.name,'diffuse':list(m.diffuse_color),'useNodes':m.use_nodes,'nodes':nodes,'links':sorted([[l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier]for l in m.node_tree.links])if m.node_tree else [],'surfaceRenderMethod':getattr(m,'surface_render_method',None),'props':{k:cv(m[k])for k in sorted(m.keys())}}
def geometry(o):
 d=o.data;d.calc_loop_triangles();h=hashlib.sha256()
 for v in d.vertices:h.update(struct.pack('<3d',*v.co))
 for p in d.polygons:h.update(struct.pack('<II',p.material_index,len(p.vertices)));h.update(struct.pack('<'+'I'*len(p.vertices),*p.vertices));h.update(bytes([p.use_smooth]))
 for l in d.uv_layers:
  h.update(l.name.encode())
  for v in l.data:h.update(struct.pack('<2d',*v.uv))
 for v in d.corner_normals:h.update(struct.pack('<3d',*v.vector))
 return {'sha':h.hexdigest(),'vertices':len(d.vertices),'polys':len(d.polygons),'tris':len(d.loop_triangles),'uvLayers':[l.name for l in d.uv_layers],'dataName':d.name}
def snapshot(base,p,ceiling):
 _,_,tri,n,oo=base.init_bvh(p);rows={};excluded=[];materials={}
 for o in oo:
  r=base.object_role(o)
  if r['sourceId']=='ceiling-mart-fitout-reference-ceil1':
   excluded.append({'name':o.name,'type':o.type,'role':r,'geometry':geometry(o)if o.type=='MESH'else None});continue
  x={'type':o.type,'parent':o.parent.name if o.parent else None,'matrix':[float(v)for row in o.matrix_world for v in row],'hideRender':o.hide_render,'role':r,'props':{k:cv(o[k])for k in sorted(o.keys())}}
  if o.type=='MESH':
   x['geometry']=geometry(o);x['materials']=[s.material.name if s.material else None for s in o.material_slots]
   for q in o.material_slots:
    if q.material and q.material.name not in materials:materials[q.material.name]=mat(q.material)
  need(o.name not in rows,'unique object name');rows[o.name]=x
 need(len(excluded)==(1 if ceiling else 0),'single ceiling only')
 return {'objects':rows,'materials':materials,'excluded':excluded,'triangles':tri,'meshCount':n,'baseFingerprint':base.digest([o for o in oo if base.object_role(o)['sourceId']!='ceiling-mart-fitout-reference-ceil1'])}
def differences(a,b):
 out=[]
 def walk(x,y,p):
  if type(x)!=type(y):out.append([p,x,y]);return
  if isinstance(x,dict):
   for k in sorted(set(x)|set(y)):
    if k not in x or k not in y:out.append([p+'/'+k,x.get(k),y.get(k)])
    elif x[k]!=y[k]:walk(x[k],y[k],p+'/'+k)
  elif isinstance(x,list):
   if x!=y:out.append([p,x,y])
  elif x!=y:out.append([p,x,y])
 walk(a,b,'');return out
def main():
 p=argparse.ArgumentParser()
 for n in ['a','b','base','v4','hold','out']:p.add_argument('--'+n,type=pathlib.Path,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh out')
 r={'terminal':'HOLD','scope':'non-render imported source diagnostic only; no equivalence or admission'}
 try:
  need(bpy.app.version_string=='4.3.2','exact Blender')
  read(a.a,'5158e3c69ebd9ab2c08adc28e720efc1a5e73ed304c815fc4c4737d6619c468b');read(a.b,'474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283')
  v4=json.loads(read(a.v4,'da0051adb6d9df5b5a0b2a2b31075380e037c53858cc6de0208b8653208adc9f'));need(v4['nonCeilingRootGraphExactAfterSourceDerivedFacadeIdentityBijection'],'exact V4 raw')
  hold=json.loads(read(a.hold,'16e767b0997b57722a60cc4afe9c901e88bc8f6f69a4b193e7ce5ec583183eeb'));need(hold['error']=='all non-ceiling imported geometry/material fingerprint exact','original literal HOLD')
  read(a.base,'c96249ee5b81a4e2db1f46a0b1bee35d669bbd0df2b8275cfe747643c3e9030b');spec=importlib.util.spec_from_file_location('base',a.base);base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
  x=snapshot(base,a.a,False);y=snapshot(base,a.b,True)
  need(x['baseFingerprint']=='311fa408c38c4bbc9e4f90c8f157f05dfca38754490c6ca18d60e63fce967858' and x['triangles']==86690 and y['triangles']==86702 and x['meshCount']==975 and y['meshCount']==976,'exact importer source witness')
  r.update({'terminal':'LOCALMART_CEIL1_IMPORT_DIFFERENTIAL_REPORT_ONLY','a':x,'b':y,'objectNameDelta':{'aOnly':sorted(set(x['objects'])-set(y['objects'])),'bOnly':sorted(set(y['objects'])-set(x['objects']))},'materialNameDelta':{'aOnly':sorted(set(x['materials'])-set(y['materials'])),'bOnly':sorted(set(y['materials'])-set(x['materials']))},'objectDifferences':differences({k:x['objects'][k]for k in set(x['objects'])&set(y['objects'])},{k:y['objects'][k]for k in set(x['objects'])&set(y['objects'])}),'materialDifferences':differences({k:x['materials'][k]for k in set(x['materials'])&set(y['materials'])},{k:y['materials'][k]for k in set(x['materials'])&set(y['materials'])})})
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].endswith('REPORT_ONLY')else 2
if __name__=='__main__':sys.exit(main())
