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
# Fixed source renderer vocabulary, punctuation, and synthetic QA labels only.
fixed="""テナント正面展開図（概念）概念・施工/承認未確認 ｜ ゼロ厚参考・光学/開閉/防火/支持・設備取付未認証
区画 辺 階 所有区分 共用（権限未確認） 共用側からの正面 右へ減少 右へ増加 建物基準 根拠 区画 面
丸め 全幅 全高 基準 不透明 ガラス記号 入口・負領域 サイン参考 閉シャッター 未確認・図示なし
構成・根拠一覧（mm｜未確認 件は図示なし） 番号 構成 ID 区分 始 – 終 下 – 上 根拠 参考
構成番号・重ね面参照（破線は指示線、実形状ではない） 密集station・区間寸法は構成表参照
根拠参照（出典記載は承認・現地測定の保証ではない） 未確認 ※ ／ — ×
無着色域は未割当・入口等であり構造壁ではない。斜辺の表示寸法は丸め、図形は正本値。印刷時は実際のサイズ。
本図は保存済み概念資料の独立参照。通常の平面図・什器図・数量・費用・施工図・承認出力とは別。
合成施設・実在なし 試作施設 参考区画 合成参考資料 未承認 図面 合成所有区分・契約未確認 合成QA固定参考（承認なし）
合成参考（実在施設・承認なし） QA 設計 店舗 店名 入口 出入口 展示 照明 窓 壁 天井 床 避難 通路
東京 大阪 日本 飲食 小売 店舗 商業施設 竣工 計画 実測 仕様 参照 監修 記録 製品 メーカー 型番 日付 年 月 日
奥行 高さ 幅 右 左 上 下 東 西 南 北 断面 部材 明細 詳細 適合 検証 認証 不可 有効 参照規格 単位 尺度 数値
"""
chars=set(c for c in fixed if c not in '\r\n\t')
chars.update(chr(i) for i in range(32,127))
# Kana and fullwidth alphanumerics/punctuation available in both faces. Exclude combining marks: jsPDF does not shape arbitrary sequences.
chars.update(chr(i) for i in range(0x3041,0x3097))
chars.update(chr(i) for i in range(0x30a1,0x30fb))
chars.update(chr(i) for i in range(0xFF01,0xFF5f))
chars.update('々〆〇ー・「」『』【】〔〕＜＞〜〜−±°→←↑↓')
sources={'regular':Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'),'bold':Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')}
fonts={k:TTCollection(v,lazy=True).fonts[0] for k,v in sources.items()}
coverage=set.intersection(*(set(f.getBestCmap()) for f in fonts.values()))
missing=sorted(c for c in fixed if c not in '\r\n\t' and ord(c) not in coverage);assert not missing,missing
points=sorted(ord(c) for c in chars if ord(c) in coverage)
raws={};proof={}
license_text=(repo/'src/lib/FloorplanDraftJP-OFL.txt').read_text(encoding='utf8')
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
 family='FloorplanTenantDraftJP';label=style.title()
 fb.setupNameTable({'familyName':family,'styleName':label,'uniqueFontIdentifier':family+' '+label+' 1.0','fullName':family+' '+label,'psName':family+'-'+label,'version':'Version 1.0','copyright':font['name'].getDebugName(0),'licenseDescription':license_text,'licenseInfoURL':'https://openfontlicense.org/'})
 fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=1160,usWinDescent=288,fsSelection=32 if style=='bold' else 64,usWeightClass=700 if style=='bold' else 400)
 fb.setupPost();fb.font['head'].created=font['head'].created;fb.font['head'].modified=font['head'].modified;fb.font['head'].macStyle=1 if style=='bold' else 0;fb.font.recalcTimestamp=False
 b=io.BytesIO();fb.save(b);raw=b.getvalue();read=TTFont(io.BytesIO(raw));cm=read.getBestCmap()
 assert set(cm)==set(points) and len(set(cm.values()))==len(points)
 raws[style]=base64.b64encode(raw).decode()
 proof[style]={'sourceFontSha256':hashlib.sha256(sources[style].read_bytes()).hexdigest(),'glyphs':len(points),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'unicodeToGlyphOneToOne':True}
pack={'schemaVersion':1,'profile':'floorplan-tenant-draft-jp-bounded-582-v1','license':'SIL OFL-1.1','licenseText':license_text,'regularBase64':raws['regular'],'boldBase64':raws['bold']}
raw=(json.dumps(pack,ensure_ascii=False,separators=(',',':'))+'\n').encode()
pack_path=repo/'public/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json'
pack_path.parent.mkdir(parents=True,exist_ok=True)
pack_path.write_bytes(raw)
sha=hashlib.sha256(raw).hexdigest()
coverage="// Bounded OFL coverage and exact companion package digest; no font bytes in this module.\n"
coverage+="export const TENANT_PDF_JP_CODEPOINTS = "+json.dumps(points,separators=(',',':'))+" as const;\n"
coverage+="export const TENANT_PDF_FONT_PACK_SHA256 = '"+sha+"';\n"
coverage+="export const TENANT_PDF_FONT_PACK_BYTES = "+str(len(raw))+";\n"
coverage+="export const TENANT_PDF_FONT_PACK_PATH = 'tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json';\n"
(repo/'src/lib/tenantFrontagePdfFontCoverage.ts').write_text(coverage,encoding='utf8')
(repo/'evidence/font-proof.json').write_text(json.dumps({**proof,'packSha256':sha,'packBytes':len(raw)},indent=2))
print(json.dumps(proof,indent=2))
