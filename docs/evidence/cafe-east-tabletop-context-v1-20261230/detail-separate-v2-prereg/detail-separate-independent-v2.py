"""Independent exact cross-process East34 A0/B/A1 and old partial A0 control."""
from pathlib import Path as P
import hashlib,json,struct,zlib,sys,numpy as np
from PIL import Image
D=P('/tmp/cafe-tabletop-context-v1');H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();J=lambda p:json.loads(P(p).read_bytes());static=J(D/'detail-actual-static/receipt.json');ind=J(D/'detail-actual-static/independent.json')
assert static['terminal']=='PASS_EAST34_DETAIL_ACTUAL_STATIC_ONLY'and ind['terminal']=='PASS_EAST34_DETAIL_INDEPENDENT_STATIC_ONLY' and H(D/'detail-actual-static/receipt.json')==ind['receiptSHA']
old=D/'detail-actual-render';oldr=J(old/'receipt.json');assert H(old/'receipt.json')=='ff73796b10eb39999027783d49df6a5838a27677528635c48e7da0603373fe73'and oldr['terminal']=='HOLD_EAST34_DETAIL_RENDER'and len(oldr['frames'])==1 and oldr['frames'][0]['arm']=='A0' and H(old/'A0.png')=='9849aa123a64cbe3de04ae9807242ab49d6cb2067afb7a07c9bdc461a310701b'
pins=J(D/'detail-actual-pins.json')
for p,h in pins.items():assert H(p)==h
m=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False);assert H(D/'detail-actual-static/masks.npz')==static['maskSHA'];pix=m['new']>=0;prot=m['protected'];floor=m['floor'];host=m['host'];pn=m['propNames']
keys=['actualStaticValues','actualStaticGates','maskSHA','sourceFingerprint','oldContextFingerprint','newContextFingerprint','combinedSourceFingerprint','sourceSupplementalFingerprint','propFingerprint','settings','rig','historicalWideSHA','camera','privatePrecisionA1Exact']
ims=[];raws=[];receipts=[]
def read(arm,folder,r):
 assert all(r[k]==static[k]for k in keys) and r['privatePrecisionA1Exact']and all(r['actualStaticGates'].values())and H(folder/'private-import-only.glb')=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
 z=np.load(folder/'masks.npz',allow_pickle=False);assert H(folder/'masks.npz')==r['maskSHA']and set(z.files)==set(m.files)and all(np.array_equal(z[k],m[k])for k in m.files)
 a=r['frames'][0];f=folder/(arm+'.png');assert a['arm']==arm and H(f)==a['pngSha256']and f.stat().st_size==a['bytes'];im=np.asarray(Image.open(f).convert('RGB'));assert im.shape==(360,640,3)and hashlib.sha256(im.tobytes()).hexdigest()==a['decodedRgbSha256'];return im,f.read_bytes(),{'arm':arm,'folder':str(folder),'frame':a,'receiptSHA':H(folder/'receipt.json'),'maskSHA':r['maskSHA']}
oi,ob,orr=read('A0',old,oldr)
for arm in ('A0','B','A1'):
 folder=D/('detail-actual-separate-v2-'+arm);r=J(folder/'receipt.json');assert r['terminal']=='CAPTURED_EAST34_DETAIL_SEPARATE_ARM_PENDING_INDEPENDENT'and r['separateProcessArm']==arm and r['priorResourceHoldPreserved']and len(r['frames'])==1
 im,b,rr=read(arm,folder,r);ims.append(im);raws.append(b);receipts.append(rr)
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
 assert i==len(b)and rows[-1][0]==b'IEND';return rows
def control(a,b,ia,ib):
 x,y=chunks(a),chunks(b);assert [v[0]for v in x]==[v[0]for v in y]
 allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diffs=[];other=True
 for i,(v,w)in enumerate(zip(x,y)):
  if v==w:continue
  k=v[1].split(b'\0',1)[0].decode(errors='replace');l=w[1].split(b'\0',1)[0].decode(errors='replace')
  if v[0]==w[0]==b'tEXt'and k==l and k in allowed:diffs.append({'index':i,'key':k,'old':v[1].split(b'\0',1)[1].decode(),'new':w[1].split(b'\0',1)[1].decode()})
  else:other=False
 return {'decodedExact':bool(np.array_equal(ia,ib)),'IDATExact':all(v==w for v,w in zip(x,y)if v[0]==b'IDAT'),'nonVolatileChunksExact':other,'rawExact':a==b,'predeclaredVolatileTextDiffs':diffs}
a=control(ob,raws[0],oi,ims[0]);b=control(raws[0],raws[2],ims[0],ims[2])
g={name+key:p[key]for name,p in [('oldA0ToFreshA0',a),('freshA0ToFreshA1',b)]for key in ('decodedExact','IDATExact','nonVolatileChunksExact')}
delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2)
v={'targetMedianDN':float(np.median(delta[pix])),'target20DNFraction':float((delta[pix]>=20).mean()),'protected20DNFraction':float((delta[prot]>=20).mean()),'floor20DNFraction':float((delta[floor]>=20).mean()),'retainedTable20DNFraction':float((delta[host&~pix]>=20).mean()),'byPropMedianDN':{k:float(np.median(delta[m['new']==i]))for i,k in enumerate(pn)}}
g.update(localMedianDN15=v['targetMedianDN']>=15,local20DN45pct=v['target20DNFraction']>=.45,protected20DNMax2pct=v['protected20DNFraction']<=.02,floor20DNMax2pct=v['floor20DNFraction']<=.02)
r={'terminal':'PASS_EAST34_DETAIL_SEPARATE_PROCESS_LOCAL_PIXEL_ONLY'if all(g.values())else'HOLD_EAST34_DETAIL_SEPARATE_PROCESS_LOCAL_PIXEL','scope':'Fresh own Blender process per arm, old partial resource HOLD retained; two-shot fictional detail only, no inventory/physical/native/price/full quality/video claim','staticReceiptSHA':H(D/'detail-actual-static/receipt.json'),'priorPartialResourceHoldReceiptSHA':H(old/'receipt.json'),'oldA0':orr,'freshArms':receipts,'oldA0ToFreshA0':a,'freshA0ToFreshA1':b,'localGates':g,'localValues':v,'visualReviewPending':True}
p=D/'detail-actual-separate-v2-independent.json';assert not p.exists();p.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'],flush=True);sys.exit(0 if r['terminal'].startswith('PASS')else 2)
