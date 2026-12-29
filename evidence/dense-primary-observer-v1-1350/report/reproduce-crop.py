"""Exact actual source fragment crop diagnostic, no full primary. Separate red overlay for reporting."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,subprocess,math
A=P('/tmp/dense-primary-observer-v1-1350-actual');D=P('/tmp/dense-primary-observer-v1-1350-report-reproduction');D.mkdir()
b=(A/'primary-common-prefix.fragment.txt').read_bytes();assert hashlib.sha256(b).hexdigest()=='809783d0938725dfc7542c4f35f29ad9171c48ff7a0e0830cd4d3dbf54859af4'
old=b'width="420mm" height="297mm" viewBox="0 0 1400 990"';new=b'width="940px" height="600px" viewBox="425 500 235 150"';assert b.count(old)==1 and not b.endswith(b'</svg>')
crop=b.replace(old,new,1)+b'\n</svg>';assert crop.replace(new,old,1)[:-7]==b
(D/'source-crop-diagnostic.svg').write_bytes(crop)
with (D/'inkscape.log').open('xb')as log:
 cp=subprocess.run(['inkscape',str(D/'source-crop-diagnostic.svg'),'--export-type=png','--export-filename='+str(D/'source-crop-diagnostic.png'),'--export-width=940','--export-height=600'],stdout=log,stderr=subprocess.STDOUT)
assert cp.returncode==0
raw=Image.open(D/'source-crop-diagnostic.png').convert('RGB');assert raw.size==(940,600)
canvas=Image.new('RGB',(1000,760),'#ffffff');canvas.paste(raw,(30,90));draw=ImageDraw.Draw(canvas)
fontpath='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';font=lambda n:ImageFont.truetype(fontpath,n)
draw.text((28,18),'HIBIKI｜FP-01 原本の描画診断（部分）',font=font(28),fill='#1b2932');draw.text((30,56),'1:100｜行6 レジ待ち：領域は存在、番号・引出線なし',font=font(21),fill='#a22d21')
def sc(x,y):return 30+4*(x-425),90+4*(y-500)
a=sc(460.66666666666663,564);b=sc(590.6666666666667,599)
for x0,y0,x1,y1 in [(a[0],a[1],b[0],a[1]),(a[0],b[1],b[0],b[1]),(a[0],a[1],a[0],b[1]),(b[0],a[1],b[0],b[1])]:
 l=math.hypot(x1-x0,y1-y0);ux=(x1-x0)/l;uy=(y1-y0)/l
 for s in range(0,int(l)+1,15):
  e=min(s+9,l);draw.line((x0+s*ux,y0+s*uy,x0+e*ux,y0+e*uy),fill='#d3322b',width=3)
draw.rectangle((30,690,970,745),fill='#f6f7f8')
draw.text((45,696),'赤枠＝正本の行6範囲 3,900×1,050mm（元図では130×35 SVG単位）',font=font(19),fill='#25313a')
draw.text((45,723),'既存注記条件：奥行38未満を除外。本図は未生成・出力保留のまま。',font=font(18),fill='#25313a')
canvas.save(D/'missing-zone6-report.png')
# Exact deterministic outputs expected in this environment; logs may contain path differences.
O=P('/tmp/dense-primary-observer-v1-1350-report')
for n in ['source-crop-diagnostic.svg','source-crop-diagnostic.png','missing-zone6-report.png']:assert (D/n).read_bytes()==(O/n).read_bytes()
print('EXACT_CROP_AND_REPORT_REPRODUCTION')
