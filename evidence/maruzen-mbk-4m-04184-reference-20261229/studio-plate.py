from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path('/tmp/mbk4m-ref/studio-v2');r=json.loads((p/'render-receipt.json').read_text());assert r['terminal']=='ACTUAL_STUDIO_REFERENCE_ONLY'
im=Image.new('RGB',(1220,800),'#f5f8fa');d=ImageDraw.Draw(im)
b='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';f='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
F=lambda n:ImageFont.truetype(f,n);B=lambda n:ImageFont.truetype(b,n)
d.text((35,20),'MBK-4M｜ベーカリーオーブン専用架台',font=B(30),fill='#173348')
d.text((35,65),'実在品図面04184（2007.2）に基づく3D候補・原寸W700×D700×H850mm',font=F(20),fill='#456070')
for i,(name,label)in enumerate([('front-elevated','正面斜俯瞰：7段の左右棚レール'),('front-oblique','斜め：側板／空棚・天板・脚形状')]):
 raw=Image.open(p/(name+'.png')).convert('RGB');assert raw.size==(560,560);x=35+i*590;im.paste(raw,(x,108));d.text((x,677),label,font=B(18),fill='#24566b')
d.text((35,720),'原寸・4脚中心・棚85mmピッチを独立raw検証。実支持・組合せ・耐荷重・施工は未確認。',font=F(19),fill='#a04a39')
d.text((35,756),'Blender Cycles CPU1 32spp / 非デノイズ / 単体参考・通常未登録。外観全体HOLD。',font=F(18),fill='#506676')
im.save(p/'MBK4M-actual-studio-reference.png')
