"""Evidence-only presentation: fixed source pixels, nearest resampling, no retouch."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,numpy as np
D=Path('/tmp/atelier-w1-rack-density-source-v1');A=D/'actual-triad';S=D/'actual-static'
r=json.loads((A/'receipt.json').read_bytes());st=json.loads((D/'independent-static-actual.json').read_bytes());i=json.loads((A/'independent-local.json').read_bytes())
assert r['terminal']=='CAPTURED_W1_RIGHT2_KNIT_LOCAL_TRIAD_PENDING_INDEPENDENT_VISUAL_REVIEW'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for q in r['frames']:assert H(A/q['file'])==q['sha256'] and q['samples']==32
images={m:Image.open(A/(m+'.png')).convert('RGB')for m in ['A0','B']}; assert all(im.size==(320,180)for im in images.values())
with np.load(S/'owners.npz',allow_pickle=False) as z:
 roles=z['roles'].tolist();code=roles.index('CG_ONLY_ATELIER_RIGHT2_KNIT_cloth')+1;mask=z['candidate'][0]==code;ys,xs=np.where(mask)
 crop=(280,80,320,140);assert xs.min()>=crop[0] and xs.max()<crop[2] and ys.min()>=crop[1] and ys.max()<crop[3]
canvas=Image.new('RGB',(1360,900),'#f7f8fa'); draw=ImageDraw.Draw(canvas)
reg='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
f=lambda n,b=False:ImageFont.truetype(bold if b else reg,n,index=0)
def label(x,y,s,n=20,b=False,c='#182333'):draw.text((x,y),s,font=f(n,b),fill=c)
label(26,18,'ATELIER｜同一画角・ニット1着のCG専用追加',32,True)
label(26,60,'Blender実レンダリング 320×180 / 32 spp / 同一カメラ・照明・基本モデル',18,False,'#516072')
label(1038,25,'全体品質 HOLD',25,True,'#963b1e')
for x,m,title in [(26,'A0','A0｜追加前'),(694,'B','B｜CG-only追加')]:
 label(x,98,title,24,True)
 im=images[m];canvas.paste(im.resize((640,360),Image.Resampling.NEAREST),(x,138))
 label(x,506,'全画面：原画素の2倍表示（補正なし）',16,False,'#516072')
 c=im.crop(crop).resize((200,300),Image.Resampling.NEAREST)
 canvas.paste(c,(x,548))
 label(x+216,550,'固定クロップ ×5',20,True);label(x+216,584,'x=280–319  y=80–139',15,False,'#516072')
 if m=='A0':
  label(x+216,624,'衣類投影 5.09%',26,True);label(x+216,668,'元のラック・既存衣類',18)
 else:
  label(x+216,624,'衣類投影 5.59%',26,True);label(x+216,668,'新規クロス 292 px',18)
  label(x+216,702,'既存衣類の遮蔽 0 px',18)
  label(x+216,736,'CG専用／商品在庫・価格変更なし',17,False,'#516072')
label(26,864,'投影面積は実BVH owner maskの値。画像はノイズ補正・色補正なし。全体の密度、質感、照明は改善継続。',17,False,'#516072')
out=Path('/workspace/scratch/ccdb7c42ce26/atelier-knit-actual-before-after.png');assert not out.exists();canvas.save(out)
receipt={'actualComparison':True,'sourceA0':H(A/'A0.png'),'sourceB':H(A/'B.png'),'sourceResolution':[320,180],'nearestFullScale':2,'fixedCropXYXY':list(crop),'nearestCropScale':5,'wholeQualityAdmission':False,'nativeMutation':False,'localIndependentTerminal':i['terminal'],'oldClothPixels':st['frames'][0]['oldClothPixels'],'newClothPixels':st['frames'][0]['newClothPixels'],'oldGarmentOcclusionPixels':0,'imageSHA256':H(out)}
p=D/'actual-comparison-receipt.json';assert not p.exists();p.write_text(json.dumps(receipt,indent=2)+'\n');print(receipt)
