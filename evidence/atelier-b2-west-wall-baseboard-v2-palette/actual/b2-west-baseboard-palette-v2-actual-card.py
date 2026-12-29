from pathlib import Path as P
from PIL import Image,ImageDraw,ImageFont
import json,hashlib,numpy as np
V1=P('/tmp/atelier-b2-west-wall-baseboard-v1-actual');V2=P('/tmp/atelier-b2-west-wall-baseboard-palette-v2-actual');OUT=P('/workspace/scratch/ccdb7c42ce26/b2-west-baseboard-palette-v2-actual-card.png');assert not OUT.exists()
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
q=json.loads((V1/'independent.json').read_bytes());r=json.loads((V2/'independent.json').read_bytes());assert q['terminal']=='HOLD_B2_WEST_WALL_BASEBOARD_V1_LOCAL' and r['priorV1HOLDUnchanged'] and r['historicalA0NotNewCapture'] and r['gates']['A0A1DecodedPNGExact'] and r['gates']['A0A1FloatEXRExact']
assert r['terminal'] in ('B2_WEST_WALL_BASEBOARD_PALETTE_V2_LOCAL_METRICS_PASS_PENDING_MANUAL_VISUAL_REVIEW','HOLD_B2_WEST_WALL_BASEBOARD_PALETTE_V2_LOCAL')
items=[(V1/'A0.png',q['raw']['A0']['pngSHA'],'基準 A0（過去実画）'),(V1/'B.png',q['raw']['B']['pngSHA'],'V1 同色巾木（過去 HOLD）'),(V2/'B2.png',r['raw']['B2']['pngSHA'],'V2 チャコール（新規実画）')]
ims=[]
for p,sha,_ in items:
 assert H(p)==sha
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(440,105);ims.append(im.copy())
z=np.load(V2/'baseboard-owner-aba.npz',allow_pickle=False);roles=z['roles'].tolist();m=z['B'][110:215,:440]==roles.index('CG_ONLY_ATELIER_WEST_BASEBOARD')+1;assert int(m.sum())==2100
C=Image.new('RGB',(1416,756),'#14222d');d=ImageDraw.Draw(C)
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';FB='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def t(x,y,s,n=19,c='#eaf1f4',b=False):d.text((x,y),s,fill=c,font=ImageFont.truetype(FB if b else F,n,index=0))
t(24,17,'ATELIER | 巾木の仕上げ色比較・実レンダー',33,b=True)
t(24,65,'固定カメラ・96spp・原寸440×105px / 既存の黒い什器と調和する架空の仕上げ案',20,'#b2c8d2')
for i,(im,(_,_,label)) in enumerate(zip(ims,items)):
 x=24+464*i;t(x,112,label,20,b=True);C.paste(im,(x,147));C.paste(im.crop((0,45,210,105)).resize((420,120),Image.Resampling.NEAREST),(x,300))
t(24,274,'以下：同一位置の2倍表示（最近傍・補間なし）',19,'#b2c8d2')
t(24,446,'解析図：V1/V2 共通の実BVHオーナー範囲（黄緑＝巾木）',18,'#b2c8d2')
rgb=np.full((105,440,3),[37,57,68],dtype=np.uint8);rgb[m]=[102,236,190];C.paste(Image.fromarray(rgb,'RGB'),(24,479))
t(488,462,'同一形状 16tri / 2,100px / 349列',23,'#70e1bb',True)
t(488,507,'既存什器・衣類の遮蔽なし / 271位置の動線条件維持',20)
t(488,545,'過去 A0・旧 A1 と新 A1：画像・線形 EXR 完全一致',20)
ng=len(r['gates']);npas=sum(bool(v)for v in r['gates'].values());passed=npas==ng;status='局所指標 PASS' if passed else '局所指標 HOLD';col='#70e1bb' if passed else '#f2ba86'
t(24,605,f'{status}（{npas}/{ng}）｜ 上端コントラスト  V1 {100*q["edge"]["fractionAbsContrastAtLeast4DN"]:.1f}% → V2 {100*r["edge"]["fractionAbsContrastAtLeast4DN"]:.1f}%（基準60%）',24,col,True)
cost=r['cost'];t(24,650,f'新B2 / 新A1  時間 {cost["freshB2ToA1RenderRatio"]:.3f}倍・RSS {cost["freshB2ToA1PeakRSSRatio"]:.3f}倍。 新規レンダーは2回のみ。',18,'#c3d9e1')
t(24,699,'元の品質HOLDは維持。全体CG・動画・施工品質は未承認。粒状ノイズや売場の簡素さは残る。',17,'#b2c8d2')
C.save(OUT);print(str(OUT),H(OUT))
