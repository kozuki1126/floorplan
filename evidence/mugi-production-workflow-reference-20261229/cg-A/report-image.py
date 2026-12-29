from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
p=Path('/tmp/mugi-flow-cg')
j=json.loads((p/'reference-receipt.json').read_text())
assert j['terminal']=='ACTUAL_CG_SCHEMATIC_SOURCE_REFERENCE_RENDERED_NOT_ADOPTED'
raw=Image.open(p/'mugi-A-independent-reference-raw.png').convert('RGB');assert raw.size==(960,640)
image=Image.new('RGB',(1080,880),'#f4f7f9');image.paste(raw,(60,112));draw=ImageDraw.Draw(image)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
f=lambda n:ImageFont.truetype(font,n);b=lambda n:ImageFont.truetype(bold,n)
draw.text((50,22),'麦ノ庭 BAKERY｜製造設備 原寸CG参照',font=b(29),fill='#153247')
draw.text((50,67),'400×300mm 天板ライン・A分離案の水平配置研究（実設置・アプリ出力ではない）',font=f(19),fill='#486373')
box=j['firstHitBoxes320x214']
for key,lab,col,target in [('reference-proofer','① ホイロ5ME','#187661',(380,172)),('reference-oven-floor-only','② 4ME（架台未生成）','#a84d36',(650,172)),('reference-cart-a','③ MT18 ×2','#187661',(86,385))]:
 r=box[key];cx=60+((r[0]+r[2]+1)/2)*3;cy=112+((r[1]+r[3]+1)/2)*(640/214)
 tx,ty=target
 # Labels are a separate explanatory report overlay, never the raw render.
 size=draw.textbbox((0,0),lab,font=b(17));w=size[2]+22;h=30
 draw.line((tx+w/2,ty+h,cx,cy),fill=col,width=2)
 draw.ellipse((cx-4,cy-4,cx+4,cy+4),fill=col)
 draw.rounded_rectangle((tx,ty,tx+w,ty+h),radius=5,fill='#f4f7f9',outline=col,width=2);draw.text((tx+10,ty+4),lab,font=b(17),fill=col)
draw.text((50,768),'元CGの厨房8床設備＋秤1点をそのまま保持／屋根・壁・販売エリアは模式CGとして非表示。',font=f(17),fill='#385668')
draw.text((50,800),'オーブンは単体FL0。専用架台・排気・給排水・電気・熱・運転・実作業動線は未検証。',font=b(17),fill='#a84d36')
draw.text((50,834),'Blender Cycles CPU1・32spp・非デノイズ。元正本30配置・台帳・見積は変更していない。',font=f(16),fill='#486373')
image.save(p/'mugi-A-independent-reference-explained.png')
