from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path('/tmp/nfxos-ref/studio');r=json.loads((p/'render-receipt.json').read_text());assert r['terminal']=='ACTUAL_NFXOS_BARE_STUDIO_REFERENCE_ONLY'
a=Image.open(p/r['image']).convert('RGB');assert a.size==(520,520)
im=Image.new('RGB',(1100,725),'#f4f8fa');d=ImageDraw.Draw(im)
jp='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';F=lambda n:ImageFont.truetype(jp,n);B=lambda n:ImageFont.truetype(bold,n)
d.text((34,20),'NFX-OS｜業務用浄軟水器',font=B(31),fill='#153347')
d.text((34,68),'焼成設備の水処理依存を解消するための実在SKU・裸筐体モデル',font=F(19),fill='#486575')
im.paste(a,(34,112))
d.text((575,123),'01　原寸幾何検証',font=B(23),fill='#17394d')
for y,txt in [(176,'裸筐体 Φ104 × 高さ415 mm'),(219,'IN／OUT 2口・中心間隔35 mm'),(262,'上部口高さ27 mm／G1/2 呼び')]:d.text((575,y),txt,font=F(18),fill='#31566a')
d.text((575,318),'02　未確定の設置条件',font=B(23),fill='#a34a38')
for y,txt in [(367,'取付外形資料：104×150と120×160'),(401,'クランプ・ハンガーは未実装'),(435,'支持／保守／配管・圧力は未確認'),(469,'実装のための設計資料は別途必要')]:d.text((575,y),txt,font=F(18),fill='#914b3d')
d.text((575,525),'3LOD Near2432 / Mid1216 / Far608',font=F(16),fill='#436371')
d.text((575,558),'源：CNFXOS R1（2005.4.20）',font=F(16),fill='#436371')
d.text((575,591),'現行カタログ寸法・用途も照合',font=F(16),fill='#436371')
d.text((34,652),'実Blender Cycles CPU1 32spp／非デノイズ。裸・静止・象徴盲口の参考モデル、通常未登録。',font=F(17),fill='#446171')
d.text((34,685),'実際の浄軟水能力・給水接続／取付・購入は承認していない。全外観HOLD。',font=B(17),fill='#a34a38')
im.save(p/'NFXOS-actual-bare-reference.png')
