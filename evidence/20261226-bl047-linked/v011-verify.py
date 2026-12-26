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
def exact_buffer_delta(ob,nb,lod,nfeet):
 def unpack_all(b):
  m,v,n,ln,jt=struct.unpack_from('<4sIII4s',b);assert (m,v,n,jt)==(b'glTF',2,len(b),b'JSON')
  j=json.loads(b[20:20+ln]);bln,bt=struct.unpack_from('<I4s',b,20+ln);assert bt==b'BIN\0'
  data=b[28+ln:];assert len(data)==bln
  arr=[data[w['byteOffset']:w['byteOffset']+w['byteLength']]for w in j['bufferViews']]
  assert len(arr)==9 and len(j['accessors'])==9 and j['buffers'][0]['byteLength']==bln
  for i,w in enumerate(j['bufferViews']):
   assert w['byteOffset']%4==0 and w['buffer']==0 and w['byteOffset']+w['byteLength']<=len(data)
   ac=j['accessors'][i];assert ac['bufferView']==i and ac.get('byteOffset',0)==0 and ac['componentType']==(5123 if i%3==2 else 5126) and len(arr[i])==ac['count']*(2 if i%3==2 else 12)
  return j,arr
 oj,ov=unpack_all(ob);nj,nv=unpack_all(nb)
 assert set(oj)==set(nj)
 # Whole source untouched except buffers/accessors/offsets and explicit root metadata.
 assert all(oj[k]==nj[k]for k in oj if k not in ('nodes','accessors','bufferViews','buffers'))
 assert oj['nodes'][:-1]==nj['nodes'][:-1] and oj['nodes'][-1]['children']==nj['nodes'][-1]['children']
 assert nj['nodes'][-1]['name']==new
 assert ov[:3]==nv[:3] and oj['accessors'][:3]==nj['accessors'][:3]
 proof={'netPayloadAll3Exact':True,'otherUnchangedJsonFieldsExact':True,'roles':{}}
 for pidx,cnt in ((3,24),(6,nfeet)):
  oldp=list(struct.iter_unpack('<3f',ov[pidx]));oldind=list(struct.iter_unpack('<3H',ov[pidx+2]))
  retained=[tr for tr in oldind if not all(oldp[i][0]<-.437+1e-7 for i in tr)]
  used=sorted({i for tr in retained for i in tr})
  newind=list(struct.iter_unpack('<3H',nv[pidx+2]))
  assert len(oldind)-len(retained)==cnt and len(retained)==len(newind)
  assert [tuple(used[i] for i in tr)for tr in newind]==retained
  for vi in (pidx,pidx+1):
   actual_chunks=[nv[vi][i:i+12]for i in range(0,len(nv[vi]),12)]
   assert actual_chunks==[ov[vi][i*12:(i+1)*12]for i in used]
  assert all(oj['accessors'][vi][k]==nj['accessors'][vi][k]for vi in (pidx,pidx+1,pidx+2)for k in oj['accessors'][vi] if k not in ('count','min','max'))
  actualp=list(struct.iter_unpack('<3f',nv[pidx]))
  assert nj['accessors'][pidx]['min']==[min(x[k]for x in actualp)for k in range(3)] and nj['accessors'][pidx]['max']==[max(x[k]for x in actualp)for k in range(3)]
  proof['roles'][str(pidx)]={'retainedPositionAndNormalBytesExact':True,'retainedTriangleIndexOrderExactAfterInvertRemap':True,'removedTriangles':cnt,'removedVertexCount':len(oldp)-len(used)}
 assert all({k:v for k,v in o.items() if k not in ('byteOffset','byteLength')}=={k:v for k,v in n.items()if k not in ('byteOffset','byteLength')}for o,n in zip(oj['bufferViews'],nj['bufferViews']))
 return proof
def bounds(rows):
 v=[p for ts in rows.values() for t in ts for p,n in t];return [tuple(min(p[i]for p in v)for i in range(3)),tuple(max(p[i]for p in v)for i in range(3))]
def approx(a,b):return all(abs(x-y)<=1e-6 for x,y in zip(a,b))
r={'scope':'raw non-self-standing linked side only; source nominal arithmetic ≠ real connection','registered':False,'sourceStandaloneAllowed':False,'actualJointEngagement':None,'actualAssemblyEnvelope':None,'fulfillment':False,'records':{},'status':'RUNNING'}
try:
 gen=json.loads((a.out/'derived-raw-manifest.json').read_text());assert gen['status']=='RAW_DERIVATION_ONLY_PENDING_AUDIT' and gen['sourceNominalMm']==[900,876,1200] and gen['nominalIsNotProxyAABB'] and gen['priorV010HOLD'] and not gen['newEditableBlend'] and not gen['newBlenderExport'] and not gen['registration'];assert sha((a.out/'prior-v010-HOLD.json').read_bytes())==gen['priorHOLDReceiptSHA256'] and json.loads((a.out/'prior-v010-HOLD.json').read_text())['status']=='HOLD';assert not list(a.out.glob('*.blend'))
 for lod,(oldsha,oldtris,nfeet,newtris) in PIN.items():
  ob=z.read(old+'-'+lod+'.glb');np=a.out/(new+'-'+lod+'.glb');nb=np.read_bytes();assert sha(ob)==oldsha
  om,ot,oe=parse(ob);nm,nt,ne=parse(nb);assert om==nm and len(nb)<=1048576
  assert sum(map(len,ot.values()))==oldtris and sum(map(len,nt.values()))==newtris
  assert ne['assetId']==new and ne['lod']==lod and ne['placementMode']=='linked-component-reference' and ne['standaloneAllowed'] is False and ne['supportSurface'] is False and ne['sourceNominalMm']==[900,876,1200] and ne['nominalInterfaceLocalXMm']==-437 and ne['nominalRelativeTranslationMm']==[900,0,0] and ne['parentBodySku']=='61-651-3-1' and ne['revision']=='0.1.1' and ne['sourceRawSHA256']==oldsha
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
  candidate_receipt=next(x for x in gen['lods'] if x['lod']==lod);assert candidate_receipt['sha256']==sha(nb) and candidate_receipt['triangles']==newtris and candidate_receipt['draws']==3
  binary=exact_buffer_delta(ob,nb,lod,nfeet);r['records'][lod]={'bufferDelta':binary,'originalSHA256':sha(ob),'candidateSHA256':sha(nb),'bytes':len(nb),'originalTriangles':oldtris,'removedTrianglesByRole':removed,'candidateTriangles':newtris,'exactRetainedOrientedTrianglesAndNormals':True,'materialsExact':True,'sourceNetExact':True,'componentGLTFBounds':[lo,hi],'measuredProxyWidthMm':(hi[0]-lo[0])*1000,'nominalSourceIncrementMm':900,'nominalPlacementIntercomponentXGapMm':xgap*1000,'positiveInterComponentOverlap':0,'coplanarInterComponentOverlap':0,'pairHypothesisWDHMm':[x*1000 for x in pair],'pairSeparateDraws':6,'pairAggregateTriangles':oldtris+newtris,'threeUprightHypothesisOnly':True,'actualEngagementVerified':False,'physicalAssemblyHOLD':True}
 r['status']='PASS raw derivative proxy-only; exact retained bytes and oriented triangles; physical assembly HOLD'
except Exception as e:
 r['status']='HOLD';r['error']=repr(e);raise
finally:
 (a.out/'linked-raw-audit.json').write_text(json.dumps(r,indent=2)+'\n')
print(r['status'])
