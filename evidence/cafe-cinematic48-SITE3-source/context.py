"""SITE3 actual adapter; exact registered grade descriptor, old EX1 role material and source checks."""
import pathlib,hashlib,json,types,numpy as np,collections
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OLD=P('/tmp/E-MUGI-kitchen-front-native-design/exterior-prereg/exterior-site-context.py');assert h(OLD)=='0fd766e8d49541d4162afb84f139d619d9c914b39ed76c8195fc826c4a00e08d'
LINEAGE=P('/tmp/cafe-xfx3-mode-aware-lineage-actual.json');assert h(LINEAGE)=='abb902e2e126b289c3b0d088e43f3df307774e004caead10436d2702e95f3bb8'
l=json.loads(LINEAGE.read_text());assert l['meshNodeCount']==1086 and l['sourceTriangleMeshNodes']==1083 and l['sourceLineMeshNodes']==3 and l['actualTriangleCount']==191222 and l['importedFingerprint']=='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1'
def check_grade(o,row):
 import bpy
 mesh=o.data;V=np.array([(float(v.co.x)*1000,float(v.co.z)*1000,-float(v.co.y)*1000)for v in mesh.vertices]);T=np.array([tuple(t.vertices)for t in mesh.loop_triangles],int);ref=row['meshMm'];assert np.max(abs(V-np.array(ref['vertices'])))<.01 and np.array_equal(T,np.array(ref['triangles']))
 a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]];area=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2;vol=float(np.einsum('ij,ij->i',a,np.cross(b,c)).sum()/6);edges=collections.Counter((min(x,y),max(x,y))for t in T.tolist()for x,y in zip(t,t[1:]+t[:1]));directed=collections.Counter((x,y)for t in T.tolist()for x,y in zip(t,t[1:]+t[:1]));assert len(V)==16 and len(T)==28 and all(q==2 for q in edges.values())and all(directed[x,y]==directed[y,x]==1 for x,y in edges) and np.min(area)>0 and vol>0 and abs(vol-ref['positiveSignedVolumeMm3'])/ref['positiveSignedVolumeMm3']<1e-5
 return {'vertices':len(V),'triangles':len(T),'closedOrientedEdges':len(edges),'signedVolumeMm3':vol,'minAreaMm2':float(area.min()),'maxVertexDriftMm':float(np.max(abs(V-np.array(ref['vertices']))))}
s=OLD.read_text()
def replace(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
replace('def make_mesh(role,parts,shape):','def make_mesh(role,parts,shape,row):\n if shape=="closed-graded-approach-mesh":\n  mesh=bpy.data.meshes.new("CINE48_SITE3_"+role+"__mesh");mesh.from_pydata([pos(p)for p in row["meshMm"]["vertices"]],[],row["meshMm"]["triangles"]);mesh.update();mesh.calc_loop_triangles();return mesh')
replace('descriptor[\'geometryBudget\'][\'triangles\']==74','descriptor[\'geometryBudget\'][\'triangles\']==90')
replace('make_mesh(role,row["boundsMm"],row["shape"])','make_mesh(role,row["boundsMm"],row["shape"],row)')
replace('len(sourceBounds)==1104','len(sourceBounds)==1086')
replace('num=4 if row["shape"]=="plane" else 8','num=4 if row["shape"]=="plane" else 16 if row["shape"]=="closed-graded-approach-mesh" else 8')
replace('if num==8:boxparts.append((row["role"],q))','if num!=4:boxparts.append((row["role"],q))')
replace('else:req(all(abs(p.normal.x)+abs(p.normal.y)+abs(p.normal.z)>.9999 for p in mesh.polygons),"box normals")','elif row["shape"]=="closed-graded-approach-mesh":gradeReceipt=CHECK_GRADE(o,row)\n  else:req(all(abs(p.normal.x)+abs(p.normal.y)+abs(p.normal.z)>.9999 for p in mesh.polygons),"box normals")')
replace('sum(r["triangles"] for r in contextRows)==74','sum(r["triangles"] for r in contextRows)==90')
replace('"signedSlabSupportAndApproachGapMm":contact}','"signedSlabSupportAndApproachGapMm":contact,"gradedApproachActual":gradeReceipt}')
s=s.replace('KPA2_EX1_','CINE48_SITE3_')
m=types.ModuleType('cinema48_site3_grade_adapter');m.CHECK_GRADE=check_grade;exec(compile(s,str(OLD),'exec'),m.__dict__)
def realize(imported,base):
 import bpy
 descriptor=json.loads((D/'descriptor.json').read_text());static=json.loads((D/'static.json').read_text())
 assert static['terminal']=='PASS_SITE3_STATIC_GRADE_SOURCE_ONLY' and h(D/'descriptor.json')=='9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501' and h(D/'static.json')=='f356c2012981cad86d479cec1a96164f68894dd2728149555f7979fd802038fe'
 frozen=base.digest(imported);assert frozen==l['importedFingerprint']
 objs,receipt=m.realize(imported,descriptor);assert len(objs)==6 and receipt['sourceAabbPairChecks']==6516 and all(abs(x)<.01 for x in receipt['signedSlabSupportAndApproachGapMm']) and sum(x['triangles']for x in receipt['actualContext'])==90 and receipt['gradedApproachActual']['triangles']==28 and base.digest(imported)==frozen
 return objs,receipt
