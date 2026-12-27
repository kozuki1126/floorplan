from PIL import Image,ImageDraw,ImageFont
import pathlib,json
p=pathlib.Path('/tmp/cafe-north-actual-2018/raw-comparison.json');r=json.loads(p.read_text())
im=Image.new('RGB',(1500,1020),'#f4f6f8');d=ImageDraw.Draw(im)
regular='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def tx(x,y,s,size=26,color='#24384a',b=False):d.text((x,y),s,font=ImageFont.truetype(bold if b else regular,size),fill=color)
tx(48,26,'朝灯珈琲  |  厨房機器6台の向き実測比較',39,b=True)
tx(48,82,'公開GLBの実測座標・役割レイに基づく図解（CGではありません）',25)
order=['fridge','sink','dish','wash','cold-table-reference','display'];labels=['HR-75BT3 縦型冷蔵庫','BS2-126N 二槽シンク','JWE-400TUC 食器洗浄機','BSHD-064H 手洗い','RT-120MNCG-ML 冷蔵作業台','SSB-48DT 小形ケース']
for iy,(key,title,color) in enumerate([('A0','変更前  |  正面が北壁側','#dc6b40'),('B','変更後  |  正面がスタッフ側','#138577')]):
 y0=150+iy*330
 d.rounded_rectangle((40,y0,1460,y0+306),radius=18,fill='white',outline='#d9e1e9',width=2);tx(65,y0+10,title,28,b=True,color=color)
 # actual plan coordinate, scale 0.16px/mm
 sx=90;sy=y0+72;scale=.17
 X=lambda x:sx+x*scale;Y=lambda y:sy+y*.1
 d.rectangle((X(0),Y(1000),X(7500),Y(2250)),fill='#e8f3ee')
 d.line((X(0),Y(0),X(7500),Y(0)),fill='#67798a',width=5);tx(1110,y0+42,'北側壁',20)
 tx(1000,Y(1760),'厨房スタッフ動線（参考）',20,color='#587466')
 for i,k in enumerate(order):
  q=r[key][k];lo,hi=q['worldBboxMeters'];x0=(lo[0]+4.5)*1000;x1=(hi[0]+4.5)*1000;z0=(lo[2]+5.75)*1000;z1=(hi[2]+5.75)*1000
  box=(X(x0),Y(z0),X(x1),Y(z1));d.rectangle(box,fill='#d9e3eb',outline='#44596a',width=2)
  cx=(box[0]+box[2])/2;cy=(box[1]+box[3])/2
  tx(cx-9,cy-17,str(i+1),21,b=True)
  # outward staff side direction from actual target-only role ray. Sink ray is cavity rear witness.
  sign=-1 if q['targetOnlyRayWorldDirection'][2]>0 else 1
  ystart=box[1]-3 if sign<0 else box[3]+3;yend=ystart+sign*34
  d.line((cx,ystart,cx,yend),fill=color,width=5)
  d.polygon([(cx,yend),(cx-8,yend-sign*12),(cx+8,yend-sign*12)],fill=color)
for i,s in enumerate(labels):
 col=i//3;row=i%3
 tx(60+col*720,820+row*38,f'{i+1}  {s}',23)
tx(52,952,'36公開操作チェック／6方向の生データ検証 PASS。開扉・通路・施工・営業適合は未確認。',23,color='#80482b',b=True)
im.save('/tmp/cafe-north-archive-2021/north-measured-axes.png')
