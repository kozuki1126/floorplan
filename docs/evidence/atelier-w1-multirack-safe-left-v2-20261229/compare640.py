"""Evidence presentation only, source images preserved; optional partial A0/B capture labeled."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib,sys
D=P('/tmp/atelier-w1-multirack-safe-left-v2');A=D/'actual-triad640';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();r=json.loads((A/'receipt.json').read_bytes())
frames={x['arm']:x for x in r['frames']};assert 'A0'in frames and 'B'in frames
for m in ['A0','B']:assert H(A/frames[m]['file'])==frames[m]['sha256'] and frames[m]['samples']==32
final=(A/'independent-local.json').exists();ind=json.loads((A/'independent-local.json').read_bytes())if final else None
z=np.load(A/'owners640.npz',allow_pickle=False);roles=z['roles'].tolist();codes=[i+1 for i,q in enumerate(roles)if q.startswith('CG_ONLY_ATELIER_SAFELEFT_')and q.endswith('_cloth')];m=np.isin(z['candidate'],codes);ys,xs=np.where(m);crop=(0,160,160,280);assert xs.min()>=crop[0]and xs.max()<crop[2]and ys.min()>=crop[1]and ys.max()<crop[3]
p=r['preflight640'];before=p['oldClothPixels'];new=p['newClothPixels'];after=p['totalClothPixels']
ims={x:Image.open(A/(x+'.png')).convert('RGB')for x in ['A0','B']};assert all(im.size==(640,360)for im in ims.values())
canvas=Image.new('RGB',(1360,865),'#f6f7f9');draw=ImageDraw.Draw(canvas)
f=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc' if b else '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',n,index=0)
def label(x,y,s,n=20,b=False,c='#172333'):draw.text((x,y),s,font=f(n,b),fill=c)
label(24,18,'ATELIER｜既存左ラックへのCG専用5着追加',31,True)
label(24,63,'Blender実レンダリング 640×360 / 32 spp / 同一カメラ・照明・種17',19,False,'#516072')
label(1045,25,'全体品質 HOLD',23,True,'#963b1e')
for x,arm,title in [(24,'A0','A0｜追加前（既存ニット含む）'),(694,'B','B｜左ラック5着追加')]:
 label(x,102,title,23,True);im=ims[arm];canvas.paste(im,(x,143));label(x,512,'原寸表示／ノイズ・色補正なし',16,False,'#516072')
 c=im.crop(crop).resize((320,240),Image.Resampling.NEAREST);canvas.paste(c,(x,546))
 label(x+336,550,'固定左ラッククロップ ×2',18,True)
 label(x+336,586,'x=0–159  y=160–279',15,False,'#516072')
 if arm=='A0':label(x+336,626,f'衣類投影 {100*before/230400:.2f}%',24,True)
 else:
  label(x+336,626,f'衣類投影 {100*after/230400:.2f}%',24,True)
  label(x+336,666,f'新衣類 {new:,} px',20)
  label(x+336,704,f'既存衣類保持 {100*p["oldRetention"]:.2f}%',18)
  label(x+336,741,'在庫・価格・設計データ変更なし',15,False,'#516072')
if final:
 status='局所画像信号 PASS' if ind['terminal']=='PASS_SAFELEFT_640_LOCAL_PIXEL_SIGNAL_ONLY' else '局所画像ゲート HOLD'
 label(24,805,f'{status}／A0・A1 raw metadata差は別管理。店舗全体の密度6/7%はHOLD。',16,False,'#516072')
else:label(24,805,'途中実測：A0/Bの原画像比較。A1・独立画像ゲート検証中／全体密度目標HOLD。',16,False,'#516072')
label(24,835,'投影面積は実BVH owner mask値。画質、質感、照明、陳列密度は引き続き改善。',16,False,'#516072')
out=P('/workspace/scratch/ccdb7c42ce26')/('safeleft640-actual-final-comparison.png'if final else'safeleft640-actual-partial-comparison.png');assert not out.exists();canvas.save(out)
q={'actualComparison':True,'finalIndependentAvailable':final,'localIndependentTerminal':ind['terminal']if final else'PENDING','sourceA0':H(A/'A0.png'),'sourceB':H(A/'B.png'),'sourceResolution':[640,360],'fixedCropXYXY':list(crop),'nearestCropScale':2,'wholeQualityAdmission':False,'parentDensityTargetHOLD':True,'oldClothPixels':before,'newClothPixels':new,'totalAfter':after,'imageSHA256':H(out)}
(D/('comparison640-final.json'if final else'comparison640-partial.json')).write_text(json.dumps(q,indent=2)+'\n');print(out,H(out))
