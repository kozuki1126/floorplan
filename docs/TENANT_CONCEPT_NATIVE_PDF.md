# Tenant concept SVG and native PDF (preview)

The **表示 → テナント正面展開（参考）** panel provides two independent A3 concept exports for an explicitly selected, saved tenant edge.

- **A3概念SVGを保存**: the canonical P2b vector drawing with station chain, FL, width/height, component and evidence rows.
- **A3概念PDFを保存（試作）**: a native vector PDF of that same drawing. Supported Japanese characters are selectable/searchable, no sheet raster image. It is a separate optional export, not the standard architectural/equipment PDF. Conceptual, **施工・承認未確認**, not JIS conformity, construction, facility approval, physical optical/fire/installation certification.

## Optional licensed font pack

The normal single-file HTML is still self-contained; no PDF font data loaded at normal startup, normal outputs, SVG export or edge selection. In hosted mode the explicit native PDF button lazily fetches a versioned same-origin companion file:
 
- public source: `public/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json`
- built companion: `dist/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json`
- bytes: 314062; SHA256 `8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396`

For a standalone local `index.html` opened via `file://`, the normal app and SVG work without any companion assets. To use this optional PDF feature, expand **PDFフォントパック（オフライン用・任意）** and select the companion pack. It is read only after an explicit PDF action, integrity checked, and not searched for automatically. A corrupt/missing pack leaves PDF on hold. The application does not send the user's entered tenant data to a font service.

The pack contains 582-codepoint subsets of locally sourced Noto Sans CJK JP Regular and Bold, modified under SIL OFL 1.1 with distinct derivative names and unique Unicode-to-glyph mapping. License and copyright are embedded in the pack; existing full license at `src/lib/FloorplanDraftJP-OFL.txt`. The source recipe is `scripts/build-tenant-frontage-pdf-font.py` (Debian Noto Sans CJK CFF-to-TTF using fontTools, deterministically generates companion JSON and small source coverage table). Font subset proof:
- Regular derivative 116636 bytes, SHA256 `57dc5e980b7150ab91a2233888ad9b50cfb3cba34c16208b5f19e8c17fbe7367`
- Bold derivative 115532 bytes, SHA256 `dc030fd65a92b63aa1ef199fd705f071079f637e79649448fb3ba229ed08ec67`

The 582 characters cover a bounded vocabulary (fixed drafting text, supported ASCII/kana/punctuation and a subset of kanji); they are **not general Japanese or arbitrary CJK coverage**. On an unsupported tenant/source name, the PDF control is disabled with the missing characters listed; an otherwise valid SVG remains available. No glyph replacement, truncation, or raster fallback. A future optional licensed broader CJK resource and on-demand subsetting/shaping pipeline must be verified separately before general Unicode claims.

## Verification scope

Verified synthetic persisted concept at A3 1:50, W8000 H2600 FL1234.5, PDF native text 102 exact extracted spans, images 0. Separate synthetic 1:20 source proof, 37 exact spans. Actual host 1440/390/320, local standalone HTML with explicit font package, and unsupported-name case: five pass on the tested build, ordinary outputs unchanged before/after. Hosted font requested once only on explicit PDF click; offline and unsupported cases zero font requests. Numerical, text, and PDF output checks are software proof, not certification of an actual facility. No native-gpu claim.
