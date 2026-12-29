"""Prepare fresh matched-path diagnostic, exact original G-derived PFM bytes only."""
import pathlib,json,hashlib,shutil
P=pathlib.Path;A=P('/tmp/atelier-u4-guided-d-actual-v1');O=P('/tmp/atelier-u4-guided-matched-actual-v1')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((A/'a0-exact.json').read_text());assert r['terminal']=='HOLD_U4_A0_AGX_PFM_EXACT' and r['differentPixels']==162798 and r['maxDN']==2 and r['noFilter']
assert H(A/'A0-replay.png')==r['A0SHA']=='99feffaa7d42415b68a92d94e8369408ae91e255634b0a4ce70641140b7cf6e3'
e=json.loads((A/'extract-receipt.json').read_text());assert e['terminal']=='PASS_GENUINE_GUIDE_PFM_EXACT_ONLY' and e['rawSHA']=='77678fe80cf7a89c1ba7874fb1ab47d09610c755f69512882909a6acea3701e5'
O.mkdir(exist_ok=False)
for k in ('beauty','albedo','normal'):
 f=A/(k+'.pfm');assert H(f)==e['inputs'][k]['pfmSHA'];p=O/f.name;shutil.copyfile(f,p);assert H(p)==H(f)
shutil.copyfile(A/'extract-receipt.json',O/'extract-receipt.json');assert H(A/'extract-receipt.json')==H(O/'extract-receipt.json')
(O/'prepare-receipt.json').write_text(json.dumps({'terminal':'PASS_MATCHED_PATH_INPUT_PFM_EXACT_ONLY','priorHOLDReceiptSHA':H(A/'a0-exact.json'),'originalExtractSHA':H(A/'extract-receipt.json'),'rawEXRSHA':e['rawSHA'],'genuinePFM':e['inputs'],'noFilter':True},indent=2)+'\n')
