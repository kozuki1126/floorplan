import json,hashlib,math,pathlib
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path(__file__).parent
inputs={
 'LOCAL MART':('/tmp/floorpoint-coverage-localmart-native.json','29fd6955f3e94f915dd76383e03dd050028fd39de8c7d4cbf42217c5e850b4e7',(8200,5200,10900,7300)),
 'ひびき市場':('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json','4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',(10350,5800,13050,7900))}
regular='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def font(s,b=False):return ImageFont.truetype(bold if b else regular,s,index=0)
W,H=1440,1100;im=Image.new('RGB',(W,H),'#F4F5F2');d=ImageDraw.Draw(im)
ink='#172A35';muted='#53646D';gray='#B6C0BD';teal='#176A68';red='#B44537';orange='#A96823';blue='#3B6389';wall='#83929A';white='#FFFFFF'
def txt(x,y,t,size=22,col=ink,b=False,anchor=None):d.text((x,y),t,font=font(size,b),fill=col,anchor=anchor)
def sha(b):return hashlib.sha256(b).hexdigest()
def rect(f):
 x,y,w,dep=[round(f[k]*1000,6) for k in ('x','y','width','depth')];a=f.get('rotation',0)%360
 if a in (90,270):return [x+(w-dep)/2,y+(dep-w)/2,dep,w]
 assert a in (0,180);return [x,y,w,dep]
def clip(r,b):
 x,y,w,h=r; x0,y0,x1,y1=b; a,c=max(x,x0),max(y,y0);e,f=min(x+w,x1),min(y+h,y1);return [a,c,e-a,f-c] if e>a and f>c else None
def dashed_line(points,color,width=3,dash=9):
 for a,b in zip(points,points[1:]):
  dx,dy=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dy)
  if not L:continue
  for i in range(0,int(L)+1,dash*2):
   j=min(L,i+dash);d.line((a[0]+dx*i/L,a[1]+dy*i/L,a[0]+dx*j/L,a[1]+dy*j/L),fill=color,width=width)
def arrow(a,b,col):
 d.line((a,b),fill=col,width=6);ang=math.atan2(b[1]-a[1],b[0]-a[0]);d.polygon([b,(b[0]-17*math.cos(ang-.48),b[1]-17*math.sin(ang-.48)),(b[0]-17*math.cos(ang+.48),b[1]-17*math.sin(ang+.48))],fill=col)

txt(44,24,'冷凍ケースの開扉方向を再監査',38,b=True);txt(46,83,'現行実データ 2 店舗｜閉時の寸法・位置は固定したまま、正面の向きだけを比較',23,muted)
d.rounded_rectangle((1000,28,1393,78),radius=14,fill='#E1EBE8');txt(1197,52,'図面上の包絡比較・施工未確認',22,teal,True,'mm')
# Compact legend.
for x,fill,label in [(46,'#B8C9CA','既存什器'),(270,'#487C93','閉時のケース'),(522,'#F6DDC5','資料上の開扉包絡（矩形）'),(1015,'#E7B2AA','壁との交差')]:
 d.rounded_rectangle((x,127,x+30,152),radius=4,fill=fill);txt(x+40,123,label,19)
