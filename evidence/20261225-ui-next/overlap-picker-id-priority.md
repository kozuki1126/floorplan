# 2Dキャンバス：重なり候補の登録ID主従整理（レビューのみ）
基点: ui-kz-v2-zone-selection-next-current / Editor2D.tsx 4192–4212, 5148–5158; styles.css .fixture-overlap-panel。
実画面: NKB actual-2d-p3i-v3/nkb120-plan-selected.png は選択什器の正確な寸法欄と「重なり」ボタンを確認。picker展開の最新実画像は未発見、行高・視認性の改善量は未実測。足元/上端/Inspector/外形M4.2には干渉しない。
## 具体案
- 現状：名称、関係＋厳密 W/D/H（未知高さは未確認）、ロック/撤去、型番（名称内にない場合）、登録IDを候補行に常時表示。登録IDの長い内部文字列が余白を消費し、最大42%高さのキャンバス重ねpanel内で候補の一覧性を損なう。
- 既定のprimary行は名称、関係、正確な寸法（0.1mm既存）、必要型番、ロック・撤去。内部登録IDのみ通常は省略。型番が必要なら既存の型番行を保持。単位、未知高さ、支持/子/相互登録参照（未確認）を変えない。
- 可視署名を厳密文字列として(name,rendered dimension,rendered model label,relation,locked,phase)比較し、複数同署名で一意に選べない行は全行にIDを**常時表示**（異なる位置・登録を勝手に同一扱いしない）。ARIA既存フルIDラベルは全候補で一切変更しない。
- ヘッダー内の44px明示「ID」toggle、aria-label「登録IDを表示」、aria-pressedを追加候補とする（別行増加なし、狭幅時wrap可）。現在のpanel sessionのみ、閉じれば初期OFF。ONで全件フルID; ID短縮/ellipsis/hover-onlyは禁止。情報を二重に隠さない。
- 警告「平面外形・登録参照のみ。支持有効性や施工条件の確認ではありません。」は常時全文/現位置。選択中名称、Fの拡大操作、Esc戻り、button role/ID/候補順/ロック/撤去を維持。計算・カメラ・geometry・保存・Undo/出力に変更なし。
## A/B受入
1440/390/320 Chrome viewport emulation。同一入力・同一候補集合/順と同一画角、専用実測ケース：
1. unique署名4以上＋long IDで、初期候補行高/scrollHeight/表示候補数を計測。ID専用行が消える行は原点に対し>=16px減少を目標。型番必須行の高さは減らない場合もあり、捏造しない。header幅増加・横overflow/警告不可視を拒否。
2. 同名・同寸法同型番2件（別ID）では両行IDが常時あり、同名で高さ657.5/658などの差は0.1mm表示保持。未知高さ/registered-support/child/cycle/locked/demolishの全正負対照。表示条件で行の選択順が変わらない。
3. Toggle ON/OFF、Esc、Tab/ShiftTab、Enter/Space、touch44px、全長IDの視覚/ARIAアクセス、候補選択で正しいID（2D SVG aria-pressed/Inspector）へ遷移、選択だけなのでUndo/Redo未登録。UI操作前後のネイティブJSONと通常SVG/DXF/什器CSV面積CSV byte invariant。サンプル内候補数0のメッセージも保持。
4. 画面キャプチャとreceipt保存。実端末/IME/Windowsは未認証。最新pickerの既存実測がないため候補提案のみ、効果は実行後判断する。
