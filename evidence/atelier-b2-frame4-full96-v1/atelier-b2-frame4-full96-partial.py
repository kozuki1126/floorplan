"""Actual A0/B96 partial comparison; no final verdict until A1 and independent."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import argparse,json,hashlib
P=Path;D=P('/tmp/atelier-b2-frame4-full96-v1-actual')
r=json.loads((D/'receipt.json').read_bytes());fs={x['arm']:x for x in r['frames']};assert 'A0'in fs and 'B96'in fs
assert r['sampleSequence']==[32,96,32]and r['resolution']==[640,360]and fs['A0']['samples']==32 and fs['B96']['samples']==96
C=Image.new('RGB',(1340,570),'#182229');d=ImageDraw.Draw(C)
def tx(x,y,t,n=18,c='#e7eef2',b=False):d.text((x,y),t,font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else 'Regular')+'.ttc',n,index=0),fill=c)
tx(20,15,'ATELIER B2｜同一カメラ・固定サンプル比較',27,b=True)
tx(20,54,'実画像の比較速報：A1復元・独立監査の最終判定前',18,'#ffbf82',True)
tx(20,85,'640×360実画像原寸 / 照明・材質・カメラ不変 / デノイズ・補間なし',15,'#bac8d0')
for x,k,label in [(20,'A0','A0｜32 spp'),(680,'B96','B｜96 spp')]:
 f=fs[k];p=D/f['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==f['sha256']and f['sourceImagesExact']and f['sourceFingerprintUnchanged']
 i=Image.open(p).convert('RGB');assert i.size==(640,360);tx(x,116,label,19,b=True);C.paste(i,(x,146));tx(x,518,f"実描画 {f['seconds']:.1f}s / RSS {f['rssPeakKiB']/1024:.0f} MiB",17)
tx(20,545,'最終品質・性能判定未実施。固定1フレームのみで、動画全体やAAA品質への適合を示すものではありません。',14,'#c1ced7')
if __name__=='__main__':
 q=argparse.ArgumentParser();q.add_argument('--out',type=P,required=True);v=q.parse_args()
 with v.out.open('xb')as f:C.save(f,format='PNG')
 print(v.out,hashlib.sha256(v.out.read_bytes()).hexdigest())
