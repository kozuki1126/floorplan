from pathlib import Path as P
import json, hashlib, sys
from PIL import Image, ImageDraw, ImageFont
R=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual')
D=json.loads((R/'independent.json').read_text())
C=json.loads((R/'receipt.json').read_text())
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
rows={x['arm']:x for x in C['frames']}
assert tuple(rows)==('A0','B-hires','A1') and all(H(R/x['file'])==x['sha256'] for x in rows.values())
a=Image.open(R/rows['A0']['file']).convert('RGB'); b=Image.open(R/rows['B-hires']['file']).convert('RGB'); a1=Image.open(R/rows['A1']['file']).convert('RGB')
assert a.size==a1.size==(320,180) and b.size==(160,270)
N=Image.Resampling.NEAREST
# All three displayed pixel panels only nearest-neighbor enlarged; low panel 40x67 aligned to first268 high rows.
full=a.resize((640,360),N); lo=a.crop((270,90,310,157)).resize((320,536),N); hi=b.resize((320,540),N)
dest=P('/workspace/scratch/ccdb7c42ce26/atelier-w1-hires192-crop-actual-comparison.png')
assert not dest.exists()
canvas=Image.new('RGB',(1380,810),'#171b22'); dr=ImageDraw.Draw(canvas)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,s,n=19,color='#d9e1e8',strong=False):
 dr.text((x,y),s,fill=color,font=ImageFont.truetype(bold if strong else font,n,index=0))
gates=D['gates']; passed=sum(gates.values()); failures=[k for k,v in gates.items() if not v]
status='局所検証PASS（全体品質は未承認）' if not failures else '局所検証HOLD（改善・採用は未承認）'
tx(26,18,'ATELIER 8.4｜実レンダー解像度比較',30,strong=True)
tx(26,58,status+f'  {passed}/{len(gates)}',20,'#8febbd' if not failures else '#ffc38b',True)
tx(26,88,'同一カメラ・照明・材質・192 spp・CPU 1 / デノイズなし。拡大表示は最近傍のみ。',16)
coords=[(26,150),(698,150),(1042,150)]
for (x,y),title in zip(coords,['A0：全体 320×180（2×表示）','A0：対象部 40×67（8×表示）','B：実1280×720相当の領域（2×表示）']):tx(x,y-31,title,16,strong=True)
canvas.paste(full,coords[0]);canvas.paste(lo,coords[1]);canvas.paste(hi,coords[2])
# Scope box on display panel only; source itself kept byte-identical.
dr.rectangle((26+270*2,150+90*2,26+310*2-1,150+157.5*2-1),outline='#ffdc6c',width=2)
tx(26,530,'黄色枠：対象領域のみ（160×270出力）',17,'#ffdc6c')
tx(26,561,f"A0 {rows['A0']['seconds']:.1f}s / {rows['A0']['rssPeakKiB']/1024:.0f} MiB peak RSS",18)
tx(26,591,f"B   {rows['B-hires']['seconds']:.1f}s / {rows['B-hires']['rssPeakKiB']/1024:.0f} MiB peak RSS",18)
tx(26,621,f"A1 {rows['A1']['seconds']:.1f}s / {rows['A1']['rssPeakKiB']/1024:.0f} MiB peak RSS",18)
edge=D.get('coatEdge',{})
if 'widthReductionLowPx' in edge:tx(26,651,f"衣服輪郭の幅変化：{edge['widthReductionLowPx']:+.2f} px（320換算）",17)
else:tx(26,651,'衣服輪郭：実測評価保留',17)
tx(26,699,'※ Bは固定カメラの実解像度クロップ。フル1280出力・動画品質・実製品適合は未検証。',16)
tx(26,730,'A0比較範囲の高さは268px相当。Bは270px全体を無加工で掲載。',15)
tx(26,756,'原画像・EXR・独立測定記録は別途保全。',15)
canvas.save(dest)
print(dest,H(dest))
