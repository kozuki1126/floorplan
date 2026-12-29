from PIL import Image,ImageDraw,ImageFont
import pathlib,json,hashlib,io,numpy as np
P=pathlib.Path;H=lambda x:hashlib.sha256(x).hexdigest();p=P('/tmp/atelier-right2-successor-b2-v2-preview-actual')
rb=(p/'receipt.json').read_bytes();r=json.loads(rb);assert H(rb)=='d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'and r['terminal']=='CAPTURED_B2_FRAME4_ACTUAL_STILL_V2_PENDING_INDEPENDENT_VISUAL_REVIEW'
b=(p/'B2-frame4.png').read_bytes();assert H(b)=='98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f';nb=(p/'b2-frame4-hi-owners.npz').read_bytes();assert H(nb)=='59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f'
z=np.load(io.BytesIO(nb),allow_pickle=False);m=z['owner'];roles=z['roles'];assert m.shape==(360,640)and H(m.tobytes())==r['hiOwnerDigest']
colors={'floor':(75,87,97),'wall':(119,130,139),'left1Rack':(30,220,199),'left2Rack':(109,187,255),'left1Cloth':(239,170,69),'left2Cloth':(251,126,131),'other':(168,178,184),'unknown':(255,0,255)}
arr=np.zeros((360,640,3),np.uint8);arr[:]=colors['unknown']
for i,k in enumerate(roles,1):
 k=str(k);cat='floor'if k=='Shell_Floor'else 'wall'if k.startswith('wall-atelier-')else 'left1Rack'if k=='fx-atelier-left1'else 'left2Rack'if k=='fx-atelier-left2'else 'left1Cloth'if k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')else 'left2Cloth'if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')else 'other';arr[m==i]=colors[cat]
im=Image.new('RGB',(1420,835),(19,28,39));d=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,t,size=24,color=(235,240,245),b=False):d.text((x,y),t,font=ImageFont.truetype(bold if b else font,size,index=0),fill=color)
tx(44,28,'ATELIER 8.4 | B2 商品閲覧の実レンダリング',36,b=True)
tx(44,83,'固定フレーム4 / 28 mm / 視点高 1,620 mm / 実CGと可視領域を分けて確認',22,(155,170,182))
tx(44,138,'実レンダリング 640×360 / 32 spp',25,b=True);tx(736,138,'同一構図・実測オーナーマップ（色分け）',25,b=True)
im.paste(Image.open(io.BytesIO(b)).convert('RGB'),(44,190));im.paste(Image.fromarray(arr),(736,190))
tx(44,560,'両ラックの全体・商品形状を確認',23)
tx(44,601,'ただしノイズ、商品質感、広い空白は未完成。',21,(246,176,100))
g=r['dense640'];tx(736,560,f"商品1 {g['left1Cloth']:,} px / 商品2 {g['left2Cloth']:,} px　均衡 {r['denseBalanceRatio']:.3f}",22)
for i,(cat,label)in enumerate([('left1Rack','ラック1'),('left2Rack','ラック2'),('left1Cloth','商品1'),('left2Cloth','商品2')]):
 x=736+i*154;d.rectangle((x,603,x+23,626),fill=colors[cat]);tx(x+30,596,label,19)
d.rounded_rectangle((44,657,1376,803),radius=18,fill=(31,44,58));tx(68,672,'画像・データ整合性：PASS',27,(155,221,206),True);tx(68,718,'全姿勢・所有者条件・ソース照合の基準を維持。',21);tx(68,758,'動画・外部動線・店舗全体の品質は未承認。',20,(155,170,182))
tx(780,672,'ビジュアル品質：HOLD',27,(255,177,102),True);tx(780,718,'商品密度と素材再現、光・ノイズの改善が必要。',20);tx(780,758,'単一の実レンダリング画像（動画ではない）',20,(155,170,182))
f=P('/tmp/atelier-b2-frame4-actual-v2-comparison.png');assert not f.exists();im.save(f);print(f,H(f.read_bytes()),f.stat().st_size)

