import hashlib,json,numpy as np
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path as P
S=P('/tmp/east34-entry-source-v1');d=S/'actual-static-v1';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(d/'receipt.json')=='b1b4f1f229819d343d6d3743741fda0c075b796f3c97a29041815889a7635597' and H(d/'anchor-masks.npz')=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'
r=json.loads((d/'receipt.json').read_bytes());assert r['terminal']=='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and all(r['gates'].values())
m=np.load(d/'anchor-masks.npz',allow_pickle=False);names=m['ownerNames'].tolist()
img=Image.new('RGB',(1510,1050),'#eef3f5');q=ImageDraw.Draw(img);font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
def tx(x,y,t,sz=20,c='#193745'):q.text((x,y),t,font=ImageFont.truetype(font,sz),fill=c)
def box(x,y,w,h,c='#ffffff'):q.rounded_rectangle((x,y,x+w,y+h),radius=14,fill=c)
def color(k):
 if k=='world':return(225,232,238)
 if k.startswith('context:'):return(110,143,174)
 if k.startswith('fixture-'):
  if 'seat' in k and k.endswith('-t'):return(40,157,137)
  if 'pickup' in k:return(110,170,94)
  if 'bl005' in k:return(75,109,164)
  return(112,170,164) if 'seat' in k else (140,165,158)
 if 'Wall' in k or 'wall' in k:return(164,178,182)
 if 'ceiling' in k.lower():return(209,220,220)
 if k=='Shell_Floor':return(186,201,205)
 if 'Facade' in k:return(126,143,157)
 return(148,159,164)
pal=np.array([color(k)for k in names],np.uint8)
tx(38,23,'朝灯珈琲 EAST34｜実インポート所有者マスク',35)
tx(38,70,'Blender実形状の最初に当たる面を色分け（CG完成画像ではありません）',19,'#4f6a77')
spots=[(35,120,2,'S1｜架空街路から外観','30mm｜閉扉 A 6,528px・B 5,334px｜看板字形93px'),(770,120,8,'S2｜入口前・閉じた引戸','18mm｜閉扉 A 37,280px・B 28,713px'),(35,567,14,'S3｜店内入口','22mm｜客席2卓 3,386 / 2,212px、レジ4,465px')]
for x,y,i,title,sub in spots:
 box(x,y,705,426);tx(x+20,y+10,title,23);a=m['owner'+str(i)];f=m['feature'+str(i)];assert a.shape==(360,640)and f.shape==a.shape
 rgb=pal[a].copy()
 for k,c in [(1,(230,145,61)),(2,(184,105,48)),(3,(224,223,65)),(4,(110,143,174)),(5,(186,201,205))]:rgb[f==k]=c
 im=Image.fromarray(rgb,'RGB').resize((640,360),Image.Resampling.NEAREST);img.paste(im,(x+32,y+45));tx(x+20,y+401,sub,15,'#3f5262')
box(770,567,705,426)
tx(794,586,'実形状の静的検証',27)
for j,(c,t) in enumerate([('#e6913d','閉扉 A'),('#b86930','閉扉 B'),('#e0df41','看板字形'),('#6e8fae','架空敷地'),('#289d89','客席テーブル'),('#bac9cd','床・シェル')]):
 xx=794+(j%3)*210;yy=644+(j//3)*35;q.rounded_rectangle((xx,yy,xx+22,yy+22),radius=3,fill=c);tx(xx+30,yy-4,t,17)
tx(794,731,'190,800 三角形／987メッシュ',23)
tx(794,773,'183地点・915近接レイ・33所有者一致　PASS',19,'#26775d')
tx(794,812,'18カメラ変換・3実マスク　PASS',19,'#26775d')
tx(794,851,'最終照明の再照合エラー　HOLD（再検証中）',19,'#b46b19')
tx(794,902,'入口は閉扉のまま編集で切替。',18)
tx(794,932,'実画像・動画・物理通過・AAA承認は未実施。',17,'#4f6a77')
tx(35,1012,'Source: actual mask SHA 91c16797… / original V1 receipt SHA b1b4f1f2…',15,'#4f6a77')
out=S/'actual-v1-mask-contact.png';assert not out.exists();img.save(out);print(H(out),out)
