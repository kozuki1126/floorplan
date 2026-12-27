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
assert sha(a.source)=='56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'
for k,r in reports.items():
 assert r['arm']==k and r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING' and r['checks'] and all(c['pass']for c in r['checks'])and not r['errors']
 assert r['inputSHA']==sha(a.source)
 for name,v in r['downloads'].items():
  p=d[k]/name;assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256'],(k,name)
 assert all(not n.endswith('.png') and '/' not in n and '\\' not in n for n in r['screens'])
 assert {n+'.png' for n in r['screens']}=={p.name for p in d[k].glob('*.png')}
 for name,v in r['screens'].items():
  p=d[k]/(name+'.png');assert p.stat().st_size==v['bytes'] and sha(p)==v['sha256'],(k,name)
 actual=json.loads((d[k]/'baseline.json').read_bytes());actual.pop('updatedAt',None);assert actual==source
assert reports['A0']['pins']==reports['A1']['pins'] and reports['B']['pins']['source']==[1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2']
keys=['baseline.json','before.json','before.svg','before.dxf','before.fixtures.csv','before.zones.csv','before.specifications.csv','ordinary.glb','cg-legacy.glb','cg-omit.glb','ordinary-after.glb','after.json','after.svg','after.dxf','after.fixtures.csv','after.zones.csv','after.specifications.csv']
for n in keys:assert len({sha(d[k]/n)for k in d})==1,('cross-arm exact',n)
assert sha(d['B']/'cg-legacy-after.glb')==sha(d['A0']/'cg-legacy.glb')
assert sha(d['B']/'cg-omit-after.glb')==sha(d['A0']/'cg-omit.glb')
cmd=[sys.executable,str(Path(__file__).with_name('raw_audit.py')),str(d['A0']/'cg-legacy.glb'),str(d['B']/'cg-passive.glb'),str(d['A1']/'cg-legacy.glb'),str(d['B']/'cg-legacy.glb'),*[str(d[k]/'ordinary.glb')for k in d],*[str(a.source)]*3]
# Input source file hash is checked separately; actual downloaded baselines above are
# normalized vs original then cross-arm raw exact. Never treat source input copy as actual download.
result=subprocess.run(cmd,check=True,capture_output=True,text=True)
raw=json.loads(result.stdout)
assert raw['status']=='PASS_RAW_PASSIVE_CEILING_ONLY' and raw['fixtureCount']==40
print(json.dumps({'status':'PASS_PUBLIC_PASSIVE_CEILING_ONLY','actualArmChecks':{k:len(r['checks'])for k,r in reports.items()},'crossArmRawExact':keys,'raw':raw,'sourceActualSavedSha256':sha(d['B']/'baseline.json'),'appMaterialAndGeometryOnly':True,'visual':False,'rendererGuide':False},indent=2))