receipts=[]
for row,(name,(path,want,bounds)) in enumerate(inputs.items()):
 raw=pathlib.Path(path).read_bytes();assert sha(raw)==want;q=json.loads(raw);F=q['fixtures'];f=next(a for a in F if 'mrs060fwsr2' in a.get('assetPresetId',''));assert f['rotation']==90; r=rect(f);other=[a for a in F if a!=f and a.get('placementMode')=='floor'];east=max(w['start']['x']*1000-w['thickness']*500 for w in q['walls'] if w['start']['x']==w['end']['x']); east_wall=next(w for w in q['walls'] if w['start']['x']==w['end']['x'] and abs(w['start']['x']*1000-w['thickness']*500-east)<.01);width_wall=east_wall['thickness']*1000
 for col,rot in enumerate([90,270]):
  x0=44+col*694;y0=176+row*418;d.rounded_rectangle((x0,y0,x0+670,y0+398),radius=17,fill=white,outline='#D4DDDA',width=2)
  title=f'{name}  |  '+('現行 90°' if rot==90 else '独立比較 270°'); color=red if rot==90 else teal;txt(x0+20,y0+12,title,25,color,True)
  bx,by,bX,bY=bounds; scale=0.128; ox=x0+156;oy=y0+61
  def point(x,y):return (ox+(x-bx)*scale,oy+(y-by)*scale)
  def coords(a):x,y,w,h=a;return (*point(x,y),*point(x+w,y+h))
  def box(a,fill,outline=None,width=1):
   a=clip(a,bounds)
   if a:d.rectangle(coords(a),fill=fill,outline=outline,width=width)
  # viewport and floor boundary
  d.rectangle((*point(bx,by),*point(bX,bY)),fill='#F6F8F7',outline='#DCE3E0')
  for a in other:box(rect(a),'#B8C9CA','#809795',2)
  # open bbox extrapolates source D1262 relative to static closed D743.5 using same rear end; lateral +227 each conservative.
  ex=1262-r[2];ob=[r[0] if rot==90 else r[0]-ex,r[1]-227,1262,r[3]+454]
  box(ob,'#F6DDC5'); a=coords(ob);dashed_line([(a[0],a[1]),(a[2],a[1]),(a[2],a[3]),(a[0],a[3]),(a[0],a[1])],orange,3,8)
  box([east,by,width_wall,bY-by],wall)
  # intersection in wall proper; show beyond wall residual as dashed envelope extent, not all overrun filled.
  cross=clip(ob,(east,by,east+width_wall,bY));
  if cross:box(cross,'#E7B2AA',red,2)
  box(r,'#487C93','#244F65',2); p=coords(r); front=p[2] if rot==90 else p[0];d.line((front,p[1],front,p[3]),fill='#FFFFFF',width=5); cy=(p[1]+p[3])/2; end=front+(60 if rot==90 else -60);arrow((front,cy),(end,cy),color)
  txt(x0+16,y0+73,'売場側',19,muted,True);txt(x0+17,y0+102,'←',28,muted,True)
  # label right wall outside plot
  txt(x0+565,y0+128,'東外壁',19,muted,True);txt(x0+565,y0+158,'→',25,muted)
  residual=east-(r[0]+1262); details=(f'開時包絡：壁まで残り {residual:g}mm' if residual>=0 else f'開時包絡：壁方向へ {-residual:g}mm 超過') if rot==90 else '閉時位置と外形を保持／正面は売場側'
  txt(x0+20,y0+344,details,22,color,True)
  receipts.append({'store':name,'nativeSha256':want,'fixtureId':f['id'],'sourceRotation':90,'comparisonRotation':rot,'closedAabbMm':r,'conservativeOpenBoundingMm':ob,'eastInnerWallXmm':east,'sourceOpenDepthMm':1262,'sourceLateralProjectionMm':227,'bothSideExtensionConservative':True,'eastResidualCurrentMm':residual if rot==90 else None})
txt(45,1023,'資料上の開扉奥行 1,262mm、側方227mmを両側へ保守的に延長。開扉軌跡・人の動線・施工・実運用は未検証。',18,muted)
txt(45,1058,'出典：現行Native配置・MRS-060FWSR2-15 メーカー寸法図。新規CGレンダリングや配置承認ではありません。',18,muted)
out=P/'mrs060-native-orientation-aabb.png';im.save(out,optimize=True);(P/'image-receipt.json').write_text(json.dumps({'imageSha256':sha(out.read_bytes()),'sizePx':[W,H],'actualNativeSourceGeometryProjectionOnly':True,'actualRender':False,'routeVerified':False,'panels':receipts},ensure_ascii=False,indent=2)+'\n')
