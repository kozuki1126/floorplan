"""ATELIER improved private-reference source-only recipe until scheduled; creates separate bounded OFL TTF pack
outside source tree. Same CFF→quadratic one-codepoint/one-glyph lineage as existing
repository tenant native PDF font. No downloads, no full font redistribution.
"""
from pathlib import Path as P
from fontTools.ttLib import TTCollection,TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
import hashlib,base64,json,io,argparse
p=argparse.ArgumentParser();p.add_argument('repo',type=P);p.add_argument('output',type=P);p.add_argument('--vocabulary',type=P,default=P('/tmp/a3-atelier-explicit-font-union-v1-payload/vocabulary.json'));a=p.parse_args()
assert not a.output.exists()
H=lambda b:hashlib.sha256(b).hexdigest()
v=json.loads(a.vocabulary.read_bytes());assert v['terminal']=='ATELIER_PRIVATE_REFERENCE_OFL_UNION_FONT_SOURCE_PREREG_ONLY' and not v['fontPackBuilt']
points=v['unionCodepoints'];assert len(points)==348 and sorted(set(points))==points
for x in (v['ordinaryFontPack'],v['improvedPrivateSvg']):assert H(P(x['path']).read_bytes())==x['sha256']
old_pack=json.loads(P(v['ordinaryFontPack']['path']).read_bytes());assert old_pack['codepoints']==v['ordinaryFontPack']['codepoints'] and len(set(points)-set(old_pack['codepoints']))==16
license_text=(a.repo/'src/lib/FloorplanDraftJP-OFL.txt').read_text(encoding='utf8');assert 'SIL OPEN FONT LICENSE Version 1.1' in license_text
srcs={'regular':('NotoSansCJK-Regular.ttc','b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a'),'bold':('NotoSansCJK-Bold.ttc','faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb')}
proof={};raws={}
for style,(name,pin)in srcs.items():
 source=P('/usr/share/fonts/opentype/noto')/name
 h=hashlib.sha256()
 with source.open('rb')as f:
  while b:=f.read(1048576):h.update(b)
 assert h.hexdigest()==pin
 font=TTCollection(source,lazy=True).fonts[0];assert 'JP'in font['name'].getDebugName(1)
 base=font.getBestCmap();assert set(points)<=set(base)
 glyf={};metrics={};cmap={cp:f'u{cp:06X}'for cp in points};order=['.notdef']+[cmap[cp]for cp in points];glyphset=font.getGlyphSet()
 for n,src in [('.notdef','.notdef')]+[(cmap[cp],base[cp])for cp in points]:
  pen=TTGlyphPen(None);glyphset[src].draw(Cu2QuPen(pen,max_err=1,reverse_direction=True));glyf[n]=pen.glyph();metrics[n]=font['hmtx'].metrics[src]
 fb=FontBuilder(font['head'].unitsPerEm,isTTF=True);fb.setupGlyphOrder(order);fb.setupCharacterMap(cmap);fb.setupGlyf(glyf);fb.setupHorizontalMetrics(metrics)
 fb.setupHorizontalHeader(ascent=font['hhea'].ascent,descent=font['hhea'].descent)
 family='FloorplanAtelierA3VectorJP';label=style.title()
 fb.setupNameTable({'familyName':family,'styleName':label,'uniqueFontIdentifier':family+' '+label+' 1.0','fullName':family+' '+label,'psName':family+'-'+label,'version':'Version 1.0','copyright':font['name'].getDebugName(0),'licenseDescription':license_text,'licenseInfoURL':'https://openfontlicense.org/'})
 fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=1160,usWinDescent=288,fsSelection=32 if style=='bold'else 64,usWeightClass=700 if style=='bold'else 400)
 fb.setupPost();fb.font['head'].created=font['head'].created;fb.font['head'].modified=font['head'].modified;fb.font['head'].macStyle=1 if style=='bold'else 0;fb.font.recalcTimestamp=False
 b=io.BytesIO();fb.save(b);raw=b.getvalue();verify=TTFont(io.BytesIO(raw));cm=verify.getBestCmap();assert set(cm)==set(points) and len(set(cm.values()))==len(points)
 for cp in points:assert verify['hmtx'].metrics[cm[cp]]==font['hmtx'].metrics[base[cp]]
 old=TTFont(io.BytesIO(base64.b64decode(old_pack[style+'Base64'])));oldcm=old.getBestCmap()
 # Preserve prior glyph geometry and advances by Unicode (not GID, because
 # the separate sorted348 union pack can legitimately renumber glyph IDs).
 for cp in old_pack['codepoints']:
  a0=old['glyf'][oldcm[cp]].getCoordinates(old['glyf']);a1=verify['glyf'][cm[cp]].getCoordinates(verify['glyf'])
  assert list(a0[0])==list(a1[0]) and list(a0[1])==list(a1[1]) and list(a0[2])==list(a1[2])
  assert old['hmtx'].metrics[oldcm[cp]]==verify['hmtx'].metrics[cm[cp]]
 assert verify['OS/2'].sTypoAscender==old['OS/2'].sTypoAscender==880 and verify['OS/2'].sTypoDescender==old['OS/2'].sTypoDescender==-120
 assert not any(k in verify for k in ('GPOS','GSUB','kern'))

 raws[style]=base64.b64encode(raw).decode();proof[style]={'sourceTTC_SHA256':pin,'bytes':len(raw),'sha256':H(raw),'codepoints':len(points),'prior332GlyphGeometryAndAdvancesExact':True,'unicodeToGlyphOneToOne':True,'allAdvanceMetricsExact':True}
pack={'schemaVersion':1,'profile':'floorplan-atelier-a3-native-vector-bounded-348-v1','license':'SIL OFL-1.1','licenseText':license_text,'codepoints':points,'regularBase64':raws['regular'],'boldBase64':raws['bold']}
raw=(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n').encode();assert len(raw)<=1024*1024
a.output.mkdir();(a.output/'atelier-a3-native-vector-fontpack-v1.json').write_bytes(raw)
(a.output/'font-proof.json').write_text(json.dumps({'terminal':'ATELIER_A3_NATIVE_VECTOR_UNION_FONT_PACK_SOURCE_ONLY_LICENSED','sourceVocabularySHA256':H(a.vocabulary.read_bytes()),'packBytes':len(raw),'packSHA256':H(raw),'proof':proof,'runtimeActual':False},indent=2)+'\n')
(a.output/'atelierA3NativeVectorFontSpecV1.ts').write_text("// Exact reviewed optional companion; private source route only after actual PDF QA.\nexport const ATELIER_A3_NATIVE_VECTOR_FONT_SPEC_V1={bytes:"+str(len(raw))+",sha256:'"+H(raw)+"'} as const;\n")
print(len(raw),H(raw))
