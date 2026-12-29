"""Render an evidence contact sheet from three genuinely captured V5 PNGs only. No image changes, no synthetic CG."""
from pathlib import Path as P
import json,hashlib
from PIL import Image,ImageDraw,ImageFont
R=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');S=P('/tmp/east34-entry-source-v1');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
material=R/'materialized-scene/receipt.json';assert H(material)=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89'
dirs=[R/'render-2',R/'render-8-retry-v2',R/'render-14'];ims=[];raw=[]
for i,d in zip((2,8,14),dirs):
 r=json.loads((d/'receipt.json').read_text());assert r['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW' and r['materializationReceiptSHA']==H(material)and r['freshPostRenderSourceCameraRigExact']and r['snapshotReadOnlyExact']and r['routeBodyNearMasksRepeated']is False
 assert len(r['frames'])==1 and r['frames'][0]['frameIndex']==i;f=r['frames'][0];p=d/f['file'];assert H(p)==f['rawSHA256'];im=Image.open(p);assert im.size==(640,360)and im.mode=='RGB' and hashlib.sha256(im.tobytes()).hexdigest()==f['decodedRgbSHA256'];ims.append(im.copy());raw.append(f['rawSHA256'])
img=Image.new('RGB',(1480,1040),'#eef2f4');q=ImageDraw.Draw(img);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def tx(x,y,t,z=20,c='#193745'):q.text((x,y),t,font=ImageFont.truetype(font,z),fill=c)
def box(x,y,w,h):q.rounded_rectangle((x,y,x+w,y+h),radius=13,fill='white')
tx(35,22,'朝灯珈琲 EAST34｜実CG 3視点',36)
tx(35,72,'Blender実レンダリング　640×360 / 32 spp　｜　診断CG・全体画質HOLD・動画未生成',20,'#4c6271')
spots=[(30,118,'01 外観','30mm｜架空街路から店舗外観'),(750,118,'02 入口','18mm｜閉じた引戸を保持（物理通過なし）'),(30,563,'03 店内','22mm｜入口内側から客席・サービスカウンター')]
for i,(x,y,t,sub)in enumerate(spots):
 box(x,y,700,428);tx(x+20,y+10,t,24);img.paste(ims[i],(x+30,y+47));tx(x+20,y+404,sub,15,'#536a77')
box(750,563,700,428);tx(775,584,'実画像で確認した課題',26)
tx(775,643,'外観・入口：建物は単純、周辺環境と素材の表現が弱い',18)
tx(775,686,'店内：テーブル・レジが空、照明ムラと強い粒状ノイズ',18)
tx(775,729,'閉扉を保持し、外から内は編集上のハードカット',18,'#aa6b24')
tx(775,795,'実静止画 3 / 3　｜　品質承認なし',25,'#aa6b24')
tx(775,840,'次：照明・ノイズ・什器周辺の質感と店舗らしさを改善',17)
tx(775,879,'24fps動画は別の実フレーム検証・生成が必要',17)
tx(775,938,'画像の色・解像度・内容は未変更（枠と説明のみ追加）',14,'#536a77')
tx(30,1010,'Actual source PNG SHA: '+raw[0][:12]+'… / '+raw[1][:12]+'… / '+raw[2][:12]+'…',15,'#536a77')
out=S/'v5-actual-three-still-contact.png';assert not out.exists();img.save(out);print(H(out),out)
