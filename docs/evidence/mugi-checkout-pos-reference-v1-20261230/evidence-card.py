"""Actual prior BREAD1 B image + clearly labeled source projection outline; no new render."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import hashlib,json
D=P('/tmp/mugi-checkout-pos-reference-v1');B=P('/tmp/mugi-bread1-current-audit/B.png');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert H(B)=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975'
f=json.loads((D/'frozen-reference-plan.json').read_text());xy=f['projectedBoundsPx'];im=Image.open(B).convert('RGB');assert im.size==(640,360)
canvas=Image.new('RGB',(1050,710),'#f7f8fa');draw=ImageDraw.Draw(canvas)
font=lambda n,b=False:ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'if b else'/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',n,index=0)
def label(x,y,s,n=18,b=False,c='#14243a'):draw.text((x,y),s,font=font(n,b),fill=c)
label(24,16,'麦ノ庭｜レジ未配置の実機を再利用する計画',28,True);label(24,56,'既存Blender実画像 640×360 / 32 spp／新しいレンダリングは未実行',17,False,'#516072')
label(24,92,'実画像：BREAD1既存配置',22,True);canvas.paste(im,(24,125));label(24,493,'左の棚にはCGパン32点を既に追加。右のレジ台は既存の登録済什器。',16,False)
crop=(480,130,600,285);sub=im.crop(crop).resize((264,341),Image.Resampling.NEAREST);canvas.paste(sub,(730,125))
label(714,92,'右レジ付近：原画像の拡大',19,True)
# Exact source bbox outline on explicitly annotated duplicate crop, not a rendered model.
x0,y0=xy[0];x1,y1=xy[1];box=(730+(x0-crop[0])*264/(crop[2]-crop[0]),125+(y0-crop[1])*341/(crop[3]-crop[1]),730+(x1-crop[0])*264/(crop[2]-crop[0]),125+(y1-crop[1])*341/(crop[3]-crop[1]));draw.rectangle(box,outline='#27d8a1',width=3)
label(714,474,'緑枠＝QT300のソース投影のみ',15,True,'#147e64');label(714,501,'機器の新CG・実配置ではない',15,False,'#516072')
label(24,541,'候補：既存登録済 QT300（359×280×419mm）',22,True);label(24,578,'支持源9点・原形状衝突0（ソース解析のみ）。設置・荷重・電気・操作・価格未承認。',18)
label(24,616,'製造側：4MEオーブン架台は未生成。別途資料・施工条件の確認が必要。',18)
label(24,666,'全体品質 HOLD／既存設計、在庫・価格・原画像変更なし。',19,True,'#963b1e')
out=P('/workspace/scratch/ccdb7c42ce26/mugi-pos-source-plan-actual-evidence.png');assert not out.exists();canvas.save(out);r={'actualPriorImageSHA':H(B),'sourceProjectedBoundsPx':xy,'fixedCropXYXY':list(crop),'projectionOutlineOnly':True,'newRender':False,'wholeQualityAdmission':False,'imageSHA':H(out)};(D/'evidence-card-receipt.json').write_text(json.dumps(r,indent=2)+'\n');print(out,H(out))
