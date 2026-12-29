"""Actual-only before/after report image. Displays identical source crop and independently verified candidate, not simulated artwork."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
A=P('/tmp/hibiki-row7-internal-reference-v1-route1377-actual')
r=json.loads((A/'independent-raster.json').read_bytes())
assert r['terminal']=='HIBIKI_ROW7_INTERNAL_REFERENCE_ACTUAL_LOCAL_SCOPE_ONLY' and r['outsideChangedPixels']==0 and r['facadeRestoredUnoccludedPixelsExact'] and r['otherEightMarksRawExact']
assert r['actualGlyphMarginSvg']>=3 and r['markerGeometryMarginSvg'][0]>=2 and r['ordinaryPrimaryHold']
font=P('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc');assert font.is_file()
f=lambda n:ImageFont.truetype(str(font),n,index=0)
crop=(175,610,430,790);scale=2;w=(crop[2]-crop[0])*scale;h=(crop[3]-crop[1])*scale
m=20;top=110;gap=16
out=Image.new('RGB',(2*w+2*m+gap,top+h+80),'#f4f6f8');d=ImageDraw.Draw(out)
d.text((m,12),'ひびき市場｜ゾーン7の文字重複を修正',font=f(24),fill='#15283d')
d.text((m,48),'実測済み図面の同一区域・同倍率（参考図面のみ）',font=f(16),fill='#4b5d6f')
for a,name,x in [('a0','修正前｜引出し線・カード',m),('b','修正候補｜ゾーン内番号',m+w+gap)]:
 p=A/(a+'.png');im=Image.open(p).convert('RGB');assert im.size==(1400,990)
 d.text((x,82),name,font=f(18),fill='#203c56')
 out.paste(im.crop(crop).resize((w,h),Image.Resampling.NEAREST),(x,top));d.rectangle((x-1,top-1,x+w,top+h),outline='#9aabb8',width=1)
d.text((m,top+h+12),f"固定検証範囲外の差分 0px｜ファサード文字回復 {r['restoredFacadeTextROIPixels']}px",font=f(16),fill='#16584b')
d.text((m,top+h+39),'通常製図は引き続き保留・参考図面の局所改善のみ',font=f(15),fill='#667585')
p=A/'actual-row7-before-after-report.png';assert not p.exists();out.save(p)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
(A/'actual-row7-before-after-report.json').write_text(json.dumps({'terminal':'ACTUAL_ROW7_COMPARISON_ONLY','sourcePNGs':{a:sha(A/(a+'.png'))for a in ('a0','b')},'independentReceiptSHA':sha(A/'independent-raster.json'),'cropXYXY':crop,'scale':scale,'outputSHA':sha(p),'outputPixels':out.size,'publicJisClaim':False},ensure_ascii=False,indent=2)+'\n')
print(p,sha(p))
