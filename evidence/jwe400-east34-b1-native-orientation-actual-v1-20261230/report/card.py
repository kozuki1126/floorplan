from pathlib import Path
import base64,hashlib,json,xml.etree.ElementTree as E
P=Path(__file__).parent;D=Path('/tmp/jwe400-east34-b1-native-worker-actual-v1/output');R=Path('/tmp/rt120-east34-native-worker-actual-v1/output')
H=lambda b:hashlib.sha256(b).hexdigest(); a=(R/'east34-A0-jis.svg').read_bytes();b=(D/'east34-B-jis.svg').read_bytes();r=json.loads((D/'east34-receipt.json').read_bytes());assert H(a)=='5ad71a549716a3399a713830ee7dc744c50127a450cc63ce5923c82e1619b8da' and H(b)=='a995c6b0183e45fa2e8e6aa2273947ae6d73e3e553250865af6f0e3680813727';assert r['aggregate']['twoRotationOnlyVsHistoricalOriginal'] and r['aggregateStatic']['arms'][2]['floorOutside']==[0,0,0,0]
assert all(E.fromstring(v).attrib['viewBox']=='0 0 1400 990' for v in [a,b]);W=1400;HH=820
out=[f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{HH}" viewBox="0 0 {W} {HH}"><rect width="1400" height="820" fill="#f2f5f2"/>']
def t(x,y,s,n=22,c='#263d35',w=400):out.append(f'<text x="{x}" y="{y}" font-family="Noto Sans CJK JP, sans-serif" font-size="{n}" fill="{c}" font-weight="{w}">{s}</text>')
t(42,58,'朝灯珈琲｜2機器の向きを修正した実Native候補',39,w=700);t(42,100,'元図面とB2候補の実A3 SVGを同一範囲で表示。設備の原寸・位置・他什器は維持。',23,'#536960')
for i,z in enumerate([a,b]):
 x=42+i*677;out.append(f'<rect x="{x}" y="130" width="638" height="442" rx="12" fill="#fff" stroke="#d5e0d5" stroke-width="2"/>');t(x+20,172,'元配置 0°・0°：北向き' if i==0 else 'B2候補 180°・180°：南向き',28,'#a63d32' if i==0 else '#187566',700)
 data='data:image/svg+xml;base64,'+base64.b64encode(z).decode();out.append(f'<svg x="{x+17}" y="190" width="604" height="335" viewBox="350 194 170 94" preserveAspectRatio="xMidYMid meet"><image x="0" y="0" width="1400" height="990" xlink:href="{data}"/></svg>')
 t(x+20,545,'左：洗浄機JWE400／右：冷蔵台RT120',22,'#405853',700)
t(42,622,'実GLB：JWE 1816tris 正面±283.50mm ｜ RT120 1940tris 正面±260.50mm',27,w=700)
t(42,668,'開扉資料参考と設計余裕の4つの矩形：床・厨房外0、他27床什器・壁3・機器間の静的交差0。',23,'#315e50',700)
t(42,722,'元のNativeから回転角2項目のみ変更。履歴・再保存・図面・単体GLB実証。実ブラウザ／施工／営業動線は未確認。',21,'#526960')
t(42,776,'元SVG 5ad71a54… ｜ B2 SVG a995c6b0… ｜ 原本無変更・正式規格適合や全店CGを保証する図ではない。',18,'#526960')
out.append('</svg>');z='\n'.join(out).encode();images=E.fromstring(z).findall('.//{http://www.w3.org/2000/svg}image');assert len(images)==2 and all(base64.b64decode(q.attrib['{http://www.w3.org/1999/xlink}href'].split(',')[1])==r for q,r in zip(images,[a,b]));f=P/'actual-two-device-svg-comparison.svg';f.open('xb').write(z);print(H(z),len(z));native=(D/'east34-B-native.json').read_bytes();assert H(native)=='ccd236bb998c9998500e4eb042a3c08a1dd71d03bc3c26bd1968ba57137b402d';(P/'east34-rt120-jwe400-orientation-v2.floorplan.json').open('xb').write(native)
