"""Independent actual dense owner mask and preregistered local image-signal gate; no render."""
from pathlib import Path as P
import sys,hashlib,json,struct,zlib,numpy as np
from PIL import Image
N=P('/tmp/localmart-fos-next-outer-v1');O=P(sys.argv[1]);mode=sys.argv[2];assert mode in ['static','triad']
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();r=json.loads((O/'candidate-static.json').read_bytes());q=json.loads((N/'joint-source.json').read_bytes())
assert r['terminal']=='PASS_E5C_ADJACENT_OUTER_SEVEN_ACTUAL_STATIC_ONLY' and r['sourceRecipeSHA']==H(N/'joint-source.json')and r['maskSHA256']==H(O/'owners640.npz')and len(r['support35'])==35 and r['unexpectedOverlap']==0
z=np.load(O/'owners640.npz',allow_pickle=False);a=z['baseline'];b=z['candidate'];roles=z['roles'].tolist();assert a.shape==b.shape==(360,640)
codes={k:i+1 for i,k in enumerate(roles)};newids=[x['id']for x in q['selected']];newCodes=[codes[k]for k in newids];target=np.isin(b,newCodes);assert np.array_equal(a[~target],b[~target])
inter={k:int((a[target]==v).sum())for k,v in codes.items()if (a[target]==v).any()};own={k:int((b==codes[k]).sum())for k in newids};assert inter==r['targetOwnerInterceptions'] and own==r['newPropOwnerPixels']and int(target.sum())==r['targetPixels']
g={'everyNewPixelReplacesSameHost':set(inter)=={q['selectedOwner']} and not np.any(target&(a==0)),'targetPixelsMin1500':int(target.sum())>=1500,'eachSevenMin100Px':all(x>=100 for x in own.values())};assert g==r['actualOwnerGates']and all(g.values())
assert all(v['sourceOwner']==q['selectedOwner'] and v['sourceRole'].split('.')[0]=='deck' and abs(v['sourceDistance']-.001)<=2e-5 and abs(v['propBottomDistance']-.001)<=2e-5 for v in r['support35'])
out={'terminal':'INDEPENDENT_E5C_ADJACENT_OUTER_SEVEN_STATIC_PASS_ONLY','sourceStaticSHA':H(O/'candidate-static.json'),'maskSHA':r['maskSHA256'],'targetPixels':int(target.sum()),'ownerPixels':own,'gates':g,'nativeMutation':False,'wholeQualityAdmission':False,'physicalSupportAdmission':False,'actualRender':False}
if mode=='triad':
 t=json.loads((O/'triad-receipt.json').read_bytes());source=N/'actual-static';assert t['terminal']=='CAPTURED_E5C_ADJACENT_OUTER_SEVEN_CAUSAL_TRIAD_PENDING_INDEPENDENT' and t['sourceStaticSHA']==H(source/'candidate-static.json') and t['sourceMaskSHA']==H(source/'owners640.npz') and (O/'owners640.npz').read_bytes()==(source/'owners640.npz').read_bytes()
 assert [x['arm']for x in t['frames']]==['A0','B','A1'] and t['resolution']==[640,360] and t['seed']==17 and t['samples']==32
 ims=[];raw=[]
 for x in t['frames']:
  p=O/x['file'];assert H(p)==x['sha256'] and p.stat().st_size==x['bytes'] and x['samples']==32;im=np.asarray(Image.open(p).convert('RGB'));assert im.shape==(360,640,3);ims.append(im);raw.append(p.read_bytes());m=b if x['arm']=='B'else a;assert hashlib.sha256(m.tobytes()).hexdigest()==x['ownerDigest']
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
 delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2);left=np.zeros_like(target);left[:,:300]=True;oldCodes=[v for k,v in codes.items()if k.startswith('CG_ONLY_FOS6_PROP_') and k not in newids];oldProp=np.isin(a,oldCodes);assert oldProp.any()and not np.any(target&(left|oldProp))
 local={'A0_A1DecodedExact':bool(np.array_equal(ims[0],ims[2])),'A0_A1IDATExact':all(v==w for v,w in zip(x,y)if v[0]==b'IDAT'),'nonVolatileChunksExact':other,'targetMedianDNMin15':float(np.median(delta[target]))>=15,'target20DNMin45pct':float((delta[target]>=20).mean())>=.45,'leftControl20DNMax2pct':float((delta[left]>=20).mean())<=.02,'oldPropControl20DNMax2pct':float((delta[oldProp]>=20).mean())<=.02}
 out.update(terminal='PASS_E5C_ADJACENT_OUTER_SEVEN_LOCAL_PIXEL_SIGNAL_ONLY'if all(local.values())else'HOLD_E5C_ADJACENT_OUTER_SEVEN_LOCAL_PIXEL_SIGNAL',localPixelGates=local,rawA0A1Exact=raw[0]==raw[2],predeclaredVolatileTextDiffs=diff,targetMedianDeltaDN=float(np.median(delta[target])),target20DNFraction=float((delta[target]>=20).mean()),leftControl20DNFraction=float((delta[left]>=20).mean()),oldPropControl20DNFraction=float((delta[oldProp]>=20).mean()),actualRender=True,priorStrictRawHOLDUnchanged=True,visualReviewPending=True)
p=O/('independent-static.json' if mode=='static'else'independent-local.json');assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
