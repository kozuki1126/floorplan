"""Measured LOCAL MART 0->2 min-light-bounce contact sheet after actual independent receipt."""
from pathlib import Path
import argparse,hashlib,json,io,base64
from PIL import Image,ImageDraw,ImageFont
P=Path;D=P('/tmp/localmart-min-bounce2-crop-v1-actual');Q=P('/tmp/localmart-fos-next-outer-v1/actual-triad')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'min-bounce-receipt.json').read_bytes());a=json.loads((D/'independent.json').read_bytes())
assert r['terminal']=='CAPTURED_LOCAL_MART_MIN_BOUNCE2_CROP_V1_PENDING_INDEPENDENT'and [x['arm']for x in r['frames']]==['H32','A0','B-min2','A1']and r['cropXYXY']==[400,90,600,225]
assert a['terminal']in ('LOCAL_MART_MIN_BOUNCE2_CROP_LOCAL_NOISE_PASS_ONLY','HOLD_LOCAL_MART_MIN_BOUNCE2_CROP_GATE')
frames={x['arm']:x for x in r['frames']};imgs={}
for k,x in frames.items():
 p=D/x['file'];assert H(p)==x['sha256'] and x['sameRenderResult'] and x['exactStateRestored'] and 'actualCountPass'in x
 i=Image.open(p).convert('RGB');assert i.size==(200,135);imgs[k]=i
assert H(Q/'B.png')=='42278f0fef030e3385a0a3dd5bc7245d53a7dd34d0695cf5458b86901a517241'
N=Image.Resampling.NEAREST
C=Image.new('RGB',(1320,730),'#171f26');d=ImageDraw.Draw(C)
def font(n,b=False):return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold'if b else 'Regular')+'.ttc',n,index=0)
def tx(x,y,s,n=17,c='#e1e9ed',b=False):d.text((x,y),s,font=font(n,b),fill=c)
g=a['gates'];ok=all(g.values());passn=sum(g.values());status='局所ノイズ検証PASS（全体未承認）'if ok else'局所ノイズ検証HOLD（採用なし）'
tx(26,16,'LOCAL MART｜最小光経路バウンス 0 → 2',30,b=True);tx(26,57,f'{status}   {passn}/{len(g)}',21,'#8ee8b8'if ok else'#ffbf83',True)
tx(26,91,'同じカメラの実描画領域200×135・同じseed/照明/材質・デノイズなし・2倍最近傍表示',16)
cols=[(26,'H32','H32｜32 spp / 最小0'),(460,'A0','A0｜96 spp / 最小0'),(894,'B-min2','B｜96 spp / 最小2')]
for x,k,label in cols:
 tx(x,126,label,18,b=True);C.paste(imgs[k].resize((400,270),N),(x,157));o=frames[k]
 tx(x,438,f"実描画 {o['renderSeconds']:.1f}s  /  HWM {o['processHighWaterKiB']/1024:.0f} MiB",17)
 tx(x,468,'固定サンプル数の実pass確認済み',15,'#adbbc4')
tx(26,506,'局所高周波ノイズ指標（小さい方が良い）',19,b=True)
for i,(k,label)in enumerate([('shelfBack','棚背面'),('tanFront','茶色箱'),('blueFront','青箱')]):
 t=a.get('roi',{}).get(k);x=26+i*434
 if t:tx(x,544,f"{label}  {t['A0HpStdDN']:.1f} → {t['BHpStdDN']:.1f} DN",18,'#adbbc4');tx(x,575,f"対96 spp {(1-t['ratioVsA0'])*100:+.1f}%低減",18,'#8ee8b8'if t['ratioVsA0']<=.85 else'#ffbf83',True)
 else:tx(x,544,label+'：独立計測保留',18,'#ffbf83')
tx(26,641,'※ 局所の静止画のみ。原画像とEXRを保全し、全店舗・動画・AAA品質の判定ではありません。',16,'#c7d2da')
tx(26,675,'A1は96 spp / 最小0への復元検証用。画像にはH32/A0/Bの実出力を表示。',15,'#adbbc4')
buf=io.BytesIO();C.save(buf,format='PNG')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--out',type=P,required=True);v=p.parse_args()
 with v.out.open('xb')as f:f.write(buf.getvalue())
 print(v.out,H(v.out))
