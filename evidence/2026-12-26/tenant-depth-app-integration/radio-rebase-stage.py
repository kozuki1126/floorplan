from pathlib import Path
import json,hashlib,shutil
w=Path('/workspace/scratch/ccdb7c42ce26');base=w/'basic-placement-segmented-controls-v2-current';root=Path('/tmp/floorplan-20261223/repo');static=w/'tenant-depth-app-integration-static-current';d=w/'radio-adopted-tenant-depth-app-current'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv(b,path='src'):return {str(x.relative_to(b)):sha(x)for x in (b/path).rglob('*')if x.is_file()}
m=json.loads((static/'depth-integration-static-manifest.json').read_text());before=inv(base);assert before==inv(root)and len(before)==832 and len(m['changes'])==19 and not d.exists()
for f,hashes in m['changes'].items():
 assert before.get(f)==hashes['pre']and sha(static/f)==hashes['post'],f
 assert (base/f).resolve()==base/f if hashes['pre'] is not None else not (base/f).exists()
shutil.copytree(base,d,symlinks=True,ignore=shutil.ignore_patterns('dist','tmp','*.tsbuildinfo','actual-proof','e2e-fixture'))
for f,hashes in m['changes'].items():
 p=d/f;assert p.resolve()==p;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes((static/f).read_bytes());assert sha(p)==hashes['post']
new=inv(d);diff={f for f in set(before)|set(new)if before.get(f)!=new.get(f)};assert diff==set(m['changes'])and len(new)==847
src=static/'e2e-fixture';fixtures=d/'e2e-fixture';shutil.copytree(src,fixtures);manifest=json.loads((fixtures/'fixture-manifest.json').read_text());assert all(sha(fixtures/f)==v for f,v in manifest['files'].items())
# Static schema checks only, not storage parser/import. Positive is exact M5
# source authoring with required level metadata and preserved default materials.
m5=json.loads((w/'catalog-adopted-m5-interior-passage-actual-current/actual-proof/actual-interior-passage.json').read_text())['input']['source'];pos=json.loads((fixtures/'m7-openfront-interior-reference.json').read_text());closed=json.loads((fixtures/'m7-closed-front-control.json').read_text());missing=json.loads((fixtures/'m7-missing-wall-control.json').read_text())
assert pos['app']=='floorplan'and pos['version']==4 and pos['project']['tenantContext']==m5['project']['tenantContext'] and pos['project']['tenantFrontageLayouts']==m5['project']['tenantFrontageLayouts'] and pos['walls']==m5['walls']and pos['openings']==m5['openings']and all(m in pos['materials']for m in m5['materials'])
assert len(pos['levels'])==1 and all(pos['levels'][0][k]==v for k,v in m5['levels'][0].items())and 'name'in pos['levels'][0]and 'locked'in pos['levels'][0]
assert not pos['fixtures']and not pos['assets'] and pos['openings'][0]['hostWallId']==pos['walls'][0]['id'] and pos['walls'][0]['levelId']==pos['levels'][0]['id'] and pos['walls'][0]['materialId'] in {m['id']for m in pos['materials']}
assert all(k in pos for k in ['app','version','project','levels','verticalConnections','zones','walls','openings','ceilings','fixtures','fixtureTypes','obstacles','materials','assets','underlays','viewSettings','updatedAt'])
assert len({pos['project']['id'],closed['project']['id'],missing['project']['id']})==3 and not missing['walls']and not missing['openings'] and any(e['kind']=='security-shutter'for e in closed['project']['tenantFrontageLayouts'][0]['elements'])
a=d/'actual-proof';a.mkdir();(a/'tmp').mkdir()
receipt={'scope':'static rebase exact; no test/build/import/browser or root modifications','base':str(base),'baseAdoptedCommit':'8026ffb3a59ca7b63741f9bc5a6ac4ac53c081e5','baseSrc':len(before),'candidateSrc':len(new),'unchanged':len(before)-4,'changed':m['changes'],'rootBaseSrcExact':True,'originalManifestBlob':'76299507b1bc56bf365d6f2d5eda956bb96bd220','sourceZipBlob':'381e6342d03c3df7428a5f77b5f89eb2b85bf298','fixtureManifestBlob':'035a7eec9964ed02955cc38cc7ff3af4ee21fa92','fixtureStaticSchemaPass':True,'storageActualNotExecuted':True,'catalogComparisonReadOnly':{k:{'base':v,'root':inv(root,'assets/catalog').get(k)}for k,v in inv(base,'assets/catalog').items()if v!=inv(root,'assets/catalog').get(k)}}
(a/'radio-rebase-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(a)
