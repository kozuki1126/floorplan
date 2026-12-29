from PIL import Image,ImageDraw,ImageFont
import json,hashlib
from pathlib import Path as P
D=P(__file__).resolve().parent;A=P('/tmp/commercial-glazed-sliding1511-focused-v2-actual');g=json.loads((A/'geometry.json').read_text());assert hashlib.sha256((A/'geometry.json').read_bytes()).hexdigest()=='d20282ec3e08c69529980a20c33fdddcdfd2ffb11bda9d5cf45bb9ca296b3b9e'
W,H=1400,870;im=Image.new('RGB',(W,H),'#f5f7f5');d=ImageDraw.Draw(im);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,s,size=24,fill='#25352f',b=False):d.text((x,y),s,font=ImageFont.truetype(bold if b else font,size),fill=fill)
def rr(x0,y0,x1,y1,c='#ffffff'):d.rounded_rectangle((x0,y0,x1,y1),radius=17,fill=c,outline='#d8e0da',width=2)
tx(48,26,'朝灯珈琲｜商業引戸の表示スタイル検証',37,b=True);tx(49,79,'実測メッシュの投影図（レンダリング画像ではありません）',23,'#536960')
rr(40,130,680,650);rr(720,130,1360,650)
tx(70,140,'従来の閉状態',25,b=True);tx(750,140,'ガラス・枠・引手表示（参考）',25,b=True)
# Orthographic front bounds, scaled from actual common leaf world coordinates.
scale=185; minx=min(z['legacyBox'][0][0]for z in g['geometry']); maxx=max(z['legacyBox'][1][0]for z in g['geometry']); center=(minx+maxx)/2
for card,xmid,key in [('old',360,'legacyBox'),('new',1040,'referenceBox')]:
 ybase=606
 def boxpix(b):a,c=b;return (xmid+(a[0]-center)*scale,ybase-c[1]*scale,xmid+(c[0]-center)*scale,ybase-a[1]*scale)
 # Depth sort far to near: leaf with smaller world Z further from viewed side.
 for z in sorted(g['geometry'],key=lambda q:q[key][0][2]):
  if card=='old':d.rectangle(boxpix(z[key]),fill='#9a724d',outline='#614b35',width=2)
  else:
   for m in z['meshes']:
    role=m['role']
    if role=='pull-face-negative':continue
    color='#d6e7e4' if role=='glass-plane'else'#c6d0cc'if role.startswith('pull-face')else'#394743'
    d.rectangle(boxpix(m['worldBounds']),fill=color,outline='#8cb5b0'if role=='glass-plane'else color,width=1)
 # one header dimension from actual nominal source, not reconstructed leaf width
 x1=xmid-.8*scale;x2=xmid+.8*scale;yy=213;d.line((x1,yy,x2,yy),fill='#69857b',width=2)
 for x in [x1,x2]:d.line((x,yy-6,x,yy+6),fill='#69857b',width=2)
 tx(xmid-45,yy-31,'1600 mm',17,'#506c61')
 tx(xmid-93,610,'閉状態・2枚',20,'#52675e')
# bottom summary and explicit source scope
rr(40,668,1360,833);tx(69,685,'実測：各引戸 792.72 × 2017.50 × 38.00 mm（表示外形）',26,b=True)
tx(70,732,'開口寸法 1600 × 2100 mm・開閉図形・既存6メッシュ：変更なし',24);tx(70,773,'新規14部品の外形差：最大0.000039 mm　　製品仕様・施工・防火・実機表示：未検証',22,'#536960')
fn=D/'actual-measured-geometry-diagram-v2.png';assert not fn.exists();im.save(fn);print(fn,hashlib.sha256(fn.read_bytes()).hexdigest(),fn.stat().st_size)
