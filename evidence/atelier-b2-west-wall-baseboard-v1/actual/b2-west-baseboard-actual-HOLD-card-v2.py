from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,numpy as np
D=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual');O=P('/workspace/scratch/ccdb7c42ce26/b2-west-baseboard-actual-HOLD-card-v2.png');assert not O.exists()
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
r=json.loads((D/'independent.json').read_bytes());assert r['terminal']=='HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL' and not r['gates']['TrimEdgeContrastAtLeast4DN60pctColumns'] and len(r['gates'])==33 and sum(r['gates'].values())==32
ims={}
for k in ('A0','B'):
 p=D/(k+'.png');assert H(p)==r['raw'][k]['pngSHA']
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(440,105);ims[k]=im.copy()
z=np.load(D/'baseboard-owner-aba.npz',allow_pickle=False);roles=z['roles'].tolist();m=z['B'][110:215,:440]==roles.index('CG_ONLY_ATELIER_WEST_BASEBOARD')+1;assert int(m.sum())==r['physical']['trimPixels']==2100
C=Image.new('RGB',(1024,783),'#14222d');d=ImageDraw.Draw(C)
regular='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';bold='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def t(x,y,s,n=19,c='#eaf1f4',b=False):d.text((x,y),s,fill=c,font=ImageFont.truetype(bold if b else regular,n,index=0))
t(26,19,'ATELIER | 西壁・巾木の実レンダー比較',31,b=True)
t(26,67,'同一カメラ・96spp・実画面切り出し 440×105px / 架空のCG仕上げのみ',17,'#b2c8d2')
t(26,108,'A0：追加前（実画原寸）',21,b=True);t(545,108,'B：巾木追加（実画原寸）',21,b=True)
C.paste(ims['A0'],(26,140));C.paste(ims['B'],(545,140))
t(26,268,'同じ領域の2倍表示（最近傍・補間なし）',17,'#b2c8d2')
for k,x in [('A0',26),('B',545)]:
 im=ims[k].crop((0,45,210,105)).resize((420,120),Image.Resampling.NEAREST);C.paste(im,(x,302))
t(26,445,'B：実BVHオーナー範囲（黄緑＝巾木、解析図）',17,'#b2c8d2')
rgb=np.full((105,440,3),[37,57,68],dtype=np.uint8);rgb[m]=[102,236,190];C.paste(Image.fromarray(rgb,'RGB'),(26,476))
t(545,462,'形状・既存物への影響：PASS',21,'#70e1bb',True)
t(545,501,'16tri / 2,100px / 349列',18)
t(545,533,'最小什器間隔 282.0mm',18)
t(26,605,'品質結果：HOLD（32/33）',25,'#f2ba86',True)
t(26,649,'上端の可視コントラスト 45.4% / 基準 60%　→　弱い',19,'#f2ba86',True)
t(26,686,'時間 +2.8% / RSS +1.1% / 遠方の床・壁・衣類の平均輝度変化 最大0.031DN',16,'#c3d9e1')
t(26,727,'設計データ・既存什器・動線は不変。全体CG・施工・動画品質は未承認。',16,'#b2c8d2')
C.save(O);print(str(O),H(O))
