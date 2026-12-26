"""Bounded true TTF OFL derivative, same source/conversion as FloorplanDraftJP.
One distinct glyph ID per supported Unicode code point avoids ToUnicode aliases.
Not a general Japanese font. Unsupported user text must HOLD the PDF, not substitute.
"""
from pathlib import Path
import base64,io,json,hashlib
from fontTools.ttLib import TTCollection,TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
repo=Path(__file__).resolve().parents[1]
# Independent E1 subset; prior tenant pack never rewritten. Exact original source faces.
import re
coverage_ts=(repo/'src/lib/equipmentTitleFontCoverage.ts').read_text()
points=json.loads(re.search(r'EQUIPMENT_TITLE_CODEPOINTS=(\[.*?\]) as const;',coverage_ts).group(1))
assert len(points)==600 and len(set(points))==600
sources={'regular':Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'),'bold':Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')}
expected={'regular':'b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a','bold':'faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb'}
for k,v in sources.items():assert hashlib.sha256(v.read_bytes()).hexdigest()==expected[k],k
fonts={k:TTCollection(v,lazy=True).fonts[0] for k,v in sources.items()}
coverage=set.intersection(*(set(f.getBestCmap()) for f in fonts.values()))
assert set(points)<=coverage, sorted(set(points)-coverage)
raws={};proof={}
license_path=repo/'src/lib/FloorplanDraftJP-OFL.txt'
assert hashlib.sha256(license_path.read_bytes()).hexdigest()=='21ab11429ef1a3d58653fced1cf687ad2837935cb4fd644e77126c27e33142fa'
license_text=license_path.read_text(encoding='utf8')
assert 'SIL OPEN FONT LICENSE Version 1.1' in license_text
for style,font in fonts.items():
 base=font.getBestCmap();glyf={};metrics={};cmap={cp:f'u{cp:06X}' for cp in points}
 order=['.notdef']+[cmap[cp] for cp in points];glyphset=font.getGlyphSet()
 for name,src in [('.notdef','.notdef')]+[(cmap[cp],base[cp]) for cp in points]:
  pen=TTGlyphPen(None);glyphset[src].draw(Cu2QuPen(pen,max_err=1,reverse_direction=True));glyf[name]=pen.glyph()
  metrics[name]=font['hmtx'].metrics[src]
 fb=FontBuilder(font['head'].unitsPerEm,isTTF=True)
 fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap);fb.setupGlyf(glyf);fb.setupHorizontalMetrics(metrics)
 fb.setupHorizontalHeader(ascent=font['hhea'].ascent,descent=font['hhea'].descent)
 family='FloorplanEquipmentTitleJP';label=style.title()
 fb.setupNameTable({'familyName':family,'styleName':label,'uniqueFontIdentifier':family+' '+label+' 1.0','fullName':family+' '+label,'psName':family+'-'+label,'version':'Version 1.0','copyright':font['name'].getDebugName(0),'licenseDescription':license_text,'licenseInfoURL':'https://openfontlicense.org/'})
 fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=1160,usWinDescent=288,fsSelection=32 if style=='bold' else 64,usWeightClass=700 if style=='bold' else 400)
 fb.setupPost();fb.font['head'].created=font['head'].created;fb.font['head'].modified=font['head'].modified;fb.font['head'].macStyle=1 if style=='bold' else 0;fb.font.recalcTimestamp=False
 b=io.BytesIO();fb.save(b);raw=b.getvalue();read=TTFont(io.BytesIO(raw));cm=read.getBestCmap()
 assert set(cm)==set(points) and len(set(cm.values()))==len(points)
 raws[style]=base64.b64encode(raw).decode()
 proof[style]={'sourceFontSha256':hashlib.sha256(sources[style].read_bytes()).hexdigest(),'glyphs':len(points),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'unicodeToGlyphOneToOne':True}
pack={'schemaVersion':1,'profile':'floorplan-equipment-title-jp-bounded-600-v1','license':'SIL OFL-1.1','licenseText':license_text,'regularBase64':raws['regular'],'boldBase64':raws['bold']}
raw=(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n').encode()
pack_path=repo/'public/equipment-title-pdf-fonts/v1.floorplan-equipment-title-fontpack.json'
pack_path.parent.mkdir(parents=True,exist_ok=True)
assert len(raw)<=400000, 'explicit optional pack budget'
pack_path.write_bytes(raw)
sha=hashlib.sha256(raw).hexdigest()
integrity='// Exact separately verified optional E1 companion.\n'
integrity+='export const EQUIPMENT_TITLE_FONT_PACK_SHA256="'+sha+'";\n'
integrity+='export const EQUIPMENT_TITLE_FONT_PACK_BYTES='+str(len(raw))+';\n'
(repo/'src/lib/equipmentTitleFontIntegrity.ts').write_text(integrity,encoding='utf8')
(repo/'evidence').mkdir(exist_ok=True)
(repo/'evidence/equipment-title-font-proof.json').write_text(json.dumps({**proof,'packSha256':sha,'packBytes':len(raw),'noTenantPackChange':True},indent=2))
print(json.dumps(proof,indent=2))
