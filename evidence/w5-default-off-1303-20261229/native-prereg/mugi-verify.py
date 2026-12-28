"""Independent actual current1303 MUGI CAD6 + ordinary GLB exact only."""
from pathlib import Path as P
import hashlib,json,struct
D=P(__file__).resolve().parent;pin=json.loads((D/'qualification-pins.json').read_text());H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
CAD=P('/tmp/mugi-current1255-cad-w5-1303-native');O=P('/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1303-native');C0=P('/tmp/mugi-current1255-cad-w5-1301-private');O0=P('/tmp/offline-cg-result-mugi-current1255-w5-ordinary-1301-a0')
src=pin['sourceAfter'][1];native='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b';canonical='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'
assert H('/tmp/mugi-bl039-link-v1.floorplan.json')==native
for k,v in pin['priorMugiCad'].items():assert H(C0/k)==v
for k,v in pin['priorMugiOrdinary'].items():assert H(O0/k)==v
c=json.loads((CAD/'receipt.json').read_bytes());assert c['terminal']=='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY'and c['sourceInventory']['sha256']==src and c['sourceInventory']['files']==1303 and c['nativeSha']==native and c['canonicalSha']==canonical and c['semanticSourceExact']and c['criticalStorageParseDiff']==[]and c['nativeUnchanged']and c['repeatedCadBytesExact']and c['fixtureCount']==30 and c['assetCount']==16 and c['negativeSupportCases']==3 and c['support']['bottomElevation']==.85 and c['support']['status']=='grounded'
for f in ['canonical.json','parsed.json','plan.svg','plan.dxf','fixtures.csv','zones.csv']:assert (CAD/f).read_bytes()==(C0/f).read_bytes() and H(CAD/f)==c['files'][f]
s=json.loads((O/'supervisor.json').read_bytes());r=json.loads((O/'worker/receipt.json').read_bytes());raw=O/'worker/offline-diagnostic.glb';b=raw.read_bytes()
assert s['terminal']==r['terminal']=='MUGI_ORDINARY_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and s['sourceInventory']['sha256']==s['sourceAfter']['sha256']==src and s['nativeSha']==r['nativeSha']==native and s['canonicalSha']==r['canonicalSha']==canonical and s['cadReceiptSha']==H(CAD/'receipt.json')and s['workerReceiptSha']==H(O/'worker/receipt.json')
assert not any(s[k]or r[k]for k in ('rendererAdmission','videoAdmission','packageAdmission'))
assert s['outputSha']==r['output']['fileSha']==H(raw)=='a6ff44d1eae316b995491d8320b09d18fafdafeeca99494d63921ad922905a1b' and b==(O0/'worker/offline-diagnostic.glb').read_bytes()
assert not r.get('cgEvidence') and len(r['fixtureRows'])==30 and len(r['assetRoster'])==16
n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);assert not any('cgExport'in x.get('extras',{})for x in j['nodes'])
scale=[x['extras']for x in j['nodes']if x.get('extras',{}).get('selectableId')=='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'and 'importedAssetId'in x['extras']]
assert len(scale)==1 and scale[0]['importedAssetWorldBaseElevationMm']==850 and scale[0]['importedAssetRenderedTriangleCount']==1260
assert all(k not in scale[0]for k in ('importedAssetSurfaceSupportId','importedAssetSurfaceSupportVerified','importedAssetSurfaceSupportScope','importedAssetSupportLoadStatus'))
print(json.dumps(dict(terminal='PASS_W5_DEFAULT_OFF_1303_MUGI_CAD6_ORDINARY_RAW_ONLY',source=pin['sourceAfter'],nativeSHA=native,canonicalSHA=canonical,actualCadReceiptSHA=H(CAD/'receipt.json'),actualOrdinarySupervisorSHA=H(O/'supervisor.json'),actualOrdinaryRawSHA=H(raw),cad6ByteExact=True,ordinaryRawByteExact=True,rawFixtureCount=30,assetCount=16,normalZipAdmission=False,browserAdmission=False,packageAdmission=False,rendererAdmission=False,videoAdmission=False),indent=2))
