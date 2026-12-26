"""Fixed preregistered local contrast, no postimage ROI selection."""
import json,sys,hashlib,statistics
from PIL import Image
from pathlib import Path
O=Path(sys.argv[1]);r=json.loads((O/'receipt.json').read_text());assert r['status']=='COMPLETE_DETAIL_COMPARE_PENDING';I={}
for f in r['frames']:
 p=O/(f['tag']+'.png');assert hashlib.sha256(p.read_bytes()).hexdigest()==f['sha256'];I[f['tag']]=Image.open(p).convert('RGBA');assert I[f['tag']].size==(480,480)
lum=lambda c:.2126*c[0]+.7152*c[1]+.0722*c[2];Z={'scope':'single middle-center tray crop, source rays and contrast only','checks':{},'groups':[],'controls':[]};C=Z['checks'];C['A0-A1-pixels-exact']=I['A0'].tobytes()==I['A1'].tobytes()
for g in r['sourcePairs']:
 vals={t:statistics.median(abs(lum(im.getpixel(tuple(a)))-lum(im.getpixel(tuple(b))))for a,b in g['pairs'])for t,im in I.items()};Z['groups'].append({'rod':g['rod'],**vals})
a=statistics.median(g['A0']for g in Z['groups']);b=statistics.median(g['B']for g in Z['groups']);Z['medianContrast']={'A0':a,'B':b,'delta':b-a};C['median-contrast-10percent-and-1']=b>=1.1*a and b-a>=1;C['60percent-groups-improve-at-least-.5']=sum(g['B']-g['A0']>=.5 for g in Z['groups'])>=.6*len(Z['groups'])
for g in r['controls']:
 vals={t:statistics.mean(lum(im.getpixel(tuple(p)))for p in g['points'])for t,im in I.items()};Z['controls'].append({'role':g['role'],**vals});C[g['role']+'-mean-shift-at-most5']=abs(vals['A0']-vals['B'])<=5
Z['status']='PASS_LOCAL_DETAIL_ONLY'if all(C.values())else'HOLD';(O/'comparison.json').write_text(json.dumps(Z,indent=2)+'\n');print(Z['status'],Z['medianContrast'],C);sys.exit(0 if Z['status'].startswith('PASS')else 1)
