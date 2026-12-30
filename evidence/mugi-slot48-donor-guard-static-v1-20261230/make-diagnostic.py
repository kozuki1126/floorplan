"""Static feasibility diagram: analytic sample projections, not Blender pixels."""
from pathlib import Path
import argparse,json,hashlib,math
from xml.sax.saxutils import escape as E
p=argparse.ArgumentParser();p.add_argument("--receipt",required=True);p.add_argument("--native",required=True);p.add_argument("--output",required=True);a=p.parse_args()
d=json.loads(Path(a.receipt).read_text());b=Path(a.native).read_bytes();assert hashlib.sha256(b).hexdigest()==d["pins"]["nativeRaw"];native=json.loads(b)
l=['<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="850" viewBox="0 0 1400 850" role="img" aria-label="麦ノ庭 製造側候補カメラの静的可能性診断">',
'<rect width="1400" height="850" fill="#111c25"/><style>text{font-family:"Noto Sans CJK JP","Yu Gothic UI",sans-serif;fill:#e9f0f2}.title{font-size:32px;font-weight:700}.sub{font-size:17px;fill:#b8c7ca}.h{font-size:22px;font-weight:700}.num{font-size:26px;font-weight:700;fill:#b0dfcc}.p{font-size:16px}.panel{fill:#1b2b35;stroke:#3a4e56;stroke-width:1.4}</style>']
def t(x,y,s,cls="p",attrs=""):l.append(f'<text x="{x}" y="{y}" class="{cls}" {attrs}>{E(str(s))}</text>')
t(32,48,"麦ノ庭 ｜ 製造側 guard カメラ静的診断","title");t(32,78,"原本・GLB宣言境界の保守的参照計算。実BVH／画素カバレッジ／照度は未検証。","sub")
l.append('<rect x="24" y="102" width="480" height="460" rx="12" class="panel"/><rect x="520" y="102" width="856" height="460" rx="12" class="panel"/>')
t(43,135,"原本平面：製造側 9.6m × 5.3m","h");t(540,135,"固定13mm候補カメラへの参照点投影","h")
ox,oy,k=49,165,44
l.append(f'<rect x="{ox}" y="{oy}" width="{9.6*k}" height="{5.3*k}" fill="#33454b" stroke="#b8c7ca" stroke-width="1.5"/>')
for v in native["fixtures"]:
 if v.get("placementMode") not in ("floor","surface") or v["y"]>5.3:continue
 x,y,w,h=[v[k] for k in ("x","y","width","depth")]
 l.append(f'<rect x="{ox+x*k}" y="{oy+y*k}" width="{w*k}" height="{h*k}" fill="#8a9495" stroke="#25353a" stroke-width="1"/>')
for row,col in zip(d["donorFloorReferenceSamples"],["#e6ac67","#74cfb3","#aaa8e7"]):
 x,y=row["centerBlenderXYM"];px=x+4.8;py=6.4-y
 l.append(f'<circle cx="{ox+px*k}" cy="{oy+py*k}" r="{1.5*k}" fill="{col}" fill-opacity=".10" stroke="{col}" stroke-width="2" stroke-dasharray="6 4"/>')
 l.append(f'<circle cx="{ox+px*k}" cy="{oy+py*k}" r="7" fill="{col}"/>');t(ox+px*k,oy+py*k-10,"供与"+str(row["donor"]),"p",'text-anchor="middle"')
ex,ey=d["camera"]["planEyeM"];cx,cy=ox+ex*k,oy+ey*k;tx,ty=ox+4.8*k,oy+.6*k
l.append(f'<circle cx="{cx}" cy="{cy}" r="{.35*k}" fill="#e8f3ef" fill-opacity=".23" stroke="#fff" stroke-width="1.5"/><circle cx="{cx}" cy="{cy}" r="5" fill="#fff"/><line x1="{cx}" y1="{cy}" x2="{tx}" y2="{ty}" stroke="#fff" stroke-width="2" stroke-dasharray="5 3"/>')
l.append(f'<line x1="{cx}" y1="{cy}" x2="{cx}" y2="{oy+3.65*k}" stroke="#ffe0a0" stroke-width="2"/>')
t(43,431,"概念体半径 350mm","p");t(43,459,"保守宣言AABBの最短 550mm","num");t(43,486,"半径差 200mm・near矩形重複 0","p");t(43,515,"最短は TRE-WT-150NB 作業台","sub");t(43,540,"実際の衝突・物理通行幅保証ではない","sub")
# screen plot 1280×720 scaled 0.625, width800 height450 exceeds top panel y145+450=595. use .54 to fit, center.
sx,sy,sc=590,155,.54
l.append(f'<rect x="{sx}" y="{sy}" width="{1280*sc}" height="{720*sc}" fill="#111a21" stroke="#67767e" stroke-width="1"/>')
for row,col in zip(d["donorFloorReferenceSamples"],["#e6ac67","#74cfb3","#aaa8e7"]):
 for q in row["samples"]:
  if q["screenPx"] is None:continue
  x,y=q["screenPx"];xx=sx+x*sc;yy=sy+y*sc
  if q["possibleBoxBlocker"]:l.append(f'<path d="M{xx-2} {yy-2}l4 4m-4 0l4 -4" stroke="{col}" opacity=".42" stroke-width="1"/>')
  else:l.append(f'<circle cx="{xx}" cy="{yy}" r="2.4" fill="{col}"/>')
t(540,552,"● 参照点まで宣言箱交差なし   × 途中に宣言箱あり（実遮蔽とは限らない）","sub")
l.append('<rect x="24" y="578" width="1352" height="245" rx="12" class="panel"/>')
t(44,612,"0.15m固定格子・床上20mm参照点（各316点）","h")
for i,row in enumerate(d["donorFloorReferenceSamples"]):
 x=44+i*445;t(x,650,f'供与灯 {row["donor"]}：視錐内 {row["frustumSampleCount"]} 点',"p");t(x,682,f'宣言箱非交差 {row["segmentBoxClearSampleCount"]} 点',"num")
t(44,724,"今の固定カメラ候補は静的には3領域を捉える可能性あり。追加／変更カメラを選ばず既存案を保持。","p")
t(44,755,"参照点は実表面・一次光線・ピクセル面積ではない。各donorの実hit ≥1,000 px、実体クリアランス ≥350mm は未確認。","p")
t(44,785,"GLB 1,211 nodes / 1,055 tri prims / 102,162 triangles、設計30資産の正本は不変。新規レンダリングなし。","sub")
l.append('</svg>');Path(a.output).write_text('\n'.join(l)+'\n')
