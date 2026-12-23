import json,sys
from pathlib import Path
import numpy as np
from PIL import Image
p=Path(sys.argv[1] if len(sys.argv)>1 else "retry")
a=np.array(Image.open('control/front-close.png' if Path('control/front-close.png').exists() else 'control-front-close.png').convert('RGB'),dtype=np.int16)
b=np.array(Image.open(p/'front-close.png' if (p/'front-close.png').exists() else 'native-front-close.png').convert('RGB'),dtype=np.int16)
x0,y0,x1,y1=340,270,625,460
a=a[y0:y1,x0:x1];b=b[y0:y1,x0:x1]
def magenta(a):return (a[:,:,0]-a[:,:,1]>45)&(a[:,:,2]-a[:,:,1]>35)
def cyan(a):return (a[:,:,1]-a[:,:,0]>80)&(a[:,:,2]-a[:,:,0]>80)&(abs(a[:,:,1]-a[:,:,2])<30)
ac=cyan(a);bc=cyan(b);am=magenta(a);bm=magenta(b);core=ac&bc
r={'crop':[x0,y0,x1,y1],'controlCyan':int(ac.sum()),'nativeCyan':int(bc.sum()),'commonCyan':int(core.sum()),'commonCyanExact':int((core&(np.max(abs(a-b),axis=2)==0)).sum()),'controlMagenta':int(am.sum()),'nativeMagenta':int(bm.sum()),'environment':'actual VM SwiftShader; synthetic overlapping marker test; no physical installation or native GPU claim'}
if bm.any():r['nativeMagentaMedian']=np.median(b[bm],axis=0).tolist()
(p/'pixel-audit.json' if p.exists() else Path('pixel-audit.json')).write_text(json.dumps(r,indent=2));print(r)
