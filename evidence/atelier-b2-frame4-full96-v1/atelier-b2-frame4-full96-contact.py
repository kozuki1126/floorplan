"""B2 same-camera full640 measured comparison; no image generation or enhancement."""
from pathlib import Path
import argparse,hashlib,json
from PIL import Image,ImageDraw,ImageFont
P=Path;D=P('/tmp/atelier-b2-frame4-full96-v1-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'receipt.json').read_bytes());a=json.loads((D/'independent.json').read_bytes())
assert r['terminal']=='CAPTURED_B2_FRAME4_FULL96_ABA_PENDING_INDEPENDENT'and r['sampleSequence']==[32,96,32]and r['resolution']==[640,360]
fs={x['arm']:x for x in r['frames']};assert set(fs)=={'A0','B96','A1'}
im={}
for k,x in fs.items():
 p=D/x['file'];assert H(p)==x['sha256'];im[k]=Image.open(p).convert('RGB');assert im[k].size==(640,360)
g=a['gates'];ok=all(g.values());C=Image.new('RGB',(1340,620),'#182229');d=ImageDraw.Draw(C)
def tx(x,y,t,n=18,c='#e7eef2',b=False):d.text((x,y),t,font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else 'Regular')+'.ttc',n,index=0),fill=c)
tx(20,15,'ATELIER B2｜同一カメラでサンプル数を3倍',27,b=True)
tx(20,50,('局所画質PASS（全体未承認）'if ok else'局所画質HOLD（全体未承認）')+f'  {sum(g.values())}/{len(g)}',19,'#8ce5b7'if ok else'#ffbf82',True)
tx(20,80,'640×360実画像を原寸掲載 / 同じ照明・形状・テクスチャー / デノイズ・補間なし',15,'#b9c7d1')
for x,k,label in [(20,'A0','A0｜32 spp（現状）'),(680,'B96','B｜96 spp（新比較）')]:
 tx(x,112,label,18,b=True);C.paste(im[k],(x,143));f=fs[k];tx(x,514,f"描画 {f['seconds']:.1f}s  /  RSS {f['rssPeakKiB']/1024:.0f} MiB",17)
 if k=='A0':tx(x,545,'A1 32 sppで復元確認（独立記録）',15,'#b8c6cf')
 else:
  p=a.get('roi',{});txt=' / '.join(n+f" {(1-p[k]['ratio'])*100:.1f}%減" for k,n in [('floor','床'),('wall','壁'),('cloth','衣服')]if k in p)
  tx(x,545,txt or '局所ノイズ指標は保留',15,'#b8c6cf')
tx(20,582,'※ 固定1フレームの検証。全体CG・ウォークスルー動画の品質承認や速度改善の主張ではありません。',15,'#d0d9de')
if __name__=='__main__':
 q=argparse.ArgumentParser();q.add_argument('--out',type=P,required=True);v=q.parse_args()
 with v.out.open('xb')as f:C.save(f,format='PNG')
 print(v.out,H(v.out))
