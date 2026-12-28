#!/usr/bin/env python3
"""Frozen source-bound presentation candidate only. No code execution/model regeneration/renderer."""
import argparse,hashlib,io,json,pathlib,struct,sys,zipfile
P=pathlib.Path
D=P('/tmp/w5-bread32-sidecar-v3-source')
sys.path.insert(0,'/tmp/w5-v4-private-job-bridge-source')
sys.path.insert(0,'/tmp/w5-default-off-1303-private-stage/scripts')
import walkthrough_private_v4_job as w
import walkthrough_frame_ledger_v1 as l
R=P('/tmp/offline-cg-result-mugi-current1255-w5-1301-private')
B=P('/tmp/mugi-rimg-sales-bread1-source');ACT=P('/tmp/mugi-rimg-sales-bread1-V2-actual')
OLD=P('/tmp/mugi-current1255-packaged-stock-source')
INPUT={
 'archive':(R/'worker/private-w5-diagnostic-only.zip','4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7'),
 'native':(P('/tmp/mugi-bl039-link-v1.floorplan.json'),'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'),
 'originalSidecar':(P('/tmp/w5-real-source-mugi-1301-private-prereg/mugi-bl039-3shot.floorplan-walkthrough.json'),'81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877'),
 'worker':(R/'worker/receipt.json','2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3'),
 'supervisor':(R/'supervisor.json','8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5'),
 'builder':(B/'props-V2.py','4c7610a0908b8c19acb36e8ccc582d0af06e89c9dd3d6c41c113e13baa53fab9'),
 'static':(B/'static-V2-receipt.json','2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'),
 'actual':(ACT/'receipt.json','aac04d8129ca0afd26aad8bfae8ad1462aca9e553ad770ed33cad987645934cc'),
 'mask':(ACT/'source-owner-masks.npz','e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105'),
 'audit':(P('/tmp/mugi-rimg-sales-bread1-V2-actual-independent-audit.json'),'dec7697ab263a3c3485f5ba8c8be59139d2e1dbbb61bd388606d419beac688f3'),
 'old48static':(OLD/'static-receipt.json','7559fd4851e1c91aeeb07824dca8e4f71ba59a9584a324d959c6bb2ac77a5770'),
 'old48actual':(P('/tmp/mugi-current1255-packaged-stock-actual/receipt.json'),'a992bd1a796b36075a2a6570a4c44a359fa5536896172f1b659ed0fce6e297fa'),
 'probe':(P('/tmp/w5-v4-slot48-probe-actual/receipt.json'),'c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed')}
IDS=['fixture-fictional-bakery-mugi-20261227-bread-'+x for x in 'abc']
SCENE='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
SET={'profile':w.PROFILE,'width':1280,'height':720,'samples':96,'seed':17}
SPEC={'round_roll':[.180,.125,.085],'elongated_loaf':[.218,.115,.088],'paper_sleeve':[.190,.115,.080]}
FLAGS={'enabled':False,'requiresExplicitApproval':True,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'nativePlacementAdmission':False,'inventoryAdmission':False,'priceAdmission':False,'physicalSupportAdmission':False}
def need(x,c):
 if not x:raise ValueError(c)
def H(b):return hashlib.sha256(b).hexdigest()
def C(x):return l.canonical(x)
def approx(a,b,e=2e-6):return len(a)==len(b)and all(abs(x-y)<=e for x,y in zip(a,b))
def load():
 data={}
 for k,(p,h) in INPUT.items():
  b=l.safe_read(p,w.INPUTS[k] if k in w.INPUTS else 2*1024*1024)
  need(H(b)==h,'input-sha:'+k);data[k]=b
 return data
