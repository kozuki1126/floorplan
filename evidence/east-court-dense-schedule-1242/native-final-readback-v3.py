#!/usr/bin/env python3
"""Read-only native V2 outputs and old actual CSV raw witness; no exporter re-run."""
from pathlib import Path
import hashlib,json,re
OLD=Path('/tmp/cafe-east-court-native-proof-v1')
V2=Path('/tmp/cafe-east-court-dense-schedule-native-1242-actual-v2')
CSV=Path('/tmp/cafe-east-court-dense-schedule-csv-blob-baseline-v3')
OUT=Path('/tmp/cafe-east-court-dense-schedule-native-final-readback-v3.json')
def sha(b):return hashlib.sha256(b).hexdigest()
def pin(p,h):
 b=p.read_bytes();assert sha(b)==h,(p,sha(b));return b
def split(s):
 start=s.index('<g id="zone-schedule"');assert s.count('<g id="zone-schedule"')==1
 depth=0
 for m in re.finditer(r'<g(?:\s|>)|</g>',s[start:]):
  depth+=-1 if m.group()=='</g>'else 1
  if depth==0:return s[:start],s[start:start+m.end()],s[start+m.end():]
 raise ValueError('unbalanced')
assert not OUT.exists()
oldreceipt=pin(V2/'receipt.json','6bf765553b8620edcceda8b07ec4675598a09e245724309fa313ff6b6353b69b')
v2=json.loads(oldreceipt)
assert v2['terminal']=='HOLD_DENSE_SCHEDULE_NATIVE'
assert len(v2['checks'])==13 and v2['checks']['ordinary DXF both and CSV both exact'] is False and all(v for k,v in v2['checks'].items() if k!='ordinary DXF both and CSV both exact')
assert v2['error']=='AssertionError: ordinary DXF both and CSV both exact: expected false to be true // Object.is equality'
canon=json.loads(pin(Path('/tmp/cafe-east-court-dense-schedule-canon-v2/receipt.json'),'00ad91997c9c1a8c65073d16290c4da5beca883fd27564b919c8c94f735b0f45'))
assert canon['terminal']=='PASS_EXACT_OFFICIAL_CANONICAL_REPRESENTATION_DIAGNOSTIC_ONLY' and all(canon['checks'].values())
a0=pin(V2/'A0.svg','2b2bf04413db131d30536f78ef6a6801df91d8c2eb0c904bf21e03418267975e')
b=pin(V2/'B.svg','5ad71a549716a3399a713830ee7dc744c50127a450cc63ce5923c82e1619b8da')
oldb=pin(OLD/'B.svg','8b10c2835c344f67a36072b2615e4584c4e3fcd35e0e0bb2395dec93d3dea75a')
oldsplit=split(oldb.decode());newsplit=split(b.decode())
assert oldsplit[0]==newsplit[0] and oldsplit[2]==newsplit[2] and oldsplit[1]!=newsplit[1]
assert (OLD/'A0.svg').read_bytes()==a0
assert (OLD/'A0.dxf').read_bytes()==(V2/'A0.dxf').read_bytes() and (OLD/'B.dxf').read_bytes()==(V2/'B.dxf').read_bytes()
assert (OLD/'canonical-native.json').read_bytes()==(V2/'official-canonical.json').read_bytes()
witness=json.loads((CSV/'receipt.json').read_text());assert witness['terminal']=='PASS_OLD_SOURCE_ACTUAL_CSV_BLOB_RAW_AND_TEXT_TRANSPORT_ONLY' and witness['sourceImmutable'] is True
assert len(witness['records'])==2
for r in witness['records']:
 name=r['name'];assert name in {'fixtures.csv','zones.csv'}
 assert r['rawExactCandidate'] and r['oldTextExact'] and r['onlyBom']
 assert (CSV/name).read_bytes()==(V2/name).read_bytes()
 assert (CSV/(name+'.decoded-text')).read_bytes()==(OLD/name).read_bytes()
 assert (CSV/name).read_bytes()==bytes.fromhex('efbbbf')+(OLD/name).read_bytes()
pin(Path('/tmp/cafe-east-court-v1.floorplan.json'),'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c')
pin(Path('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json'),'c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8')
p=Path('/workspace/scratch/ccdb7c42ce26/plan-svg-dense-schedule-candidate-1242/src/lib')
pin(p/'planSvg.ts','3484931f7cd804f9694bb0298420de3c522339e15ab3c7b6b421da8eb23f9c54')
pin(p/'exporters.ts','e4f0add33aadb472d8b1ed37d47b2ccc9c0c6949b87fe2339f6513086aca0a2b')
r={'terminal':'DENSE_SCHEDULE_ACTUAL_NATIVE_SCOPED_PASS_ONLY','scope':'existing V2 actual SVG and DXF output, now independently witnessed exact old/candidate CSV Blob bytes and archive text transport; no rerun. Source files exact post. The original V2 after-export in-memory equality assertion was not reached (not claimed); independent focused no-mutation tests remain separate.','previousV2HoldSha':sha(oldreceipt),'previousV2OriginalChecks':v2['checks'],'independentCsvWitnessSha':sha((CSV/'receipt.json').read_bytes()),'details':{'candidateB':sha(b),'originalB':sha(oldb),'nonTargetPrefix':sha(newsplit[0].encode()),'nonTargetSuffix':sha(newsplit[2].encode())},'nativeSourceFilesExactPost':True,'rawDxfExact':True,'rawCsvExactOldWitness':True,'archivedCsvTextExactOldWitness':True,'inMemoryPostV2AssertionNotReached':True,'browserAdmission':False,'rendererAdmission':False,'legalCertification':False}
with OUT.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
print(r['terminal'])
