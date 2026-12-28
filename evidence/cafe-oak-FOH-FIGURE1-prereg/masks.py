"""Independent frozen source projection masks, never candidate pixel feedback."""
import hashlib,json,runpy,contextlib,io,sys
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent;H=lambda b:hashlib.sha256(b).hexdigest()
assert H((P/'static.py').read_bytes())=='7442d716edc7a38f5a9002dd77233474e8e8e64b0597ec89394d808f46b9cf16'
assert H((P/'static.json').read_bytes())=='1a2b90c72362ccc031455fdc202b66604bba8dfb114903950fc57e694d60a921'
with contextlib.redirect_stdout(io.StringIO()):z=runpy.run_path(str(P/'static.py'))
assert z['out']==json.loads((P/'static.json').read_text())
q=json.loads((P/'plan.json').read_text())['fixedSourceAdmission']['actualContextBrightDarkMasks']
def exact(a,h,n):
 a=a.astype('u1');assert H(a.tobytes())==h and int(a.sum())==n;return a
fields={'bright':exact(z['bright'],q['brightMaskSHA'],q['brightPixels']),'dark':exact(z['dark'],q['darkMaskSHA'],q['darkPixels'])}
for i,g in enumerate(q['withinBoardGroups']):
 k=(z['ids'][:,0]==g['row'])&(z['ids'][:,1]==g['board'])&z['interior']
 for name,sel in [('high',k&(z['gr']>=.45)),('low',k&(z['gr']<=-.45))]:
  a=np.zeros((360,640),'u1');a[z['sy'][sel],z['sx'][sel]]=1;fields[f'{i}-{name}']=exact(a,g[name+'MaskSHA'],g[name+'Pixels'])
if __name__=='__main__':
 out=Path(sys.argv[1]);assert not out.exists();np.savez_compressed(out,**fields)
 print(json.dumps({'terminal':'PASS_FIGURE1_EXACT_FROZEN_SOURCE_MASKS','masks':len(fields),'fileSHA':H(out.read_bytes())}))
