from PIL import Image,ImageDraw,ImageFont
import pathlib,json,hashlib,base64,io,numpy as np
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
q=P('/tmp/atelier-right2-successor-q2-v1-preview-actual/Q2.png');qb=q.read_bytes();assert H(qb)=='f40b967addf999f18fe0299f629fb89bea6aa8bed1db1d416d4560a4a62b59c1'
p=P('/tmp/atelier-right2-successor-v1/b1-browse-static-actual.log');b=p.read_bytes();assert H(b)=='7ece3a03d702d2218b5cabfb1fa30a8b0d86a9329b75938f5378d226c629ffe9'
r=json.loads(b[4190:4190+608806]);assert H(b[4190:4190+608806])=='a22436e83c450e4f5308327d77999c400b904b6e4f6080d623cea6492a46900c' and r['terminal']=='HOLD_B1_ORIGINAL_RIGHT2_ACTUAL_STATIC'
m0=base64.b64decode(r['maskBase64']);assert H(m0)=='2bda41f61073300162989e8e4cebd5ed65d59d16a1c22d9bfd6fbe8019ecfc21'
z=np.load(io.BytesIO(m0),allow_pickle=False);m=z['owner'][3];roles=z['roles'];assert H(m.tobytes())==r['diagnostic'][3]['ownerDigest']
cols={'floor':(75,87,97),'wall':(119,130,139),'left1Rack':(30,220,199),'left2Rack':(109,187,255),'left1Cloth':(239,170,69),'left2Cloth':(251,126,131),'other':(168,178,184),'unknown':(255,0,255)}
out=np.zeros((180,320,3),np.uint8);out[:]=cols['unknown']
for i,k in enumerate(roles,1):
 k=str(k);cat='floor'if k=='Shell_Floor'else 'wall'if k.startswith('wall-atelier-')else 'left1Rack'if k=='fx-atelier-left1'else 'left2Rack'if k=='fx-atelier-left2'else 'left1Cloth'if k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')else 'left2Cloth'if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')else 'other';out[m==i]=cols[cat]
im=Image.new('RGB',(1420,850),(19,28,39));d=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,t,size=24,color=(235,240,245),b=False):d.text((x,y),t,font=ImageFont.truetype(bold if b else font,size,index=0),fill=color)
tx(44,28,'ATELIER 8.4 | 店舗CGと商品閲覧経路の検証',36,b=True)
tx(44,83,'実レンダリングと実静的検証の区別・B1のHOLDを保持',22,(155,170,182))
tx(44,138,'Q2 会計：実レンダリング 640×360 / 32 spp',25,b=True)
tx(736,138,'B1 商品閲覧：実オーナーマップ（フレーム3）',25,b=True)
im.paste(Image.open(io.BytesIO(qb)).convert('RGB'),(44,190));im.paste(Image.fromarray(out).resize((640,360),Image.Resampling.NEAREST),(736,190))
tx(44,560,'カウンター 39,734 px　POS 4,931 px',22)
tx(44,597,'消灯画面を確認。ノイズ・素材・背景は未完成。',20,(246,176,100))
tx(736,560,'色分けは実測の可視領域。CG画像ではない。',20)
for i,(cat,label)in enumerate([('left1Rack','ラック1'),('left2Rack','ラック2'),('left1Cloth','商品1'),('left2Cloth','商品2')]):
 x=736+i*154;d.rectangle((x,597,x+23,620),fill=cols[cat]);tx(x+30,590,label,19)
d.rounded_rectangle((44,650,1376,819),radius=18,fill=(31,44,58));tx(68,668,'B1 実静的検証：HOLD',27,(255,177,102),True);tx(68,710,'経路 271/271・全姿勢投影 60/60・詳細可視 10/10',23);tx(68,752,'粗い531本の光線で1姿勢のみラック1を見落とし（0本、詳細293 px）',21)
tx(858,668,'B2：次の構図案（未描画）',24,(155,221,206),True);tx(858,713,'28 mm・中央側から両ラックの見え方を均衡化',19);tx(858,752,'従来の合格基準は変更しない',19)
f=P('/tmp/atelier-b1-q2-b2-progress-actual-proof.png');assert not f.exists();im.save(f);print(f,H(f.read_bytes()),f.stat().st_size)

