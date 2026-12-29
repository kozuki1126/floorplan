"""Independent raw byte audit for isolated and composed catalog-support v2."""
from pathlib import Path as P
import argparse,hashlib,json,re
H=lambda b:hashlib.sha256(b).hexdigest()
OLD=json.loads("[{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0.log\",\"bytes\":1506,\"sha256\":\"77c50309e8a94cdda683c4fbd298ecc163daa152da7bf25ff956dfacabf6e98a\",\"git\":\"e8f829c9f52c1e67e94eab9075304ebffe105c70\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-B.log\",\"bytes\":1116,\"sha256\":\"eb23ce7eedbc17a2df8d4692da7b18b610290be56078910958193d4a847f8397\",\"git\":\"291de7d0799e6ec60e2b2b02c70ddff6a2ec028f\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/receipt.json\",\"bytes\":1625,\"sha256\":\"6073683822d3d5003e125bed51544a97d3bc0ca209e5a85e798cfd8b14edc5b4\",\"git\":\"9c2ad827ce67304c3430660480708f2ffcb21ce7\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/yoru/ordinary-plan.svg\",\"bytes\":73154,\"sha256\":\"35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296\",\"git\":\"e5b80b73b2ea3b7e995f096b3495274067aa44bd\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/yoru/plan.dxf\",\"bytes\":53163,\"sha256\":\"831005b891ceff3673c061dc4c7a81003bcd1b3896b73761734a38c561246802\",\"git\":\"dd1838edca689944721b0baee455879323a739ae\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/yoru/native.json\",\"bytes\":49032,\"sha256\":\"e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1\",\"git\":\"3f21638a8d009b7aa16ad5784786c09f4a9fb93c\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/yoru/fixtures.csv\",\"bytes\":9795,\"sha256\":\"09e1a5b3e274f93ff84cb975ab03bd9234d7bdd88f62cb9e2020f3df72e32cb0\",\"git\":\"cfd760eaf4528cf14ac17537a25b75ea8f75d0e5\"},{\"path\":\"/tmp/catalog-support-compact1319-native-raw-A0/yoru/zones.csv\",\"bytes\":860,\"sha256\":\"31aa881153c4922833cbe030fb2185670dbbf7572983dc8477ab67a48461564b\",\"git\":\"53100fb62e713011b2d7ef1b3eec1ac0dacce625\"}]")
ATELIER=json.loads("{\"ordinary-plan.svg\":{\"bytes\":73739,\"sha256\":\"0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42\"},\"plan.dxf\":{\"bytes\":42606,\"sha256\":\"9f55616587f20aca76b9e71011c3a32cdd1f36b618840b4cd9e1e5080e6bcaa4\"},\"fixtures.csv\":{\"bytes\":5417,\"sha256\":\"4cf63e7ed837b09ffd9188a1f1779eac29dfc0dbb465f702d21656e15ec71044\"},\"zones.csv\":{\"bytes\":1318,\"sha256\":\"7450653271f26060092513b610b36f4af40f461bc974514c2224f4a80f121f4e\"},\"native.json\":{\"bytes\":36719,\"sha256\":\"e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc\"}}")
ERROR='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
ISOB=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'];ISOC=[1319,'b265f62c0158a0f59a62e4a74444c1d992d7b79e61830f5ab69bcc5ea772d123']
GHOST=[1327,"ac2eb0d36dba155b2d612796e79b199d9b83db8b4c27e01385b40cebf4c5f3e7"];COMBO=[1329,"8f62b4be2e3e5e40dc2180107a4f025de0699c41cbe5016807dd4e5af6acc5af"]
CASES={'yoru':'c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8','atelier':'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0','hibiki':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'}
FOUR={'plan.dxf','native.json','fixtures.csv','zones.csv'}
def prefix(lane):return P('/tmp/catalog-support-compact1319-native-raw-v2'if lane=='isolated'else'/tmp/catalog-support-compact-chain-combined1329-native-raw-v2')
def mode_source(lane,mode):return (ISOC if mode=='B'else ISOB)if lane=='isolated'else(COMBO if mode=='B'else GHOST)
def preserve():
 for x in OLD:
  b=P(x['path']).read_bytes();assert len(b)==x['bytes']and H(b)==x['sha256']and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==x['git']
 assert not P('/tmp/catalog-support-compact1319-native-raw-B').exists()
def arm(lane,mode):
 p=P(str(prefix(lane))+'-'+mode);raw=(p/'receipt.json').read_bytes();r=json.loads(raw);assert r['terminal']=='CATALOG_SUPPORT_RAW_V2_'+lane.upper().replace('-','_')+'_'+mode+'_PASS_ONLY'and r['lane']==lane and r['mode']==mode and r['source']==mode_source(lane,mode)
 lp=P(str(p)+'.log');log=lp.read_text();assert re.search(r'Test Files\s+1 passed \(1\)',log)and re.search(r'Tests\s+1 passed \(1\)',log)
 assert r['expectedFiles']==14 and r['expectedPositiveSVG']==2 and r['expectedNegativeSVG']==1 and r['oldA0HoldPreserved']
 assert not any(r[k]for k in ['actualBrowser','uiEventActual','realDownload','pdfActual','glbActual','zipActual','publicActivation','adoption'])
 assert [x['case']for x in r['cases']]==list(CASES)
 assert {f.name for f in p.iterdir()}==set(CASES)|{'receipt.json'}
 out={}
 for x in r['cases']:
  k=x['case'];assert x['pass']and x['sourceUnchanged']and x['documentUnchanged']and x['inputSHA']==CASES[k]
  expected=FOUR if k=='hibiki'else FOUR|{'ordinary-plan.svg'}
  assert set(x['files'])==expected and {f.name for f in (p/k).iterdir()}==expected
  assert x['ordinarySVGStatus']==('EXACT_HOLD_NO_SVG'if k=='hibiki'else'SVG_WRITTEN')
  if k=='hibiki':assert x['errorMessage']==ERROR and x['noSvgOutput'] and not(p/k/'ordinary-plan.svg').exists()
  else:assert x['errorMessage'] is None
  for n,v in x['files'].items():
   f=p/k/n;assert f.is_file()and not f.is_symlink();b=f.read_bytes();assert len(b)==v['bytes']and H(b)==v['sha256']
   if k=='yoru':assert b==P('/tmp/catalog-support-compact1319-native-raw-A0/yoru') .joinpath(n).read_bytes()
   if k=='atelier':assert v==ATELIER[n]
   out[(k,n)]=b
  assert (mode=='A0'or x['directExactA0'])and (lane=='isolated'or x['directExactIsolatedA0'])
 return r,out,{'receiptSHA256':H(raw),'logSHA256':H(lp.read_bytes())}
def lane_gate(lane):
 arr=[arm(lane,k)for k in ['A0','B','A1']];first=arr[0]
 assert all(a[1]==first[1]for a in arr)and len(first[1])==14
 cs=[(x['case'],x['canonicalSHA'],x['inputSHA'],x['nativeRevision'])for x in first[0]['cases']]
 assert all([(x['case'],x['canonicalSHA'],x['inputSHA'],x['nativeRevision'])for x in a[0]['cases']]==cs for a in arr)
 return first[1],{k:x[2]for k,x in zip(['A0','B','A1'],arr)}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('lane',choices=['chain-combined']);lane=p.parse_args().lane
 preserve();raw,receipts=lane_gate(lane);cross=False
 if lane=='chain-combined':
  ip=P(str(prefix('isolated'))+'-independent.json');assert H(ip.read_bytes())=='f73aa0c6ebc55c01b1f30b604bb79f3a5eef7da414a6378f77d8ee29987c7563'
  old,_=lane_gate('isolated');assert raw==old;cross=True
 out=P(str(prefix(lane))+'-independent.json')
 with out.open('x')as f:json.dump({'terminal':'CATALOG_SUPPORT_RAW_V2_'+lane.upper().replace('-','_')+'_ABA_RAW_PASS_ONLY','sourceBase':mode_source(lane,'A0'),'candidate':mode_source(lane,'B'),'receipts':receipts,'actualRawFilesPerArm':14,'directExactA0BA1':True,'positiveSvgCases':2,'negativeExactHibikiNoSvg':True,'fourOutputsAllThree':True,'crossExactIsolatedA0':cross,'oldFirstHoldPreserved':True,'actualBrowser':False,'uiEventActual':False,'realDownload':False,'pdfActual':False,'glbActual':False,'zipActual':False,'publicActivation':False,'adoption':False},f,indent=2);f.write('\n')
 print('CATALOG_SUPPORT_RAW_V2_'+lane.upper().replace('-','_')+'_ABA_RAW_PASS_ONLY')
