"""Read-only historical slot48 owner-mask / GLB JSON declared bounds audit.
No Blender, no new rays/scene mesh decode, no render or source mutation.
"""
import argparse,base64,collections,gzip,hashlib,io,itertools,json,math,struct,zipfile
from pathlib import Path
H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,k):
 if not v:raise ValueError(k)
PINS={
 "archive":"4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7",
 "native":"fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b",
 "capture":"72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986",
 "png":"e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7",
 "maskGzip":"f785ab85ccec7c192e3b79a4e2ae8cb82333d53012b6d1d2ce5475ceba14164a",
 "maskRaw":"afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59",
 "scene":"c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09",
 "breadReceipt":"aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc"}
def fh(p):
 h=hashlib.sha256()
 with Path(p).open('rb')as f:
  for b in iter(lambda:f.read(65536),b''):h.update(b)
 return h.hexdigest()
def readj(p,sha):
 b=Path(p).read_bytes();need(H(b)==sha,'json-pin');return json.loads(b)
def mul(a,b):
 return [sum(a[4*k+i]*b[4*j+k]for k in range(4))for j in range(4)for i in range(4)]
identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def point(m,p):
 g=[sum(m[4*k+i]*p[k]for k in range(3))+m[12+i] for i in range(3)]
 return (g[0],-g[2],g[1]) # glTF to Blender
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def union(bb,pts):
 for p in pts:
  for i,x in enumerate(p):
   bb[i]=min(bb[i],x);bb[i+len(p)]=max(bb[i+len(p)],x)
