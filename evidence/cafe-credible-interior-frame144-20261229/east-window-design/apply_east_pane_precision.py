"""Private exact native-pane hierarchy translation precision compensation. No render, no source mutation."""
import hashlib,json,struct
from pathlib import Path
import bpy,numpy as np
from mathutils import Matrix
RAW='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
DIAG='f6236233dcca1f42c50c7b69fa9c6841d700c44d99878f516f36c7b6fd8e60fd'
OPEN='cde8e124a204d3e2b7bfd9066a9d42383f533d185449331edd65d8c41cdf9576'
IDS=[183,191,199,207,215,223]
OWNER=[f'opening-fictional-cafe-east-court-v1-fixed-{i:02}'for i in range(1,7)]
C=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]],dtype=np.float64)
def need(v,m):
 if not v:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=Path(p).read_bytes();need(sha(b)==h,'pin '+str(p));return b
def arr(m):return np.array([list(r)for r in m],dtype=np.float64)
def matrix(m):return Matrix(m.tolist())
def local_digest(o):
 m=o.data;m.calc_loop_triangles()
 z={'vertices':[tuple(v.co)for v in m.vertices],'polygon':[{'v':list(p.vertices),'material':p.material_index}for p in m.polygons],'triangles':[list(t.vertices)for t in m.loop_triangles],'cornerNormals':[tuple(n.vector)for n in m.corner_normals],'uv':[{'name':l.name,'values':[tuple(v.uv)for v in l.data]}for l in m.uv_layers],'material':[s.material.name for s in o.material_slots]}
 return sha(json.dumps(z,sort_keys=True,separators=(',',':')).encode())
def bbox(o):
 p=np.array([tuple(o.matrix_world@v.co)for v in o.data.vertices]);p=p[:,[0,2,1]];p[:,2]*=-1
 return p.min(0),p.max(0)
