#!/usr/bin/env python3
"""Read-only source geometry arithmetic. No fixture creation, no native writes, no admission."""
import hashlib,json,sys
from pathlib import Path
root=Path(sys.argv[1])
def read(rel,sha):
    b=(root/rel).read_bytes()
    assert hashlib.sha256(b).hexdigest()==sha,rel
    return json.loads(b)
prefix='evidence/fictional-bakery-foodretail-20261227/'
p=read(prefix+'food-retail.project.json','1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd')
plan=read(prefix+'plans.json','49aa1d696dccf34d2e49cc11db0f589f3eac3e823ba2412a4d1c246ef4a2b77b')['plans']['retail']
assert len(p['fixtures'])==28 and p['project']['id']=='fictional-mini-super-hibiki-20261227'
def rect(f):
    assert f['rotation']%90==0
    x=round((f['x']+f['width']/2)*1000);y=round((f['y']+f['depth']/2)*1000)
    w=round(f['width']*1000);d=round(f['depth']*1000)
    if f['rotation']%180==90:w,d=d,w
    return (x-w/2,y-d/2,w,d)
def ov(a,b):
    return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
wood=[f for f in p['fixtures'] if f['id'].endswith(('-wood-1','-wood-2','-wood-3'))]
assert len(wood)==3 and all((f['model'],f['width'],f['depth'],f['height'],f['rotation'])==('NKB-120',1.2,.6,1.5,270) for f in wood)
r={r[0]:r for r in plan['routes']}
assert r['wood-replenish'][2:]==[[250,6100,1100,5100],1000] and r['west-shop'][2:]==[[2050,6100,1200,5100],1200]
strip=2050-(250+1100)
assert strip==700 and strip-780==-80
other=[f for f in p['fixtures'] if f not in wood]
trials=[]
for a in [(1310,6500,780,1800),(1310,8500,780,1800)]:
    routes={k:ov(a,v[2]) for k,v in r.items() if ov(a,v[2])}
    hits={f['id']:ov(a,rect(f)) for f in other if ov(a,rect(f))}
    assert routes=={'wood-replenish':72000,'west-shop':72000} and not hits
    trials.append({'rectMm':a,'routeOverlapMm2':routes,'otherFixtureOverlapMm2':hits})
assert ov(trials[0]['rectMm'],trials[1]['rectMm'])==0
print(json.dumps({'terminal':'SOURCE_ARITHMETIC_REFERENCE_ONLY_PLACEMENT_HOLD','nativeSha':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd','oldWoodFixtureIds':[f['id'] for f in wood],'availableStripMm':strip,'nominalSeedDepthMm':780,'deficitMm':80,'centeredRemainingRouteWidthsMm':[1060,1160],'currentSourceMinimumsMm':[1000,1200],'trials':trials,'nativeMutation':False,'physicalAdmission':False},ensure_ascii=False,indent=2))
