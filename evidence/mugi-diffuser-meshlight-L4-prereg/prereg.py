"""Freeze L4 physical comparator and all L3 original optical criteria unchanged."""
import json,hashlib
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
P=Path(__file__).resolve().parent;A=Path('/tmp/mugi-diffuser-meshlight-L3-actual');R=Path('/tmp/mugi-diffuser-meshlight-L3-prereg/roi-prereg.json')
assert H(A/'receipt.json')=='896a11025ae98c43e1cfbe6380b405b910d0b5b665d9d974407f5576d7999dfc'and H(A/'comparison.json')=='e93d20111d5a9a3ddf7be6306aa2916f33b3db96edc4ca8b4faa4573b72e292b'
r=json.loads((A/'receipt.json').read_text());c=json.loads((A/'comparison.json').read_text());p=json.loads(R.read_text());d=json.loads((P/'hdr-diagnosis.json').read_text())
assert c['terminal']=='HOLD_MESH_L3_STRICT_GATES'and c['A0A1HistoricalDecodedRGB0']and c['A0A1NativeLinearRGB0']
for x in r['arms']:
 k=x['arm'];assert H(A/(k+'.png'))==x['pngSHA']and H(A/(k+'.exr'))==x['linearEXRSHA']
out={'terminal':'PREREG_MESH_L4_EXPLICIT_EMITTING_TRIANGLE_SAMPLING_ONLY','candidateSHA':H(P/'candidate.py'),'L3ReceiptSHA':H(A/'receipt.json'),'L3ComparisonSHA':H(A/'comparison.json'),'L3PhysicalBaseline':{'pngSHA':H(A/'B.png'),'exrSHA':H(A/'B.exr'),'nativeDigest':r['arms'][1]['nativeDigest'],'scope':'L4 new A0/A1 must reproduce L3 physical B decoded RGB0 and independent native linear EXR0; no reinterpretation of L3 HOLD'},'AnalyticOpticalReference':{'pngSHA':H(A/'A0.png'),'exrSHA':H(A/'A0.exr'),'scope':'all existing L3 optical gates compare L4 B versus original analytical A0 raw, unchanged'},'originalThresholds':p['thresholds'],'flatROIs':p['flatROIs'],'edgeROIs':p['edgeROIs'],'glassROI':p['glassROI'],'mixedCeilingUnscored':p['oldMixedCeilingROIUnscored'],'sourceRayMasksSHA':r['arms'][1]['masksSHA'],'physicalBaselineHDRDistribution':d['room'],'varianceGates':{'roomLinearMeanRatioVsPhysicalMin':.8,'roomLinearMeanRatioVsPhysicalMax':1.25,'eachRoomSpatialCVRatioMax':.8,'eachRoomTop1pctEnergyFractionRatioMax':.8,'emitterLinearMedianRatioMin':.99,'emitterLinearMedianRatioMax':1.01},'scope':'CV/tail spatial single-seed proxies, not measured temporal Monte Carlo variance; no arbitrary energy gain or changed sampling count; no visual adoption unless ALL original optical+new variance gates pass'}
print(json.dumps(out,indent=2))
