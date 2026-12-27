"""KPA2 exact passive source; reuse original fictional context role template, fresh geometry/optics verification only."""
import pathlib,hashlib,json,struct,math,itertools,numpy as np
R=pathlib.Path(__file__).resolve().parent;root=R.parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pr=root/'cafe-E-KPA2-MUGI-native-front-design.floorplan.json';glb=pathlib.Path('/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb');receipt=glb.parent.parent/'compare.json';template=pathlib.Path('/tmp/site1-b2-actual-driver/site1-b2-sidecar.json')
assert H(pr)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc' and H(glb)=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1' and H(receipt)=='6d8019051812b2cce1b554183a6ef03d72374275a472926d36b84982b6b52987' and H(template)=='264381f975e230247aa6ae4de12f9b24366309e912b9bcd90141ca810f268e65'
s=json.loads(pr.read_bytes());r=json.loads(receipt.read_bytes());t=json.loads(template.read_bytes());assert r['status']=='PASS_PUBLIC_PASSIVE_CEILING_ONLY' and len(s['fixtures'])==40 and len(s['assets'])==14 and not s.get('tenantContext') and not s.get('siteContext')
assert s['project']['frontage']==9 and s['project']['depth']==11.5 and s['project']['facade']['signText']=='MORNING LIGHT';ee=next(o for o in s['openings']if o['id']=='opening-fictional-cafe-morning-light-entry');assert (ee['offset'],ee['width'],ee['height'],ee['sillHeight'],ee['operation'],ee['leafCount'])==(5.05,1.6,2.1,0,'sliding',2) and 'leafAppearance'not in ee
blob=glb.read_bytes();magic,ver,total,n,typ=struct.unpack_from('<4sIIII',blob);assert(magic,ver,total,typ)==(b'glTF',2,len(blob),0x4e4f534a);g=json.loads(blob[20:20+n]);cursor=20+n;size,typ=struct.unpack_from('<II',blob,cursor);assert typ==0x004e4942 and cursor+8+size==len(blob);bin=blob[cursor+8:]
assert(len(g['nodes']),len(g['meshes']))==(1287,1026);rows=[];seen=set()
def walk(i,parent):
 assert i not in seen;seen.add(i);nd=g['nodes'][i];assert not any(k in nd for k in ('translation','rotation','scale','skin'))
 w=parent@np.asarray(nd.get('matrix',np.eye(4).flatten(order='F'))).reshape(4,4).T;assert np.array_equal(w[3],[0,0,0,1])
 if 'mesh'in nd:
  pts=[]
  for q in g['meshes'][nd['mesh']]['primitives']:
   a=g['accessors'][q['attributes']['POSITION']];v=g['bufferViews'][a['bufferView']];assert a['type']=='VEC3' and a['componentType']==5126 and 'sparse'not in a;start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',12);assert stride>=12 and start+max(0,a['count']-1)*stride+12<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
   raw=np.ndarray((a['count'],3),dtype='<f4',buffer=bin,offset=start,strides=(stride,4));assert np.isfinite(raw).all();pts.append(raw@w[:3,:3].T+w[:3,3])
  p=np.concatenate(pts);rows.append((i,nd.get('name'),p.min(0),p.max(0),nd.get('extras',{})))
 for c in nd.get('children',[]):walk(c,w)
