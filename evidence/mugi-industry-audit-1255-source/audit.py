"""Independent actual PNG structural/readback and honest unresolved quality/operations."""
import pathlib,sys,json,hashlib,numpy as np
from PIL import Image
D=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
r=json.loads((D/'receipt.json').read_text());s=json.loads((D/'source-preflight.json').read_text());p=json.loads((pathlib.Path(__file__).parent/'static.json').read_text())
assert r['terminal']=='MUGI_INDUSTRY_STILLS_CAPTURED_VISUAL_REVIEW_REQUIRED'and H(D/'source-preflight.json')==r['industrySourcePreflightSHA'] and s['sourceFingerprint']==r['sourceFingerprint']and s['currentAssetBytesExact15']and len(r['frames'])==len(r['selectedShots'])
rows=[]
for q in r['frames']:
 assert q['role']in s['readyShots']and all(s['results'][q['role']]['gates'].values())and H(D/q['file'])==q['pngSHA'] and q['sourceFingerprint']==s['sourceFingerprint']
 a=np.asarray(Image.open(D/q['file']));assert a.shape==(360,640,3)and a.dtype==np.uint8;L=a@np.array([.2126,.7152,.0722]);rows.append({'role':q['role'],'file':q['file'],'actualPNGReadbackExact':True,'medianLumaDN':float(np.median(L)),'darkBelow20Fraction':float((L<20).mean()),'allChannel250ClipFraction':float(np.all(a>=250,axis=2).mean()),'allChannelUnder1Fraction':float(np.all(a<1,axis=2).mean()),'decodedRGBSHA':hashlib.sha256(a.tobytes()).hexdigest(),'sourceComposition':s['results'][q['role']],'seconds':q['seconds'],'visualQuality':'REVIEW_REQUIRED; source-correct screenshot does not establish realistic materials, goods, calibrated lighting or complete workflow'})
rec={'terminal':'MUGI_INDUSTRY_STILLS_EXACT_PNG_SOURCE_ONLY_VISUAL_REVIEW_REQUIRED','frames':rows,'retainedOriginalRequirements':p['knownUnfulfilledOriginalRequirements'],'ovenGap':p['ovenGap'],'sourceAssetCurrentByteParity':True,'newCurrentAppExportVerification':False,'ordinaryDesignCADOperationsComplianceAdmission':False,'qualityAdmission':False,'scope':'separate actual fictional bakery stills from frozen actual source; no product inventory or certification'}
(D/'independent-audit.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False)+'\n');print(rec['terminal'],len(rows))
