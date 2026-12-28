"""Actual nonrender TREC importer admission: same geometry/material resources, only 48 apron assignments."""
import bpy,sys,pathlib,json,hashlib,struct,argparse,importlib.util,collections
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';B='aa259d8dc776c79a34d23b0b3f215f9b86cf8208bec369b1251856b19bb00479'
HELPER='d0b7cc997bc5fa00045cf34038ba05cf68e1cf76040c04f26408db64aee91def'
OWNER='fixture-fictional-cafe-morning-light-pickup-table-reference';FRAME='Satin steel frame and round legs';TOP='Satin SUS430 worktop reference'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):b=p.read_bytes();need(H(b)==h,'exact source '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def key(q):
 z=tuple(q);return min(z,z[1:]+z[:1],z[2:]+z[:2])
def snapshot(path,arm,h):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update();objects=list(bpy.context.scene.objects);rows={};mats={};target=[];tri=0
 for o in objects:
  row=dict(type=o.type,parent=o.parent.name if o.parent else None,matrix=[float(v)for u in o.matrix_world for v in u],hideRender=o.hide_render,props={k:h.cv(o[k])for k in sorted(o.keys())})
  if o.type=='MESH':
   geo=h.geo(o);tri+=geo['tris'];slots=[s.material.name if s.material else None for s in o.material_slots];row['mesh']=geo;row['slots']=slots
   for s in o.material_slots:
    if s.material:mats[s.material.name]=s.material
   if h.owner(o)==OWNER and o.name.startswith('Batch_Satin_steel_frame_and_round_legs'):
    need(FRAME in slots,'frame bound source material');target.append((o,row))
    continue
  need(o.name not in rows,'unique source object names');rows[o.name]=row
 need(len(target)==1 and not any(o.type in ('CAMERA','LIGHT')for o in objects),'one frame source target object')
 obj,row=target[0];d=obj.data;d.calc_loop_triangles();need(len(d.loop_triangles)==808,'actual target triangle count')
 slots=row.pop('slots');row.pop('mesh')
 need(set(slots)==({FRAME}if arm=='A'else {FRAME,TOP}),'exact expected target slot material roster')
 alltri=[];apron=[];others=[];sourceComponents=[]
 for t in d.loop_triangles:
  p=[obj.matrix_world@d.vertices[i].co for i in t.vertices];z=[v[2]for v in p]
  selected=min(z)>=.809999 and max(z)<=.848601
  mat=obj.material_slots[d.polygons[t.polygon_index].material_index].material.name
  need(mat==(TOP if selected and arm=='B'else FRAME),'only exact apron faces may change material')
  cr=[]
  for v,loop in zip(p,t.loops):
   n=d.corner_normals[loop].vector
   uv=tuple(tuple(float(c)for c in l.data[loop].uv)for l in d.uv_layers)
   cr.append((tuple(float(c)for c in v),tuple(float(c)for c in n),uv))
  k=key(cr);alltri.append(k)
  if selected:apron.append(k)
  else:others.append(k)
 need(len(apron)==48 and len(others)==760,'exact 48/760 faces')
 # Physical apron four-box identity in actual world coordinates, geometric-only. Weld split vertices.
 groups=[];seen={};par=list(range(len(apron)))
 def rep(i):
  while par[i]!=i:par[i]=par[par[i]];i=par[i]
  return i
 for i,t in enumerate(apron):
  for x in t:
   k=x[0]
   if k in seen:par[rep(i)]=rep(seen[k])
   else:seen[k]=i
 dct={}
 for i in range(len(apron)):dct.setdefault(rep(i),[]).append(i)
 need(sorted(map(len,dct.values()))==[12,12,12,12],'four exact closed box triangle groups')
 for ix in dct.values():
  q=[v[0]for i in ix for v in apron[i]];groups.append(dict(triangles=len(ix),boundsM=[[min(p[k]for p in q)for k in range(3)],[max(p[k]for p in q)for k in range(3)]]))
 groups=sorted(groups,key=lambda q:q['boundsM'])
 allmats={k:h.material(m)for k,m in mats.items()}
 need(set((FRAME,TOP))<=set(allmats),'both existing source materials')
 return dict(objects=len(objects),meshObjects=sum(o.type=='MESH'for o in objects),sourceTriangles=tri,nonTargetObjectFingerprint=h.digest(rows),allMaterialGraphFingerprint=h.digest(allmats),allMaterialCount=len(allmats),targetObject=obj.name,targetObjectIdentity=h.digest(row),targetTriangles=len(alltri),targetLocalNormalWorldTriangleFingerprint=h.digest(sorted(alltri)),targetApronGeometryFingerprint=h.digest(sorted(apron)),targetOtherFrameGeometryFingerprint=h.digest(sorted(others)),targetApronBoxes=groups,apronTriangles=len(apron),otherFrameTriangles=len(others),targetAssignment={'apron':TOP if arm=='B'else FRAME,'other':FRAME},sourceTopMaterial=allmats[TOP],sourceFrameMaterial=allmats[FRAME])
def main():
 p=argparse.ArgumentParser()
 for k in ('a','b','helper','out'):p.add_argument('--'+k,type=P,required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);need(not a.out.exists(),'fresh output');r=dict(terminal='HOLD',scope='Actual standalone CG-only imported geometry/material assignment proof, no render/native/physical/quality claim, prior line/winding HOLD.')
 try:
  need(bpy.app.version_string=='4.3.2','exact Blender version');read(a.a,A);read(a.b,B);h=mod('prior_source_geometry_material_helper',a.helper,HELPER)
  aa=snapshot(a.a,'A',h);r['A']=aa;bb=snapshot(a.b,'B',h);r['B']=bb
  need({k:v for k,v in aa.items()if k!='targetAssignment'}=={k:v for k,v in bb.items()if k!='targetAssignment'},'all scene geometry/source non-target and all material graphs exact, target directed facial geometry/global positions/normals/UV exact')
  r.update(terminal='PASS_ACTUAL_TREC_48_APRON_ASSIGNMENTS_ONLY_NOT_RENDERED',sourceA=A,sourceB=B,allNonTargetObjectsAndAllMaterialsExact=True,targetGeometryAndTransformsExact=True,rendered=False)
 except Exception as e:r['error']=str(e)
 a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':sys.exit(main())
