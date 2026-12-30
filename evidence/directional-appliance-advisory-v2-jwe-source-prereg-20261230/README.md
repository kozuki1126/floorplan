# 方向依存アドバイザリー V2：JWE-400TUC だけを追加（未採用）
既存V1 exact Git 77812e… / UI fce845d… からの有限トークン差分を別ファイル化。V1を上書きしない。MRS/RT120/RTS90 の既存3型の source/spec、判定、正面・側方・給排気帯、UIのcompact disclosureは保持。V1→V2 source/UIの逆変換は原本文字列exact確認。実行中のApp・Inspector・カタログ・GLB・価格・履歴・通常出力に未接続。

## JWE一次情報と閉扉原本
[メーカー図 D33654・2025-03-10改訂](https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF#page=1) を1ページ画像で再確認。公称幅600×奥行600×高さ800〜820mm、図示開時全奥行(991)mmと前方増分(391)mm、前方開閉・開口高さ370mm、本体設置余裕約10mmと給排気・配管空間が別条件。図示寸法を採用し印刷の尺度は使わない。
既存実寸近景 v0.1.2 は閉扉H800固定（脚調整を再現していない）。型式・floor kind/shape/source URL/原寸600×600×800、cardinal回転、type/model metadata と登録Near本体 SHA 0a858b39… /106360B、asset id/storageKey/size を同じV1の厳密ゲートで照合。1504のVerifiedNativeFrontAlignment π で raw +Z front と authored −Y front を対応することを既存受領証跡およびソースで確認。ライブGLB・実機の認定ではない。
開時資料の**前方391mm全幅の参考帯のみ**追加し、側方操作範囲・必要給排気幅は null（未評価）。側方0や汎用500mmの補完をしない。設計入力900/100mmは別の帯。扉閉開の軌跡、給排気、配管、衛生、電源、荷重、施工、実通行・上下干渉は未評価。回転提案や自動回転、設計書換は一切なし。

## 独立静的監査（V2未実行）
`evidence/east34-jwe400tuc-orientation-static-audit-v1-20261230/` の実読取証跡：原本East34 SHA a856a802…、対象2650,250,600,600mm、現heading0（北）資料の開時帯は床輪郭外141×600mm＝84600mm²、設計前面帯は650×600mm＝390000mm²。閉時本体は床内。影のheading180のみ比較すると閉時位置・寸法不変、開時帯・前面設計帯とも床外／厨房外／他床什器／壁の静的正面積0。これは先行Pythonの結果で、V2 TS判定を実行した結果ではない。静的合格を実設置合格とは言わない。

## 版差と今後の受入条件
- 旧3型の結果はV2テストのhelperで既存V1とdeep equalを追加確認する。V1の既存テストも同じ条件で残す。JWEの前方のみの参照帯を追加し、左右帯は side projection が資料にある旧MRS/RTだけで作る。既存帯の計算式・順序は変更しない。
- JWE型番またはdishwasher-undercounter shape があるが登録SKU不明/欠損なら「確認保留」、原寸・型番・資料/near・supported/adjustment/階/回転条件が不正ならHOLD。他の未知一般資産は旧V1のnot-applicableで無表示（適合表示ではない）。型式類似品にJWE数値を転用しない。
- V2 disclosure は1 native details/summary、44px、既存keyboard伝播防止。未知の側方範囲は明示的に未評価、メーカー数値と設計入力・個別交差を区別、合算安全距離を提示しない。旧RTS markupのexact比較、JWE unknown/391mm/991mm/none airflow/単一summary/回転ボタン無しのSSR試験を準備。
- 今回 TS本体/テストの構文確認のみ、TSX目視/inverse、型検証・Vitest/SSR・実ブラウザは未実行。4.5MKiBの既存gateに未達、読み取り専用。必要なら親承認の別隔離runでexact raw15xx、A0/B/A1、legacy3SKU V1/V2の結果・UI完全一致、320/390/1440px実ブラウザ・普通出力バイト不変、施工未承認の限定表示を確認する。

