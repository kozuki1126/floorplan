import json,csv,hashlib,struct,re
from pathlib import Path
from collections import Counter
R=Path('floorplan-recovered-repo')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
L={x['preset_id']:x for x in csv.DictReader(open(R/'assets/catalog/asset-ledger.csv'))}
samples=[
('East','/tmp/cafe-east-court-v1.floorplan.json','/tmp/offline-cg-result-east-court-b-v1/worker/receipt.json'),
('YORU','/tmp/yoru-B1-C320Z-private.floorplan.json','/tmp/offline-cg-result-yoru-c320z-b/worker/receipt.json'),
('MUGI',str(R/'evidence/MUGI-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json'),'/tmp/offline-cg-result-mugi-current1255-v1/worker/receipt.json'),
('HIBIKI',str(R/'evidence/fictional-bakery-foodretail-20261227/food-retail.project.json'),'/tmp/hibiki-retail-1255-A-preencode-B-raw/receipt.json'),
('ATELIER',str(R/'evidence/fictional-retail-tenant-convenience-20261227/atelier-v2.floorplan.json'),'/tmp/atelier-offline-raw-industry-b-1255/receipt.json'),
('LOCAL MART','/tmp/localmart-xfx12-industry-1255.floorplan.json','/tmp/localmart-xfx12-raw-v2/receipt.json'),
('SHIORI','/tmp/shiori-margin.project.json','/tmp/shiori-1255-A-raw/receipt.json')]
out=[]
for label,native,receipt in samples:
 n=json.load(open(native));r=json.load(open(receipt));raw=Path(receipt).with_name('offline-diagnostic.glb')
 with open(raw,'rb') as f:
  f.read(12);a,b=struct.unpack('<II',f.read(8));g=json.loads(f.read(a))
 nodes={x['extras']['selectableId']:x['extras'] for x in g['nodes'] if x.get('extras',{}).get('importedAssetId') and 'selectableId' in x['extras']}
 types={x['id']:x for x in n['fixtureTypes']}; assets={x['id']:x for x in n['assets']}; rr={x['id']:x for x in r['fixtureRows']}; rows=[]
 for x in n['fixtures']:
  t=types.get(x.get('fixtureTypeId'),{}); aid=t.get('assetModelId'); a=assets.get(aid,{}); q=rr.get(x['id'],{}); m=nodes.get(x['id'],{}); preset=x.get('assetPresetId'); l=L.get(preset,{})
  match=re.fullmatch(r'builtin-(.+)-(\d+\.\d+\.\d+)-near-([a-f0-9]{12})',aid or '')
  p=R/'src/assets/builtin'/f'{match[1]}-v{match[2]}-near.glb' if match else None
  # Exact registered filename exception, not a fuzzy lookup.
  if preset=='storeexpress-lateral-showcase-90-180' and aid=='builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e': p=R/'src/assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb'
  sha=H(p) if p and p.is_file() else None
  checks={'ledgerPreset':bool(l),'assetShaPrefix':bool(sha and match and sha.startswith(match[3])),'nativeStorage':bool(aid and a.get('storageKey')=='builtin:'+aid.removeprefix('builtin-')),'builtinExact':bool(sha and q.get('sha')==sha and a.get('byteLength')==p.stat().st_size),'receiptAsset':q.get('asset')==aid and bool(aid),'rawAsset':m.get('importedAssetId')==aid and bool(aid),'rawSHA':bool(sha and m.get('importedAssetVerifiedSha256')==sha),'rawNear':m.get('importedAssetVerifiedLod')=='near','triangleMatch':bool(q.get('triangleCount') and q.get('triangleCount')==m.get('importedAssetRenderedTriangleCount')),'scaleNative':m.get('importedAssetUniformScaleMicrounits')==1000000}
  rows.append({'id':x['id'],'model':x.get('model'),'preset':preset,'asset':aid,'sha':sha,'triangles':q.get('triangleCount'),'checks':checks,'classification':'placed-resolved-detailed-raw' if all(checks.values()) else 'placed-unverified-or-unresolved','appearance':m.get('importedAssetAppearanceStatus'),'installation':m.get('importedAssetInstallationStatus'),'light':m.get('importedAssetLightState')})
 out.append({'sample':label,'native':native,'nativeSHA':H(native),'nativeReceiptSHA':r.get('nativeSha'),'receipt':receipt,'receiptSHA':H(receipt),'raw':str(raw),'rawSHA':H(raw),'terminal':r.get('terminal'),'nativeMatchesReceipt':H(native)==r.get('nativeSha'),'fixtureCount':len(rows),'assetCount':len(set(x['asset'] for x in rows)),'ceilingCount':len(n.get('ceilings',[])),'receiptRows':len(rr),'rawFixtureRoots':len(nodes),'classCounts':dict(Counter(x['classification'] for x in rows)),'failedChecks':dict(Counter(k for x in rows for k,v in x['checks'].items() if not v)),'lightOffCount':sum(x['light']=='off' for x in rows),'rows':rows})
print(json.dumps({'ledgerSHA':H(R/'assets/catalog/asset-ledger.csv'),'backlogSHA':H(R/'assets/catalog/business-asset-backlog.csv'),'samples':out},ensure_ascii=False,separators=(',',':')))