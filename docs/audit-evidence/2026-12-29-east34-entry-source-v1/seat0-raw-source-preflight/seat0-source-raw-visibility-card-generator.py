from pathlib import Path as P
import hashlib,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
S=P('/tmp/east34-entry-source-v1');V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=S/'seat0-raw-geometry-preflight-v1-run-v2.json';photo=V/'render-14/anchor-14.png';assert H(r)=='9653704112d7517ee467f210e17ad74b88b5bc396e09bfc6daba48acae082701'and H(photo)=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
d=json.loads(r.read_bytes());assert d['terminal']=='PASS_SEAT0_RAW_GEOMETRY_LOCAL_PREFLIGHT_SOURCE_ONLY'and all(d['gates'].values())
src=Image.open(photo);assert src.mode=='RGB'and src.size==(640,360)
box=(63,203,137,255);crop=np.asarray(src.crop(box)).copy();mask=crop.copy()
colors={'CG_ONLY_CAFE_CONTEXT_TRAY':(55,180,163),'CG_ONLY_CAFE_CONTEXT_SAUCER':(120,148,224),'CG_ONLY_CAFE_CONTEXT_CUP':(246,178,64),'CG_ONLY_CAFE_CONTEXT_NAPKIN':(244,240,229)}
for q in d['frame14']['visibleRecords']:
 x,y=q['xy'];assert box[0]<=x<box[2]and box[1]<=y<box[3];mask[y-box[1],x-box[0]]=np.rint(crop[y-box[1],x-box[0]]*.22+np.asarray(colors[q['candidateRole']])*.78).astype(np.uint8)
img=Image.new('RGB',(1450,790),'#eef3f5');g=ImageDraw.Draw(img);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def tx(x,y,t,z=20,c='#1b3544'):g.text((x,y),t,font=ImageFont.truetype(font,z),fill=c)
def panel(x,y,w,h):g.rounded_rectangle((x,y,x+w,y+h),radius=13,fill='white')
tx(35,24,'朝灯珈琲 EAST34｜テーブル1台のコーヒー用品候補',31)
tx(35,70,'元実CG＋ソース三角形の可視性検査　｜　候補は未レンダリング・物理支持未承認',19,'#566d78')
panel(28,115,708,620);tx(48,130,'元の実画像（未変更）',25);img.paste(src,(60,170));tx(48,548,'実CGは640×360 / 32 spp。全体画質HOLD。',17,'#536a77')
tx(48,599,'既存テーブル Seat0：3,386px',21)
tx(48,640,'候補によるソース交差 277px／保持91.82%',21,'#28795b')
tx(48,681,'元の配置・什器・照明・費用は変更しない',17,'#536a77')
panel(754,115,668,620);tx(775,130,'予測可視性マスク（元画像の一部を拡大）',23);tx(775,166,'色は用品の識別用。CGや実物の質感ではありません。',16,'#536a77')
bl=Image.fromarray(mask).resize((444,312),Image.Resampling.NEAREST);img.paste(bl,(775,210))
for i,(name,lab)in enumerate([('CG_ONLY_CAFE_CONTEXT_TRAY','トレー'),('CG_ONLY_CAFE_CONTEXT_SAUCER','ソーサー'),('CG_ONLY_CAFE_CONTEXT_CUP','カップ'),('CG_ONLY_CAFE_CONTEXT_NAPKIN','ナプキン')]):
 x=775+(i%2)*300;y=550+(i//2)*35;g.rectangle((x,y+4,x+20,y+24),fill=colors[name]);tx(x+28,y,lab+' '+str(d['frame14']['sourceVisibleByProp'][name])+'px',18)
tx(775,635,'元GLB支持9点・貫通0・ルート近接915本　PASS',18,'#28795b')
tx(775,677,'実Blender・比較レンダリングは別途必要。',17,'#a46c27')
tx(35,750,'Raw source proof 96537041… / actual baseline bed7f5ac…',15,'#536a77')
out=S/'seat0-source-raw-visibility-card.png';assert not out.exists();img.save(out);print(H(out),out)
