import json,hashlib
from pathlib import Path as P
from PIL import Image
import numpy as np
O=P('/tmp/atelier-u4-guided-d-actual-v1');G=P('/tmp/atelier-u4-guide-actual-v1')
a=O/'A0-replay.png';b=G/'U4-B.png';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(b)=='42c225f3b514cad91af5b0328a3da7b71290bc7833f5df0e8b2ad653035d801b'
assert H(a)==json.loads((O/'display-A0.json').read_text())['A0SHA']
def read(p):
 im=Image.open(p);assert im.size==(640,360) and im.mode=='RGB';return np.asarray(im)
d=np.abs(read(a).astype(int)-read(b).astype(int));r={'terminal':'PASS_U4_A0_AGX_PFM_EXACT'if not d.any()else'HOLD_U4_A0_AGX_PFM_EXACT','A0SHA':H(a),'historicalSHA':H(b),'differentPixels':int(np.any(d,axis=2).sum()),'maxDN':int(d.max()),'noFilter':True}
(O/'a0-exact.json').write_text(json.dumps(r,indent=2)+'\n');print(r);raise SystemExit(0 if not d.any()else 2)
