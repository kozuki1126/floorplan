import hashlib,json,numpy as np
from pathlib import Path as P
from PIL import Image
D=P('/tmp/fos6-inner204-material-v1');W=P('/tmp/fos6-oidn-ldr-blend45-v1');H=lambda b:hashlib.sha256(b).hexdigest()
p=D/'historical-stock-B-receipt.json';assert H(p.read_bytes())=='ee444c022927516d0fc9fccb848a6ab6c69d3ee7a12e308d9dc013dfaeb0056f';r=json.loads(p.read_bytes());im=D/'historical-stock-B.png';assert H(im.read_bytes())==r['frames'][0]['sha256']=='392b4d051095739571f83c9c806f4569c9c2789efd3c53fd4c347fcc88770e01';assert r['profile']=={'resolution':[640,360],'samples':32};rows=r['merchScope']['grid4'];assert len(rows)==14400 and r['merchScope']['actualSelectedInnerInstances']==204; m=np.empty((90,160),object)
for x,y,o,dist,a,d in rows:assert x%4==y%4==2;m[y//4,x//4]=a
with Image.open(im)as v:assert v.size==(640,360) and v.mode=='RGB';rgb=np.asarray(v);Y=rgb.astype(float)@np.array([.2126,.7152,.0722])
# fixed 40x40 digital rectangles selected by first row-major pure 10x10 owner samples; not claimed dense masks.
R=[]
def rect(name,owner,xrange,yrange,n=10):
 for i in yrange:
  for j in xrange:
   if np.all(m[i:i+n,j:j+n]==owner) and m[i:i+n,j:j+n].shape==(n,n):
    box=[j*4,i*4,(j+n)*4,(i+n)*4]
    if all(box[2]<=a['box'][0] or box[0]>=a['box'][2] or box[3]<=a['box'][1] or box[1]>=a['box'][3]for a in R):R.append(dict(name=name,owner=owner,box=box,gridPoints=n*n));return
 raise AssertionError(name)
rect('nearAisle','Shell_Floor',range(45,110),range(65,80));rect('farAisle','Shell_Floor',range(55,105),range(48,65));rect('neutralCeiling','ceiling-mart-fitout-reference-ceil1',range(35,125),range(0,16));rect('neutralPartition','在庫補充通路_RightPartition',range(0,45),range(0,25));rect('heldoutAisle','Shell_Floor',range(45,110),range(65,80))
# find first 4x4 source sample rectangle on individual cartons, distinct left/right; flat material source interiors 16px square.
cartons=json.loads((D/'fixed-roi-source.json').read_bytes())['selectedCartonIDs']
for side in ('1','2'):
 found=False
 for owner in sorted(o for o in cartons if 'gondola'+side+'-'in o):
  try:rect('cartonSide'+side,owner,range(0,157),range(0,87),4);found=True;break
  except AssertionError:pass
 assert found
# Source geometry adjacent paired samples from two sides, preserving polarity via fixed orientation (positive=target side). Require 2 grid samples each side, no other owner. Baseline-only aggregate edge selection by largest support count among defined axis/side groups with contrast>10 and valid crossing, no candidate output exists.
def edge_profile(y,coords,axis,sign):
 offs=range(-6,6);p=np.mean([[y[r+d*sign,c]if axis=='v'else y[r,c+d*sign]for d in offs]for r,c in coords],axis=0);contrast=float(p[:3].mean()-p[-3:].mean());sgn=1 if contrast>0 else -1;contrast=abs(contrast);assert contrast>10
 f=(p-p[-3:].mean())/(contrast*sgn)
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(i-5.5));return float(i-6+(f[i]-t)/(f[i]-f[i+1]))
 mid=cross(.5);width=cross(.1)-cross(.9);assert width>0;return dict(contrastDN=contrast,polarity=sgn,positionPx=mid,widthPx=width,profileDN=p.tolist())
def select(kind):
 choices=[]
 for axis in ('v','h'):
  for side in ('1','2'):
   for sign in (1,-1):
    coords=[]
    for i in range(3,87):
     for j in range(3,157):
      vals=[m[i+k*sign,j]if axis=='v'else m[i,j+k*sign]for k in (-2,-1,0,1)]
      a,b,c,d=vals
      if a!=b or c!=d:continue
      host='fx-mart-gondola'+side+'-'
      valid=(str(a).startswith('CG_ONLY_FOS6_PROP_'+host)and str(c)==str(a).split('CG_ONLY_FOS6_PROP_')[1].split('_')[0])if kind=='product'else (str(a).startswith(host)and not str(c).startswith('CG_ONLY')and c!=a)
      if not valid:continue
      # center between the two 4px sample points x/y 2+4j; offsets are true-resolution image pixels, not 4px measurement.
      coords.append([i*4+2-2*sign if axis=='v'else i*4+2,j*4+2-2*sign if axis=='h'else j*4+2])
    if len(coords)<12:continue
    try:met=edge_profile(Y,coords,axis,sign)
    except AssertionError:continue
    choices.append(dict(kind=kind,axis=axis,side=side,sign=sign,coords=coords,sourceSupport=len(coords),A0=met))
 assert choices,kind
 return sorted(choices,key=lambda q:(-q['sourceSupport'],q['axis'],q['side'],q['sign']))[0]
E=[select('product'),select('shelfSourceSilhouette')];out=dict(scope='Fixed historical 4px source first-hit sampling, not dense mask. Full-resolution pixel profile anchored to geometry sample transitions; baseline-only eligible profile selection.',sourceReceiptSHA=H(p.read_bytes()),sourcePNGSHA=H(im.read_bytes()),decodedRGBSHA=H(rgb.tobytes()),gridRows=14400,rectangles=R,edges=E)
print(json.dumps(out,indent=2));
if __name__=='__main__':(W/'roi.json').write_text(json.dumps(out,indent=2)+'\n')
