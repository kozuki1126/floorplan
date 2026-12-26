#!/usr/bin/env python3
"""Independent no-runtime ledger audit; use explicit unchanged base and final post paths."""
import argparse,csv,hashlib,json,re
from pathlib import Path
parser=argparse.ArgumentParser()
for arg in ('base-asset','base-backlog','post-asset','post-backlog','runtime','raw-archive','actual-archive'):
 parser.add_argument('--'+arg,required=True,type=Path)
parser.add_argument('--require-repo-archive-paths',action='store_true',help='After root stages archives, verify relative source archive paths directly in runtime.')
a=parser.parse_args()
D=Path(__file__).parent
M=json.loads((D/'receipt.json').read_text())
def pins(b):return {'sha256':hashlib.sha256(b).hexdigest(),'gitBlob':hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()}
def load(path,exp_count,cols,exp_git,exp_sha):
 b=path.read_bytes();p=pins(b);assert p=={'sha256':exp_sha,'gitBlob':exp_git},(path,p)
 raw=b.splitlines(keepends=True)
 assert len(raw)==exp_count+1 and b.count(b'\r\n')==exp_count+1
 assert all(x.endswith(b'\r\n')for x in raw)
 h=next(csv.reader([raw[0].decode('utf-8')]))
 rows=[next(csv.reader([x.decode('utf-8')]))for x in raw[1:]]
 assert len(h)==cols and all(len(x)==cols for x in rows) and len(set(x[0]for x in rows))==exp_count
 return b,raw,h,{x[0]:dict(zip(h,x))for x in rows}
def pairs(key,pre,post):
 m=M[key]
 return (load(pre,m['before'],m['columns'],m['baseGitBlob'],m['baseSHA256']),load(post,m['after'],m['columns'],m['postGitBlob'],m['postSHA256']))
(baseA,al,ah,ar),(postA,bl,bh,br)=pairs('assetLedger',a.base_asset,a.post_asset)
(baseB,cl,ch,cr),(postB,dl,dh,dr)=pairs('backlog',a.base_backlog,a.post_backlog)
ID=M['assetLedger']['addedPreset']
assert ah==bh and al==bl[:-1] and set(br)-set(ar)=={ID} and all(br[k]==v for k,v in ar.items())
assert ch==dh and len(cl)==len(dl) and set(cr)==set(dr) and [k for k in cr if cr[k]!=dr[k]]==['BL-009']
assert [i for i,(x,y)in enumerate(zip(cl,dl)) if x!=y]==[1+list(cr).index('BL-009')]
row=br[ID];gap=dr['BL-009'];P=a.runtime
desc=json.loads((P/'src/lib/sarEs90TrialDescriptor.ts').read_text().split('=',1)[1].rsplit(' as const;',1)[0])
assert desc['presetId']==ID and desc['maker']==row['preset_manufacturer'] and desc['model']==row['preset_model']=='SAR-ES90FU'
assert desc['nominalMm']==desc['closedModelMm']==[int(row['preset_'+k+'_mm'])for k in ('width','depth','height')]==[870,870,830]
assert desc['realOccupiedMm'] is None and desc['sourceUrl']==row['preset_source_url']==gap['source_url']
assert desc['referencePriceExTaxYen']==int(gap['catalog_reference_price_ex_tax_yen'])==917000 and desc['priceObservedJst']==gap['catalog_price_observed_jst']=='2026-12-26'
assert gap['integration_status']=='near_export_and_isolated_loader_verified_mixed_detailed_visual_hold' and row['appearance_certification']=='illustrative-unverified' and row['installation_certification']=='unverified'
assert ID in gap['related_existing_preset'] and 'BL-008' in gap['related_existing_preset']
assert desc['revision']==row['model_revision']=='0.1.0'
for lod,info in desc['lods'].items():
 f=P/'src/assets/builtin'/f'{ID}-v0.1.0-{lod}.glb';assert f.stat().st_size==info['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==info['sha256']
reg=(P/'src/lib/builtinAssets.ts').read_text()
assert all(f"record('{ID}','{lod}'" in reg for lod in desc['lods'])
pa=(P/'src/data/fixtureAssets.ts').read_text()
assert f"id:'{ID}'" in pa and ID in (P/'src/lib/verifiedImportRegistry.ts').read_text()
price=(P/'src/lib/manufacturerReferenceBudget.ts').read_text()
assert "unitPriceExTaxYen:917000" in price and "SAR_ES90_TRIAL.presetId" in price
base=json.loads((P/'assets/samples/mini-super-rcs612n-bagging-trial.json').read_text())
trial=json.loads((P/'assets/samples/mini-super-sar-es90fu-island-trial.json').read_text())
assert len(base['fixtures'])==63 and trial['fixtures'][:63]==base['fixtures'] and len(trial['fixtures'])==65
assert all(x['presetId']==ID and x['nominalMm']==[870,870,830] and x['placement']=='floor' for x in trial['fixtures'][63:])
assert trial['gaps']==base['gaps'] and trial['routes']==base['routes'] and trial['zones']==base['zones']
assert len(trial['gaps'])==9 and len(trial['routes'])==5 and len(trial['zones'])==8
deli=next(x for x in trial['gaps'] if x['key']=='deli');assert deli['placementState']=='unplaced' and deli['requiredRectMm']==[400,4050,4200,1000] and deli['backlogIds']==['BL-008']
for key,path in [('rawSourceArchive',a.raw_archive),('activeActualProof',a.actual_archive)]:
 m=M[key];assert pins(path.read_bytes())=={x:m[x]for x in ('sha256','gitBlob')}
 if a.require_repo_archive_paths:assert pins((P/m['path']).read_bytes())==pins(path.read_bytes())
assert row['source_archive']==gap['candidate_archive']==M['rawSourceArchive']['path'] and gap['candidate_sha256']==M['rawSourceArchive']['sha256']
assert M['activeActualProof']['path'] in row['app_and_export_evidence'] and M['activeActualProof']['sha256'] in gap['next_gate']
print(json.dumps({'result':'PASS_DATA_ONLY_LEDGER_AUDIT','assetHeaderAnd156RowsExact':True,'newUniquePreset':ID,'backlogOnlyBL009':True,'backlogRows':57,'rawAndActualArchivesExact':True,'runtimeRegistrationAndAllLodPinsExact':True,'currentOfficialTaxExcluding':917000,'original63Fixtures9Gaps5Routes8ZonesExact':True,'deliUnplaced':True,'repoRelativeArchivesVerified':a.require_repo_archive_paths,'scope':'No build or runtime execution; physical/visual/whole room certification not implied.'},ensure_ascii=False,indent=2))
