"""Independent read-only exact BL005 GLB geometric surface audit, no support admission."""
import sys,hashlib,json,struct
from pathlib import Path
p=Path(sys.argv[1]);b=p.read_bytes();sha=hashlib.sha256(b).hexdigest()
assert sha=='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2' and len(b)==85952
assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b))
n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);l,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+l==len(b);data=b[28+n:]
def ac(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];fm='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize(fm);st=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
 return [struct.unpack_from(fm,data,o+k*st)for k in range(a['count'])]
T=[]
for nd in d['nodes']:
 assert nd.get('translation',[0,0,0])==[0,0,0]and nd.get('rotation',[0,0,0,1])==[0,0,0,1]and nd.get('scale',[1,1,1])==[1,1,1] and 'matrix'not in nd
 for pr in d['meshes'][nd['mesh']]['primitives']:
  mat=d['materials'][pr['material']]['name'];v=[(x*1000,-z*1000,y*1000)for x,y,z in ac(pr['attributes']['POSITION'])];ix=[q[0]for q in ac(pr['indices'])]
  T.extend((mat,[v[j]for j in ix[i:i+3]])for i in range(0,len(ix),3))
assert len(T)==1832
def area(P):return .5*abs(sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(P,P[1:]+P[:1])))if len(P)>=3 else 0
def clip(P,axis,val,ge):
 if not P:return []
 def inside(v):return v[axis]>=val if ge else v[axis]<=val
 o=[]
 for a,b in zip(P,P[1:]+P[:1]):
  i,j=inside(a),inside(b)
  if i:o.append(a)
  if i!=j:
   f=(val-a[axis])/(b[axis]-a[axis]);q=[a[k]+f*(b[k]-a[k])for k in range(3)];q[axis]=val;o.append(tuple(q))
 return o
def boxclip(P,lo,hi):
 for k in range(3):P=clip(P,k,lo[k],True);P=clip(P,k,hi[k],False)
 return P
def hz(P):return ((P[1][0]-P[0][0])*(P[2][1]-P[0][1])-(P[1][1]-P[0][1])*(P[2][0]-P[0][0]))
def plan(z,x0,x1,y0,y1):
 top=[(m,P)for m,P in T if all(abs(q[2]-z)<.001 for q in P)and hz(P)>1e-7]
 assert len(top)==2 and all(m=='White_melamine'for m,_ in top)
 v=[q for _,P in top for q in P];bound=[[min(q[k]for q in v)for k in range(3)],[max(q[k]for q in v)for k in range(3)]]
 a=sum(area(boxclip(P,[x0,y0,z-.001],[x1,y1,z+.001]))for _,P in top)
 expected=(x1-x0)*(y1-y0);assert abs(a-expected)<.1,(a,expected)
 return dict(rawFullTopBBoxMm=bound,rawUpwardTriangles=len(top),referenceRectMm=[x0,y0,x1-x0,y1-y0],rawCoveredAreaMm2=a,expectedAreaMm2=expected,maxDifferenceMm2=abs(a-expected))
staff=plan(900,-577.8,577.8,-300,100);upper=plan(1100,-600,600,100,300)
# 0.001mm inset is numerical boundary exclusion, not physical clearance.
lo=[-577.799,-299.999,900.001];hi=[577.799,99.999,1319]
hits=[m for m,t in T if boxclip(t,lo,hi)]
assert not hits,('unexpected geometry in strict interior prism',hits[:1])
under=[(m,P)for m,P in T if all(abs(q[2]-1070)<.001 for q in P)and hz(P)<-1e-7]
assert len(under)==2 and all(m=='White_melamine'for m,_ in under)
B=[q for _,P in under for q in P];bottom=[min(q[2]for q in B),max(q[2]for q in B)]
qt=[359,280,419];qtTop=900+qt[2];sr=staff['referenceRectMm'];assert qt[1]>200 and qtTop>1070
o=dict(terminal='PASS_RAW_BL005_REFERENCE_SURFACES_ONLY_NO_SUPPORT_ADMISSION',hostNearSHA256=sha,hostTriangles=len(T),staffClearRectangle=staff,customerUpperRectangle=upper,upperUndersideRawZMm=bottom,
 staffAbovePlaneInteriorAirBoxMm=[lo,hi],positiveGeometryHitsInStrictInterior=0,airBoxNote='0.001 mm numerical boundary exclusion only; no physical clearance or safety approval',
 qt300NominalWDH=qt,staffNominalResidualMm=[round(sr[2]-qt[0],1),sr[3]-qt[1]],staffNominalBaseLocalFLMm=900,staffNominalTopLocalFLMm=qtTop,upperCustomerLipDepthShortageMm=200-qt[1],upperUndersideAboveStaffMm=170,
 currentSupportState='host intentionally support null, registered child cannot be placed',actualPhysicalSupport=None,actualLoad=None,actualPlacement=None,nativeChanged=False,requirementFulfillment=False)
print(json.dumps(o,indent=2))