def derive(data):
 need(set(data)==set(INPUT)and all(type(data[k])is bytes and H(data[k])==v[1]for k,v in INPUT.items()),'all-frozen-inputs')
 inp={k:data[k]for k in w.INPUTS};pins={k:INPUT[k][1]for k in w.INPUTS};job=w.preflight(inp,pins,SET)
 need(job['jobFingerprintSha256']=='be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd'and job['job']['sceneSha256']==SCENE,'job')
 scene=w.exact_zip(data['archive'])['scene.cg.glb'];need(H(scene)==SCENE,'scene')
 g=json.loads(scene[20:20+struct.unpack_from('<I',scene,12)[0]])
 n=json.loads(data['native']);s=json.loads(data['static']);a=json.loads(data['actual']);au=json.loads(data['audit']);o=json.loads(data['old48static']);oa=json.loads(data['old48actual']);probe=json.loads(data['probe'])
 need(s['sourceGLBSHA']==a['rawSHA']==SCENE and s['sourceProjectSHA']==a['nativeSourceSHA']==pins['native'] and s['sourceTriangles']==a['sourceMeta']['triangles']==102162,'bread32-source')
 need(s['terminal']=='PASS_STATIC_BREAD1_ENVELOPES_RAW_SUPPORT_ONLY_NOT_ACTUAL'and a['terminal']=='PASS_BREAD1_V2_LOCAL_ONLY_WHOLE_VISUAL_REVIEW'and au['terminal']=='PASS_BREAD1_V2_INDEPENDENT_LOCAL_ONLY_WHOLE_VISUAL_REVIEW'and not au['wholeQualityAdmission']and not au['videoAdmission'] and au['actualReceiptSHA']==H(data['actual']) and au['maskSHA']==H(data['mask']) and a['A0A1DecodedExact'] and au['A0A1DecodedExact']and au['historicalA0DecodedExact'],'historic-local-proof')
 need(all(a['sourceMasks']['gates'].values())and all(au['sourceGates'].values())and all(a['optical']['gates'].values())and all(au['opticalGates'].values()) and au['firstHitPixels']==972 and au['visible']==28,'historic-local-gates')
 need(a['sourceMeta']==probe['historical640Meta'] and probe['terminal']=='PASS_PRIVATE_V4_SLOT48_ACTUAL_SOURCE_PROBE_ONLY'and probe['sourceSha256']==SCENE,'historical-current-source-meta')
 need(o['sourceGLBSHA']==oa['sourceGLBSHA']=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'and o['sourceProjectSHA']=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858'and o['sourceProjectSHA']!=pins['native']and o['sourceTriangles']==100902 and len(o['props'])==48 and {q['host']for q in o['props']}==set(IDS),'alternate-48-not-compatible')
 need({q['role']for q in o['props']}=={'sealed_pouch','carton','covered_tray'},'alternate-48-role')
 # Both variants share nominal host IDs but raw/project/triangle identity differs.
 # No automatic rebase of historic support triangle indices.
 parent={};nodes=g['nodes']
 for i,q in enumerate(nodes):
  for ch in q.get('children',[]):need(ch not in parent,'raw-multiple-parent');parent[ch]=i
 need(g['scenes'][0]['nodes']==[0]and not any(k in nodes[0]for k in ('matrix','translation','rotation','scale')),'raw-root-transform')
 fixtures={q['id']:q for q in n['fixtures']}
 hosts=[];host_index={}
 for hid in IDS:
  f=fixtures[hid];h=s['shelves'][hid];i=h['sourceNode'];node=nodes[i];ex=node['extras'];mat=node['matrix']
  same_id={k for k,q in enumerate(nodes)if q.get('extras',{}).get('selectableId')==hid}
  imported_roots={k for k in same_id if 'importedAssetVerifiedSha256'in nodes[k].get('extras',{})}
  need(parent[i]==0 and imported_roots=={i} and len(same_id)==8 and ex['selectableId']==hid and ex['selectableType']=='fixture','host-unique-import-root')
  need(f['assetPresetId']==ex['importedAssetVerifiedPresetId']=='aichi-display-nkb120-back-open-box-shelf-reference'and ex['importedAssetVerifiedSha256']=='a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a'and ex['importedAssetSupportSurfaceStatus']==h['sourceSupportStatus']=='excluded-reference-only','host-asset-source')
  need(f['levelId']==ex['levelId']=='level_ground'and f['rotation']==0 and ex['importedAssetRotationMilliDegrees']==0 and ex['importedAssetUniformScaleMicrounits']==1000000 and [f['width'],f['depth'],f['height']]==[1.2,.6,1.5] and ex['importedAssetShelfModeledElevationsMm']==[1000,1400] and ex['importedAssetShelfElevationsStatus']=='estimated'and ex['importedAssetSupportLoadStatus']=='unverified','host-transform-source')
  need(mat[:12]==[1,0,0,0,0,1,0,0,0,0,1,0]and mat[15]==1 and approx(mat[12:15],[f['x']+.6-4.8,0,f['y']+.3-6.4])and approx(mat[12:15],[h['centerX'],0,h['centerZ']]),'host-matrix')
  # Preserve exact host subtree metadata with raw scene hash binding; no arbitrary host transform.
  desc=[]
  def walk(k):
   desc.append({'nodeIndex':k,'node':nodes[k]})
   for j in nodes[k].get('children',[]):walk(j)
  walk(i)
  descendants={v['nodeIndex']for v in desc}
  need(len(descendants)==9 and same_id<=descendants and all(v['node'].get('extras',{}).get('selectableId')in (None,hid)for v in desc),'host-all-selectable-aliases-owned-by-unique-root')
  rec={'rawSelectableAliasNodes':sorted(same_id),'hostFixtureId':hid,'nativeAssetPresetId':f['assetPresetId'],'nativeAssetVerifiedSha256':ex['importedAssetVerifiedSha256'],'nativeAssetSourceLod':ex['importedAssetVerifiedLod'],'rawNodeIndex':i,'rawParentIndex':0,'rawWorldMatrixColumnMajor':mat,'subtreeMetadataSha256':H(C(desc)),'nativePlanOriginM':[f['x'],f['y']],'sourceEnvelopeMm':h['sourceEnvelope'],'supportStatus':'excluded-reference-only','shelfElevationStatus':'estimated','supportLoadStatus':'unverified','platforms':h['platforms'],'usedByCandidate':hid!=IDS[0]}
  hosts.append(rec);host_index[hid]=rec
 need(len(s['props'])==len(a['sourceMasks']['rows'])==32,'bread32-count')
 props=[];seen=set()
 for p,ar in zip(s['props'],a['sourceMasks']['rows']):
  hid=p['host'];role=p['role'];ident=p['id'];need(hid in IDS[1:]and role in SPEC and ident.startswith('CG_ONLY_BREAD_REFERENCE_')and ident not in seen,'prop-owner-id');seen.add(ident)
  need((ar['id'],ar['role'],ar['host'])==(ident,role,hid)and p['widthDepthHeight']==SPEC[role] and ar['triangles']==(76 if role=='paper_sleeve'else 156),'prop-model')
  h=host_index[hid];plat=next(x for x in h['platforms']if x['height']==p['platformFL']);lo,hi=p['boxGlTF'];cx,cy,cz=p['centerXYZglTF'];ww,dd,hh=SPEC[role];aa,bb=plat['box']
  need(approx(lo,[cx-ww/2,cy-hh/2,cz-dd/2])and approx(hi,[cx+ww/2,cy+hh/2,cz+dd/2])and approx(p['worldBlenderCenter'],[cx,-cz,cy])and abs(lo[1]-p['platformFL']-.001)<1e-9,'prop-transform')
  need(lo[0]>=aa[0]+.018 and hi[0]<=bb[0]-.018 and lo[2]>=aa[2]+.018 and hi[2]<=bb[2]-.018 and hi[1]<=1.49,'prop-contained')
  need(approx(ar['bbox'][0],[lo[0],-hi[2],lo[1]])and approx(ar['bbox'][1],[hi[0],-lo[2],hi[1]]),'historic-blender-bbox')
  rays=p['supportRays'];dist=ar['supportRayDistancesMm'];need(len(rays)==len(dist)==9,'9-support-rays')
  for q,distance in zip(rays,dist):
   need(q['owner']==hid and q['mesh']=='wood'and q['triangle']in plat['triangleIndices']and abs(q['xyz'][1]-p['platformFL'])<1e-6 and abs(q['distance']-.002)<1e-6 and abs(distance-2)<.002,'historic-support-witness')
  for q in props:
   alo,ahi=q['worldBoxGltfM'];need(not all(min(hi[k],ahi[k])-max(lo[k],alo[k])>1e-7 for k in range(3)),'prop-overlap')
  tr=h['rawWorldMatrixColumnMajor'][12:15];local=[cx-tr[0],cy-tr[1],cz-tr[2]]
  need(approx([local[k]+tr[k]for k in range(3)],[cx,cy,cz]),'host-relative')
  props.append({'presentationObjectId':ident,'visualHostFixtureId':hid,'geometryRole':role,'roleDimensionsMWidthDepthHeight':SPEC[role],'hostLocalTranslationGltfM':local,'rotationGltfXYZW':[0,0,0,1],'scaleXYZ':[1,1,1],'worldCenterGltfM':[cx,cy,cz],'worldCenterBlenderM':p['worldBlenderCenter'],'worldBoxGltfM':p['boxGlTF'],'supportPlatformFLM':p['platformFL'],'historicRawSupportRaysSha256':H(C(rays)),'historicActualBBoxAndSupportSha256':H(C(ar))})
 need(len(seen)==32 and len([q for q in props if q['visualHostFixtureId']==IDS[1]])==16 and len([q for q in props if q['visualHostFixtureId']==IDS[2]])==16,'host-prop-roster')
 return {'schema':'floorplan-private-presentation-sidecar-bread32-replay-v1','state':'candidate-source-closure-only-not-selected','scope':'original fictional visual props; no native fixture, stock, SKU, price, budget, hygiene, capacity, manufacturer product, installation or physical support claim','source':{'jobFingerprintSha256':job['jobFingerprintSha256'],'sourceLink':job['job']['source'],'archiveSha256':pins['archive'],'sceneSha256':SCENE,'nativeRawSha256':pins['native'],'canonicalSha256':job['job']['canonicalSha256'],'frameManifestSha256':job['frameManifestSha256'],'referenceFrameIdentitySha256':job['frames'][48]['frameIdentitySha256'],'configurationSha256':probe['configurationSha256'],'sourceGraphSha256':probe['sourceGraphSha256']},'replay':{'approvedImplementationProfile':'existing-fixed-bread1-v2-code-not-yet-authorized-for-w5','builderSha256':H(data['builder']),'staticReceiptSha256':H(data['static']),'actualReceiptSha256':H(data['actual']),'actualMaskSha256':H(data['mask']),'independentReceiptSha256':H(data['audit']),'historicalVisualScope':{'resolution':[640,360],'samples':32,'visibleObjects':28,'firstHitPixels':972,'A0A1DecodedExact':True,'wholeQualityAdmission':False},'generatedAssetFiles':0,'geometryRoleCount':3,'noExternalResources':True,'freshActualW5ReplayRequired':True},'hosts':hosts,'props':props,'rejectedAlternate':{'profile':'previous-48-sealed-packages','sourceRawSha256':o['sourceGLBSHA'],'nativeRawSha256':o['sourceProjectSHA'],'triangles':o['sourceTriangles'],'count':48,'sameNominalHostIds':True,'eligibleForCurrentReplay':False,'reason':'different exact native/scene source (pre-BL039); no silent rebase, ray or transform reuse'},**FLAGS}
