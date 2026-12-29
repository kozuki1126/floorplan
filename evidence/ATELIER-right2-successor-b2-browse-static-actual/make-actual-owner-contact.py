from PIL import Image,ImageDraw,ImageFont
import pathlib,json,hashlib,base64,io,numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/atelier-right2-successor-v1/b2-browse-static-actual.log');b=p.read_bytes();marker=b'B2_BROWSE_STATIC_JSON:';assert b.count(marker)==1;start=b.index(marker)+len(marker);raw=b[start:].decode();r,markend=json.JSONDecoder().raw_decode(raw);assert raw[markend:].strip()in ('','Blender 4.3.2');assert 'diagnostic'in r and len(r['diagnostic'])==10
m0=base64.b64decode(r['maskBase64'],validate=True);assert H(m0)==r['maskSHA256'];z=np.load(io.BytesIO(m0),allow_pickle=False);ms=z['owner'];roles=z['roles'];assert ms.shape==(10,180,320)
cols={'floor':(75,87,97),'wall':(119,130,139),'left1Rack':(30,220,199),'left2Rack':(109,187,255),'left1Cloth':(239,170,69),'left2Cloth':(251,126,131),'other':(168,178,184),'unknown':(255,0,255)}
def imask(i):
 m=ms[i];assert H(m.tobytes())==r['diagnostic'][i]['ownerDigest'];out=np.zeros((180,320,3),np.uint8);out[:]=cols['unknown']
 for k0,k in enumerate(roles,1):
  k=str(k);cat='floor'if k=='Shell_Floor'else 'wall'if k.startswith('wall-atelier-')else 'left1Rack'if k=='fx-atelier-left1'else 'left2Rack'if k=='fx-atelier-left2'else 'left1Cloth'if k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')else 'left2Cloth'if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')else 'other';out[m==k0]=cols[cat]
 return Image.fromarray(out)
passing=r['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY';bad=[x['frame']for x in r['diagnostic']if not (x['gridPass']and x['densePass']and x['projectionPass'])];is0=[0,4,9]if passing else sorted(set([0,bad[0]if bad else 4,9]));assert len(is0)in (2,3)
if len(is0)==2:is0=sorted(set(is0+[4]))
im=Image.new('RGB',(1480,776),(19,28,39));d=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,t,size=24,color=(235,240,245),b=False):d.text((x,y),t,font=ImageFont.truetype(bold if b else font,size,index=0),fill=color)
tx(42,25,'ATELIER 8.4 | B2 商品閲覧の実静的検証',36,b=True);tx(42,82,'28 mm / 視点高 1,620 mm　可視領域マップ：CGレンダーではない',22,(155,170,182))
for j,i in enumerate(is0):
 x=42+j*474;v=r['diagnostic'][i];tx(x,143,f"フレーム {i} / t={i/4:.2f} s",25,b=True);im.paste(imask(i).resize((448,252),Image.Resampling.NEAREST),(x,191));g=v['gridCounts'];a=v['denseCounts'];status='PASS'if v['gridPass']and v['densePass']and v['projectionPass']else 'HOLD';tx(x,454,f"商品1 {a['left1Cloth']:,} / 商品2 {a['left2Cloth']:,} px",20);tx(x,490,f"ラック1 {a['left1Rack']} / ラック2 {a['left2Rack']} px",19);tx(x,520,f"粗い光線 {g['left1Rack']} / {g['left2Rack']}　本　{status}",19,(156,223,207)if status=='PASS'else(255,175,100))
for i,(cat,label)in enumerate([('left1Rack','ラック1'),('left2Rack','ラック2'),('left1Cloth','商品1'),('left2Cloth','商品2')]):
 x=42+i*170;d.rectangle((x,570,x+25,594),fill=cols[cat]);tx(x+34,563,label,20)
d.rounded_rectangle((42,620,1436,747),radius=18,fill=(31,44,58));tx(64,633,'実静的検証：'+('PASS（描画未実施）'if passing else 'HOLD（描画禁止）'),27,(155,221,206)if passing else(255,177,102),True)
nr=sum(x['gridPass'] for x in r['diagnostic']);nd=sum(x['densePass'] for x in r['diagnostic']);np0=sum(x['passed']for x in r['productionProjection']);nb=sum(x['passed']for x in r['continuous']);ratio=min(x['denseBalanceRatio']for x in r['diagnostic'])
tx(64,685,f"経路 {nb}/271　全姿勢投影 {np0}/60　詳細 {nd}/10　粗い光線 {nr}/10　商品均衡 最小{ratio:.3f}",23)
tx(1010,637,'B1のHOLDと同じ検査基準を維持',17,(155,170,182))
f=P('/tmp/atelier-b2-actual-owner-contact.png');assert not f.exists();im.save(f);print(f,H(f.read_bytes()),f.stat().st_size,H(b),H(raw[:markend].encode()),H(m0))

