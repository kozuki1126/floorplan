from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import numpy as np,json,hashlib
D=P('/tmp/mugi-checkout-pos-reference-v1/detail-actual-static');W=P('/tmp/mugi-bread1-current-audit/B.png');O=P('/workspace/scratch/ccdb7c42ce26/mugi-two-shot-detail-actual-owner-proof-v2.png');assert not O.exists()
r=json.loads((D/'independent.json').read_bytes());assert r['terminal']=='PASS_MUGI_TWO_SHOT_DETAIL_INDEPENDENT_STATIC_ONLY';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(D/'masks.npz')==r['maskSHA'] and H(W)=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975'
z=np.load(D/'masks.npz',allow_pickle=False);assert z['device'].sum()==21906 and z['projectedContact'].sum()==140
a=np.zeros((360,640,3),np.uint8);a[:]=[43,52,62];a[z['floor']]=[87,92,96];a[z['cash']]=[113,122,130];a[z['glass']]=[105,174,178];a[z['staffPlaneRetained']]=[98,195,152];a[z['device']]=[96,131,211];a[z['screen']]=[64,78,145];a[z['projectedContact']]=[255,180,62]
mask=Image.fromarray(a);wide=Image.open(W).convert('RGB');assert wide.size==(640,360)
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';F=lambda k:ImageFont.truetype(font,k,index=0)
c=Image.new('RGB',(1320,720),'#f4f6f8');d=ImageDraw.Draw(c);d.text((20,12),'MUGI｜レジ詳細カットの実測幾何検証',font=F(27),fill='#172333');d.text((20,55),'広景は既存実CGのまま。新規詳細カットは仮の参照のみ、未レンダリング。',font=F(20),fill='#42536a')
d.text((20,92),'広景：既存の実レンダリング（POSなし）',font=F(19),fill='#172333');d.text((670,92),'詳細：Blender実測の所有画素マスク（CGではない）',font=F(19),fill='#172333');c.paste(wide,(20,125));c.paste(mask,(670,125))
# Actual contact area mask zoom, no CG rendering or fake visual.
ys,xs=np.where(z['projectedContact']);crop=(int(xs.min())-5,int(ys.min())-5,int(xs.max())+6,int(ys.max())+6);cropImage=mask.crop(crop).resize(((crop[2]-crop[0])*3,(crop[3]-crop[1])*3),Image.Resampling.NEAREST);c.paste(cropImage,(22,525));d.text((22,490),'接地付近の実測マスク 3倍拡大',font=F(18),fill='#172333')
for i,(label,color)in enumerate([('青：仮POS 21,906画素','#6083d3'),('濃青：画面 12,109画素','#404e91'),('緑：FL900天板 24,332画素','#62c398'),('橙：近接接地 140画素','#ffb43e')]):
 x=450+(i%2)*420;y=515+(i//2)*49;d.rectangle((x,y,x+26,y+26),fill=color);d.text((x+38,y),label,font=F(18),fill='#172333')
d.text((450,621),'他什器・ガラス遮蔽0 / 175検査点の幾何クリアランス最小300mm',font=F(17),fill='#172333');d.text((450,650),'詳細の幾何PASS。広景・設置・実際の通行・動画・全体品質HOLD。',font=F(17),fill='#42536a');c.save(O)
rec={'path':str(O),'sha256':H(O),'wideActualSHA':H(W),'actualBlenderOwnerMaskSHA':H(D/'masks.npz'),'contactCrop':crop,'contactZoom':'nearest3x','scope':'Left prior actual BREAD1 wide (no POS); right actual Blender first-hit analytical mask only; no detail CG or physical claim'};O.with_suffix('.json').write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n');print(json.dumps(rec,ensure_ascii=False))
