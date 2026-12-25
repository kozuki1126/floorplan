# 開発ドキュメント索引

| No. | 文書 | 内容 |
|---:|---|---|
| 01 | [アプリケーション要件定義書](01_アプリケーション要件定義書.md) | 目的、対象、機能、非機能、受入基準 |
| 02 | [基本設計書](02_基本設計書.md) | 構成、モジュール、データフロー、本番拡張 |
| 03 | [画面設計書](03_画面設計書.md) | 画面一覧、レイアウト、操作、アクセシビリティ |
| 04 | [データモデル設計書](04_データモデル設計書.md) | エンティティ、座標、バージョニング |
| 05 | [API仕様書](05_API仕様書.yaml) | OpenAPI 3.1ドラフト |
| 06 | [Three.js 3D設計書](06_ThreeJS_3D設計書.md) | 座標、シーングラフ、出力、性能 |
| 07 | [レイアウト生成エンジン設計書](07_レイアウト生成エンジン設計書.md) | 制約、評価、AI・最適化の拡張 |
| 08 | [テスト計画書](08_テスト計画書.md) | 単体、結合、E2E、非機能、受入 |
| 09 | [セキュリティ・運用設計書](09_セキュリティ運用設計書.md) | 認証、権限、監査、バックアップ、監視 |
| 10 | [ロードマップ](10_ロードマップ.md) | MVPからCAD/BIM・多店舗運用まで |
| 11 | [出力仕様書](11_出力仕様書.md) | PDF、SVG、DXF、GLB、CSV、ZIP |
| 12 | [2D施工図・描画モード設計書](12_2D施工図・描画モード設計書.md) | 壁実開口、建具記号、閉室接続、編集／閲覧の描画予算 |
| 13 | [複雑形状・空間トポロジー設計書](13_複雑形状・空間トポロジー設計書.md) | 実在商業施設の形状調査、共有境界、穴・複数棟・曲線・階別外形への移行 |
| 14 | [3D品質遷移・性能測定契約](14_3D性能測定契約.md) | cold／warm隔離、二重時計、pipeline別subphase、worst-run自動gate |

## 品質ゲート

- [AAA品質改善ループ](AAA_QUALITY_LOOP.md)
- [ラウンド別スコアカード](AAA_SCORECARD.md)
- [Round 4 実装・受入マトリクス](AAA_ROUND4_PLAN.md)
- [Round 5 実装・受入マトリクス](AAA_ROUND5_PLAN.md)
- [Round 6 実装・受入マトリクス](AAA_ROUND6_PLAN.md)
- [Round 7 実装・受入マトリクス](AAA_ROUND7_PLAN.md)
- [Round 8 実装・受入マトリクス](AAA_ROUND8_PLAN.md)
- [Round 9 実装・受入マトリクス](AAA_ROUND9_PLAN.md)
- [Round 10 実装・受入マトリクス](AAA_ROUND10_PLAN.md)
- [Round 11 実装・受入マトリクス](AAA_ROUND11_PLAN.md)
- [Round 11 現状報告と開発ロードマップ（スクリーンショット付き）](AAA_ROUND11_STATUS_AND_ROADMAP.md)
- [Round 12 実装・受入マトリクス](AAA_ROUND12_PLAN.md)
- [Round 12 現状報告と開発ロードマップ（スクリーンショット付き）](AAA_ROUND12_STATUS_AND_ROADMAP.md)
- [Round 12.1 現状報告と開発ロードマップ（スクリーンショット付き）](AAA_ROUND12_1_STATUS_AND_ROADMAP.md)
- [Round 12.2 安定チェックポイント](AAA_ROUND12_2_CHECKPOINT.md)
- [Round 13 安定チェックポイント](AAA_ROUND13_CHECKPOINT.md)
- [Round 14 実装・受入チェックポイント](AAA_ROUND14_CHECKPOINT.md)
- [Round 15 実ブラウザ受入チェックポイント](AAA_ROUND15_CHECKPOINT.md)
- [業態別アセットモデリング・優先順位ロードマップ（2026-12-25）](AAA_ASSET_MODELING_ROADMAP_20261225.md)

索引の相対リンクはリリースゲートで実在確認する。実装と設計書が競合する場合は、`src/types.ts`、`src/lib/storage.ts`、回帰テストを現行仕様の正本とし、同じ変更内で文書を追従させる。
