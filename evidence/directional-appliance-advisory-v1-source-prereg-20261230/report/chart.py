import json,hashlib,math,html
from pathlib import Path
P=Path(__file__).parent
H=lambda b:hashlib.sha256(b).hexdigest()
n=(P/'native.json').read_bytes(); a=(P/'receipt.json').read_bytes()
assert H(n)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
assert H(a)=='d2dd1310b1cece92d72f59e0081f61f0e44a29c2317abccad03d7fdac013b74f'
native=json.loads(n);r=json.loads(a);assert len(native['fixtures'])==34 and r['actualNativePlacement'] is False and r['sourceFrontMinimumMm']==500
assert r['checks'][0]['rectMm']==[6900,250,900,459] and r['checks'][1]['rectMm']==[6900,709,900,500]
assert all(x['outsideFootprintMm2']==x['outsideKitchenMm2']==0 and x['intersection']==[] for x in r['checks'])
W,Hh=1400,880
out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hh}" viewBox="0 0 {W} {Hh}">','<rect width="1400" height="880" fill="#f2f5f3"/><defs><clipPath id="crop"><rect x="60" y="174" width="1280" height="466" rx="8"/></clipPath></defs>']
def txt(x,y,s,sz=24,color='#213630',weight='400'):
 out.append(f'<text x="{x}" y="{y}" font-family="Noto Sans CJK JP, sans-serif" font-size="{sz}" fill="{color}" font-weight="{weight}">{html.escape(s)}</text>')
def rect(x,y,w,h,fill,stroke='#8da39c',sw=2,dash=''):
 out.append(f'<rect x="{x:.3f}" y="{y:.3f}" width="{w:.3f}" height="{h:.3f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>')
def line(x1,y1,x2,y2,color='#435d55',sw=2):
 out.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{sw}"/>')
txt(50,55,'朝灯珈琲｜RTS-90STD 既存登録資産の正面条件',42,weight='700')
txt(50,97,'実Nativeの厨房・製品取説33頁に基づく静的設計候補。追加配置・施工・放熱・動線は未承認。',23,'#536b62')
scale=.240; ox,oy=60,174; x0,y0=4000,0
def box(v):x,y,w,d=v;return (ox+(x-x0)*scale,oy+(y-y0)*scale,w*scale,d*scale)
def aabb(f):
 x,y,w,d=[f[k]*1000 for k in ('x','y','width','depth')]
 a=math.radians(f.get('rotation',0)%360);ww=abs(math.cos(a))*w+abs(math.sin(a))*d;dd=abs(math.sin(a))*w+abs(math.cos(a))*d
 return [x+w/2-ww/2,y+d/2-dd/2,ww,dd]
out.append('<g clip-path="url(#crop)">')
rect(*box([0,0,9000,3250]),'#e4ece5','#a7b9ab',2)
floor=[f for f in native['fixtures'] if f.get('placementMode','floor')=='floor']
assert len(floor)==29
for f in floor:rect(*box(aabb(f)),'#b9c8c7','#728b89',2)
for w in native['walls']:
 x,y=[w['start'][k]*1000 for k in ('x','y')];u,v=[w['end'][k]*1000 for k in ('x','y')]
 t=w['thickness']*1000;assert x==u or y==v
 rect(*box([min(x,u)-(t/2 if x==u else 0),min(y,v)-(t/2 if y==v else 0),abs(u-x)+(t if x==u else 0),abs(v-y)+(t if y==v else 0)]),'#7c8e8a','#657973',1)
for i,v in enumerate(r['checks']):
 x,y,w,h=box(v['rectMm']);rect(x,y,w,h,'#246c65' if i==0 else '#bde2d2','#1f5a52',3,'8 5' if i else '')
 txt(x+12,y+30,'RTS-90STD' if i==0 else '正面500 mm',19,'#fff' if i==0 else '#184d45','700')
 if i==1:
  txt(x+12,y+62,'吸排気参考帯',18,'#184d45')
out.append('</g>')
txt(62,147,'厨房北側（抜粋）　比例図：1m = 240px',21,'#536b62','700')
line(60,174,1340,174,'#829291',2)
txt(62,670,'閉時の占有外形　900 × 459 mm',27,'#234f48','700')
txt(740,670,'取説上の正面条件　500 mm以上',27,'#234f48','700')
txt(62,713,'メーカー公称奥行450 mmと占有奥行459 mmは区別。',20,'#536b62')
txt(740,713,'比較帯の床・厨房外面積0／既存29什器・3壁との交差0。',20,'#536b62')
txt(62,769,'未確認：実機吸排気・電気・清掃・作業動線・乳製品保冷要求・施工。配置データは変更なし。',24,'#a34b36','700')
txt(62,823,'実監査 receipt: d2dd1310… ｜ 元Native: a856a802… ｜ 図は候補の静的矩形でありレンダーではない。',18,'#536b62')
out.append('</svg>');b='\n'.join(out).encode();p=P/'rts90-frontband-report.svg';p.open('xb').write(b);print(H(b),len(b))
