from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent;H=D/'actual-ab';O=D/'actual-resume-v2'
a=json.loads((D/'resume-v2-actual-independent-receipt.json').read_text());assert a['preRegisteredAuditStatus']=='HOLD_LOCAL_VISUAL_GATE'
p=[H/'A0-render/actual-studio.png',O/'B-render/actual-studio.png'];frames=[Image.open(x).convert('RGB')for x in p];assert all(i.size==(520,520)for i in frames)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
F=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else'Regular')+'.ttc',n,index=0)
im=Image.new('RGB',(1104,724),'#18272e');d=ImageDraw.Draw(im)
d.text((22,16),'AH-1200 ｜ 天板金属質感の比較試験：不採用',font=F(29,True),fill='#f2f6f8')
d.text((22,58),'同一形状・照明・カメラ ｜ 520² 32spp ｜ Blender実画像',font=F(18),fill='#bfd2d9')
for i,(label,x)in enumerate([('A0 ｜ 反射粗さ 0.34（原版）',20),('B ｜ 反射粗さ 0.24（候補）',564)]):
 d.text((x,91),label,font=F(20,True),fill='#eef4f5');im.paste(frames[i],(x,127))
d.text((22,662),'反射の明暗差 38.74 → 32.17 DN（−6.57）｜ 天板中央値 −21.21 DN',font=F(21,True),fill='#ffcb89')
d.text((22,691),'基準未達・変更不採用。メーカー仕上げ未確認。ノイズは別試験。',font=F(17),fill='#bfd2d9')
out=O/'ah-sheen-actual-HOLD-comparison.png';im.save(out);z=Image.open(out).convert('RGB')
for i,x in enumerate((20,564)):assert z.crop((x,127,x+520,647)).tobytes()==frames[i].tobytes()
(O/'comparison-receipt.json').write_text(json.dumps({'status':'PASS_ORIGINAL_RGB_COMPOSITION_HOLD_ONLY','A0SHA256':sha(p[0]),'BSHA256':sha(p[1]),'reportSHA256':sha(out),'fullOriginalSize':[520,520],'noImageEnhancement':True,'visualStatus':'HOLD_LOCAL_VISUAL_GATE','nativeAdmission':False},indent=2)+'\n')
print(out,sha(out))