for i in g['scenes'][g['scene']]['nodes']:walk(i,np.eye(4))
assert len(seen)==1287 and len(rows)==1104
floor=[x for x in rows if x[0]==2 and x[1]=='Shell_Floor'];assert len(floor)==1 and np.allclose(np.r_[floor[0][2],floor[0][3]],[-4.5,-.16,-5.75,4.5,0,5.75],atol=1e-5,rtol=0)
low=[x for x in rows if x[2][1]<-.001];assert [x[0]for x in low]==[2]
roles=t['roles'];assert len(roles)==6 and t['geometryBudget']=={'roles':6,'materials':6,'meshObjects':6,'boxParts':6,'planeParts':1,'triangles':74};boxes=[(x['role'],np.array(b)/1000)for x in roles if x['shape']=='closed-box-parts'for b in x['boundsMm']];assert len(boxes)==6
ov=lambda a,b:np.minimum(a[1],b[1])-np.maximum(a[0],b[0]);assert all(not np.all(ov(a[1],b[1])>0)for a,b in itertools.combinations(boxes,2));penetrations=[(i,n,role)for i,n,lo,hi,e in rows for role,box in boxes if np.all(ov([lo,hi],box)>0)];assert not penetrations,penetrations[:10];gap=float(floor[0][2][1]+.16);assert 0<=gap<.00001
corners=np.concatenate([np.array(list(itertools.product(*zip(lo,hi))))for _,_,lo,hi,_ in rows]);hF=2*math.atan(36/(2*40));vF=2*math.atan((36*9/16)/(2*40))
def project(c,eye,target):
 eye=np.array([eye[0]-4.5,eye[2],eye[1]-5.75]);target=np.array([target[0]-4.5,target[2],target[1]-5.75]);f=target-eye;f/=np.linalg.norm(f);right=np.cross(f,[0,1,0]);right/=np.linalg.norm(right);up=np.cross(right,f);q=c-eye;D=q@f;assert min(D)>.05;uv=np.stack([.5+(q@right)/(2*D*math.tan(hF/2)),.5+(q@up)/(2*D*math.tan(vF/2))],axis=1);b=[uv.min(0).tolist(),uv.max(0).tolist()];return {'boundsBottomOrigin':b,'margin':float(min(*b[0],*(1-np.array(b[1])))),'nearDepthM':float(D.min())}
# Future independently rendered exterior storyboard. One fixed eye-level centered framing first.
shot={'id':'KPA2-E-EX1-front40','planEyeM':[4.5,24.75,1.62],'planTargetM':[4.5,11.5,1.62],'lensMm':40,'sensorMm':36,'horizontalFovDeg':math.degrees(hF),'verticalFovDeg':math.degrees(vF),'nearClipM':.05,'purpose':'fully visible facade, actual native closed entry and windows, lettering and grounding'};projection=project(corners,shot['planEyeM'],shot['planTargetM']);assert projection['margin']>=.08
primary_sign=[x for x in rows if x[4].get('primaryFacade') and x[4].get('facadeRole') in ('signage-glyph-face','signage-glyph-return')];assert primary_sign and all(x[4].get('facadeSignText')=='MORNING LIGHT'for x in primary_sign);sign_corners=np.concatenate([np.array(list(itertools.product(*zip(x[2],x[3]))))for x in primary_sign]);sign_projection=project(sign_corners,shot['planEyeM'],shot['planTargetM'])
context={'schema':'floorplan-fictional-presentation-context-E-KPA2-site-v1','classification':'explicit fictional CG-only context, not real site or construction/tenant','source':{'projectSHA256':H(pr),'cgGLBSHA256':H(glb),'passivePublicReceiptSHA256':H(receipt),'coordinateUnit':'mm','axes':t['source']['axes']},'referenceRoleSource':{'SITE1B2DescriptorSHA':H(template),'referenceUse':'role template and dimensions only; independently verified E actual source fit, not D/old building import'},'scope':'fictional E KPA2 standalone opt-in only, no layout/model/ordinary export change','roles':roles,'geometryBudget':t['geometryBudget'],'sourceSlabReference':t['sourceSlabReference'],'entryReference':t['entryReference'],'notIncluded':t['notIncluded']}
proof={'terminal':'KPA2_EXTERIOR_SITE_SOURCE_STATIC_PASS_ONLY','projectSHA':H(pr),'glbSHA':H(glb),'sourceNodeCount':1287,'sourceMeshResources':1026,'sourceMeshBounds':len(rows),'sourceSitePairChecks':len(rows)*6,'siteBoxPairChecks':15,'positiveOverlapCount':0,'slabSupportGapM':gap,'onlyBelowFLSourceNode':2,'sourceCornerCount':len(corners),'shot':shot,'projection':projection,'primarySignSourceRows':len(primary_sign),'primarySignGlyphIndexes':sorted(set(x[4]['facadeSignGlyphIndex']for x in primary_sign)),'primarySignProjection':sign_projection,'actualRender':'NOT_RUN','actualBvh':'NOT_RUN','scope':'raw source actual AABB geometry conservatively projected, no optical visual or survey/egress/accessibility compliance'}
for p,d in [(R/'E-KPA2-B2-context.json',context),(R/'static-exterior-site-receipt.json',proof)]:
 assert not p.exists();p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(proof,indent=2,ensure_ascii=False))
