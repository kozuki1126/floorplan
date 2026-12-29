"""Two independent fresh unfiltered generated-image replay outputs, no historical parity claim."""
import pathlib,json,hashlib
from PIL import Image
import numpy as np
P=pathlib.Path;O=P('/tmp/atelier-u4-guided-matched-actual-v1');A=P('/tmp/atelier-u4-guided-d-actual-v1');G=P('/tmp/atelier-u4-guide-actual-v1')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=json.loads((O/'prepare-receipt.json').read_text());assert p['terminal']=='PASS_MATCHED_PATH_INPUT_PFM_EXACT_ONLY'and p['priorHOLDReceiptSHA']==H(A/'a0-exact.json')
d0=json.loads((O/'display-A0.json').read_text());dq=json.loads((O/'display-Q.json').read_text());assert d0['config']==dq['config']==json.loads((A/'display-A0.json').read_text())['config']
a,q=O/'A0-replay.png',O/'Q-replay.png';assert H(a)==d0['A0SHA']and H(q)==dq['QSHA']
def read(p):
 im=Image.open(p);assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
x,y,old,hist=map(read,(a,q,A/'A0-replay.png',G/'U4-B.png'))
d=x.astype(int)-hist.astype(int);g={'freshRepeatExact':np.array_equal(x,y),'priorGeneratedPathExact':np.array_equal(x,old),'historicalRenderMismatchRetained':int(np.any(d!=0,axis=2).sum())==162798 and int(abs(d).max())==2}
r={'terminal':'PASS_U4_MATCHED_REPLAY_QUALIFICATION_ONLY'if all(g.values())else'HOLD_U4_MATCHED_REPLAY_QUALIFICATION','gates':g,'A0SHA':H(a),'QSHA':H(q),'historicalRenderSHA':H(G/'U4-B.png'),'historicalDifferentPixels':int(np.any(d!=0,axis=2).sum()),'historicalMaxDN':int(abs(d).max()),'samePathConfig':d0['config'],'priorHOLDReceiptSHA':p['priorHOLDReceiptSHA'],'historicalRenderParity':False,'noFilter':True}
(O/'a0-matched.json').write_text(json.dumps(r,indent=2)+'\n');print(r);raise SystemExit(0 if all(g.values())else 2)
