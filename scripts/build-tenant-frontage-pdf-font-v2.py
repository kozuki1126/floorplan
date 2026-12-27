"""Bounded five-glyph OFL append, from same local Noto CJK-JP CFF source and
Cu2QuPen recipe as scripts/build-tenant-frontage-pdf-font.py.
Old pack bytes remain untouched. Existing glyph IDs, outlines, metrics must
match the licensed local source exactly before expansion. No raster/fallback.
"""
from pathlib import Path
import base64,io,json,hashlib
from fontTools.ttLib import TTCollection,TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.cu2quPen import Cu2QuPen
repo=Path(__file__).resolve().parents[1]
v1=repo/'public/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json'
v2=repo/'public/tenant-pdf-fonts/v2.floorplan-pdf-fontpack.json'
coverage_path=repo/'src/lib/tenantFrontagePdfFontCoverageV2.ts'
proof_path=repo/'evidence/font-v2-proof.json'
def digest(b):return hashlib.sha256(b).hexdigest()
raw=v1.read_bytes()
assert digest(raw)=='8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396'
pack=json.loads(raw);assert pack['license']=='SIL OFL-1.1'
assert pack['licenseText']==(repo/'src/lib/FloorplanDraftJP-OFL.txt').read_text()
added=sorted(map(ord,'架空駅事利'));assert len(added)==5
proof={};points=None
def shape(g,table):
 c,e,f=g.getCoordinates(table);return (list(c),list(e),list(f))
def src_glyph(font,name):
 pen=TTGlyphPen(None);font.getGlyphSet()[name].draw(Cu2QuPen(pen,max_err=1,reverse_direction=True));return pen.glyph()
for style,base_sha,source_sha in [
 ('regular','57dc5e980b7150ab91a2233888ad9b50cfb3cba34c16208b5f19e8c17fbe7367','b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a'),
 ('bold','dc030fd65a92b63aa1ef199fd705f071079f637e79649448fb3ba229ed08ec67','faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb')]:
 b=base64.b64decode(pack[style+'Base64']);assert digest(b)==base_sha
 srcpath=Path('/usr/share/fonts/opentype/noto/NotoSansCJK-'+style.title()+'.ttc')
 assert digest(srcpath.read_bytes())==source_sha
 src=TTCollection(srcpath,lazy=True).fonts[0];assert 'JP' in src['name'].getDebugName(1)
 font=TTFont(io.BytesIO(b)); cmap=dict(font.getBestCmap()); old=list(font.getGlyphOrder());src_cm=src.getBestCmap()
 assert len(cmap)==582 and not set(added)&set(cmap)
 assert font['head'].unitsPerEm==src['head'].unitsPerEm
 for cp,name in cmap.items():
  g=src_glyph(src,src_cm[cp])
  assert shape(font['glyf'][name],font['glyf'])==shape(g,font['glyf']),('source outline mismatch',style,cp)
  assert font['hmtx'].metrics[name]==src['hmtx'].metrics[src_cm[cp]],('source metrics mismatch',style,cp)
 for cp in added:
  name=f'u{cp:06X}';assert cp in src_cm and name not in old
  font['glyf'][name]=src_glyph(src,src_cm[cp]);font['hmtx'].metrics[name]=src['hmtx'].metrics[src_cm[cp]]
  for table in font['cmap'].tables:
   if table.isUnicode():table.cmap[cp]=name
 font.setGlyphOrder(old+[f'u{cp:06X}' for cp in added]);font.recalcTimestamp=False
 font['head'].fontRevision=2.0
 for record in font['name'].names:
  if record.nameID in (3,5):
   record.string=record.toUnicode().replace('1.0','2.0').encode(record.getEncoding())
 out=io.BytesIO();font.save(out);bb=out.getvalue();verified=TTFont(io.BytesIO(bb));newcm=verified.getBestCmap();original=TTFont(io.BytesIO(b))
 assert verified.getGlyphOrder()[:len(old)]==old
 assert set(newcm)==set(cmap)|set(added) and len(newcm)==len(set(newcm.values()))==587
 for cp,name in cmap.items():
  assert newcm[cp]==name and original.getGlyphID(name)==verified.getGlyphID(name)
  assert shape(original['glyf'][name],original['glyf'])==shape(verified['glyf'][name],verified['glyf'])
  assert original['hmtx'].metrics[name]==verified['hmtx'].metrics[name]
 for cp in added:
  name=newcm[cp];g=src_glyph(src,src_cm[cp])
  assert shape(verified['glyf'][name],verified['glyf'])==shape(g,verified['glyf'])
  assert verified['hmtx'].metrics[name]==src['hmtx'].metrics[src_cm[cp]]
 assert points is None or points==sorted(newcm);points=sorted(newcm)
 proof[style]={'sourceSHA256':source_sha,'v1SHA256':base_sha,'v2SHA256':digest(bb),'oldGlyphIdsOutlinesMetricsExact':582,'newSourceGlyphsExact':5,'oneToOne':True,'bytes':len(bb)}
 pack[style+'Base64']=base64.b64encode(bb).decode()
pack['profile']='floorplan-tenant-draft-jp-bounded-587-v2'
out=(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n').encode()
assert 100000<len(pack['regularBase64'])<180000 and 100000<len(pack['boldBase64'])<180000
assert v1.read_bytes()==raw
for path,content in [(v2,out),(coverage_path,(f"// Licensed V1+5 source-backed glyphs; old pack remains exact.\nexport const TENANT_PDF_JP_ADDED_CODEPOINTS = {json.dumps(added,separators=(',',':'))} as const;\nexport const TENANT_PDF_FONT_PACK_V2_SHA256 = '{digest(out)}';\nexport const TENANT_PDF_FONT_PACK_V2_BYTES = {len(out)};\nexport const TENANT_PDF_FONT_PACK_V2_PATH = 'tenant-pdf-fonts/v2.floorplan-pdf-fontpack.json';\n").encode()),(proof_path,json.dumps({'profile':pack['profile'],'packSha256':digest(out),'packBytes':len(out),'addedCodepoints':added,'faces':proof},indent=2).encode())]:
 with path.open('xb') as f:f.write(content)
print(json.dumps(proof,indent=2))
