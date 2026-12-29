Q2_TEXT="{\n  \"terminal\": \"PASS_Q2_SOURCE_CAMERA_PROJECTION_ONLY\",\n  \"prereg\": \"f1347094cb162cd12e4cb33e5020950253a232b0\",\n  \"priorScopedStaticSHA\": \"f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1\",\n  \"pose\": {\n    \"id\": \"Q2\",\n    \"position\": [\n      0.9,\n      -4.85,\n      5.82\n    ],\n    \"aim\": [\n      2.73,\n      -3.55,\n      4.75\n    ],\n    \"lens\": 24,\n    \"eyeFLm\": 1.62,\n    \"hardCutNotRoute\": true\n  },\n  \"projection\": {\n    \"counter\": {\n      \"bboxPx\": [\n        194.92117971529254,\n        62.464857614203275,\n        421.01955865612524,\n        334.4759643332398\n      ],\n      \"minEdgeMarginPx\": 25.5240356667602,\n      \"areaPx\": 61501.27028307601\n    },\n    \"QT300\": {\n      \"bboxPx\": [\n        273.62233120388333,\n        40.90518795643612,\n        366.3090258095591,\n        148.24697594401079\n      ],\n      \"minEdgeMarginPx\": 40.90518795643612,\n      \"areaPx\": 9949.155521631528\n    }\n  },\n  \"priorQ0QTProjection\": {\n    \"bboxPx\": [\n      285.91684445770215,\n      69.96574922618329,\n      363.4911377352512,\n      162.8698438149034\n    ],\n    \"minEdgeMarginPx\": 69.96574922618329,\n    \"areaPx\": 7206.9694803105285\n  },\n  \"projectedQTAreaGain\": 0.38049086357485806,\n  \"minNativeClearanceM\": 0.4900000000000007,\n  \"nearestNativeId\": \"wall-atelier-front\",\n  \"gates\": {\n    \"fullCounter\": true,\n    \"fullQT\": true,\n    \"deviceProjectedAreaGain\": true,\n    \"nativeClear\": true\n  },\n  \"actualRender\": false,\n  \"videoAdmission\": false\n}\n"
import pathlib,hashlib,json,struct,math
P=pathlib.Path
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
nativeP=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json')
native=nativeP.read_bytes();assert H(native)=='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'
n=json.loads(native)
raw=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb').read_bytes();assert H(raw)=='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0'
l,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;gl=json.loads(raw[20:20+l]);nodes=gl['nodes']
staticP=P('/tmp/atelier-right2-successor-v1/static-actual.json');s0=staticP.read_bytes();assert H(s0)=='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';s=json.loads(s0)
assert s['triangles']==71516 and s['widePass'] and s['selectedCheckout'] is None and all(not x['passed'] for x in s['checkoutCandidates'])
w=P('/tmp/atelier-right2-successor-w1-v1-actual/receipt.json').read_bytes();assert H(w)=='4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87';wr=json.loads(w);assert len(wr['frames'])==8 and wr['sourceTriangleCount']==71516 and not wr['checkoutIncluded']
p=P('/tmp/atelier-right2-successor-v1/plan.json').read_bytes();assert G(p)=='449a2c1c4cb45baf4b9876c16dd986b57d420ee0';plan=json.loads(p)
v6p=P('/tmp/atelier-facility-entry-checkout-v6-preview-actual/receipt.json');v6b=v6p.read_bytes();assert H(v6b)=='8af7282b46fd2cfb6c42920cc45750aa3067de534fc04d7c7aaa9ca142e01a2a';v6=json.loads(v6b);arrival=next(x for x in v6['shots']if x['id']=='A3')
assert arrival['groups']['outerGlass']==0 and arrival['groups']['unknownRay']==0
assert v6['sharedCorridorUnknown'] and v6['entryPortalMeshAbsent']
a3=[-.95,-3.95,5.82];a3aim=[-2.4,-.8,5.05];assert math.dist(a3,arrival['position'])<1e-6 and arrival['aim']==a3aim
w0=plan['wide']['frames'][0];w1=plan['wide']['frames'][-1]
q2bytes=Q2_TEXT.encode();assert G(q2bytes)=='0af1417b5c76257a4cf5093359fcb395d5013a8c';q2=json.loads(q2bytes)
assert q2['priorScopedStaticSHA']==H(s0) and q2['terminal']=='PASS_Q2_SOURCE_CAMERA_PROJECTION_ONLY' and all(q2['gates'].values())
q=q2['pose']; assert q['hardCutNotRoute']
pr=n['project'];tc=pr['tenantContext'];zone=next(x for x in n['zones']if x['kind']=='entrance');entry=next(x for x in n['openings']if x['id']=='opening-atelier-entry')
assert pr['frontage']==8.4 and pr['depth']==10.8 and n['levels'][0]['elevation']==4.2 and entry['kind']=='passage' and entry['operation']=='none' and entry['width']==2.4 and entry['height']==2.25
rawEntry=[(i,x)for i,x in enumerate(nodes)if x.get('extras',{}).get('selectableId')==entry['id']];assert len(rawEntry)==1 and 'mesh' not in rawEntry[0][1] and not rawEntry[0][1].get('children')
floor=[(i,x)for i,x in enumerate(nodes)if x.get('name')=='Shell_Floor'];assert len(floor)==1 and 'mesh'in floor[0][1]
common=[(i,x)for i,x in enumerate(nodes)if x.get('extras',{}).get('selectableId')==tc['commonAreas'][0]['id']or x.get('extras',{}).get('id')==tc['commonAreas'][0]['id']]
assert not common and tc['heightLimits'][0]['maxFlM'] is None and tc['heightLimits'][0]['evidence']['state']=='unknown'
ob=[]
for f in n['fixtures']:
 if f['id'].startswith('fixture-fictional-atelier-facility-xfx6-'):continue
 assert f['rotation'] in (0,180)
 ob.append((f['id'],(f['x'],f['y'],f['x']+f['width'],f['y']+f['depth'])))
