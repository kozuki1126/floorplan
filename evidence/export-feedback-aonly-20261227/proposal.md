# 次期P0 UI: 出力結果通知と操作面の非重複（静的提案のみ）

対象開発版 f8670119f6a3668be695e69186d0dd5fc892ed2f。設備図面折りたたみの高さ削減（1440: 599→71、390: 604→71、320: 653→71px）は採用済み。次は長文の削減だけでなく、実際に次の操作を妨げない結果通知へ改める。

旧実画面の観察: `equipment-overview-feedback-overlap-static-note.md` に保存したA0 desktopのsuccess通知はスクロール中に業態説明、B desktopではコンパクト設備見出しに重なる。320は別の業態説明が重なる。旧実画像は存在するが、同一スクロール起点の厳格なA/B再現・hit testは未実施。最新版の改善や不具合を断定せず、次の検証を明示。

現行ソース根拠:
- `src/components/ExportPanel.tsx` L52–62 (feedbackの一意なstatus/alert + 条件付きnative CTA)、L216–237（既存busy/terminal action）、L392–393（scroll内最初の子にfeedback）。
- `src/styles.css` L2868–2894（通常feedback sticky/top0/z3）。`src/components/ExportPanelStandardCompact.css` L34–55（対象A3のerror/CTAも同じsticky viewport）。
- `src/App.tsx` L3669–3670/3878–3886（nav後のtab-body、ExportPanelに入口）。`src/styles.css` L3655–3666（mobile outer clip、tab-body単独scroll owner）。`src/components/RightDrawerScrollOwner.test.ts` L4–25（既存contract）。

最小候補:
- 出力タブのみ、nav直後・既存 `.tab-body` の直前に専用の非スクロールfeedback slotを1つ置く。ExportPanelの既存state/worker/task ownershipは保持し、`ExportFeedback` を1回だけそのslotへReact portal。slot無しの単体テスト/既存埋込利用では従来レンダー維持。空slotは高さ0・余白0。右パネル閉/タブ切替で元コンポーネントと共に消失し、以前の通知を復元しない。
- slot限定CSSで `position:static` とした既存status、同一本文/色/role/aria-atomic/CTAと警告。長文wrap, 44px CTA、既存フォーカス/通知時間/回復判定は変更しない。外側パネルに新しいスクロールを追加しない。単一status、回復CTAの兄弟関係、aria-describedbyを厳守。新規長文の追加や自動dismissはしない。
- App/ExportPanel/専用CSS+関連テストのみ。worker、PDF/GLB、データ、設備登録、他のパネルやビジネス予約、`styles.css`の共通レイアウト、既存A3成功/HOLD閾値は不変。CSSによるscroll-paddingのみはarbitrary位置の視覚重複を保証しないため非推奨。

採用前に先行するA-only観測: 実際の通常6出力成功、読込cancel neutral、既存の安全なerror、既存A3制御試験の回復可視/取消。固定幅1440/390/320で同一公開操作、scroll top/mid/next equipment/standard/button/bottomに可視矩形、hit test `elementFromPoint`、実Tab/ShiftTab/Enterを記録。A0で狙った重複を再現できなければHOLD（障害の存在を新候補に合わせ推定しない）。

候補Bゲート(A0/B/A1): no-message時の他DOM/viewport/scroll ownerは同一、statusとtab-bodyの矩形は交差0、44pxの可視操作を通知が覆わない、同一文言/role/aria-atomic・1個のみ、回復CTAのaria関係と動作・cancel・画面閉の現行契約保持。長い安全エラーでbody可視高さ≥44pxかつ押下可能、失敗なら設計HOLD (危険な警告や全文を切らない)。通常6+代表A3 raw/IDを各前後・A0/B/A1完全比較。A3回復は別の制御scopeのみで自然回復を主張しない。通常設備SVG/DXF/PDF/E1現行原本2ケースの狭いbridgeも確認。実画面・長文の非重複・回復制御・全回帰の合格後のみ採用予定。未実装・未実行。

## 現行SHA256
2b29626c36291b3bcd4271f72cbaea10f3afdbf8516d7ca04be5aa36f50fe225  src/App.tsx
6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90  src/styles.css
f748cb0a5055d70e816ce7e4f1d71342447177e6370a0be006cae3bbfc1d7eaa  src/components/ExportPanel.tsx
d2e72fb97c982e7587f7f46d5f1ade29bb6c8db82f8cbf7bcb30f58e7929fe4e  src/components/ExportPanelStandardCompact.css
71fbdf2a0e55586be32606ab2f9af3a2abc85f9ae359ec10e94f31295bbb51e5  src/components/RightDrawerScrollOwner.test.ts
57598d1a61b0b3f209ea6277f9be107ffa89ae9a4ce1349aeeeddd816a41e829  src/components/ExportPanel.test.ts
b7ba8136b913535a7218539e98c777cccd48285f2cdc908c7ba3e3c4aeded0d3  src/components/EquipmentDrawingOverview.css
