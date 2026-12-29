"""Source-native top view + actual BVH diagnostics. Not rendered CG or an app screenshot."""
import json,hashlib,math,pathlib,io,sys,base64
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path
DS=P('/tmp/atelier-short-pilot-v2/diagnostic-valid.json');NS=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json');PS=P('/tmp/atelier-short-pilot-v2/selected-plan.json')
def read(p,n,git=False):
 b=p.read_bytes();h=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()if git else hashlib.sha256(b).hexdigest();assert h==n,(p,h);return json.loads(b)
diag=read(DS,'f4920a5eca39c5131cdb80a7dd825458ee3262825c27e5d2b5256e15b0ff0330')
native=read(NS,'241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465')
plan=read(PS,'fa8b3c3da72ef38ba4c96a685888ac4213a2615e',True)
v1=diag['v1'];c2=next(x for x in diag['alternatives']if x['id']=='C2')
assert diag['firstAllUnchangedGatesPass']=='C2'and c2['allUnchangedGatesPass']and not v1['allUnchangedGatesPass']and plan['frames']==[x['pose']for x in c2['frames']]
W,H=1760,1020;im=Image.new('RGB',(W,H),'#101820');d=ImageDraw.Draw(im)
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';BOLD='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def ft(sz,b=False):return ImageFont.truetype(BOLD if b else FONT,sz,index=0)
def text(x,y,s,sz=24,fill='#e8f0f4',bold=False,anchor=None):d.text((x,y),s,font=ft(sz,bold),fill=fill,anchor=anchor)
def line(p,c,w=2):d.line(p,fill=c,width=w)
def box(rect,c='#182530',outline='#304554',r=14,w=1):d.rounded_rectangle(rect,radius=r,fill=c,outline=outline,width=w)
def dot(p,c,r=4,outline=None):x,y=p;d.ellipse((x-r,y-r,x+r,y+r),fill=c,outline=outline)
def dash(a,b,c,w=3,step=9):
 x,y=a;u,v=b;L=math.hypot(u-x,v-y)
 if L<.1:return
 for s in range(0,int(L)+1,step*2):
  e=min(s+step,L);line([(x+(u-x)*s/L,y+(v-y)*s/L),(x+(u-x)*e/L,y+(v-y)*e/L)],c,w)
def dashpath(pts,c,w=3):
 for a,b in zip(pts,pts[1:]):dash(a,b,c,w)
def pathpos(v):return (v['position'][0]+4.2,5.4-v['position'][1])
# Header + plain-language scope.
text(38,22,'ATELIER 8.4　ウォークスルー撮影経路の事前検証',35,bold=True)
text(39,72,'実GLBのBVH静的測定と設計正本の位置を可視化　｜　CG画像・アプリ実画面ではありません',21,'#bdcdd5')
box((30,125,625,952));box((650,125,1730,952))
# Left: native plan geometry and source trajectory.
text(52,145,'01　撮影経路（正本概略・開口詳細省略）',23,bold=True)
mx,my,scale=65,206,49.5
mp=lambda x,y:(mx+x*scale,my+y*scale)
d.rectangle((*mp(0,0),*mp(8.4,10.8)),fill='#14222c',outline='#8298a5',width=3)
# zones/fixtures from exact native, omit overhead lighting; show schematic only.
for wall in native['walls']:
 a,b=wall['start'],wall['end'];line([mp(a['x'],a['y']),mp(b['x'],b['y'])],'#92a3aa',max(3,round(wall['thickness']*scale)))
for f in native['fixtures']:
 if f['id'].startswith('fixture-fictional-atelier-facility-xfx6-'):continue
 if f.get('placementMode')!='floor':continue
 x,y,ww,dd=f['x'],f['y'],f['width'],f['depth'];cx=x+ww/2;cy=y+dd/2;rot=math.radians(float(f.get('rotation',0)));coords=[]
 for dx,dy in [(-ww/2,-dd/2),(ww/2,-dd/2),(ww/2,dd/2),(-ww/2,dd/2)]:
  coords.append(mp(cx+dx*math.cos(rot)-dy*math.sin(rot),cy+dx*math.sin(rot)+dy*math.cos(rot)))
 rack=f['id'] in ('fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2')
 d.polygon(coords,fill='#3c625e'if rack else '#2b414f',outline='#a0bfb3'if rack else '#6e8796')
for label,x,y in [('在庫',.3,1.2),('試着',6.2,1.4),('売場',3.5,4.5),('会計',6.2,9.3)]:
 text(*mp(x,y),label,16,'#b4c6cf')
