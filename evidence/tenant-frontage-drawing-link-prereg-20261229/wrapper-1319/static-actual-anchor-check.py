"""Read-only exact prior actual SVG anchor and conservative paper-rail check."""
import json,hashlib,re,xml.etree.ElementTree as E
from pathlib import Path
P=Path('/tmp/generic-opening-detail-1317-v3-source-actual/cases/atelier')
H=lambda b:hashlib.sha256(b).hexdigest()
p=(P/'ordinary-A0/ordinary-plan.svg').read_text();o=(P/'reference.svg').read_text();manifest=json.loads((P/'reference-manifest.json').read_bytes())
assert H(p.encode())=='0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42'and H(o.encode())=='e534c1d558cb64345ab37374ca3b892efd83f6d1e861af7695ae4941cc0881d2'
assert manifest['rowLayout']=={'revision':'header-separated-v2','rowTop':145,'pitch':140,'height':124,'bodyStep':18,'firstBodyBaseline':46}
anchorsP=['data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"','<tspan data-role="drawing-title">図名 平面図</tspan>','</svg>']
anchorsO=['</g><g data-role="scale-bar">','初期検討用・単独参照図（主図未生成／施工・申請用途不可）','</svg>']
assert all(p.count(a)==1 for a in anchorsP)and all(o.count(a)==1 for a in anchorsO)
rp=E.fromstring(p);ro=E.fromstring(o)
assert rp.get('data-drawing-number')=='FP-01'and rp.get('data-scale-denominator')=='100'and ro.get('data-scale-denominator')=='100'
assert 'KALLAX: 壁固定必須・未確認' in p and '初期検討用図面（施工・申請用途不可）' in p
width=lambda s:sum(.72 if 32<=ord(c)<=126 else 1 for c in s)*14
rail='別図 O01 建具｜E01 正面｜L01 区画'
lines=['正面対応 E01（数値参考・権利未確認）','W02 ↔ E01　位置 300–2700 / FL 200–2250','P01 ↔ E02　位置 3000–5400 / FL 0–2250','W01 ↔ E03　位置 5700–8100 / FL 200–2250','D01 内部／E04 看板（別種）']
assert width(rail)<=418 and all(width(x)<=418 for x in lines)
s=next(x for x in ro.iter()if x.get('id')=='opening-detail-schedule');rows=[x for x in s if 'data-opening-detail-row'in x.attrib]
assert len(rows)==4
lastRect=rows[-1].find('{http://www.w3.org/2000/svg}rect');end=float(lastRect.get('y'))+float(lastRect.get('height'));assert end==689
sourceFooter=[(e.attrib,e.text)for e in rp.iter()if e.tag.endswith('text')and e.get('y')=='965']
# Replace exactly with deliberately diagnosed placeholder rail text and restore by inverse.
editsP=[(anchorsP[0],'data-drafting-profile="reference-only" data-drawing-profile="tenant-linked-primary-reference-v1"'),(anchorsP[1],'<tspan data-role="drawing-title">図名 参考平面図</tspan>'),(anchorsP[2],'<text x="1310" y="965" font-size="14" text-anchor="end">'+rail+'</text></svg>')]
editsO=[(anchorsO[0],'<g data-role="tenant-frontage-correspondence-reference">'+''.join('<text x="882" y="'+str(707+i*16)+'" font-size="14">'+v+'</text>'for i,v in enumerate(lines))+'</g>'+anchorsO[0]),(anchorsO[1],'主図 FP-01 と併用（参考・施工／申請用途不可）'),(anchorsO[2],'<metadata data-role="static-only-placeholder">not actual packet</metadata></svg>')]
def inverse(s,edits):
 b=s
 for a,z in edits:assert b.count(a)==1 and z not in b;b=b.replace(a,z,1)
 E.fromstring(b)
 for a,z in reversed(edits):assert b.count(z)==1;b=b.replace(z,a,1)
 return b==s
assert inverse(p,editsP)and inverse(o,editsO)
print(json.dumps({'terminal':'STATIC_PRIOR_ACTUAL_SVG_ANCHOR_AND_INVERSE_PASS_ONLY','sourcePrimarySHA':H(p.encode()),'sourceOpeningSHA':H(o.encode()),'primaryAnchorsUnique':True,'openingAnchorsUnique':True,'placeholderStaticInverseExact':True,'oldKallaxWarningRetained':True,'primaryRail':{'text':rail,'estimatedWidthSVG':width(rail),'candidateLeftx':1310-width(rail),'sourceFooterTexts':sourceFooter},'openingRail':{'lastExistingCardBottom':end,'panelBottom':776,'proposedLines':[{'text':x,'baselineY':707+i*16,'estimatedWidthSVG':width(x)}for i,x in enumerate(lines)]},'actualGlyphFitPending':True,'actualPacketNotGenerated':True,'actualE01L01PermitEmpty':True},ensure_ascii=False,indent=2))