def verify(candidate,expected):
 need(type(candidate)is dict and C(candidate)==C(expected),'sidecar-closure-not-exact');return True
def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['derive','verify']);p.add_argument('--sidecar',type=P);a=p.parse_args()
 try:
  e=derive(load())
  if a.mode=='derive':need(a.sidecar is None,'derive-no-input-sidecar');v=e
  else:
   need(a.sidecar is not None,'sidecar-required');raw=l.safe_read(a.sidecar,2*1024*1024);candidate=l.strict_json(raw,'sidecar-json');verify(candidate,e);v={'terminal':'PASS_PRIVATE_BREAD32_SOURCE_CLOSURE_ONLY','candidateFileSha256':H(raw),'candidateCanonicalSha256':H(C(e)),'sourceSceneSha256':SCENE,'hosts':len(e['hosts']),'props':len(e['props']),'historicalVisibleObjects':28,'historicalFirstHitPixels':972,'alternate48Eligible':False,'rendererExecution':False,**FLAGS}
  print(json.dumps(v,ensure_ascii=False,sort_keys=True,indent=2));return 0
 except Exception as x:
  print(json.dumps({'terminal':'HOLD_PRIVATE_PRESENTATION_SIDECAR','reason':str(x),'rendererExecution':False,**FLAGS},sort_keys=True));return 2
if __name__=='__main__':raise SystemExit(main())
