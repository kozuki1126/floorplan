"""Read-only exact L3 raw EXR diagnostics; no rendering."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
E=Path('/tmp/mugi-HD-RR3-prereg/compare.py');assert H(E)=='c1f0ac67343edbeb602507d06b113569a86438451dee9477596c91ae98d39917';sys.path.insert(0,str(E.parent))
from compare import exr,luma,roi
P=Path('/tmp/mugi-diffuser-meshlight-L3-actual');Q=Path('/tmp/mugi-diffuser-meshlight-L3-prereg/roi-prereg.json')
r=json.loads((P/'receipt.json').read_text());c=json.loads((P/'comparison.json').read_text());pr=json.loads(Q.read_text())
assert c['terminal']=='HOLD_MESH_L3_STRICT_GATES'and c['A0A1HistoricalDecodedRGB0']and c['A0A1NativeLinearRGB0']and c['allSourceRayMasksByte0']
for arm in r['arms']:
 k=arm['arm'];assert H(P/(k+'.exr'))==arm['linearEXRSHA']and H(P/(k+'.png'))==arm['pngSHA']
a,b,aa=[luma(exr(P/(k+'.exr')))for k in ('A0','B','A1')];assert np.array_equal(a,aa)
def stats(v):
 v=v.ravel();s=np.sort(v);q=s[-max(1,int(.01*len(v))):]
 return {'mean':float(v.mean()),'median':float(np.median(v)),'cv':float(v.std()/v.mean()),'p10p90p99p100':np.percentile(v,[10,90,99,100]).tolist(),'zeroFraction':float((v==0).mean()),'top1pctEnergyFraction':float(q.sum()/v.sum())}
m={k:{'A0':stats(roi(a,z)),'L3B':stats(roi(b,z))}for k,z in pr['flatROIs'].items()}
for k,x in m.items():
 x['linearMeanRatio']=x['L3B']['mean']/x['A0']['mean'];assert .8<=x['linearMeanRatio']<=1.25
out={'terminal':'PASS_L3_INDEPENDENT_HDR_DISTRIBUTION_DIAGNOSIS_ONLY','comparisonSHA':H(P/'comparison.json'),'actualReceiptSHA':H(P/'receipt.json'),'rawHDRSHAs':{k:H(P/(k+'.exr'))for k in('A0','B','A1')},'room':m,'emitterMedianLinear':c['metrics']['emitterBLinearMedian'],'nominalMeshRadiance':114.77731060085006,'scope':'spatial HDR high-tail/CV proxies from single fixed-seed frame, not measured temporal Monte Carlo variance; source optics still strict HOLD'}
print(json.dumps(out,indent=2))
