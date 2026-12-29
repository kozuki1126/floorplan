"""Offline source contract from exact post-commit verified transport; not runtime registry."""
import hashlib,io,json,struct,zipfile,math
from pathlib import Path
D=Path(__file__).parent
sha=lambda b:hashlib.sha256(b).hexdigest()
models=[
 {'selectionId':'archive-bl065-opticon-m10-usb-wht-v001','reservation':'BL-065','sku':'M-10-USB-WHT','maker':'オプトエレクトロニクス','label':'卓上読取スキャナ','sourceWDH':[76,70,139.5],'assetRootId':'opticon-m10-usb-wht-upright-off-reference-UNADOPTED','profile':'hierarchical-exact-extras-v1','transportPath':'evidence/opticon-m10-usb-wht-ledger-candidate-20261230/opticon-m10-usb-wht-reference.zip','transportLocal':'/tmp/opticon-m10-ledger-candidate/postcommit-transport.zip','transportExpected':[84070,'bafdc344ef6223b2e9fc768ba58e453f30c2deb687df80ac2c36e338e25212ed'],'transportCommit':'e6faf515763d412905a77bd86674655a2a390835','archiveManifestGit':'bba282b397b3d0fb6ddd4db93f9a7714dea665b3','sourceArchiveSHA':'c0e2fd3fd57d201bf2b4b04afaa28897940110a67484845d578efea86c6b3379','sourceUrls':['https://www.opto.co.jp/products/on_in_counter_scanner/M-10.html','https://www.j-itecs.co.jp/wp/wp-content/uploads/2020/11/3ba8783690ab3036cd9d875d6a1d06b8.pdf#page=122'],'sourceGuard':'直立・OFF・ケーブル除外。傾斜60°/後15°と配線、支持・光学、読取性能、POS適合・必要数不明。独立機器は任意。','specialReadout':{'pose':'直立OFF静止','sourceTiltForwardDeg':60,'sourceTiltBackwardDeg':15,'sourceCableLengthMm':2100,'actualOperatingEnvelope':None},'tri':[436,340,292],'nearSha':'5b704202e331d1b434f3ab007e5d42752e513d428b141b63adb3be5c13de973a'},
 {'selectionId':'archive-bl066-maruzen-mbk-4m-04184-v002','reservation':'BL-066','sku':'MBK-4M','maker':'マルゼン','label':'Mシリーズ専用高型架台','sourceWDH':[700,700,850],'assetRootId':None,'profile':'flat-exact-translations-v1','transportPath':'evidence/maruzen-mbk-4m-04184-ledger-candidate-20261230/maruzen-mbk-4m-04184-reference.zip','transportLocal':'/tmp/mbk4m-ledger-candidate/postcommit-transport.zip','transportExpected':[255904,'7d2dde04cf3eda06b55a10d9b0dd377a59ba7673cea39a9e58c72e3127a3159e'],'transportCommit':'6c8896aa1e1ec53151b9e0dabe5668a0c41c7991','archiveManifestGit':'750014db2542cf81ffeb6cd96a0f9026a20f0bbd','sourceArchiveSHA':'a65fc37c472188cd819581101079b3ce3abb9026f3f1b37719e2d12235969203','sourceUrls':['https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=30','https://www.epoch88.com/wp-content/item_spec/MBK-4M.pdf'],'sourceGuard':'独立空架台。4ME+4M公称H1380、単体和1430との差50mmは取付方法不明。荷重・脚・固定・熱・給排水・施工不明。MBK-4/S4M/5Mと別。','specialReadout':{'pose':'空架台単体','catalogPairNominalWDH':[700,700,1380],'standaloneHeightSumMm':1430,'heightDiscrepancyMm':50,'actualMountedEnvelope':None,'ratedLoad':None},'tri':[1508,932,740],'nearSha':'0cfdb205b35909e1b358dc2742d899ecae876f5f9d580330b152c2569267b3f1'}
]
authority={'nativeAssetPresetId':None,'actualPlacement':None,'actualInstalledEnvelope':None,'registration':False,'nativeAdmission':False,'placement':False,'requirementFulfillment':False,'pricing':False,'budgetContribution':False,'installation':False,'physicalSupport':False,'operation':False,'modelDownloadEnabled':False,'renderAdmission':False,'visual':'HOLD','status':'生成済・未登録／寸法外形参考'}
def parse(b,model,lod,tri):
 magic,v,size=struct.unpack_from('<4sII',b);assert magic==b'glTF'and v==2 and size==len(b)
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';j=json.loads(b[20:20+n]);q,t=struct.unpack_from('<I4s',b,20+n);B=b[28+n:];assert t==b'BIN\0'and len(B)==q
 assert j['asset']['version']=='2.0'and len(j['materials'])==5 and len(j['meshes'])==5
 def read(i):
  a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];off=bv.get('byteOffset',0)+a.get('byteOffset',0);n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];size=struct.calcsize('<'+fmt*n)
  return [struct.unpack_from('<'+fmt*n,B,off+size*k)for k in range(a['count'])]
 rootNodes=j['scenes'][0]['nodes'];assert j['scene']==0 and len(j['scenes'])==1
 if model['profile'].startswith('hierarchical'):
  assert rootNodes==[5]and j['nodes'][-1]['children']==list(range(5))and j['nodes'][-1]['name']==model['assetRootId']
  root=j['nodes'][-1];assert root['extras']['assetId']==model['assetRootId']and root['extras']['model']==model['sku']and root['extras']['lod']==lod and root['extras']['nativeAdmission']is False
 else:
  assert rootNodes==list(range(5))and len(j['nodes'])==5;root=None
 roles=[];lo=[math.inf]*3;hi=[-math.inf]*3;count=0
 for i,node in enumerate(j['nodes'][:5]):
  assert node['mesh']==i;mesh=j['meshes'][i];assert len(mesh['primitives'])==1
  p=mesh['primitives'][0];pos=read(p['attributes']['POSITION']);ix=read(p['indices']);assert len(ix)%3==0 and max(k[0]for k in ix)<len(pos)
  translation=node.get('translation',[0,0,0]);local=[[min(v[k]for v in pos)for k in range(3)],[max(v[k]for v in pos)for k in range(3)]]
  for k in range(3):lo[k]=min(lo[k],local[0][k]+translation[k]);hi[k]=max(hi[k],local[1][k]+translation[k])
  count+=len(ix)//3
  uv=read(p['attributes']['TEXCOORD_0'])if 'TEXCOORD_0'in p['attributes']else None
  assert uv is None or model['profile']=='flat-exact-translations-v1'and len(uv)==len(pos)and all(all(math.isfinite(x)for x in v)for v in uv)
  roles.append({'node':node,'meshName':mesh['name'],'material':j['materials'][p['material']]['name'],'materialObject':j['materials'][p['material']],'attributes':sorted(p['attributes']),'uvCount':len(uv)if uv is not None else 0,'triangles':len(ix)//3,'localBoundsM':local})
 assert count==tri and lo[1]==0 and all(abs((hi[k]-lo[k])*1000-m)<.001 for k,m in zip((0,2,1),model['sourceWDH']))
 return {'bytes':len(b),'sha256':sha(b),'sceneNodes':rootNodes,'root':root,'roles':roles,'triangles':count,'draws':5,'glbWorldBoundsM':[lo,hi],'embeddedBINBytes':q}
out={}
for m in models:
 a=Path(m['transportLocal']).read_bytes();assert [len(a),sha(a)]==m['transportExpected']
 with zipfile.ZipFile(io.BytesIO(a))as z:
  assert z.testzip()is None and z.namelist()==['raw.json','near.glb','mid.glb','far.glb']
  raw=z.read('raw.json');rows={l:parse(z.read(l+'.glb'),m,l,t)for l,t in zip(('near','mid','far'),m['tri'])};assert rows['near']['sha256']==m['nearSha']
 out[m['selectionId']]={k:v for k,v in m.items()if k not in ['transportLocal','transportExpected','tri','nearSha']}
 out[m['selectionId']].update({'transport':{'bytes':len(a),'sha256':sha(a)},'raw':{'bytes':len(raw),'sha256':sha(raw)},'lods':rows,'authority':authority})
(D/'pins.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':'PASS_EXACT_TRANSPORT_CONTRACT_EXTRACTION_ONLY','ids':list(out),'profiles':[m['profile']for m in models],'all6LodWorldBounds':{k:{l:r['glbWorldBoundsM']for l,r in p['lods'].items()}for k,p in out.items()},'noAppMutation':True,'noBrowser':True},indent=2))
