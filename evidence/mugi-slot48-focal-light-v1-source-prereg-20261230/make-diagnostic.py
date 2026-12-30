"""Source-derived diagnostic (not a new CG frame): archived owner run map + fixed pixel ROIs + proposed rig distribution."""
from pathlib import Path
import argparse,hashlib,json,xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as E
p=argparse.ArgumentParser();p.add_argument("--owner-svg",required=True);p.add_argument("--baseline",required=True);p.add_argument("--output",required=True);a=p.parse_args()
raw=Path(a.owner_svg).read_bytes();d=json.loads(Path(a.baseline).read_text())
assert hashlib.sha256(raw).hexdigest()==d["pins"]["ownerCategorySvg"]
r=ET.fromstring(raw);l=[]
l.append('<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900" role="img" aria-label="麦ノ庭 slot48 焦点照明の実測診断と変更候補">')
l.append('<rect width="1400" height="900" fill="#111c25"/><style>text{font-family:"Noto Sans CJK JP","Yu Gothic UI",sans-serif;fill:#eaf2f3}.title{font-size:32px;font-weight:700}.subtitle{font-size:18px;fill:#b4c6c8}.h{font-size:21px;font-weight:700}.body{font-size:17px}.small{font-size:14px;fill:#b8c7c9}.num{font-size:23px;font-weight:700;fill:#ffcf88}.panel{fill:#1a2b35;stroke:#344550;stroke-width:1}</style>')
def t(x,y,s,cls="body",attrs=""):
 l.append(f'<text x="{x}" y="{y}" class="{cls}" {attrs}>{E(str(s))}</text>')
t(34,49,"麦ノ庭 ｜ 焦点照明・実画面診断","title")
t(34,80,"保存済 slot48 1280×720／96 spp・一次光線所有者クラス ｜ 変更案は未レンダリング","subtitle")
l.append('<rect x="24" y="103" width="864" height="534" rx="12" class="panel"/><rect x="902" y="103" width="474" height="534" rx="12" class="panel"/>')
t(46,135,"保存済み所有者マスク＋固定評価範囲","h")
l.append('<g transform="translate(40 146) scale(.64)">')
for e in r.iter():
 if e.tag.endswith("path"):l.append(f'<path fill="{e.attrib["fill"]}" d="{e.attrib["d"]}"/>')
swatches={"bread-b-base":"#8b4c03","bread-c-base":"#006d5d","floor-near":"#394d65","wall":"#394d65","partition":"#354851","ceiling":"#354851","cash-front":"#474caf"}
for name,v in d["fixedROIs"].items():
 x,y,x2,y2=v["box"];col=swatches[name]
 l.append(f'<rect x="{x}" y="{y}" width="{x2-x}" height="{y2-y}" fill="none" stroke="{col}" stroke-width="3" stroke-dasharray="8 4"/>')
 if name.startswith("bread"):l.append(f'<circle cx="{x+17}" cy="{y+17}" r="15" fill="#111c25"/><text x="{x+17}" y="{y+23}" font-size="18" font-weight="700" text-anchor="middle">{"B" if name.startswith("bread-b") else "C"}</text>')
l.append('</g>')
t(46,625,"架構・天井・間仕切り 87.98% ｜ 棚B/C 5.99% ｜ 30/30 資産リンク済み","small")
t(922,136,"CGライト配分案（原本座標）","h")
# Plan 9.6x12.8 scaled 33 px/m, fits panel right.
ox,oy,k=970,153,32
l.append(f'<rect x="{ox}" y="{oy}" width="{9.6*k}" height="{12.8*k}" fill="#33454b" stroke="#c5d1d2" stroke-width="2"/>')
l.append(f'<line x1="{ox}" y1="{oy+5.3*k}" x2="{ox+9.6*k}" y2="{oy+5.3*k}" stroke="#aab8c1" stroke-width="3"/>')
t(ox+6,oy+5.3*k-9,"製造側","small");t(ox+6,oy+5.3*k+20,"売場側","small")
lights=d["lightRig"]["sourceLights"]
for name,x in lights.items():
 X,Y=x["planMm"];cx=ox+k*X/1000;cy=oy+k*Y/1000
 before,after=x["beforeEnergy"],x["afterEnergy"]
 color="#ffa64d" if after>before else "#7ba8df" if after<before else "#88a2a3"
 l.append(f'<circle cx="{cx}" cy="{cy}" r="11" fill="{color}" stroke="#111c25" stroke-width="1.5"/>')
 if before!=after:t(cx,cy+30,f'{int(before)}→{int(after)}',"small",'text-anchor="middle"')
for name,v in d["lightRig"]["shelves"].items():
 X,Y=v["planCenterMm"];cx=ox+k*X/1000;cy=oy+k*Y/1000
 l.append(f'<rect x="{cx-19.2}" y="{cy-9.6}" width="38.4" height="19.2" fill="#dbb56d" stroke="#16222b"/>')
 t(cx,cy+4,"B" if name.endswith("b") else "C","small",'text-anchor="middle"')
# Slot48 camera location plan world conversion and direction arrow
cx=ox+1.2*k;cy=oy+12.1*k;tx=ox+5.2*k;ty=oy+9.1*k
l.append(f'<path d="M{cx} {cy} L{tx} {ty}" stroke="#fff" stroke-width="2" stroke-dasharray="5 4" fill="none"/><circle cx="{cx}" cy="{cy}" r="6" fill="#fff"/>')
t(922,584,"12灯：432 → 432（CG energy 値）","num")
t(922,611,"橙＋36、青−12×3、他11灯変更なし","small")
l.append('<rect x="24" y="652" width="1352" height="224" rx="12" class="panel"/>')
t(46,687,"実測：棚の暗さを局所照明で検証する","h")
t(46,717,"棚B 正面中央値","body");t(46,747,"74.19 DN","num");t(285,717,"棚C 正面中央値","body");t(285,747,"78.97 DN","num")
t(523,717,"前景床中央値","body");t(523,747,"148.34 DN","num");t(760,717,"レジ正面中央値","body");t(760,747,"160.99 DN","num")
t(1000,717,"予定 B条件","body");t(1000,747,"棚ごと ≥ +6 DN","num")
t(46,785,"棚・床・壁・天井・レジの固定ROI保持。遠方供与3灯は別固定カメラの一次光線領域で各≥90%中央値を要求。","body")
t(46,814,"旧フレームは元画像のみ。製造側は視界外、商品小物は別候補。原設計・電力・価格・実寸は変更なし。","body")
t(46,845,"図の色は実保存所有者マスクのクラス色であり、完成CGの材質色ではない。照明配分は実光束／ルクス保証ではない。","small")
l.append('</svg>');Path(a.output).write_text('\n'.join(l)+'\n')
