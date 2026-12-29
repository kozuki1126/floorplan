from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json,hashlib
D=Path(__file__).parent
n=Path('/tmp/hibiki-h1-private-export-v1-1490-actual/ordinary-native.json').read_bytes()
r=(D/'receipt.json').read_bytes()
assert hashlib.sha256(n).hexdigest()=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c'
assert hashlib.sha1(b'blob '+str(len(r)).encode()+bytes([0])+r).hexdigest()=='f2578e12492cd13ee76e7a718c800d19b9439c6b'
q=json.loads(n);a=json.loads(r)
W,H=1800,920
im=Image.new('RGB',(W,H),'#F4F6F4');d=ImageDraw.Draw(im)
reg='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def t(x,y,s,size=24,c='#213430',b=False):d.text((x,y),s,font=ImageFont.truetype(bold if b else reg,size),fill=c)
def zone(kind):
 v=next(z for z in q['zones'] if z['kind']==kind)
 return [round(v[k]*1000) for k in ('x','y','width','depth')]
z={k:zone(k) for k in ('checkout','queue','entrance','service')}
assert z['checkout']==a['checkoutZone'] and z['service']==a['serviceZone']
def overlap(A,B):
 x=max(A[0],B[0]);y=max(A[1],B[1]);u=min(A[0]+A[2],B[0]+B[2]);v=min(A[1]+A[3],B[1]+B[3])
 return [x,y,max(0,u-x),max(0,v-y)]
def rounded(x,y,w,h):d.rounded_rectangle((x,y,x+w,y+h),radius=19,fill='#FFFFFF',outline='#D6E1DB',width=2)
t(45,28,'ひびき市場｜実データから会計設備の再利用を監査',39,b=True)
t(45,87,'2D実寸の検証図。代替案は未配置。営業動線・実機・施工は未検証。',23,'#506761')
panels=[('現行の2台','入口帯と重なる',a['currentCash'],10000),('旧コンベヤー案','侵入が拡大', [x['boxMm'] for x in a['scenarios'][2]['boxes']],56250),('新しい仮配置','入口帯との重なりは0',[x['boxMm'] for x in a['scenarios'][3]['boxes']],0)]
for k,(title,note,boxes,exp) in enumerate(panels):
 x=40+580*k;y=145;rounded(x,y,560,505);t(x+24,y+19,title,29,b=True);t(x+24,y+62,note,23,'#516B61')
 scale=.084;ox=x+25;oy=y+118
 def pix(b):
  X,Y,U,V=b;return (ox+(X-6750)*scale,oy+(Y-13000)*scale,ox+(X+U-6750)*scale,oy+(Y+V-13000)*scale)
 for name,fill,label in [('queue','#E6EFDF','待ち行列'),('checkout','#E1EAF1','会計枠'),('entrance','#FBE7D2','入口帯')]:
  d.rectangle(pix(z[name]),fill=fill,outline='#A7B6A9',width=2);p=pix(z[name]);t(p[0]+7,p[3]-25 if name=='checkout' else p[1]+6,label,15,'#526761')
 total=0
 for i,b in enumerate(boxes):
  p=pix(b);d.rectangle(p,fill='#52766C',outline='#244C45',width=2);t(p[0]+12,p[1]+12,'レジ'+str(i+1),15,'#FFFFFF');o=overlap(b,z['entrance']);total+=o[2]*o[3]
  if o[2]*o[3]:d.rectangle(pix(o),fill='#B84235',outline='#8D2921',width=2)
 assert total==exp
 if k==2:
  u=boxes[0][0]+boxes[0][2];v=boxes[1][0];assert v-u==950
  X1,Y1,_,_=pix([u,14900,0,0]);X2,_,_,_=pix([v,14900,0,0]);d.line((X1,Y1,X2,Y1),fill='#375A52',width=3);d.line((X1,Y1-7,X1,Y1+7),fill='#375A52',width=3);d.line((X2,Y1-7,X2,Y1+7),fill='#375A52',width=3);t(X1+4,Y1-32,'950mm',16,'#34584D',True)
 t(x+24,y+421,f'入口帯重複　{exp:,} mm²',28,'#A53B33' if exp else '#2A6957',True)
 if k==2:t(x+25,y+463,'横方向の未割当余裕950mm < 目標1200mm',17,'#A53B33')
 else:t(x+25,y+463,'赤：入口帯との重複部分',17,'#A53B33')
rounded(40,672,1720,212)
t(66,690,'判断：既存の袋詰台 RCS-612N を優先。新規モデル追加は一旦保留',31,b=True)
t(67,747,'原寸 1825×600×1200mm ｜ 現行の袋詰台2台を除いた置換参考のみ。枠内静的干渉0。',24)
t(67,794,'残り1000mmは目標1200mm未達。経路・カート挿入・支持・施工・価格は未確認。',23,'#506761')
t(67,839,'既存の28什器・原本・価格・登録状態は全て無変更。',20,'#506761')
out=D/'hibiki-checkout-native-AABB-audit.png';im.save(out);print(hashlib.sha256(out.read_bytes()).hexdigest(),out.stat().st_size)
