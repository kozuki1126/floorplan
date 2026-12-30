import base64,hashlib,json,xml.etree.ElementTree as E
from pathlib import Path
P=Path(__file__).parent;D=Path('/tmp/rt120-east34-native-worker-actual-v1/output')
H=lambda b:hashlib.sha256(b).hexdigest();a=(D/'east34-A0-jis.svg').read_bytes();b=(D/'east34-B-jis.svg').read_bytes();r=json.loads((D/'east34-receipt.json').read_bytes())
assert H(a)=='5ad71a549716a3399a713830ee7dc744c50127a450cc63ce5923c82e1619b8da' and H(b)=='fdee1d7aa7204eff1f9db3c8d66aeb40fda3a3320967c2d2b6f99bed7e6cc4c8'
assert E.fromstring(a).attrib['viewBox']==E.fromstring(b).attrib['viewBox']=='0 0 1400 990'
assert r['jisSvg']['marks'][0]['notchDeltaSvg']<0 and r['jisSvg']['marks'][1]['notchDeltaSvg']>0
x=472.33333333333337;y=231.1;assert r['jisSvg']['marks'][0]['centerSvg']==r['jisSvg']['marks'][1]['centerSvg']==[x,y]
# Two source SVGs included as exact nested resources, same crop and scale. No screenshot or new renderer.
W,Hh=1400,800;out=[f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{Hh}" viewBox="0 0 {W} {Hh}">','<rect width="1400" height="800" fill="#f3f5f3"/>']
def t(x,y,s,n=23,c='#243c35',w=400):out.append(f'<text x="{x}" y="{y}" fill="{c}" font-family="Noto Sans CJK JP, sans-serif" font-size="{n}" font-weight="{w}">{s}</text>')
t(45,60,'朝灯珈琲｜既存冷蔵台の向きを実Nativeで検証',40,w=700);t(45,101,'同一原寸・同一位置のA3実SVG（両方同じ領域）／描画元のSVGは無改変。',23,'#53685e')
for i,z in enumerate([a,b]):
 X=45+675*i;out.append(f'<rect x="{X}" y="130" width="635" height="496" rx="13" fill="#fff" stroke="#d2ded6" stroke-width="2"/>')
 t(X+20,175,'A0 現行 0°：北向き' if i==0 else 'B 候補 180°：南向き',30,'#a44638' if i==0 else '#1c7161',700)
 data='data:image/svg+xml;base64,'+base64.b64encode(z).decode();out.append(f'<svg x="{X+18}" y="190" width="599" height="376" viewBox="416 197 112 70" preserveAspectRatio="xMidYMid meet"><image x="0" y="0" width="1400" height="990" xlink:href="{data}"/></svg>')
 t(X+20,606,'実GLB扉正面 ΔZ −260.50 mm' if i==0 else '実GLB扉正面 ΔZ ＋260.50 mm',25,'#a44638' if i==0 else '#1c7161',700)
t(45,670,'原寸1200×626×800mm・同一中心・1940三角形の実GLB／Undo後 A0=A1、CSV・DXFの非対象一致。',25,w=700)
t(45,719,'正式規格適合・実ブラウザ・開扉軌跡・営業動線・放熱・施工は未確認。本番・元店舗は変更なし。',23,'#53685e')
t(45,764,'A0 SVG 5ad71a54… ｜ B SVG fdee1d7a… ｜ 画像は実出力ベクターの比較でありCGではありません。',18,'#53685e')
out.append('</svg>');z='\n'.join(out).encode();tree=E.fromstring(z);images=tree.findall('.//{http://www.w3.org/2000/svg}image');assert len(images)==2 and all(base64.b64decode(q.attrib['{http://www.w3.org/1999/xlink}href'].split(',')[1])==raw for q,raw in zip(images,[a,b]));f=P/'actual-svg-orientation-comparison.svg';f.open('xb').write(z);print(H(z),len(z))
