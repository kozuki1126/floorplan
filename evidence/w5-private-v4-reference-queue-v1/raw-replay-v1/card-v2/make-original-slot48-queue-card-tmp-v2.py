"""Diagnostic report card, actual slot48 RGB PNG unaltered at native size; deterministic queue visualization only."""
from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import hashlib,json,sys
H=lambda b:hashlib.sha256(b).hexdigest()
F=P('/tmp/w5-v4-frame-observation-1369-fixture')
Q=P('/tmp/w5-private-reference-queue-v1-raw-replay/A0.queue.json')
O=P('/tmp/w5-private-reference-queue-v1-raw-replay/w5-reference-queue-actual-slot48-diagnostic.png')
def main():
 assert sys.argv[1:]==['root-authorized-w5-queue-diagnostic-card-v1']and not O.exists()
 png=F/'png.png';assert H(png.read_bytes())=='e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7'
 assert H((F/'capture.json').read_bytes())=='72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986'and H((F/'independent.json').read_bytes())=='02d6bad69e510e3d9420ac5a3154f4bf582956cb8ec8ae488cdc1a124b8dfecb'
 r=Q.read_bytes();assert H(r)=='dffb2f47c0429f211324b25e172efeeefea5de8994de7392b8fc9c10e439c933';q=json.loads(r)
 rows=q['rows'];cand=q['benchmarkCandidateIndices'];assert len(rows)==144 and cand==[0,23,47,71,95,96,119,143] and q['counts']=={'acceptedFrames':None,'declaredSlots':144,'pendingUnrendered':143,'renderedFrames':None,'stagedOriginalPreviewOnly':1,'stationaryHoldImageReuseCredit':0}
 assert q['dispatchAllowed']is False and rows[48]['observation']['png']['fileSha256']==H(png.read_bytes())and rows[48]['observation']['aliasRenderProved']is False
 assert [i for i,row in enumerate(rows)if row['state']=='STAGED_ORIGINAL_PREVIEW_ONLY']==[48]
 with Image.open(png)as old:
  assert old.mode=='RGB'and old.size==(1280,720);im=old.copy()
 W,Hh=1400,1100;c=Image.new('RGB',(W,Hh),'#101820');d=ImageDraw.Draw(c)
 regular='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
 def f(n,b=False):return ImageFont.truetype(bold if b else regular,n,index=0)
 def text(x,y,t,n=24,color='#ecf1f5',b=False):d.text((x,y),t,font=f(n,b),fill=color,stroke_width=0)
 text(60,20,'麦ノ庭｜動画制作キュー・実証診断',34,b=True)
 text(60,66,'過去の元画像（実レンダー・slot 48）／画質評価は保留',22,color='#aebbc6')
 c.paste(im,(60,105));assert c.crop((60,105,1340,825)).tobytes()==im.tobytes()
 text(60,839,'予定 144 　未生成 143 　元画像プレビュー 1 　次の検証候補 8',26,b=True)
 labels=['入口','売場','レジ・回帰'];x0=292;step=21;size=16
 for row in range(3):
  y=892+43*row;text(60,y-4,labels[row]+'  '+str(row*48)+'–'+str(row*48+47),21)
  for j in range(48):
   i=row*48+j;x=x0+step*j
   fill='#45cbd0'if i==48 else'#455362';outline='#f8bf55'if i in cand else fill
   d.rectangle((x,y,x+size,y+size),fill=fill,outline=outline,width=3 if i in cand else 1)
 yy=1024
 for x,col,t in [(60,'#455362','未生成'),(246,'#45cbd0','元画像参考'),(480,'#f8bf55','検証候補（未実行）')]:
  d.rectangle((x,yy+4,x+17,yy+21),fill=col);text(x+27,yy-2,t,18)
 text(60,1060,'元画像は別資料・動画生成や実行承認ではありません。実アプリ画面ではない診断図です。',18,color='#c0cbd2')
 assert c.crop((60,105,1340,825)).tobytes()==im.tobytes()
 c.save(O,format='PNG',compress_level=6)
 with Image.open(O)as out:assert out.crop((60,105,1340,825)).tobytes()==im.tobytes()
 print(json.dumps({'terminal':'ACTUAL_ORIGINAL_SLOT48_QUEUE_DIAGNOSTIC_CARD_ONLY','path':str(O),'sha256':H(O.read_bytes()),'bytes':O.stat().st_size,'originalPngSHA':H(png.read_bytes()),'queueSHA':H(r),'actualImageNativeCropExact':True,'noAppScreenshot':True,'noRendererDispatch':True,'counts':q['counts'],'candidates':cand},indent=2))
if __name__=='__main__':main()
