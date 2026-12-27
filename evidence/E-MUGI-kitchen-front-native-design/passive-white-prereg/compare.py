"""Strict independent terminal compare of 3 fresh arms; no threshold changes."""
from pathlib import Path
import argparse,hashlib,json,subprocess,sys
P=argparse.ArgumentParser()
P.add_argument('--out',required=True,type=Path);P.add_argument('--source',required=True,type=Path)
a=P.parse_args();root=a.out;d={k:root/k for k in ('A0','B','A1')}
reports={k:json.loads((path/'report.json').read_bytes())for k,path in d.items()}
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
source=json.loads(a.source.read_bytes());source.pop('updatedAt',None)
assert sha(a.source)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'
for k,r in reports.items():
 assert r['arm']==k and r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING' and r['checks'] and all(c['pass']for c in r['checks'])and not r['errors']
 assert r['inputSHA']==sha(a.source)
 for name,v in r['downloads'].items():
  p=d[k]/name;assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256'],(k,name)
 assert all(not n.endswith('.png') and '/' not in n and '\\' not in n for n in r['screens'])
 expected_screens={'01-import-fit','02-cg-closed','cg-legacy-control','final'}|({'cg-passive-control','cg-legacy-after-control'} if k=='B' else set())
 assert set(r['screens'])|set(r['screenFailures'])==expected_screens and not(set(r['screens'])&set(r['screenFailures']))
 partial={n+'.png' for n,v in r['screenFailures'].items() if 'partialFile' in v}
 assert {n+'.png' for n in r['screens']}|partial=={p.name for p in d[k].glob('*.png')}
 for n,v in r['screenFailures'].items():
  assert v['kind']=='PLAYWRIGHT_SCREENSHOT_TIMEOUT' and not v['pageClosed']
  if 'partialFile' in v:
   path=d[k]/(n+'.png');assert path.stat().st_size==v['partialFile']['bytes'] and sha(path)==v['partialFile']['sha256']
 for name,v in r['screens'].items():
  p=d[k]/(name+'.png');assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256'],(k,name)
 actual=json.loads((d[k]/'baseline.json').read_bytes());actual.pop('updatedAt',None);assert actual==source
assert reports['A0']['pins']==reports['A1']['pins']==reports['B']['pins'] and reports['B']['pins']['source']==[1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2']
keys=['baseline.json','before.json','before.svg','before.dxf','before.fixtures.csv','before.zones.csv','before.specifications.csv','ordinary.glb','cg-legacy.glb','ordinary-after.glb','after.json','after.svg','after.dxf','after.fixtures.csv','after.zones.csv','after.specifications.csv']
for n in keys:assert len({sha(d[k]/n)for k in d})==1,('cross-arm exact',n)
assert sha(d['B']/'cg-legacy-after.glb')==sha(d['A0']/'cg-legacy.glb')
cmd=[sys.executable,str(Path(__file__).with_name('raw_audit.py')),str(d['A0']/'cg-legacy.glb'),str(d['B']/'cg-passive.glb'),str(d['A1']/'cg-legacy.glb'),str(d['B']/'cg-legacy.glb'),*[str(d[k]/'ordinary.glb')for k in d],*[str(a.source)]*3]
# Input source file hash is checked separately; actual downloaded baselines above are
# normalized vs original then cross-arm raw exact. Never treat source input copy as actual download.
result=subprocess.run(cmd,check=True,capture_output=True,text=True)
raw=json.loads(result.stdout)
assert raw['status']=='PASS_RAW_PASSIVE_CEILING_ONLY' and raw['fixtureCount']==40
print(json.dumps({'status':'PASS_PUBLIC_PASSIVE_CEILING_ONLY','actualArmChecks':{k:len(r['checks'])for k,r in reports.items()},'crossArmRawExact':keys,'raw':raw,'sourceActualSavedSha256':sha(d['B']/'baseline.json'),'appMaterialAndGeometryOnly':True,'screenTerminal':'HOLD_SCREEN_CAPTURE_ONLY' if any(r['screenFailures'] for r in reports.values()) else 'PASS_SCREEN_CAPTURE_ONLY','screenFailures':{k:r['screenFailures'] for k,r in reports.items()},'visual':False,'rendererGuide':False},indent=2))
