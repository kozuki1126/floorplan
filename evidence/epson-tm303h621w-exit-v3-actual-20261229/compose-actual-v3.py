from pathlib import Path
import hashlib,json
from PIL import Image,ImageDraw,ImageFont
D=Path(__file__).resolve().parent;O=D/'actual-v3'
a=json.loads((D/'independent-actual-receipt.json').read_text());assert a['runnerStatus']=='PASS_LOCAL_SYMBOLIC_ONLY' and a['A0A1RGBExact']
frames=[Image.open(O/(v+'-render')/'actual-studio.png').convert('RGB')for v in ['A0','B']]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
F=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else'Regular')+'.ttc',n,index=0)
im=Image.new('RGB',(1040,983),'#17262e');d=ImageDraw.Draw(im)
d.text((24,16),'EPSON TM303H621W ｜ 排紙口の視認性改善',font=F(29,True),fill='#f2f6f8')
d.text((24,58),'同一モデル外形・同一カメラ ｜ 480² 32spp ｜ Blender実画像',font=F(18),fill='#bfd2d9')
for i,(label,x)in enumerate([('A0 ｜ 修正前',24),('B ｜ 排紙口のみ修正',536)]):
 d.text((x,92),label,font=F(21,True),fill='#e7f0f2')
 im.paste(frames[i],(x,127))
# Full-frame source crops preserved at native 480px; exact frozen ROI bbox + constant 6px margin.
bbox=Image.open(D/'target-mask.png').getbbox();assert bbox==(103,150,248,218)
crop=(bbox[0]-6,bbox[1]-6,bbox[2]+6,bbox[3]+6);scale=3
for i,x in enumerate((24,536)):
 c=frames[i].crop(crop).resize(((crop[2]-crop[0])*scale,(crop[3]-crop[1])*scale),Image.Resampling.NEAREST)
 im.paste(c,(x,653))
 d.text((x,615),'固定範囲 3倍表示（画素補間なし）',font=F(18),fill='#bfd2d9')
d.text((24,901),'局所10/10合格 ｜ 暗部中央値 +44.14 DN（暗化） ｜ 対象175 pxすべて8 DN以上',font=F(19,True),fill='#b7ecd8')
d.text((24,937),'排紙口深さは推定。製品外観全体・設置・保守・動作・通常登録は未承認。',font=F(17),fill='#f1c68a')
out=O/'epson-v3-actual-comparison.png';im.save(out)
z=Image.open(out).convert('RGB')
for i,x in enumerate((24,536)):
 assert z.crop((x,127,x+480,607)).tobytes()==frames[i].tobytes()
 assert z.crop((x,653,x+(crop[2]-crop[0])*scale,653+(crop[3]-crop[1])*scale)).tobytes()==frames[i].crop(crop).resize(((crop[2]-crop[0])*scale,(crop[3]-crop[1])*scale),Image.Resampling.NEAREST).tobytes()
(O/'comparison-receipt.json').write_text(json.dumps({'status':'PASS_ORIGINAL_RGB_CONTACT_SHEET_AND_NEAREST_SOURCE_CROP','A0SHA256':sha(O/'A0-render/actual-studio.png'),'BSHA256':sha(O/'B-render/actual-studio.png'),'reportSHA256':sha(out),'sourceROI':crop,'maskBounds':bbox,'scaleNearest':3,'noImageEnhancement':True,'wholeVisual':'HOLD','nativeAdmission':False},indent=2)+'\n')
print(out,sha(out))
