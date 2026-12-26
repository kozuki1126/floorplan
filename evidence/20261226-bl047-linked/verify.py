"""Independent exact oriented-triangle source delta audit, no Blender/no app."""
import argparse,hashlib,json,struct,zipfile,math
from pathlib import Path
from collections import Counter
p=argparse.ArgumentParser();p.add_argument('--archive',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(a.archive.read_bytes())=='02f20e37758a85a13394b4976e110703aefc119ca189f685d0b744500cdd8543'
z=zipfile.ZipFile(a.archive)
old='storeexpress-61-651-3-1-black-net-double';new='storeexpress-61-651-4-1-black-net-double-linked-reference'
PIN={'near':('a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc',1376,68,1284),'mid':('3454788aff4002f1f75606b552e74517e731636ab5ef865de9100009c801af84',664,32,608),'far':('1be6c1381e76e40cc5a6d8fd0a0d8aa7ecccd7d0821ac71e8b685ff975e83542',344,32,288)}
roles=['Black open net actual gaps','Black powder-coated frame and stages','Dark adjustable foot reference']
def parse(b):
 magic,ver,n,jlen,jtype=struct.unpack_from('<4sIII4s',b);assert(magic,ver,n,jtype)==(b'glTF',2,len(b),b'JSON')
 j=json.loads(b[20:20+jlen]);blen,btype=struct.unpack_from('<I4s',b,20+jlen);assert btype==b'BIN\0'
 buf=b[28+jlen:28+jlen+blen];assert len(buf)==blen and 28+jlen+blen==len(b)
 assert not j.get('images') and not j.get('textures') and not j.get('animations') and all('uri' not in q for q in j['buffers'])
 def read(ai):
  ac=j['accessors'][ai];v=j['bufferViews'][ac['bufferView']];assert not ac.get('sparse') and ac.get('normalized',False) is False
  size={'SCALAR':1,'VEC3':3}[ac['type']];t={5123:'H',5125:'I',5126:'f'}[ac['componentType']];fmt='<'+t*size;step=struct.calcsize(fmt);stride=v.get('byteStride',step);start=v.get('byteOffset',0)+ac.get('byteOffset',0)
  assert start+(ac['count']-1)*stride+step<=v.get('byteOffset',0)+v['byteLength'] and start+(ac['count']-1)*stride+step<=len(buf)
  return [struct.unpack_from(fmt,buf,start+i*stride) for i in range(ac['count'])]
 nodes=j['nodes'];assert all(not any(k in no for k in ['matrix','translation','rotation','scale','skin','camera','extensions']) for no in nodes)
 roots=[q for q in nodes if q.get('extras',{}).get('assetId')];assert len(roots)==1
 mats={m['name']:m for m in j['materials']};assert sorted(mats)==sorted(roles) and len(j['meshes'])==3 and len([n for n in nodes if 'mesh'in n])==3
 out={}
 for me in j['meshes']:
  assert len(me['primitives'])==1
  q=me['primitives'][0];name=j['materials'][q['material']]['name'];assert name not in out and q.get('mode',4)==4 and set(q['attributes'])=={'POSITION','NORMAL'}
  v=read(q['attributes']['POSITION']);nr=read(q['attributes']['NORMAL']);ix=[u[0] for u in read(q['indices'])];assert len(ix)%3==0 and len(v)==len(nr)
  ts=[]
  for i in range(0,len(ix),3):
   pts=tuple((v[k],nr[k]) for k in ix[i:i+3]);assert all(math.isfinite(x)for p,n in pts for x in p+n)
   # exact oriented vertex+normal tuples, only cyclic start is irrelevant; no tolerance or rounding.
   ts.append(min(pts,pts[1:]+pts[:1],pts[2:]+pts[:2]))
  out[name]=ts
 return mats,out,roots[0]['extras']
def bounds(rows):
 v=[p for ts in rows.values() for t in ts for p,n in t];return [tuple(min(p[i]for p in v)for i in range(3)),tuple(max(p[i]for p in v)for i in range(3))]
def approx(a,b):return all(abs(x-y)<=1e-6 for x,y in zip(a,b))
r={'scope':'raw non-self-standing linked side only; source nominal arithmetic ≠ real connection','registered':False,'sourceStandaloneAllowed':False,'actualJointEngagement':None,'actualAssemblyEnvelope':None,'fulfillment':False,'records':{},'status':'RUNNING'}
try:
 gen=json.loads((a.out/'validation.json').read_text());assert gen['result']=='PASS' and gen['sourceNominalMm']==[900,876,1200] and gen['nominalIsNotProxyAABB']
 for lod,(oldsha,oldtris,nfeet,newtris) in PIN.items():
  ob=z.read(old+'-'+lod+'.glb');np=a.out/(new+'-'+lod+'.glb');nb=np.read_bytes();assert sha(ob)==oldsha
  om,ot,oe=parse(ob);nm,nt,ne=parse(nb);assert om==nm and len(nb)<=1048576
  assert sum(map(len,ot.values()))==oldtris and sum(map(len,nt.values()))==newtris
  assert ne['assetId']==new and ne['lod']==lod and ne['placementMode']=='linked-component-reference' and ne['standaloneAllowed'] is False and ne['supportSurface'] is False and ne['sourceNominalMm']==[900,876,1200] and ne['nominalInterfaceLocalXMm']==-437 and ne['nominalRelativeTranslationMm']==[900,0,0] and ne['parentBodySku']=='61-651-3-1'
  removed={}
  for role in roles:
   gone=[t for t in ot[role] if max(p[0]for p,n in t)<-.437+1e-7];keep=[t for t in ot[role] if max(p[0]for p,n in t)>=-.437+1e-7]
   assert len(gone)==(0 if role==roles[0] else 24 if role==roles[1] else nfeet),('old source exact shared side count',lod,role,len(gone))
   assert Counter(keep)==Counter(nt[role]),('retained oriented triangle/normal exact',lod,role,len(keep),len(nt[role]))
   removed[role]=len(gone)
  lo,hi=bounds(nt);blo,bhi=bounds(ot)
  assert approx(lo,[-.4368,0,-.438]) and approx(hi,[.463,1.2,.438])
  assert approx(blo,[-.463,0,-.438]) and approx(bhi,[.463,1.2,.438])
  # Same-coordinate nominal placement in separate test; all triangles lie in disjoint x ranges.
  # Positive-volume and coplanar inter-component overlap impossible with strictly positive x gap.
  xgap=lo[0]+.9-bhi[0];assert .000199<=xgap<=.000201
  pair=[hi[0]+.9-blo[0],max(hi[2],bhi[2])-min(lo[2],blo[2]),max(hi[1],bhi[1])-min(lo[1],blo[1])]
  assert approx(pair,[1.826,.876,1.2]);assert newtris<={'near':12000,'mid':3000,'far':500}[lod]
  # Source net is exact as a whole, stage+trims and top/bottom rails exact by per-role retained geometry.
  candidate_receipt=next(x for x in gen['lods'] if x['lod']==lod);assert candidate_receipt['glbSha256']==sha(nb) and candidate_receipt['glbRoundTrip']['triangles']==newtris and candidate_receipt['drawPrimitives']==3
  r['records'][lod]={'originalSHA256':sha(ob),'candidateSHA256':sha(nb),'bytes':len(nb),'originalTriangles':oldtris,'removedTrianglesByRole':removed,'candidateTriangles':newtris,'exactRetainedOrientedTrianglesAndNormals':True,'materialsExact':True,'sourceNetExact':True,'componentGLTFBounds':[lo,hi],'measuredProxyWidthMm':(hi[0]-lo[0])*1000,'nominalSourceIncrementMm':900,'nominalPlacementIntercomponentXGapMm':xgap*1000,'positiveInterComponentOverlap':0,'coplanarInterComponentOverlap':0,'pairHypothesisWDHMm':[x*1000 for x in pair],'pairSeparateDraws':6,'pairAggregateTriangles':oldtris+newtris,'threeUprightHypothesisOnly':True,'actualEngagementVerified':False,'physicalAssemblyHOLD':True}
 r['status']='PASS raw proxy-only candidate; exact subtraction; connected physical assembly HOLD'
except Exception as e:
 r['status']='HOLD';r['error']=repr(e);raise
finally:
 (a.out/'linked-raw-audit.json').write_text(json.dumps(r,indent=2)+'\n')
print(r['status'])
