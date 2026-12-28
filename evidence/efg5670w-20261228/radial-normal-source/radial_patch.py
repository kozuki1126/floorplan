"""Near/mid/far EFG5670W straight outer cylinder analytic radial NORMAL-only derivative.
Dry-run default: no writes, JSON proof stdout. Root explicit --output fresh dir to save bytes.
No model position/index/material/JSON/other role normals change.
"""
from pathlib import Path
import struct,json,hashlib,math,collections,argparse
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--output');args=p.parse_args();P=Path(args.source)
SRC={'near':'81d3e041e68e80d0143fe8fa4e37727b322ca3ef8f880c5f8a625c57422bfec4','mid':'e0821539cce7a2241cc4cff581d6c2022977d27b5e7c5b20a550e071a9155263','far':'225ceab3177058c3e0090866cb8945cd23ce90b84711739e2914c89d0fa0174c'}
R='8c51b458762059ec478c4def77c3d228999726266064de16532f9411069fd08d'
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha((P/'raw-receipt.json').read_bytes())==R
receipt=json.loads((P/'raw-receipt.json').read_text());assert receipt['terminal']=='PASS_RAW_EFG5670W_NOMINAL_OFF_EXTERIOR_ONLY_NOT_LIGHTING_OR_ADOPTED'
def patch(lod):
 src=(P/(lod+'.glb')).read_bytes();assert sha(src)==SRC[lod]
 n,k=struct.unpack_from('<I4s',src,12);assert k==b'JSON';d=json.loads(src[20:20+n]);o=28+n;ln,k=struct.unpack_from('<I4s',src,20+n);assert k==b'BIN\0' and o+ln==len(src)
 def accessor(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3}[a['type']];f={5126:'f',5123:'H',5125:'I'}[a['componentType']];sz=struct.calcsize('<'+f*k);base=o+v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz);assert stride==sz
  return [struct.unpack_from('<'+f*k,src,base+j*stride) for j in range(a['count'])],base,sz
 mesh=next(m for m in d['meshes']if d['materials'][m['primitives'][0]['material']]['name']=='white_powder_body_approx');pr=mesh['primitives'][0]
 pos,_,_=accessor(pr['attributes']['POSITION']);nor,no,sz=accessor(pr['attributes']['NORMAL']);idx=[q[0]for q in accessor(pr['indices'])[0]]
 assert sz==12 and len(pos)==len(nor)
 intervals={(2.,149.)}if lod=='far' else {(2.,34.),(35.,142.),(144.,149.)}
 target=set();controls=set();faces=[];group=collections.Counter()
 for i in range(0,len(idx),3):
  js=idx[i:i+3];ps=[pos[j]for j in js];yy=[v[1]*1000 for v in ps];pair=(round(min(yy),3),round(max(yy),3))
  if pair in intervals and all(abs(math.hypot(v[0],v[2])*1000-50)<.0001 for v in ps):
   assert all(abs(nor[j][1])<1e-6 for j in js)
   target.update(js);faces.append(js);group[pair]+=1
  else: controls.update(js)
 assert not target&controls
 expected={'near':(288,576),'mid':(144,288),'far':(24,48)}[lod];assert (len(faces),len(target))==expected
 assert set(group)==intervals
 B=bytearray(src);allowed=set();changed=0;disagree=[];measured=[];rawAgainstGeom=[];deltaAnalytic=[]
 for j in sorted(target):
  x,y,z=pos[j];r=math.hypot(x,z);v=(x/r,0.,z/r);k=no+12*j
  old=bytes(B[k:k+12]);new=struct.pack('<fff',*v);assert new!=old;B[k:k+12]=new;changed+=1
  allowed.update(range(k,k+12));different=struct.unpack('<fff',new);assert abs(math.hypot(*different)-1)<1e-6 and abs(different[1])==0
  disagree.append(sum(a*b for a,b in zip(different,nor[j])))
 diffs={i for i,(a,b) in enumerate(zip(src,B))if a!=b};assert diffs and diffs<=allowed and len(B)==len(src) and src[:o]==B[:o]
 # Explicit byte-identical every accessor view other than target NORMAL, including all POSITION/indices/diffuser NORMAL and all unused/padding.
 for ai,q in enumerate(d['accessors']):
  v=d['bufferViews'][q['bufferView']];start=o+v.get('byteOffset',0);end=start+v['byteLength']
  if ai!=pr['attributes']['NORMAL']:assert src[start:end]==B[start:end]
 for j in controls:assert src[no+12*j:no+12*j+12]==B[no+12*j:no+12*j+12]
 nseg={'near':48,'mid':24,'far':12}[lod];expectedDot=math.cos(math.pi/nseg)
 # The source exporter stores slightly quantized flat normals. Compare against exact source triangle positions, not idealized old flat normals.
 for js in faces:
  a,b,c=[pos[j]for j in js];u=[b[k]-a[k]for k in range(3)];w=[c[k]-a[k]for k in range(3)]
  cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);L=math.hypot(*cr);F=tuple(v/L for v in cr)
  assert abs(F[1])<1e-10
  for j in js:
   x,y,z=pos[j];rad=(x/math.hypot(x,z),0.,z/math.hypot(x,z));k=no+12*j;actual=struct.unpack_from('<fff',B,k)
   assert math.dist(actual,rad)<1e-7
   fdot=sum(x*y for x,y in zip(rad,F));adot=sum(x*y for x,y in zip(actual,F))
   deltaAnalytic.append(abs(fdot-adot));assert abs(fdot-adot)<1e-7 and abs(adot-expectedDot)<1e-6 and adot>0
   # Original raw face normal still independently satisfies its unchanged criterion.
   olddot=sum(x*y for x,y in zip(nor[j],F));assert olddot>.99998
   rawAgainstGeom.append(olddot);measured.append(adot)
 assert len(measured)==3*len(faces)
 # Every duplicated vertex at identical source position within each selected straight section receives identical analytic radial normal.
 groups={}
 for j in target:
  key=pos[j];v=bytes(B[no+12*j:no+12*j+12])
  if key in groups:assert groups[key]==v
  groups[key]=v
 return bytes(B),dict(lod=lod,sourceSHA=sha(src),candidateSHA=sha(B),bytes=len(src),targetTriangles=len(faces),targetNormalElements=len(target),changedNormalElements=changed,changedByteCount=len(diffs),targetIntervalsMM=[list(k)for k in sorted(group)],controlNormalElements=len(controls),targetControlIntersection=len(target&controls),analyticMinDot=min(disagree),analyticMaxDot=max(disagree),idealPolygonCosineReference=expectedDot,measuredNewDotAgainstActualFaceMin=min(measured),measuredNewDotAgainstActualFaceMax=max(measured),maxAnalyticFloatDotError=max(deltaAnalytic),oldSourceFaceNormalMinDot=min(rawAgainstGeom),coincidentTargetPositions=len(groups),JSONByteExact=True,positionIndexMaterialAllOtherBytesExact=True,nonTargetNormalBytesExact=True)
result=[];outputs={}
for lod in ('near','mid','far'):
 B,proof=patch(lod);result.append(proof);outputs[lod]=B
proof=dict(terminal='PASS_STATIC_DIRECT_GLB_RADIAL_NORMAL_ONLY_NO_VISUAL_OR_ADOPTION',sourceRawReceiptSHA=R,results=result,scope='All3 straight R50 outer shell normals only; no position/index/material/JSON/other normals changes; original OFF and physical model unchanged. No render or registry.')
if args.output:
 out=Path(args.output);out.mkdir(parents=True,exist_ok=False)
 for lod,b in outputs.items():
  p=out/(lod+'.glb');p.write_bytes(b);assert p.read_bytes()==b
 (out/'normal-patch-receipt.json').write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(proof,indent=2))
