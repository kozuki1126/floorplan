"""Source dimension arithmetic and raw negative geometry diagnostic only.
Never exports assembly, modifies either model, hides or removes feet.
"""
import json,hashlib,struct,pathlib,math
P=pathlib.Path;p=P('/tmp/mugi-pair-envelope')
h=lambda q:hashlib.sha256(P(q).read_bytes()).hexdigest()
ovenReceipt=P('/tmp/mbco4me-reuse/revision-raw-receipt.json');standReceipt=P('/tmp/mbk4m-ref/raw-v2-receipt.json')
assert h(ovenReceipt)=='bd0d93be9f93b012c48a80e96ceb500c0ae368ff1ebdf6b972188eeeeaa383db'
o=json.loads(ovenReceipt.read_text());s=json.loads(standReceipt.read_text())
assert o['terminal']=='PASS_DRAWING06928_REFERENCE_RAW_ONLY_NOT_ADOPTED' and s['terminal']=='PASS_MBK4M_04184_RAW_REFERENCE_ONLY_NOT_ADOPTED'
assert h(standReceipt)=='1178929cfa1ed05e01050faf61b8aed8f9f80672b36f161a4d6dd4010458e735'
def parse(path):
 b=P(path).read_bytes();magic,v,tot,n,t=struct.unpack_from('<5I',b);assert magic==0x46546c67 and v==2 and tot==len(b) and t==0x4e4f534a
 j=json.loads(b[20:20+n]);n2,t2=struct.unpack_from('<II',b,20+n);assert t2==0x004e4942;raw=b[28+n:28+n+n2]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];fmt='<'+{5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']];n=struct.calcsize(fmt);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n);return [struct.unpack_from(fmt,raw,off+k*stride)for k in range(a['count'])]
 out={}
 for nd in j['nodes']:
  assert not nd.get('children') and nd.get('rotation',[0,0,0,1])==[0,0,0,1] and nd.get('scale',[1,1,1])==[1,1,1] and 'matrix'not in nd
  t=nd.get('translation',[0,0,0])
  for pr in j['meshes'][nd['mesh']]['primitives']:
   name=j['materials'][pr['material']]['name'];assert name not in out
   vv=[((x+t[0])*1000,-(z+t[2])*1000,(y+t[1])*1000)for x,y,z in acc(pr['attributes']['POSITION'])]
   idx=[q[0]for q in acc(pr['indices'])]
   out[name]=[tuple(vv[k]for k in idx[i:i+3])for i in range(0,len(idx),3)]
 return out
def bounds(tri):
 v=[q for t in tri for q in t];return [[min(q[i]for q in v),max(q[i]for q in v)]for i in range(3)]
def ray(tris,x,y,shift=0):
 zs=[]
 for a,b,c in tris:
  det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(det)<1e-10:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/det;v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/det
  if min(u,v,1-u-v)>-1e-8:zs.append(round(u*a[2]+v*b[2]+(1-u-v)*c[2]+shift,3))
 return sorted(set(zs))
src=json.loads((p/'source.json').read_text());res=[]
def close(a,b,tol=.001):return abs(a-b)<=tol
for lod in ['near','mid','far']:
 oven=next(P('/tmp/mbco4me-reuse/revision-raw').glob('*-'+lod+'.glb'));stand=next(P('/tmp/mbk4m-ref/v2').glob('*-'+lod+'.glb'))
 op=next(r for r in o['records']if r['lod']==lod);sp=next(r for r in s['rows']if r['lod']==lod);assert h(oven)==op['sha256'] and h(stand)==sp['sha256']
 og=parse(oven);sg=parse(stand)
 ot=[t for ts in og.values()for t in ts];st=[t for ts in sg.values()for t in ts]
 feet=[t for t in ot if max(q[2]for q in t)<49.9];body=[t for t in ot if min(q[2]for q in t)>49.9]
 assert len(feet)+len(body)==len(ot)==op['triangles'] and len(st)==sp['triangles']
 bbody=bounds(body);bfeet=bounds(feet);bstand=bounds(st);bwhole=bounds(ot)
 assert close(bbody[2][0],50) and close(bbody[2][1],700) and close(bfeet[2][0],0) and close(bfeet[2][1],49.8) and close(bstand[2][1],850)
 # The catalog's upper segment 530 spans unit local FL50->580 nominal, so arithmetic diagram
 # plane only (not a mounting pose): 850-50 =800, nominal body top1380, vent reference1500.
 shift=800
 assert 850+580==1430 and 850+530==1380 and 580-530==50 and 580+shift==1380
 centers=[(-268,-200),(268,-200),(-268,244),(268,244)]
 witnesses=[]
 for x,y in centers:
  sf=ray(sg['SUS430_No4_top_reference'],x,y)
  of=ray(feet,x,y,shift)
  assert sf==[848.8,850.0] and of[-1]==849.8,(lod,x,y,sf,of)
  # This is a negative overlap of proxy feet with top sheet, not a load/contact assessment.
  assert of[-2]<848.8 and min(of[-1],sf[-1])-max(of[-2],sf[0])>0.99
  witnesses.append({'ovenNominalFootCenterLocalXYmm':[x,y],'standCapVerticalRayMm':sf,'shiftedIntactOvenFootRayMm':of,'proxyTopSheetOverlapLengthMm':round(min(of[-1],sf[-1])-max(of[-2],sf[0]),3),'prohibitedNaiveAssembly':'lowering intact standalone oven to nominal catalog body-plane creates intersection'})
 r=dict(lod=lod,ovenSHA=h(oven),standSHA=h(stand),ovenTotalTriangles=len(ot),standTotalTriangles=len(st),identifiedBelow50FootTriangleCount=len(feet),allOtherOvenTriangleCount=len(body),ovenFeetBoundsMm=bfeet,ovenNonFootBodyAndVentBoundsMm=bbody,ovenStandaloneBoundsMm=bwhole,standBoundsMm=bstand,bodyReferenceCatalogSectionMm=[850,1380],catalogUpperReferenceWithExhaustArithmeticMm=1500,naiveStackFeetKeptNominalTopMm=1430,naiveStackFeetKeptWithVentMm=1550,negativeLoweredIntactGeometryFootRayWitnesses=witnesses,noGeometryChanged=True)
 res.append(r)
j={'terminal':'PASS_SOURCE_NOMINAL_PAIR_DIMENSION_NEGATIVE_PROXY_TEST_ONLY_MOUNTING_HOLD','sourceSHA':h(p/'source.json'),'sourceOvenReceiptSHA':h(ovenReceipt),'sourceStandReceiptSHA':h(standReceipt),'catalogPairNominalMm':[700,700,1380],'actualStandaloneRawProjection':{'ovenWidthWithVisualLouverCueMm':700.4,'ovenClosedDepthReferenceMm':775,'ovenUpperExhaustReferenceMm':120},'sourceModelArithmeticPlaneOnlyMm':{'standTop':850,'ovenLocalBodyLow':50,'ovenLocalNominalTop':580,'bodyReferenceTop':1380,'topWithExhaustReference':1500},'rows':res,'warning':'No source attachment/mating/foot treatment procedure. Do not deploy the +800 shift, remove/clip feet, or render as installed assembly. Standalone original models retained; catalog envelope arithmetic may be shown in a clearly labeled diagram only. No physical clearance, load, heat, routing, actual operation, registry or placement approval.'}
print(json.dumps(j,indent=2))
