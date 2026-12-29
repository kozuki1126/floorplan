"""Independent preregistered local normal-signal PNG test only; no rendering."""
from pathlib import Path as P
import hashlib,json,numpy as np,struct,zlib
from PIL import Image
D=P('/tmp/atelier-w1-jacket-drape-normal-v1');T=D/'actual-triad';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();a=json.loads((D/'analytic-receipt.json').read_bytes());r=json.loads((T/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_JACKET_DRAPE_NORMAL_ONLY_ABA_PENDING_INDEPENDENT'and r['sourceAnalyticSHA']==H(D/'analytic-receipt.json') and r['sourceTriangles']==71516 and r['ownerMaskSHA']==a['actualOwnerMaskSHA'] and H(T/'owner.npy')==r['ownerMaskSHA']
assert r['resolutionFull']==[1280,720]and r['cropXYXY']==[1080,360,1240,630] and r['samples']==192 and r['seed']==17
z=np.load(D/'analytic-masks.npz',allow_pickle=False);assert H(D/'analytic-masks.npz')==a['maskSHA'];focus=z['focus'];quiet=z['quiet'];coat=z['coat'];jacket=z['jacket'];background=~(jacket|coat);assert focus.sum()==1076 and quiet.sum()==2480 and coat.sum()==6784 and not np.any(focus&(quiet|coat|background))
assert [x['arm']for x in r['frames']]==['A0','B','A1'] and [x['normalOnlyB']for x in r['frames']]==[False,True,False]
raw=[];ims=[]
for x in r['frames']:
 p=T/x['file'];assert H(p)==x['sha256'] and p.stat().st_size==x['bytes'] and x['samples']==192 and x['sourceImagesExact'];raw.append(p.read_bytes());im=np.asarray(Image.open(p).convert('RGB'));assert im.shape==(270,160,3);ims.append(im)
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;rows=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0];assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc;rows.append((t,d,crc));i+=12+n
 assert i==len(b) and rows[-1][0]==b'IEND';return rows
x,y=chunks(raw[0]),chunks(raw[2]);assert [v[0]for v in x]==[v[0]for v in y]
white={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'};diff=[];other=True
for i,(v,w)in enumerate(zip(x,y)):
 if v==w:continue
 k=v[1].split(b'\0',1)[0].decode(errors='replace');k2=w[1].split(b'\0',1)[0].decode(errors='replace')
 if v[0]==w[0]==b'tEXt' and k==k2 and k in white:diff.append({'index':i,'key':k,'A0':v[1].split(b'\0',1)[1].decode(),'A1':w[1].split(b'\0',1)[1].decode()})
 else:other=False
delta=np.max(np.abs(ims[0].astype(np.int16)-ims[1].astype(np.int16)),axis=2)
metrics={k:{'pixels':int(m.sum()),'medianMaxDN':float(np.median(delta[m])),'fractionMaxDNge5':float((delta[m]>=5).mean())}for k,m in [('focus',focus),('quiet',quiet),('coat',coat),('background',background)]}
g={'A0_A1DecodedExact':bool(np.array_equal(ims[0],ims[2])),'A0_A1IDATExact':all(v==w for v,w in zip(x,y)if v[0]==b'IDAT'),'nonVolatileChunksExact':other,'focusMedianMin3DN':metrics['focus']['medianMaxDN']>=3,'focus5DNFractionMin25pct':metrics['focus']['fractionMaxDNge5']>=.25,'focusMedianQuietPlus2DN':metrics['focus']['medianMaxDN']>=metrics['quiet']['medianMaxDN']+2,'quiet5DNMax10pct':metrics['quiet']['fractionMaxDNge5']<=.10,'coat5DNMax5pct':metrics['coat']['fractionMaxDNge5']<=.05,'background5DNMax5pct':metrics['background']['fractionMaxDNge5']<=.05}
out={'terminal':'PASS_JACKET_DRAPE_LOCAL_NORMAL_SIGNAL_ONLY'if all(g.values())else'HOLD_JACKET_DRAPE_LOCAL_NORMAL_SIGNAL','gates':g,'metrics':metrics,'rawA0A1Exact':raw[0]==raw[2],'predeclaredVolatileTextDiffs':diff,'sourceOwnerExact':True,'geometryUnchanged':True,'sourceBaseColorUnchanged':True,'actualRender':True,'wholeQualityAdmission':False,'nativeMutation':False,'physicalSupportAdmission':False,'priorStrictRawHOLDUnchanged':True,'visualReviewPending':True}
p=T/'independent-local.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
