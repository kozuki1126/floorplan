from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json,hashlib
P=Path;D=P('/tmp/combined1504-static131-safe-v2-actual');E=P('/tmp/combined1504-static131-safe-v3-continuation-actual');plan=json.load(open('/tmp/floorplan-combined1490-source-prereg/combined-test-plan.json'));r=json.load(open(E/'matrix-final.json'));assert r['terminal']=='PASS_CURRENT_COMBINED1504_131_STATIC_SCOPE_ONLY' and r['positive28'] and r['negative103'] and len(plan['modes'])==131 and r['freshCurrentSourceModeCount']==130 and r['revalidatedCaptureCount']==1
modes=list(plan['modes']);pos=sum(plan['modes'][k]['expected']!='exact-reject-no-dist' for k in modes);assert pos==28
for k in modes:
 if k=='compact': assert (D/'compact-revalidated.json').is_file()
 else:
  p=(E if k in r['v3FreshRejects'] else D)/(k+'-manifest.json');q=json.load(open(p));assert q['terminal'].startswith('PASS_')
I=Image.new('RGB',(1320,730),'#14222d');g=ImageDraw.Draw(I);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';F=lambda n,b=False:ImageFont.truetype(bold if b else font,n);deftext=lambda x,y,t,n=20,c='#eaf2f4',b=False:g.text((x,y),t,fill=c,font=F(n,b))
deftext(32,24,'floorplan | 統合1504 実ビルド互換性検証',34,b=True);deftext(32,72,'131条件の実検証記録 · 130回新規ビルド＋1回既存の同一ソース実生成物を再照合',18,'#a5bdc7')
g.rounded_rectangle((32,116,820,658),radius=16,fill='#1d303d',outline='#40596a');deftext(56,132,'131条件の結果',26,b=True)
for i,k in enumerate(modes):
 x=57+(i%14)*52;y=186+(i//14)*43;c='#4fb6a2' if plan['modes'][k]['expected']!='exact-reject-no-dist' else '#617c8e';o='#f0b675' if k in r['v3FreshRejects'] else '#b49af8' if k=='compact' else c;g.rounded_rectangle((x,y,x+41,y+32),radius=5,fill=c,outline=o,width=3 if k in r['v3FreshRejects'] or k=='compact' else 1);g.text((x+10,y+5),str(i+1),font=F(13),fill='#14222d' if c=='#4fb6a2' else '#f2f5f5')
deftext(56,629,'緑：有効28　青灰：拒否103　紫枠：再照合1　橙枠：続行8',15,'#b9cfda')
g.rounded_rectangle((842,116,1288,658),radius=16,fill='#1d303d',outline='#40596a');deftext(868,142,'131 / 131',55,'#72d0c8',True);deftext(868,225,'全条件 PASS（実ビルド互換性）',21,'#eaf2f4',True);deftext(868,276,'既存24有効モード：出力ハッシュ一致',17);deftext(868,307,'意図した変更：compact 2 / V3 index',17);deftext(868,338,'新tenant：offからindexのみ変更',17);deftext(868,393,'V1: 検証器表記誤判定 HOLD 保存',17,'#e6b46f');deftext(868,423,'V2: 容量ゲート HOLD 保存',17,'#e6b46f');deftext(868,453,'V3: 不足8件を新規実行・合格',17,'#e6b46f');deftext(868,521,'通常76出力・H1実出力は別検証',17,'#a7bcc5');deftext(868,553,'現時点：開発候補 / 公開未実施',17,'#a7bcc5');deftext(32,687,'Actual 1504 source: f9dc0c8f… · fixed mode plan eb89b8bc… · previous proofs retained',15,'#a7bcc5')
O=P('/workspace/scratch/ccdb7c42ce26/combined1504-131-matrix-actual.png');I.save(O);print(O,hashlib.sha256(O.read_bytes()).hexdigest())
