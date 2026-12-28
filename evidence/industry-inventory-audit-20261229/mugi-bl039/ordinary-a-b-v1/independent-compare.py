import json,struct,pathlib,hashlib,sys
P=pathlib.Path('/tmp');a=P/'offline-cg-result-mugi-current1255-bl039-ordinary-a-v1';b=P/'offline-cg-result-mugi-current1255-bl039-ordinary-b-v1';f='worker/offline-diagnostic.glb';aa=(a/f).read_bytes();bb=(b/f).read_bytes();assert aa==bb
H=lambda data:hashlib.sha256(data).hexdigest()
assert H(aa)=='a6ff44d1eae316b995491d8320b09d18fafdafeeca99494d63921ad922905a1b'
fields=['importedAssetSurfaceSupportId','importedAssetSurfaceSupportVerified','importedAssetSurfaceSupportScope','importedAssetSupportLoadStatus'];lanes=[]
for stage,count,inventory in [(a,1255,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'),(b,1257,'b7e161f9421bdbd0057afbfd68c06fe47cfd8ba9431e1b225c67d4d25105a4a9')]:
 r=json.loads((stage/'supervisor.json').read_bytes());assert r['terminal']=='MUGI_ORDINARY_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and r['sourceInventory']['files']==count and r['sourceInventory']['sha256']==inventory and r['outputSha']==H(aa) and r['nativeSha']=='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
 x=(stage/f).read_bytes();n=struct.unpack_from('<I',x,12)[0];j=json.loads(x[20:20+n]);root=next(x for x in j['nodes'] if x.get('extras',{}).get('selectableId')=='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1' and 'importedAssetId' in x['extras']);e=root['extras']
 assert not any(k in e for k in fields) and not any('cgExport' in z.get('extras',{}) for z in j['nodes'])
 assert e['importedAssetPlacementBaseElevationMm']==850 and e['importedAssetWorldBaseElevationMm']==850 and e['importedAssetRenderedTriangleCount']==1260 and e['importedAssetVerifiedSha256']=='7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924'
 lanes.append({'path':str(stage),'inventory':r['sourceInventory'],'nativeSha':r['nativeSha'],'outputSha':H(x),'bytes':len(x),'absentFourFields':fields,'cgExportAbsent':True,'sourceReceipts':{str(p.relative_to(stage)):H(p.read_bytes())for p in sorted(stage.rglob('*'))if p.is_file()}})
print(json.dumps({'terminal':'MUGI_BL039_ORDINARY_A_B_RAW_EXACT','sameBytes':True,'aliasBtoA':True,'lanes':lanes,'rendererAdmission':False,'installationAdmission':False,'publicUIAdmission':False},ensure_ascii=False,indent=2))