text(mx,my-22,'背面',15,'#b6c6cf')
text(mx,my+10.8*scale+6,'正面側（共用通路は撮影対象外）',15,'#b6c6cf')
# Render only mathematical source path and actual frame sample dots; not walking path certification.
vpts=[mp(*pathpos(x['pose']))for x in v1['frames']];cpts=[mp(*pathpos(x['pose']))for x in c2['frames']]
dashpath(vpts,'#eaa762',4);line(cpts,'#74e0cd',5)
for xy in cpts:dot(xy,'#74e0cd',3)
dot(vpts[5],'#f07b79',6,'#ffe4e2');dot(cpts[-1],'#74e0cd',5,'#e5fff8')
# zoom inset near entrance
box((53,788,602,928),'#121f28','#455966',10)
text(65,796,'正面側の経路拡大（8撮影点）',17,bold=True)
zm=lambda x,y:(84+(x-3.1)*280,838+(y-9.25)*75)
vp=[zm(*pathpos(x['pose']))for x in v1['frames']];cp=[zm(*pathpos(x['pose']))for x in c2['frames']]
dashpath(vp,'#eaa762',4);line(cp,'#74e0cd',5)
for i,xy in enumerate(cp):dot(xy,'#74e0cd',4);text(xy[0],xy[1]+9,str(i),12,'#9be7d8',anchor='mt')
dot(vp[5],'#f07b79',6,'#ffe4e2')
text(73,894,'V1 1.409m（HOLD）',15,'#eaa762');text(305,894,'C2 0.845m（選定）',15,'#74e0cd')
# Right panel line chart legends.
text(674,145,'02　ラック可視性：粗い検査格子と高密度検査の違い',23,bold=True)
leg=[('V1 左','#eaa762',True),('V1 右','#f07b79',True),('C2 左','#74e0cd',False),('C2 右','#8eb8ff',False)]
for k,(s,col,da)in enumerate(leg):
 x=680+k*218;y=189
 if da:dash((x,y+10),(x+39,y+10),col,3,6)
 else:line([(x,y+10),(x+39,y+10)],col,4)
 dot((x+20,y+10),col,4);text(x+48,y,s,17,col)
def chart(y0,y1,maxy,step,key,threshold,title,note):
 x0,x1=766,1688
 text(680,y0-38,title,20,bold=True);text(1686,y0-38,note,15,'#a7bac4',anchor='ra')
 xy=lambda i,v:(x0+(x1-x0)*i/7,y1-(y1-y0)*v/maxy)
 for val in range(0,maxy+1,step):
  _,y=xy(0,val);line([(x0,y),(x1,y)],'#334552');text(x0-13,y,str(val),15,'#a8bdc9',anchor='rm')
 for i in range(8):
  x,_=xy(i,0);line([(x,y0),(x,y1)],'#263845');text(x,y1+7,str(i),15,'#a8bdc9',anchor='mt')
 # threshold + failed frame marker
 _,ty=xy(0,threshold);dash((x0,ty),(x1,ty),'#c4d1a3',2,7);text(x1-8,ty-4,'最低 '+str(threshold),15,'#c4d1a3',anchor='rb')
 x,_=xy(5,0);dash((x,y0),(x,y1),'#e66f75',2,5)
 series=[(v1,'left'),(v1,'right'),(c2,'left'),(c2,'right')]
 for (obj,side),(_,col,da)in zip(series,leg):
  pts=[xy(f['frame'],f[key][side])for f in obj['frames']]
  if da:dashpath(pts,col,3)
  else:line(pts,col,4)
  for q in pts:dot(q,col,4)
 return xy
g=chart(272,472,16,4,'gridGroups',2,'531本の粗い検査格子','単位：ラックを捉えたレイ本数')
# annotation away from threshold label
x,y=g(5,1);box((x-83,y-93,x+97,y-37),'#3b2930','#f07b79',8)
text(x+7,y-85,'V1：左0 / 右1',17,'#ffbab7',True,anchor='mt');text(x+7,y-60,'最低2に未達',14,'#f5b1af',anchor='mt')
h=chart(595,795,550,100,'denseGroups',100,'57,600点の高密度検査','単位：ラックの表示所有者画素')
# dense chart annotation frame5 values directly from exact evidence
x,y=h(5,460);line([(x,y+5),(x,667)],'#eaa762',2);box((x-130,667,x+104,719),'#26333a','#eaa762',8)
text(x-13,674,'V1：左460 / 右341',16,'#f5c893',True,anchor='mt');text(x-13,697,'高密度では両方検出',14,'#d7e6e8',anchor='mt')
box((672,840,1705,929),'#202e34','#598d87',11)
text(690,851,'C2　8/8フレームで元の可視性条件をクリア',24,'#89e4d3',True)
text(691,886,'71経路点・近接5レイすべて通過、BVH身体サンプル最小350mm。次は実8枚撮影。',18,'#d7e8e6')
text(38,969,'出典：実静的診断 f4920a5e… ／ 設計正本 241bb112… ／ C2選定計画 fa8b3c3d…　　※ 動画・画質・実施設の安全性は未承認',17,'#9eafb7')
buf=io.BytesIO();im.save(buf,format='PNG');raw=buf.getvalue()
if len(sys.argv)>1:
 out=P(sys.argv[1]);assert not out.exists();out.write_bytes(raw);print(json.dumps({'path':str(out),'sha256':hashlib.sha256(raw).hexdigest(),'width':W,'height':H,'bytes':len(raw),'sourceDiagnosticSHA':'f4920a5eca39c5131cdb80a7dd825458ee3262825c27e5d2b5256e15b0ff0330'}))
else:print(base64.b64encode(raw).decode())
