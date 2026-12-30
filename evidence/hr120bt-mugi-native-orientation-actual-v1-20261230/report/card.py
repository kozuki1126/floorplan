from pathlib import Path
import base64,hashlib,json,xml.etree.ElementTree as E
P=Path(__file__).parent;D=Path('/tmp/hr120bt-mugi-native-worker-actual-v1/output');H=lambda b:hashlib.sha256(b).hexdigest();a=(D/'mugi-A0-jis.svg').read_bytes();b=(D/'mugi-B-jis.svg').read_bytes();r=json.loads((D/'mugi-receipt.json').read_bytes());assert H(a)=='3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1';assert H(b)=='e348c110305be9f887b6e4244f51065b7d543ea41065f69363431e4d860a0dac';assert r['jisSvg']['marks'][0]['centerSvg']==r['jisSvg']['marks'][1]['centerSvg']==[354,213.7166666666666];assert r['staticProjection']['arms'][1]['outside']==r['staticProjection']['arms'][1]['wall']==[0,0]
assert all(E.fromstring(v).attrib['viewBox']=='0 0 1400 990'for v in[a,b]);out=['<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1400" height="800" viewBox="0 0 1400 800"><rect width="1400" height="800" fill="#f2f5f2"/>']
def t(x,y,s,n=22,c='#283e35',w=400):out.append(f'<text x="{x}" y="{y}" font-size="{n}" font-family="Noto Sans CJK JP, sans-serif" fill="{c}" font-weight="{w}">{s}</text>')
t(42,58,'麦ノ庭｜4扉冷蔵庫の向きを実Nativeで修正検証',38,w=700);t(42,101,'HR-120BT｜実A3 SVG 元配置と候補を同一縮尺・同一範囲で比較。',23,'#536a60')
for i,z in enumerate([a,b]):
 x=42+i*677;out.append(f'<rect x="{x}" y="130" width="638" height="442" rx="12" fill="#fff" stroke="#d5e0d5" stroke-width="2"/>');t(x+20,174,'A0 現行0°｜北向き' if i==0 else 'B 候補180°｜南向き',28,'#a54132'if i==0 else'#136a5a',700)
 data='data:image/svg+xml;base64,'+base64.b64encode(z).decode();out.append(f'<svg x="{x+17}" y="190" width="604" height="335" viewBox="300 180 112 62" preserveAspectRatio="xMidYMid meet"><image x="0" y="0" width="1400" height="990" xlink:href="{data}"/></svg>')
 t(x+20,545,'実GLB扉正面 −283.50 mm'if i==0 else'実GLB扉正面 ＋283.50 mm',25,'#a54132'if i==0 else'#136a5a',700)
t(42,623,'元の原寸1200×683×1910mm・同一中心・1,824三角形／A0=A1の6出力完全一致。',26,w=700)
t(42,670,'開扉参考包絡・著者設定前面900mm：床外・壁・他16床什器との静的比較はBで0。',23,'#2e6255',700)
t(42,720,'上部・背面の実排気条件、操作、通行、施工は未確認。旧W5動画の原本・キューは変更していません。',22,'#536960')
t(42,764,'A0 SVG 3c536890… ｜ B SVG e348c110… ｜ 実出力ベクターの比較であり新規CGではありません。',18,'#536960')
out.append('</svg>');z='\n'.join(out).encode();images=E.fromstring(z).findall('.//{http://www.w3.org/2000/svg}image');assert len(images)==2 and all(base64.b64decode(q.attrib['{http://www.w3.org/1999/xlink}href'].split(',')[1])==x for q,x in zip(images,[a,b]));p=P/'actual-hr120bt-svg-comparison.svg';p.open('xb').write(z);print(H(z),len(z));f=(D/'mugi-B-native.json').read_bytes();assert H(f)=='5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846';(P/'mugi-hr120bt-orientation-v1.floorplan.json').open('xb').write(f)
