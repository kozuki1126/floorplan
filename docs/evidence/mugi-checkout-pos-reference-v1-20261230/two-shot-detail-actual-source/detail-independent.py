"""Actual independent source/owner/contact and new camera local image checks; no render."""
from pathlib import Path as P
import json,sys,struct,zlib,hashlib,numpy as np
from PIL import Image
D=P('/tmp/mugi-checkout-pos-reference-v1');mode=sys.argv[1];assert mode in ['static','render'];O=D/('detail-actual-'+mode);H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
r=json.loads((O/'receipt.json').read_bytes());assert r['terminal']==('PASS_MUGI_TWO_SHOT_DETAIL_ACTUAL_STATIC_ONLY'if mode=='static'else'CAPTURED_MUGI_TWO_SHOT_DETAIL_TRIAD_PENDING_INDEPENDENT') and H(O/'masks.npz')==r['maskSHA']
z=np.load(O/'masks.npz',allow_pickle=False);p=z['device'];s=z['screen'];plane=z['staffPlane'];remain=z['staffPlaneRetained'];contact=z['projectedContact'];low=z['baseLow'];cash=z['cash'];floor=z['floor'];glass=z['glass'];oldbread=z['bread']>=0;protected=z['protected']
assert np.array_equal(remain,plane&~p)and not(s&~p).any()and not(contact&~low).any()and not(p&~(cash|floor)).any()and not(p&(glass|oldbread|protected)).any()
assert p.sum()>=2400 and s.sum()>=800 and remain.sum()>=2000 and z['staffFront'].sum()>=100 and max(z['staffLeft'].sum(),z['staffRight'].sum())>=100
pad=np.pad(remain,2,constant_values=False);near=np.zeros_like(remain)
for dx in range(5):
 for dy in range(5):near|=pad[dy:dy+360,dx:dx+640]
assert np.array_equal(contact,low&near);cy,cx=np.where(contact);assert len(cx)>=20 and int(cx.max()-cx.min()+1)>=12
v=r['actualDetailValues'];g=r['actualDetailGates'];assert all(g.values())and v['routeProbeCount']==175 and v['routeActualMinM']>=.23 and all(v['nearFive'])and v['deviceFrameMarginPx']>=12
for k,a in [('devicePixels',p),('screenPixels',s),('staffFL900Before',plane),('staffFL900Retained',remain),('staffFrontMarginPixels',z['staffFront']),('staffBackMarginPixels',z['staffBack']),('staffLeftMarginPixels',z['staffLeft']),('staffRightMarginPixels',z['staffRight']),('baseDeviceWithin2pxOfVisibleFL900',contact),('deviceBase0to20mmPixels',low),('glazingIntercept',p&glass),('otherOwnerIntercept',p&~(cash|floor)),('oldBreadInterception',p&oldbread),('floorBackdropInterceptPixels',p&floor),('protectedOwnerControlPixels',protected)]:assert v[k]==int(a.sum())
assert v['contactXSpanPx']==int(cx.max()-cx.min()+1) and v['contactYSpanPx']==int(cy.max()-cy.min()+1)
assert abs(v['cashWholeRetainedPct']-100*(1-(p&cash).sum()/cash.sum()))<1e-12 and abs(v['floorBackdropInterceptPct']-100*(p&floor).sum()/floor.sum())<1e-12
assert len(v['support9'])==9 and all(x['owner']=='fixture-fictional-bakery-mugi-20261227-cash' and abs(x['point'][2]-.9)<2e-5 and abs(x['distanceM']-.65)<2e-5 for x in v['support9'])
source=np.load(D/'two-shot-detail-source-masks.npz',allow_pickle=False);diff={k:int((z[k]!=source[k]).sum())for k in source.files};assert diff==r['sourcePredictionMaskPixelDiffs']
out={'terminal':'PASS_MUGI_TWO_SHOT_DETAIL_INDEPENDENT_STATIC_ONLY','receiptSHA':H(O/'receipt.json'),'maskSHA':H(O/'masks.npz'),'actualDetailValues':v,'sourcePredictionMaskPixelDiffs':diff,'scope':'Hypothetical device detail hard-cut after unchanged wide BREAD1. Prior full-host overview HOLD, no native/physical/stock/price/operation/video/whole quality approval.','actualRender':False}
if mode=='render':
 old=json.loads((D/'detail-actual-static/independent.json').read_bytes());assert old['terminal']=='PASS_MUGI_TWO_SHOT_DETAIL_INDEPENDENT_STATIC_ONLY';zz=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False);assert all(np.array_equal(zz[k],z[k])for k in z.files)
 assert [x['role']for x in r['frames']]==['A0','B','A1'];ims=[];raw=[]
 for row in r['frames']:
  f=O/(row['role']+'.png');assert H(f)==row['pngSHA'];im=np.asarray(Image.open(f).convert('RGB'));assert im.shape==(360,640,3) and hashlib.sha256(im.tobytes()).hexdigest()==row['decodedRGBSHA'];ims.append(im);raw.append(f.read_bytes())
 def chunks(b):
  assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
  while i<len(b):
   n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
  assert i==len(b)and rows[-1][0]==b'IEND';return rows
 x,y=chunks(raw[0]),chunks(raw[2]);assert len(x)==len(y)and [v[0]for v in x]==[v[0]for v in y]
 white={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diffs=[];other=True
 for i,(a,b)in enumerate(zip(x,y)):
  if a==b:continue
  k=a[1].split(b'\0',1)[0].decode(errors='replace');k2=b[1].split(b'\0',1)[0].decode(errors='replace')
  if a[0]==b[0]==b'tEXt' and k==k2 and k in white:diffs.append({'index':i,'key':k,'A0':a[1].split(b'\0',1)[1].decode(),'A1':b[1].split(b'\0',1)[1].decode()})
  else:other=False
 delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2);floorCtrl=floor&~p
 assert protected.sum()>=100 and floorCtrl.sum()>=100
 vals={'deviceMedianDN':float(np.median(delta[p])),'device20DNFraction':float((delta[p]>=20).mean()),'protected20DNFraction':float((delta[protected]>=20).mean()),'floorControl20DNFraction':float((delta[floorCtrl]>=20).mean()),'oldBread20DNFraction':float((delta[oldbread]>=20).mean())if oldbread.any()else None,'oldBreadVisiblePixels':int(oldbread.sum())}
 g2={'A0A1DecodedExact':bool(np.array_equal(ims[0],ims[2])),'A0A1IDATExact':all(a==b for a,b in zip(x,y)if a[0]==b'IDAT'),'nonVolatileChunksExact':other,'targetMedianDN15':vals['deviceMedianDN']>=15,'target20DN45pct':vals['device20DNFraction']>=.45,'protectedControl20DNMax2pct':vals['protected20DNFraction']<=.02,'floorControl20DNMax2pct':vals['floorControl20DNFraction']<=.02}
 if oldbread.any():g2['oldBread20DNMax2pct']=vals['oldBread20DNFraction']<=.02
 out.update(terminal='PASS_MUGI_TWO_SHOT_DETAIL_LOCAL_PIXEL_ONLY'if all(g2.values())else'HOLD_MUGI_TWO_SHOT_DETAIL_LOCAL_PIXEL',localGates=g2,localValues=vals,rawA0A1Exact=raw[0]==raw[2],predeclaredVolatileTextDiffs=diffs,actualRender=True,priorOverviewHOLDUnchanged=True,visualReviewPending=True)
f=O/'independent.json';assert not f.exists();f.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out));sys.exit(0 if out['terminal'].startswith('PASS')else 2)
