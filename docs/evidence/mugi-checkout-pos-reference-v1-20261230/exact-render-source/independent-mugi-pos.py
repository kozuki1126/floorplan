"""Independent local mask and PNG gate. Never renders or edits source."""
from pathlib import Path as P
import json,sys,struct,zlib,hashlib,numpy as np
from PIL import Image
D=P('/tmp/mugi-checkout-pos-reference-v1');OLD=P('/tmp/mugi-bread1-current-audit');mode=sys.argv[1];assert mode in ['static','render'];O=D/('actual-'+mode)
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
r=json.loads((O/'receipt.json').read_bytes());assert r['terminal']==('PASS_MUGI_POS_STATIC_REFERENCE_ONLY'if mode=='static'else'CAPTURED_MUGI_POS_TRIAD_PENDING_INDEPENDENT') and H(O/'masks.npz')==r['maskSHA']
z=np.load(O/'masks.npz',allow_pickle=False);old=np.load(OLD/'source-owner-masks.npz',allow_pickle=False)
assert all(z[k].shape==(360,640)for k in z.files)
a=z['native'];bread=z['bread'];p=z['device'];s=z['screen'];g=z['glass'];c=z['cash'];f=z['floor'];oldb=bread>=0
assert np.array_equal(a,old['nativeOwner'])and np.array_equal(bread,old['propIndex']) and not (s&~p).any()and not (p&~(c|g)).any()and not (c&g).any()
v=r['sourceChecks'];assert len(v['support9'])==9 and all(x['owner']=='fixture-fictional-bakery-mugi-20261227-cash' and abs(x['point'][2]-.9)<2e-5 and abs(x['distanceM']-.65)<2e-5 for x in v['support9'])
for k,x in [('devicePixels',p),('screenPixels',s),('cashBefore',c),('cashIntercept',p&c),('glassBefore',g),('glassIntercept',p&g),('oldBreadOverlap',p&oldb),('oldBreadPixels',oldb),('floorControlPixels',f)]:assert v[k]==int(x.sum())
assert v['volumeOverlap']==0 and v['newDeviceTriangles']==1020 and v['originalGeometry102162']
assert p.sum()>=150 and s.sum()>=30 and (p&c).sum()<=.05*c.sum() and g.sum()>0 and (p&g).sum()<=min(250,.05*g.sum()) and not (p&oldb).any()and not(p&f).any() and f.sum()>=100 and all(r['sourceGates'].values())
out={'terminal':'PASS_MUGI_POS_INDEPENDENT_STATIC_ONLY','receiptSHA':H(O/'receipt.json'),'maskSHA':H(O/'masks.npz'),'devicePixels':int(p.sum()),'screenPixels':int(s.sum()),'cashInterceptionPercent':100*float((p&c).sum()/c.sum()),'glassInterceptionPercent':100*float((p&g).sum()/g.sum()),'oldBreadInterception':int((p&oldb).sum()),'scope':'hypothetical CG source reference only, no normal catalog/placement/support/physical/operation/price/stock/video/whole quality admission','actualRender':False}
if mode=='render':
 q=json.loads((D/'actual-static/independent.json').read_bytes());assert q['terminal']=='PASS_MUGI_POS_INDEPENDENT_STATIC_ONLY'
 static=np.load(D/'actual-static/masks.npz',allow_pickle=False);assert all(np.array_equal(static[k],z[k])for k in z.files)
 assert [x['role']for x in r['frames']]==['A0','B','A1'];ims=[];raw=[]
 for row in r['frames']:
  file=O/(row['role']+'.png');assert H(file)==row['pngSHA'];im=np.asarray(Image.open(file).convert('RGB'));assert im.shape==(360,640,3)and hashlib.sha256(im.tobytes()).hexdigest()==row['decodedRGBSHA'];ims.append(im);raw.append(file.read_bytes())
 def chunks(b):
  assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
  while i<len(b):
   n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
  assert i==len(b)and rows[-1][0]==b'IEND';return rows
 x,y=chunks(raw[0]),chunks(raw[2]);assert len(x)==len(y)and [v[0]for v in x]==[v[0]for v in y]
 white={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diff=[];other=True
 for i,(v,w)in enumerate(zip(x,y)):
  if v==w:continue
  k=v[1].split(b'\0',1)[0].decode(errors='replace');k2=w[1].split(b'\0',1)[0].decode(errors='replace')
  if v[0]==w[0]==b'tEXt' and k==k2 and k in white:diff.append({'index':i,'key':k,'A0':v[1].split(b'\0',1)[1].decode(),'A1':w[1].split(b'\0',1)[1].decode()})
  else:other=False
 delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2)
 hist=np.asarray(Image.open(OLD/'B.png').convert('RGB'));assert H(OLD/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975'
 gates={'historicalBREAD1_BDecodedExact':bool(np.array_equal(hist,ims[0])),'A0A1DecodedExact':bool(np.array_equal(ims[0],ims[2])),'A0A1IDATExact':all(v==w for v,w in zip(x,y)if v[0]==b'IDAT'),'nonVolatileChunksExact':other,'deviceMedianDN15':float(np.median(delta[p]))>=15,'device20DN45pct':float((delta[p]>=20).mean())>=.45,'oldBread20DNMax2pct':float((delta[oldb]>=20).mean())<=.02,'floor20DNMax2pct':float((delta[f]>=20).mean())<=.02}
 out.update(terminal='PASS_MUGI_POS_LOCAL_PIXEL_ONLY'if all(gates.values())else'HOLD_MUGI_POS_LOCAL_PIXEL',gates=gates,rawA0A1Exact=raw[0]==raw[2],predeclaredVolatileTextDiffs=diff,deviceMedianDN=float(np.median(delta[p])),device20DN=float((delta[p]>=20).mean()),oldBread20DN=float((delta[oldb]>=20).mean()),floor20DN=float((delta[f]>=20).mean()),actualRender=True,priorStrictHOLDUnchanged=True,visualReviewPending=True)
f=O/'independent.json';assert not f.exists();f.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out));sys.exit(0 if out['terminal'].startswith('PASS')else 2)