def empty(dim):return [math.inf]*dim+[-math.inf]*dim
def rounded(v):return [round(x,6)for x in v]
def main():
 p=argparse.ArgumentParser();p.add_argument('--archive',required=True);p.add_argument('--native',required=True);p.add_argument('--capture',required=True);p.add_argument('--png',required=True);p.add_argument('--mask-base64',required=True);p.add_argument('--bread',required=True);p.add_argument('--bread-independent',required=True);a=p.parse_args()
 need(fh(a.archive)==PINS["archive"]and fh(a.png)==PINS["png"],'archive-png-pin')
 native=readj(a.native,PINS["native"]);capture=readj(a.capture,PINS["capture"]);bread=readj(a.bread,PINS["breadReceipt"])
 b_ind_raw=Path(a.bread_independent).read_bytes();b_ind=json.loads(b_ind_raw)
 need(b_ind["actualReceiptSHA"]==PINS["breadReceipt"]and b_ind["terminal"]=="PASS_BREAD1_V2_INDEPENDENT_LOCAL_ONLY_WHOLE_VISUAL_REVIEW"and b_ind["wholeQualityAdmission"]is False,'prior-bread-independent-binding')
 need(bread["nativeSourceSHA"]==PINS["native"]and bread["rawSHA"]==PINS["scene"]and bread["sourceMeta"]==capture["historical640Meta"],"same-source-old-640")
 need(capture["sourceSha256"]==PINS["scene"]and capture["owner"]["maskSha256"]==PINS["maskRaw"],"capture-source")
 names=capture["owner"]["ownerNames"];W,Ht=1280,720
 need(capture["owner"]["shape"]==[Ht,W]and len(names)==len(set(names)),'owner-profile')
 comp=base64.b64decode(''.join(a.mask_base64.split()),validate=True)
 need(len(comp)==9239 and H(comp)==PINS["maskGzip"]and hashlib.sha1(b'blob '+str(len(comp)).encode()+b'\0'+comp).hexdigest()=="e7a46372acd663f409689c66a618089e3dc774a4",'compressed-owner-mask')
 masks=collections.Counter();bboxes={}
 h=hashlib.sha256()
 with gzip.GzipFile(fileobj=io.BytesIO(comp))as f:
  for y in range(Ht):
   b=f.read(W*2);need(len(b)==W*2,'owner-mask-row');h.update(b)
   row=struct.unpack('<'+str(W)+'h',b)
   for x,i in enumerate(row):
    need(0<=i<len(names),'owner-mask-index')
    k=names[i];masks[k]+=1
    if k not in bboxes:bboxes[k]=[x,y,x+1,y+1]
    else:
     r=bboxes[k];r[0]=min(r[0],x);r[1]=min(r[1],y);r[2]=max(r[2],x+1);r[3]=max(r[3],y+1)
  need(f.read(1)==b'','owner-mask-trailing')
 need(h.hexdigest()==PINS["maskRaw"]and sum(masks.values())==W*Ht,'raw-owner-mask-pin')
 need(all(masks[k]==v for k,v in capture["owner"]["subjectPixels"].items()),'old-subject-counts')
 # Stream exact source SHA, parse declared JSON only; no vertex/index BIN decode.
 h=hashlib.sha256()
 with zipfile.ZipFile(a.archive)as z, z.open('scene.cg.glb')as f:
  hd=f.read(20);need(len(hd)==20,'glb-hdr');h.update(hd)
  magic,ver,length,n,kind=struct.unpack('<4sIII4s',hd)
  need((magic,ver,length,n,kind)==(b'glTF',2,10616772,3536016,b'JSON'),'exact-glb-hdr')
  b=f.read(n);need(len(b)==n,'glb-json-size');h.update(b);g=json.loads(b)
  for b in iter(lambda:f.read(65536),b''):h.update(b)
 need(h.hexdigest()==PINS["scene"],'raw-scene-pin')
 need(g['scenes'][g['scene']]['nodes']==[0]and len(g['nodes'])==1211,'scene-roster')
 needed={x['id']:x for x in native['fixtures']};types={x['id']:x for x in native['fixtureTypes']};assets={x['id']:x for x in native['assets']}
 need(len(needed)==30,'native-fixtures')
 # Exact authored camera pose from original capture. Source boxes are conservative
 # accessor min/max metadata transformed per primitive, not vertices or new ray probes.
 pose=capture["slot"]["pose"];eye=pose["blenderEyeM"];forward=pose["blenderForward"];up=pose["blenderUp"];right=cross(forward,up)
 tan=36/(2*24);vt=tan*Ht/W;near=.05;far=1000.
 eps=1e-6
 res={k:{"primitiveCount":0,"primitiveBoxesPossiblyInFrustum":0,"nodeTrianglesDeclared":0,
         "worldAabb":empty(3),"projectedPositiveDepthCornersPx":empty(2),"nearCrossingOrBehind":False}for k in needed}
 seen=set();imports={};alltris=0;triangle_mode_prims=0
 def visit(i,m,own):
  nonlocal alltris,triangle_mode_prims
  need(i not in seen,'glb-node-revisit');seen.add(i);x=g['nodes'][i]
  need(not any(k in x for k in ('translation','rotation','scale')),'unexpected-trs')
  local=x.get('matrix',identity);need(len(local)==16,'node-matrix')
  world=mul(m,local);ex=x.get('extras',{});own=ex.get('selectableId',own)
  if 'importedAssetId'in ex:
   need(own in needed and own not in imports,'imported-root-owner')
   imports[own]={k:ex.get(k)for k in ('importedAssetId','importedAssetVerifiedPresetId','importedAssetVerifiedSha256','importedAssetVerifiedLod','importedAssetScalePolicy','importedAssetUniformScaleMicrounits','importedAssetManufacturerNominalBodyMm','importedAssetTargetEnvelopeMm','importedAssetSourceBoundsMm','importedAssetRenderableMeshCount','importedAssetRenderedTriangleCount','importedAssetShelfCount','importedAssetShelfDepthMm','importedAssetTrayDepthMm','importedAssetShelfPitchMm','importedAssetShelfModeledElevationsMm','importedAssetShelfElevationsStatus','importedAssetSupportSurfaceStatus','importedAssetSupportLoadStatus','importedAssetState','importedAssetFinishStatus')}
  if 'mesh'in x:
   for pr in g['meshes'][x['mesh']]['primitives']:
    if pr.get('mode',4)!=4:continue # lines not actual triangle owner evidence
    ac=g['accessors'][pr['attributes']['POSITION']]
    count=g['accessors'][pr['indices']]['count'] if 'indices'in pr else ac['count']
    need(count%3==0,'triangle-count');alltris+=count//3;triangle_mode_prims+=1
    if own not in needed:continue
    lo,hi=ac['min'],ac['max'];need(len(lo)==len(hi)==3 and all(l<=h for l,h in zip(lo,hi)),'accessor-declared-bounds')
    pts=[point(world,q)for q in itertools.product(*zip(lo,hi))]
    vv=[]
    for q in pts:
     d=[x-y for x,y in zip(q,eye)];vv.append((dot(d,right),dot(d,up),dot(d,forward)))
    outside=any(all(fn(x,y,z)<-eps for x,y,z in vv)for fn in (
     lambda x,y,z:z-near,lambda x,y,z:far-z,lambda x,y,z:x+tan*z,lambda x,y,z:tan*z-x,
     lambda x,y,z:y+vt*z,lambda x,y,z:vt*z-y))
    r=res[own];r['primitiveCount']+=1;r['nodeTrianglesDeclared']+=count//3
    r['primitiveBoxesPossiblyInFrustum']+=not outside
    union(r['worldAabb'],pts)
    if not outside:
     positive=[(W*(.5+x/(2*tan*z)),Ht*(.5-y/(2*vt*z)))for x,y,z in vv if z>near]
     if positive:union(r['projectedPositiveDepthCornersPx'],positive)
     if any(z<=near for x,y,z in vv):r['nearCrossingOrBehind']=True
  for ch in x.get('children',[]):visit(ch,world,own)
 visit(0,identity,None)
 need(set(imports)==set(needed)and all(r['primitiveCount']>0 for r in res.values()),'all-native-fixtures-scene-mesh')
 rows=[];summary=collections.Counter()
 for k,x in needed.items():
  r=res[k];imp=imports[k];aid=types[x['fixtureTypeId']]['assetModelId']
  need(aid in assets and imp['importedAssetId']==aid and x['assetPresetId']==imp['importedAssetVerifiedPresetId'],'native-source-asset-link')
  n=masks[k]
  if n:cl='actual_primary_first_hit_visible'
  elif r['primitiveBoxesPossiblyInFrustum']==0:cl='outside_by_conservative_declared_primitive_boxes'
  else:cl='zero_primary_first_hit_possible_frustum_occluded_or_subpixel_unresolved'
  need(k in names,'actual-owner-roster')
  box=r['projectedPositiveDepthCornersPx'];box=rounded(box)if all(math.isfinite(v)for v in box)else None
  rows.append({"fixtureId":k,"model":x.get('model'),"name":x['name'],"placementMode":x.get('placementMode'),
               "preset":x['assetPresetId'],"assetId":aid,"manufacturerSource":x.get('sourceUrl'),
               "nativeDimensionsMm":[x['width']*1000,x['depth']*1000,x['height']*1000],
               "importedRootEvidence":imp,"declaredPrimitiveCount":r['primitiveCount'],
               "declaredTriangleCount":r['nodeTrianglesDeclared'],"primBoxesPossiblyFrustum":r['primitiveBoxesPossiblyInFrustum'],
               "declaredWorldAabbBlenderM":rounded(r['worldAabb']),
               "projectedPositiveDepthCornerBoundsPx":box,"projectionHasNearCrossing":r['nearCrossingOrBehind'],
               "actualFirstHitPixels":n,"actualFirstHitBBoxPxHalfOpen":bboxes.get(k),"classification":cl})
  summary[cl]+=1
 # Existing prior CGI bread proof is not in slot48 raw scene, and not a new test.
 sm=bread["sourceMasks"];props=sm["rows"];d=[x for row in props for x in row['supportRayDistancesMm']]
 need(len(props)==32 and len(d)==288 and b_ind["visible"]==28 and sum(sm["counts"])==972 and
      all(sm["gates"].values())and b_ind["maskSHA"]==sm["maskSHA"],'prior-bread-proof')
 need(not any("CG_ONLY_BREAD_REFERENCE"in x.get('name','')for x in g['nodes']),'unexpected-dressing-in-source')
 hostprops={}
 for k in sorted(set(row['host']for row in props)):
  rr=[row for row in props if row['host']==k]
  hostprops[k]={"props":len(rr),"priorVisible":sm['visibleByHost'][k],"priorFirstHitPixels":sm['pixelsByHost'][k],
                "actualSlot48HostFirstHitPixels":masks[k],"propTriangles":sum(row['triangles']for row in rr)}
 # Diagnostic only: previous actual 640 profile camera, no new Slot48 placement/mask/quality.
 out={"terminal":"PASS_READONLY_HISTORICAL_SLOT48_MASK_AND_DECLARED_GLTF_BOX_AUDIT_ONLY",
      "scope":"exact archived primary-ray owner mask counts; raw GLB JSON declared accessor boxes transformed/projection only, not vertex scan/new rays. Zero count with possible frustum is not proven occlusion. No render, physical/optical/quality/native adoption.",
      "inputsSHA":PINS,"sourceRootImportedFixtureCount":g['nodes'][0]['extras']['importedFixtureCount'],
      "nativeFixtures":30,"sourceAssetLinkedFixtures":len(imports),"missingNativeFixtureGeometryCount":0,
      "historicalOwnerNameCount":len(names),"actualMaskPixels":W*Ht,"geometryTriangleCountHistorical":capture['owner']['triangles'],
      "rawDeclaredTriangleCount":alltris,"rawTrianglePrimitiveInstances":triangle_mode_prims,
      "sourceNodeCount":len(seen),"sourceOwnerMaskSubjectCounts":capture['owner']['subjectPixels'],
      "disposition":dict(summary),"actualOwnerCounts":{k:masks[k]for k in names},
      "actualOwnerBoxesHalfOpen":{k:bboxes.get(k)for k in names},
      "fixtureRows":rows,"breadCandidate":{"kind":"existing generated CG-only bread silhouettes on NKB supports; no extra model count",
      "existingReceiptSHA":PINS["breadReceipt"],"existingIndependentAuditSHA":H(b_ind_raw),
      "sourceIdentityExact":True,"existingActualProfile":"640x360/32 spp distinct prior fixed sales camera/rig; not slot48 1280x720/96",
      "priorLocalActualA0A1DecodedExact":bread["A0A1DecodedExact"],"priorHistoricalA0DecodedExact":b_ind["historicalA0DecodedExact"],
      "priorProps":len(props),"priorVisible":b_ind["visible"],"priorFirstHitPixels":b_ind["firstHitPixels"],
      "priorSupportRayCount":len(d),"priorSupportDistanceMmRange":[min(d),max(d)],
      "priorPropCountsByHost":hostprops,"priorVisibleByRole":sm["visibleByRole"],
      "priorPropMaskSHA":sm["maskSHA"],"priorSupportStatus":bread["sourceSupportStatus"],
      "priorOptical":b_ind["optical"],"newSlot48PropProjection":False,"newCGRender":False,"wholeQualityAdmission":False},
      "newRenderer":False,"newRayProbe":False,"nativeMutation":False,"registeredAssetCountMutation":False,"queueMutation":False,
      "sourceAccepted":False,"physicalAdmission":False,"videoAdmission":False,"qualityAdmission":False}
 print(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False))
if __name__=='__main__':main()
