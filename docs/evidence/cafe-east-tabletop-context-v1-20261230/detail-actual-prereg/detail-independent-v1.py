"""Independent actual East34 detail mask/PNG verification only; no Blender."""
from pathlib import Path as P
import sys,json,hashlib,struct,zlib,numpy as np
from PIL import Image
D=P('/tmp/cafe-tabletop-context-v1');mode=sys.argv[1];assert mode in('static','render');O=D/('detail-actual-'+mode)
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();r=json.loads((O/'receipt.json').read_bytes());assert r['terminal']==('PASS_EAST34_DETAIL_ACTUAL_STATIC_ONLY'if mode=='static'else'CAPTURED_EAST34_DETAIL_TRIAD_PENDING_INDEPENDENT')and r['privatePrecisionA1Exact']and H(O/'masks.npz')==r['maskSHA']
for p,h in json.loads((D/'detail-actual-pins.json').read_bytes()).items():assert H(p)==h
z=np.load(O/'masks.npz',allow_pickle=False);n=z['native'];roles=z['roleNames'];pn=z['propNames'];new=z['new'];host=z['host'];prot=z['protected'];floor=z['floor'];target='fixture-fictional-cafe-morning-light-seat2-t';pix=new>=0
assert n.shape==new.shape==host.shape==prot.shape==floor.shape==(360,640) and np.array_equal(host,n==list(roles).index(target))and not(pix&~host).any()
assert np.array_equal(prot,np.isin(n,[i for i,k in enumerate(roles)if k!=target and k.startswith(('fixture-','opening-'))])) and np.array_equal(floor,n==list(roles).index('Shell_Floor'))
v=r['actualStaticValues'];g=r['actualStaticGates'];assert all(g.values())and len(g)==11 and all(v['nearFive']) and v['actualNearestM']>=.23 and v['frameMarginPx']>=12 and v['volumeOverlapTriangles']==0
assert len(v['support9'])==9 and all(q[1]==target and abs(q[0][2]-.75)<=2e-5 and abs(q[2]-.1)<=2e-5 for q in v['support9'])
assert v['newPixels']==int(pix.sum())>=100 and v['originalHostPixels']==int(host.sum())and v['hostRetainedPercent']==100*float((host&~pix).sum()/host.sum())>=90 and v['intercept']=={target:int(pix.sum())}
counts={k:int((new==i).sum())for i,k in enumerate(pn)};assert counts==v['byProp']and all(x>=y for x,y in zip(counts.values(),[30,10,20,8])) and int(prot.sum())==v['protectedPixels']>=100 and int(floor.sum())==v['floorPixels']>=100
p=np.load(D/'detail-seat2-source-screen-masks.npz',allow_pickle=False);assert v['sourcePredictionMaskDiffPixels']==int((p[target]!=pix).sum())
out={'terminal':'PASS_EAST34_DETAIL_INDEPENDENT_STATIC_ONLY','receiptSHA':H(O/'receipt.json'),'maskSHA':H(O/'masks.npz'),'scope':'separate fictional detail insert; historical wide and broad quality HOLD unchanged; no native placement/real SKU/physical/stock/price/video approval','actualStaticValues':v,'actualRender':False}
if mode=='render':
 s=json.loads((D/'detail-actual-static/independent.json').read_bytes());assert s['terminal']=='PASS_EAST34_DETAIL_INDEPENDENT_STATIC_ONLY';prev=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False);assert set(prev.files)==set(z.files)and all(np.array_equal(prev[k],z[k])for k in z.files)
 assert [a['arm']for a in r['frames']]==['A0','B','A1'];ims=[];raw=[]
 for a in r['frames']:
  f=O/(a['arm']+'.png');assert H(f)==a['pngSha256']and f.stat().st_size==a['bytes'];im=np.asarray(Image.open(f).convert('RGB'));assert im.shape==(360,640,3)and hashlib.sha256(im.tobytes()).hexdigest()==a['decodedRgbSha256'];ims.append(im);raw.append(f.read_bytes())
 def chunks(b):
  assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
  while i<len(b):
   q,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+q];crc=struct.unpack_from('>I',b,i+8+q)[0];assert len(d)==q and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+q
  assert i==len(b)and rows[-1][0]==b'IEND';return rows
 x,y=chunks(raw[0]),chunks(raw[2]);assert [v[0]for v in x]==[v[0]for v in y]
 allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diffs=[];other=True
 for i,(a,b)in enumerate(zip(x,y)):
  if a==b:continue
  k=a[1].split(b'\0',1)[0].decode(errors='replace');l=b[1].split(b'\0',1)[0].decode(errors='replace')
  if a[0]==b[0]==b'tEXt'and k==l and k in allowed:diffs.append({'index':i,'key':k,'A0':a[1].split(b'\0',1)[1].decode(),'A1':b[1].split(b'\0',1)[1].decode()})
  else:other=False
 delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2)
 # 2% fixed non-target controls as in prior MUGI separate-detail experiment; retained table may show physically plausible local shadows, measured not hidden.
 val={'targetMedianDN':float(np.median(delta[pix])),'target20DNFraction':float((delta[pix]>=20).mean()),'protected20DNFraction':float((delta[prot]>=20).mean()),'floor20DNFraction':float((delta[floor]>=20).mean()),'retainedTable20DNFraction':float((delta[host&~pix]>=20).mean()),'byPropMedianDN':{k:float(np.median(delta[new==i]))for i,k in enumerate(pn)}}
 gg={'A0A1DecodedExact':bool(np.array_equal(ims[0],ims[2])),'A0A1IDATExact':all(a==b for a,b in zip(x,y)if a[0]==b'IDAT'),'nonVolatileChunksExact':other,'localMedianDN15':val['targetMedianDN']>=15,'local20DN45pct':val['target20DNFraction']>=.45,'protected20DNMax2pct':val['protected20DNFraction']<=.02,'floor20DNMax2pct':val['floor20DNFraction']<=.02}
 out.update(terminal='PASS_EAST34_DETAIL_LOCAL_PIXEL_ONLY'if all(gg.values())else'HOLD_EAST34_DETAIL_LOCAL_PIXEL',actualRender=True,rawA0A1Exact=raw[0]==raw[2],predeclaredVolatileTextDiffs=diffs,localValues=val,localGates=gg,visualReviewPending=True)
 p=O/'independent.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],flush=True);sys.exit(0 if out['terminal'].startswith('PASS')else 2)
p=O/'independent.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out['terminal'],flush=True)
