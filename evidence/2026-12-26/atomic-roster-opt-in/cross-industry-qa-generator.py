"""Create 5-fixture QA-only documents from freshly saved ordinary full app sample.
No browser, no source mutation, no production sample or layout fulfillment.
Run only root's approved slot after fresh full sample JSON is captured.
"""
import argparse,hashlib,json,copy
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--pins',type=Path,required=True);p.add_argument('--case',choices=['cafe-opaque5','convenience-open-chilled5'],required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--full',type=Path,required=True);p.add_argument('--full-sha',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.pins)=='fe817b84eedcb2e7020b328428bbf95396ae832511adc32e245cbc3df44efafd'
assert sha(a.full)==a.full_sha
pins=json.loads(a.pins.read_text());case=pins['cases'][a.case];source=a.source_root
# ThreePreview separately pinned to the exact 5path candidate from ordinary/negative proofs.
for k,v in pins['sourceFiles'].items():
 assert sha(source/k)==('81b3791b381af666628d93bd28d730c4777b3a2d06ede7b25686630b2403a0b6' if k=='src/components/ThreePreview.tsx' else v),k
raw=json.loads((source/case['sourceManifest']).read_text());s=next(x for x in raw['scenes'] if x['id']==case['sourceSampleId']) if 'scenes' in raw else raw
full=json.loads(a.full.read_text());pr=full['project'];assert pr['id']=='business-sample-'+s['id'] and [pr['frontage'],pr['depth']]==[v/1000 for v in case['footprintMm']] and pr['ceilingHeight']==case['ceilingHeightMm']/1000
assert len(full['levels'])==1 and full['levels'][0]['id']=='level_ground' and len(full['fixtures'])==case['sourceSampleCount']
assert all(not full[k] for k in ('walls','openings','obstacles','ceilings','verticalConnections','underlays'))
ids={f['id']:f for f in full['fixtures']};types={t['id']:t for t in full['fixtureTypes']};assets={x['id']:x for x in full['assets']}
assert len(ids)==len(full['fixtures']) and len(types)==len(full['fixtureTypes']) and len(assets)==len(full['assets'])
def check_geometry(f,src):
 assert f['assetPresetId']==src['presetId'] and f['levelId']=='level_ground' and f['phase']=='new'
 assert [f[k] for k in ('width','depth','height')]==[v/1000 for v in src['nominalMm']] and [f[k] for k in ('x','y','rotation')]==[src['xMm']/1000,src['yMm']/1000,src['rotationDeg']]
for src in s['fixtures']:
 check_geometry(ids['fixture-'+s['id']+'-'+src['key']],src)
zones={z['id']:z for z in full['zones']};assert len(zones)==len(s['zones'])==case['originalZoneCount']
for z in s['zones']:
 v=zones['zone-'+s['id']+'-'+z['key']];assert v['kind']==z['kind'] and v['levelId']=='level_ground' and [v[k] for k in ('x','y','width','depth')]==[v/1000 for v in z['rectMm']]
plan=pr['planningReference'];assert plan['origin']['sampleId']==s['id'] and len(plan['gaps'])==case['originalGapCount'] and len(s['routes'])==case['originalRouteCount']
for x,y in zip(plan['gaps'],s['gaps']):
 assert x['state']=='unplaced-reference' and x['key']==y['key'] and x['label']==y['label'] and x['priority']==y['priority'] and x['backlogIds']==y.get('backlogIds',[]) and x.get('rectMm')==y.get('requiredRectMm') and x.get('sizeBasis')==y.get('sizeBasis') and x['reason']==y['reason']
selected=[];keep_types=set();keep_assets=set()
for src in case['selectedFixtureRows']:
 assert src in s['fixtures'];fid='fixture-'+s['id']+'-'+src['key'];f=ids[fid];assert f['placementMode']=='floor' and not any(k in f for k in ('supportFixtureId','hostWallId','hostWallSide','wallMountBaseElevation','adjustment'))
 assert not any(other.get('supportFixtureId')==fid for other in full['fixtures'])
 pin=case['assets'][src['presetId']]
 for k,v in pin['fields'].items():assert f['name' if k=='label' else k]==v,(fid,k)
 t=types[f['fixtureTypeId']];assert t['id']=='type-'+fid
 for k in ('manufacturer','model','width','depth','height'):assert t[k]==f[k]
 nt=pin['near'];assert t['assetModelId']==nt['id'];asset=assets[nt['id']]
 assert asset['id']==nt['id'] and asset['storageKey']==nt['storageKey'] and asset['byteLength']==nt['bytes'] and asset['mimeType']=='model/gltf-binary'
 for lod in ('near','far'):
  meta=pin[lod];p=source/'src/assets/builtin'/meta['file'];assert sha(p)==meta['sha256'] and p.stat().st_size==meta['bytes']
 selected.append(fid);keep_types.add(t['id']);keep_assets.add(nt['id'])
 doc=copy.deepcopy(full)
doc['fixtures']=[f for f in full['fixtures'] if f['id'] in selected];doc['fixtureTypes']=[t for t in full['fixtureTypes'] if t['id'] in keep_types];doc['assets']=[x for x in full['assets'] if x['id'] in keep_assets]
assert len(doc['fixtures'])==len(doc['fixtureTypes'])==5 and len(doc['assets'])==len(keep_assets)
# A QA document is deliberately NOT a completed shop or edited business sample.
# Keep original shell, zones, levels, view, materials, selected authored
# objects exact. Detach origin reservations only on the new QA-only document;
# original full source + all planning references persist unmodified separately.
doc['project']['id']='qa-exact-atomic-'+a.case
doc['project']['name']='QA限定・実描画検証用（店舗計画ではありません） '+a.case
doc['project']['notes']='QA限定: 元業態から実寸5台のみ抽出。店舗設計、予約充足、予算、動線、施工、安全、機能を認証しません。元業態と未配置要件は別保存。'
assert doc['project'].pop('planningReference')==plan
assert all(doc[k]==full[k] for k in full if k not in ('project','fixtures','fixtureTypes','assets'))
assert all(doc['project'][k]==pr[k] for k in pr if k not in ('id','name','notes','planningReference'))
a.out.mkdir(parents=True,exist_ok=False);dest=a.out/'qa-subset.json';dest.write_text(json.dumps(doc,ensure_ascii=False,indent=2))
receipt={'scope':'QA-only 5 complete fixtures, no store layout/fulfillment claims','case':a.case,'source':str(a.full),'sourceSha':a.full_sha,'pinManifestSha':sha(a.pins),'fixtureIds':selected,'typeIds':sorted(keep_types),'assetIds':sorted(keep_assets),'newProjectId':doc['project']['id'],'originalPlanningReferencePreservedInImmutableFullInput':True,'detachedReference':plan,'qaDocSha':sha(dest),'expectedFar':case['expectedFar'],'inputUnchanged':sha(a.full)==a.full_sha}
(a.out/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in receipt.items() if k!='detachedReference'},ensure_ascii=False))