for wall in n['walls']:
 a,b=wall['start'],wall['end'];h=wall['thickness']/2
 # Conservative full wall rectangle including all openings; no portal crossing admission.
 ob.append((wall['id'],(min(a['x'],b['x'])-h,min(a['y'],b['y'])-h,max(a['x'],b['x'])+h,max(a['y'],b['y'])+h)))
for fixed in tc['fixedReferences']:
 xs=[x['x']for x in fixed['polygon']];ys=[x['y']for x in fixed['polygon']];ob.append((fixed['id'],(min(xs),min(ys),max(xs),max(ys))))
def to_plan(w):return w[0]+4.2,5.4-w[1]
def dbox(p,b):
 x,y=p;a,c,z,d=b
 return math.hypot(max(a-x,0,x-z),max(c-y,0,y-d))
def clear(w):
 x,y=to_plan(w)
 assert 0<x<8.4 and 0<y<10.8 and abs(w[2]-5.82)<1e-10
 inside=zone['x']<=x<=zone['x']+zone['width'] and zone['y']<=y<=zone['y']+zone['depth']
 closest=min((dbox((x,y),b),id)for id,b in ob)
 return dict(world=w,plan=[x,y],insideNativeEntryZone=inside,nearestDistanceM=closest[0],nearestId=closest[1],bodyMarginM=closest[0]-.35)
def sample(a,b,seconds):
 steps=round(seconds*120);out=[]
 for i in range(steps+1):
  u=i/steps;q=u*u*(3-2*u);w=[x+(y-x)*q for x,y in zip(a,b)];r=clear(w);r['t']=i/120;out.append(r)
 assert all(x['insideNativeEntryZone']for x in out) and min(x['bodyMarginM']for x in out)>=0
 return dict(samples=steps+1,rateHz=120,pathM=math.dist(a,b),minClearanceM=min(x['nearestDistanceM']for x in out),minimumBodyMarginM=min(x['bodyMarginM']for x in out),start=out[0],end=out[-1],maximumStepM=max(math.dist(a['world'],b['world'])for a,b in zip(out,out[1:])),recordsSHA256=H(json.dumps(out,separators=(',',':'),ensure_ascii=False).encode()))
# A3 toward W1 start (new source-only bridge; no prior actual continuity claim).
a=sample(a3,w0['position'],2.5);b=sample(w1['position'],q['position'],.5)
def aim_angles(pos,aim):
 d=[y-x for x,y in zip(pos,aim)];return math.degrees(math.atan2(d[0],d[1])),math.degrees(math.atan2(d[2],math.hypot(*d[:2])))
y0,p0=aim_angles(a3,a3aim);y1,p1=aim_angles(w0['position'],w0['aim']);y2,p2=aim_angles(w1['position'],w1['aim']);y3,p3=aim_angles(q['position'],q['aim'])
print(json.dumps(dict(terminal='SOURCE_ONLY_INTERIOR_CONNECTIVITY_PASS_ACTUAL_NEW_BRIDGES_HOLD',sourcePins=dict(native=H(native),raw=H(raw),priorStatic=H(s0),currentW1=H(w),historicalA3ReceiptSHA=H(v6b),q2PlanGit=G(q2bytes)),currentSourceTriangles=71516,rawNodeCount=len(nodes),entry=dict(native=entry,rawMetadataNode=rawEntry[0][0],rawRenderableMeshCount=0,innerZone=zone,sourceFloorNode=floor[0][0],commonAreaId=tc['commonAreas'][0]['id'],commonAreaReferencePolygon=tc['commonAreas'][0]['polygon'],commonAreaRawMatchedNodeCount=len(common),upperLimitState=tc['heightLimits'][0]['evidence']['state'],landlordApprovalKnown=False,exteriorRouteAdmission=False),sourceConservativeAABBCount=len(ob),newBridges=dict(A3_to_W1start=a,W1end_to_Q2position=b),aimAngles=dict(A3=[y0,p0],W1start=[y1,p1],W1end=[y2,p2],Q2=[y3,p3],A3toW1yawDelta=y1-y0,W1toQ2yawDelta=y3-y2,W1toQ2hardCutRequired=True),Q2OriginalSourceProjection=q2['projection'],Q2OriginalQ0Q1ActualHoldsPreserved=True,actualNewBridge=False,actualQ2=False,actualRender=False,videoAdmission=False,nativeMutation=False,exteriorRouteAdmission=False),indent=2,ensure_ascii=False))

