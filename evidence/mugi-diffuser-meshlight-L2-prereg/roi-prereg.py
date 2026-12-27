"""Separate L2 prereg isolated from original MESH-L1 gate failure."""
import json,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent;B=Path('/tmp/mugi-diffuser-meshlight-prereg')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(B/'roi-prereg.json')=='afdce33a84e49760ddfd77a7c5f75b10bd3bcd31d569519e98e8cf9d740de41f'
p=json.loads((B/'roi-prereg.json').read_text());d=json.loads((P/'diagnosis.json').read_text())
assert d['terminal']=='PASS_L2_STATIC_PHYSICALLY_DISJOINT_CEILING_ROI_ONLY'and d['newCeilingROI']==[273,30,366,60]and d['newFixtureOverlap']==0
p['terminal']='PREREG_MESH_L2_PURE_CEILING_SOURCE_ROI_NO_RENDER'
p['originalL1PreregSHA']=H(B/'roi-prereg.json');p['diagnosisSHA']=H(P/'diagnosis.json');p['oldMixedCeilingROIUnscored']=p['flatROIs']['ceiling'];p['oldMixedCeilingHistoricalStats']=p['historicalStats']['flat']['ceiling']
p['flatROIs']['ceiling']=d['newCeilingROI']
f=d['newPureHistoricalStats'];p['historicalStats']['flat']['ceiling']={'mean':f['mean'],'mad':f['mad'],'whiteFraction':f['fractionAbove250']}
p['maskRule']+=' L2 additionally exact prior L1 actual owner/emit/housing mask SHA, pure ceiling owner80 with 2px border. Original mixed ROI reported separately unscored.'
print(json.dumps(p,indent=2))
