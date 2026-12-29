from pathlib import Path as P
import hashlib,json,struct,zlib,numpy as np
from PIL import Image
D=P('/tmp/cafe-tabletop-context-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();J=lambda p:json.loads(p.read_bytes())
s=J(D/'detail-actual-static/receipt.json');folders={'oldA0':D/'detail-actual-render','A0':D/'detail-actual-separate-v2-A0','B':D/'detail-actual-separate-v2-B','A1V2HOLD':D/'detail-actual-separate-v2-A1','A1V3HOLD':D/'detail-actual-separate-v3-retry-A1','A1V4HOLD':D/'detail-actual-separate-v4-scratch-A1'}
keys=['actualStaticValues','actualStaticGates','maskSHA','sourceFingerprint','oldContextFingerprint','newContextFingerprint','combinedSourceFingerprint','sourceSupplementalFingerprint','propFingerprint','settings','rig','historicalWideSHA','camera','privatePrecisionA1Exact']
v={};m=np.load(D/'detail-actual-static/masks.npz',allow_pickle=False)
for k,p in folders.items():
 r=J(p/'receipt.json');assert all(r[x]==s[x]for x in keys)and r['privatePrecisionA1Exact']and all(r['actualStaticGates'].values())
 z=np.load(p/'masks.npz',allow_pickle=False);assert H(p/'masks.npz')==s['maskSHA'] and set(z.files)==set(m.files) and all(np.array_equal(m[x],z[x])for x in m.files)
 assert H(p/'private-import-only.glb')=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
 v[k]={'receiptSHA':H(p/'receipt.json'),'terminal':r['terminal'],'keysExact':len(keys),'maskSHA':r['maskSHA'],'error':r.get('error'),'frames':r['frames']}
 if k.endswith('HOLD'):assert r['terminal']=='HOLD_EAST34_DETAIL_RENDER'and not r['frames']and not (p/'A1.png').exists()
 elif k=='oldA0':assert r['terminal']=='HOLD_EAST34_DETAIL_RENDER'and len(r['frames'])==1
 else:assert r['terminal']=='CAPTURED_EAST34_DETAIL_SEPARATE_ARM_PENDING_INDEPENDENT'and len(r['frames'])==1
for p,h in J(D/'detail-actual-pins.json').items():assert H(P(p))==h
r=J(folders['A1V4HOLD']/'receipt.json');a=r['scratchRelease'];assert a['sourceRigCameraGuardExact'] and a['staticMaskSHA']==s['maskSHA']and a['staticReceiptSHA']==H(D/'detail-actual-static/receipt.json')and len(a['released'])==29
assert a['before']=={'memAvailableKiB':4471660,'processRSSKiB':575524}and a['after']=={'memAvailableKiB':4497220,'processRSSKiB':518140}and a['gcCollected']==165 and r['error']=="AssertionError(('RESOURCE_HOLD', 4497220, 1681797120))"
imgs={};raw={}
for k,arm in [('oldA0','A0'),('A0','A0'),('B','B')]:
 p=folders[k]/(arm+'.png');x=v[k]['frames'][0];img=np.asarray(Image.open(p).convert('RGB'));assert img.shape==(360,640,3) and H(p)==x['pngSha256']and hashlib.sha256(img.tobytes()).hexdigest()==x['decodedRgbSha256'];imgs[k]=img;raw[k]=p.read_bytes()
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
 assert i==len(b) and rows[-1][0]==b'IEND';return rows
x=chunks(raw['oldA0']);y=chunks(raw['A0']);assert [p[0]for p in x]==[p[0]for p in y]
diff=[];allowed={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'}
for p,q in zip(x,y):
 if p==q:continue
 assert p[0]==q[0]==b'tEXt';a0=p[1].split(b'\0',1)[0].decode();a1=q[1].split(b'\0',1)[0].decode();assert a0==a1 and a0 in allowed;diff.append(a0)
assert np.array_equal(imgs['oldA0'],imgs['A0']) and all(p==q for p,q in zip(x,y)if p[0]==b'IDAT')
rv={'terminal':'HOLD_V4_A1_RESOURCE_INDEPENDENT_READBACK','scope':'Read-only prior A0/B verified actual images, all A1 proposals geometry/masks/source exact but no A1 PNG, causal/image quality HOLD. No native/physical/stock/price/video claim.','crossProcessStaticKeyCount':len(keys),'arms':v,'oldA0ToV2A0':{'decodedExact':True,'IDATExact':True,'nonVolatileExact':True,'rawExact':raw['oldA0']==raw['A0'],'predeclaredVolatileDiffs':diff},'scratchRelease':a,'RSSDeltaKiB':a['after']['processRSSKiB']-a['before']['processRSSKiB'],'RSSPctReduction':100*(1-a['after']['processRSSKiB']/a['before']['processRSSKiB']),'hostMemAvailableDeltaKiB':a['after']['memAvailableKiB']-a['before']['memAvailableKiB'],'memGateShortfallKiB':4500000-a['after']['memAvailableKiB']}
p=D/'detail-v4-hold-independent.json';assert not p.exists();p.write_text(json.dumps(rv,indent=2)+'\n');print(rv['terminal'],rv['RSSDeltaKiB'],rv['hostMemAvailableDeltaKiB'],rv['memGateShortfallKiB'],diff)