def apply(imported,base,j,buf,rawhelper,mapping,diagnostic_path,opening_path):
 diag=json.loads(exact(diagnostic_path,DIAG));op=json.loads(exact(opening_path,OPEN))
 need(diag['terminal']=='EAST_COURT_PANE_MAPPING_BOUNDS_DIAGNOSTIC_ONLY'and diag['sourceSha']==RAW and op['terminal']=='EAST_COURT_RAW_OPENING_GEOMETRY_ONLY'and op['b']['glbSha']==RAW,'diagnostic and raw source')
 ns=j['nodes'];parents={c:i for i,n in enumerate(ns)for c in n.get('children',[])};wm={}
 def world(i):
  if i not in wm:
   n=ns[i];need(not any(k in n for k in ('translation','rotation','scale')),'matrix only')
   m=np.array(n.get('matrix',np.eye(4).flatten().tolist())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
  return wm[i]
 need(set(mapping)==set(range(len(ns))),'exact importer source mapping roster')
 targets=[];old_fp=base.digest(imported)
 for i,id,dr,rr in zip(IDS,OWNER,diag['rows'],op['b']['east']):
  o=mapping[i];n=ns[i];want=rr['pane'];need(dr['sourceNodeIndex']==i==want['node']and dr['id']==id==rr['id']and o.name==dr['mappedObject']and base.object_role(o)==dr['mappedOwner'],'exact native mapped leaf '+id)
  need(o.type=='MESH'and not n.get('children')and not o.children and o.parent is not None and o.parent.as_pointer()==mapping[parents[i]].as_pointer()and o.parent_type=='OBJECT','leaf object parent')
  need(not o.constraints and not o.modifiers and o.animation_data is None,'unconstrained fixed leaf')
  p=j['meshes'][n['mesh']]['primitives'][0];rawpos={tuple((x,-z,y))for x,y,z in [struct.unpack('<3f',v)for v in rawhelper.entries(j,buf,p['attributes']['POSITION'])]}
  need(set(tuple(v.co)for v in o.data.vertices)==rawpos,'actual local vertex set exact')
  lo,hi=bbox(o);need(lo.tolist()==dr['actualMin']and hi.tolist()==dr['actualMax'],'fresh V1 diagnostic bound exact')
  parent=arr(o.parent.matrix_world);basis=arr(o.matrix_basis);desired=C@world(i)@np.linalg.inv(C)
  before_inv=arr(o.matrix_parent_inverse);corrected=np.linalg.inv(parent)@desired@np.linalg.inv(basis)
  # Fixed source-matrix compensation, reject pathological corrections; not a geometric acceptance cap.
  corr=float(np.max(np.abs(corrected-before_inv)));need(corr<=5e-6,'source-only correction magnitude')
  targets.append({'node':i,'id':id,'object':o,'parent':o.parent,'role':base.object_role(o),'basis':basis,'oldInverse':o.matrix_parent_inverse.copy(),'oldWorld':arr(o.matrix_world),'oldLocalDigest':local_digest(o),'desired':desired,'want':want,'computed':corrected,'coeffCorrection':corr,'preDelta':dr['maxAbsDeltaM']})
 targetnames={x['object'].name for x in targets};non=[o for o in imported if o.name not in targetnames];nf=base.digest(non)
 def rollback():
  for x in targets:x['object'].matrix_parent_inverse=x['oldInverse']
  bpy.context.view_layer.update()
  need(base.digest(imported)==old_fp and base.digest(non)==nf,'A1 full source fingerprint exact')
  for x in targets:need(np.array_equal(arr(x['object'].matrix_world),x['oldWorld'])and np.array_equal(arr(x['object'].matrix_basis),x['basis'])and local_digest(x['object'])==x['oldLocalDigest'],'A1 pane transform and geometry exact')
 rows=[]
 try:
  # Preserve parent and matrix_basis exactly; only private evaluated parent compensation changes.
  for t in targets:t['object'].matrix_parent_inverse=matrix(t['computed'])
  bpy.context.view_layer.update()
  for t in targets:
   o=t['object'];need(o.parent is not None and o.parent.as_pointer()==t['parent'].as_pointer()and np.array_equal(arr(o.matrix_basis),t['basis'])and base.object_role(o)==t['role']and local_digest(o)==t['oldLocalDigest'],'pane scope exact')
   lo,hi=bbox(o);want=t['want'];bboxdelta=float(max(np.max(np.abs(lo-np.array(want['min']))),np.max(np.abs(hi-np.array(want['max'])))))
   local=np.array([tuple(v.co)for v in o.data.vertices]);expected=(t['desired']@np.c_[local,np.ones(len(local))].T).T[:,:3];observed=np.array([tuple(o.matrix_world@v.co)for v in o.data.vertices])
   vdelta=float(np.max(np.abs(expected-observed)));mdelta=float(np.max(np.abs(arr(o.matrix_world)-t['desired'])))
   rows.append({'node':t['node'],'id':t['id'],'oldBBoxDeltaM':t['preDelta'],'newBBoxDeltaM':bboxdelta,'newVertexMaxAbsM':vdelta,'newWorldMatrixMaxAbs':mdelta,'actualMin':lo.tolist(),'actualMax':hi.tolist(),'compensationCoefficientMaxAbs':t['coeffCorrection'],'parentAndBasisExact':True,'localGeometryMaterialExact':True,'sourceOwnerExact':True,'pass':bboxdelta<=1e-6 and vdelta<=1e-6 and mdelta<=1e-6})
  need(base.digest(non)==nf,'all non-target imported object/material fingerprints exact')
  report={'terminal':'EAST_COURT_PRIVATE_PANE_PRECISION_CANDIDATE_ONLY'if all(x['pass']for x in rows)else'HOLD_EAST_COURT_PRIVATE_PANE_PRECISION','rows':rows,'originalSourceFingerprint':old_fp,'newEvaluatedFingerprint':base.digest(imported),'nonTargetFingerprint':nf,'newSixPaneOnly':True,'oneMicrometreGateUnchanged':True,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False}
  if not all(x['pass']for x in rows):rollback();report['rolledBackOnHold']=True;return report,None
  return report,rollback
 except BaseException:
  rollback();raise
