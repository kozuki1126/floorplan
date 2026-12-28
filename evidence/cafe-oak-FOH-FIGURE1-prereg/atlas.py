import hashlib,json
from pathlib import Path
import numpy as np
P=Path(__file__).resolve().parent
Q=json.loads((P/'plan.json').read_text())
r=json.loads(Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/prereg.json').read_text())
rows={x['logicalGltfRow']:x for x in r['rowPhaseTable']}
gain=np.array(Q['authorScales']['normalizationGainRGB'])
def seeds(row,board):
 # independent deterministic board-local phases; no photographs and no real SKU data
 b=hashlib.sha256(f'cafe-fictional-oak-figure-v1:{row}:{board}'.encode()).digest();return np.frombuffer(b,dtype='<u2').astype(float)/65535.
def modulator(xs,ys,row):
 # X across 9m, Y measured from front plan y=11.5 toward kitchen seam.
 # Source ROWPHASE1 exact short joint phase retained; each board has separate longitudinal figure.
 seam=rows[row]['targetSeamPx']/512*1.8
 n=np.floor((xs-seam)/1.8).astype(int);u=(xs-seam)-n*1.8;v=ys-row*.15
 out=np.ones((len(ys),len(xs),3),dtype=float)
 for board in np.unique(n):
  use=n==board;z=seeds(row,int(board));x=u[use][None,:];y=v[:,None]
  # 30–65mm broad growth-ring figure scales are authored visual envelopes, not measured annual-ring pitch.
  # elongated varying phase along .36–.90m, cross-grain warped by a small source-local curvature.
  f1=.045+.020*z[2];f2=.030+.012*z[3];f3=.021+.007*z[4]
  warp=.007*np.sin(2*np.pi*(x/(.55+.35*z[5])+z[6]))+.003*np.sin(2*np.pi*(x/(.36+.22*z[7])+z[8]))
  g=.55*np.sin(2*np.pi*((y+warp)/f1+z[9]))+.30*np.sin(2*np.pi*((y-.6*warp)/f2+z[10]))+.15*np.sin(2*np.pi*((y+.3*warp)/f3+z[11]))
  # Smooth low-frequency material reflectance, not stylized seams, physical pitch or actual scanned grain.
  tone=(z[0]-.5)*.20;warm=(z[1]-.5)*.08
  rgb=(1+tone+.105*g)[...,None]*np.array([1+.45*warm,1-.05*warm,1-.70*warm])
  out[:,use,:]=rgb
 return out

def chunks():
 xs=(np.arange(1800)+.5)*.005;ys=(np.arange(1650)+.5)*.005
 for row in range(55):
  out=np.ones((30,1800,4),dtype='<f4')
  out[:,:,:3]=modulator(xs,ys[row*30:(row+1)*30],row)*gain
  yield out
def digest():
 h=hashlib.sha256()
 for z in chunks():h.update(z.tobytes())
 return h.hexdigest()
if __name__=='__main__':print(digest())
