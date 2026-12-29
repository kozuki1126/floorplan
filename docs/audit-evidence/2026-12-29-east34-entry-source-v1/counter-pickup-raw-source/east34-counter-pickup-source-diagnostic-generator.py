from pathlib import Path as P
import json,hashlib,numpy as np
from PIL import Image,ImageDraw,ImageFont
S=P('/tmp/east34-entry-source-v1');V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
pos=S/'qt300-staff-raw-preflight-v1.json';sign=S/'pickup-wayfinding-raw-preflight-v1.json';photo=V/'render-14/anchor-14.png'
assert H(pos)=='6f1731c2ba8f30c8083ab4ebc95a7f137734d73c1cbeabc609737b22906b93bb'and H(sign)=='7b5e0e025d0f160782495d6ee9fb57728568ffa09416ebc90431c23d9022e9b1'and H(photo)=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
p=json.loads(pos.read_bytes());q=json.loads(sign.read_bytes());assert p['terminal'].startswith('HOLD')and q['terminal'].startswith('PASS')and not p['gates']['onlyCounterOrPrecisePartitionRawAndHistorical']and all(q['gates'].values())
src=Image.open(photo);assert src.mode=='RGB'and src.size==(640,360)
def overlay(records,box,c,scale):
 a=np.asarray(src.crop(box)).copy();b=a.copy()
 for r in records:
  x,y=r['xy'];assert box[0]<=x<box[2]and box[1]<=y<box[3];b[y-box[1],x-box[0]]=np.rint(.28*a[y-box[1],x-box[0]]+.72*np.array(c)).astype(np.uint8)
 return Image.fromarray(b).resize(((box[2]-box[0])*scale,(box[3]-box[1])*scale),Image.Resampling.NEAREST)
im=Image.new('RGB',(1460,970),'#edf2f4');g=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def tx(x,y,t,z=20,c='#193545'):g.text((x,y),t,font=ImageFont.truetype(font,z),fill=c)
def panel(x,y,w,h):g.rounded_rectangle((x,y,x+w,y+h),radius=14,fill='white')
tx(35,20,'朝灯珈琲 EAST34｜レジと受取案内のソース検証',32)
tx(35,68,'元実CG＋ソース三角形の深度検査　｜　着色は候補位置の可視性のみ・CG未生成',19,'#516977')
panel(28,115,706,806);tx(48,130,'元実画像（未変更）',25);im.paste(src,(60,175));tx(48,554,'実画像 640×360/32spp｜全体画質HOLD',18,'#536a77')
tx(48,608,'レジ：登録済POSが未配置',22);tx(48,644,'取付面の投影に収まっても、現視点で画面が見えない。',17)
tx(48,687,'受取：ネイティブゾーンに基づく案内候補',22);tx(48,724,'壁面に表示する用途は「サービスカウンター pickup」。',17)
tx(48,776,'配置・什器・価格・照明・閉扉ルートは変更なし。',17,'#536a77')
tx(48,828,'元GLBの幾何確認のみ。実Blenderレンダー・施工・',17,'#a36b29');tx(48,856,'安全表示・実際の設置は別途検証。',17,'#a36b29')
panel(752,115,680,806);tx(775,130,'① POS：HOLD（現視点では裏面）',23,'#b26e24');tx(775,170,'元画像の一部を拡大＋赤色は源泉可視性マスク',16,'#536a77')
im.paste(overlay(p['frame14']['visibleRecords'],(228,136,285,193),(239,118,69),4),(775,211))
tx(1028,220,'231px 裏面シェルのみ',18,'#b26e24');tx(1028,260,'169px カウンター遮蔽',18);tx(1028,300,'画面0px・非対象壁231px',17)
tx(1028,352,'位置・向きは変更しない。',16);tx(775,453,'支持形状9点合格／用途・設置は未承認',17,'#536a77')
g.line((775,493,1400,493),fill='#cbd7dc',width=2)
tx(775,515,'② 受取案内：ソース局所PASS',23,'#28795c');tx(775,555,'緑色は板の源泉可視性マスク。文字は未作成・未描画。',16,'#536a77')
im.paste(overlay(q['frame14']['visibleRecords'],(382,112,460,156),(49,180,145),4),(775,595))
tx(1102,605,'504px すべて対象壁',18,'#28795c');tx(1102,645,'宿主壁保持98.90%',18);tx(1102,685,'W800 × H220 × T8mm',16)
tx(775,810,'通路余白235mm｜文字枠高6.31px（判読性未承認）',17)
tx(775,853,'9面レイ・貫通0・915近接・33所有者　ソース合格',16,'#28795c')
tx(35,938,'Actual base bed7f5ac… | POS source HOLD 6f1731c2… | pickup source PASS 7b5e0e02…',15,'#536a77')
out=S/'east34-counter-pickup-source-diagnostic.png';assert not out.exists();im.save(out);print(H(out),out)
