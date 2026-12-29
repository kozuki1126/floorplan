# 共通図面注記の非破壊監査候補（SOURCE-ONLY）
基準 runtime1490 ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c、planSvg.ts SHA d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04。Golden V2はSVG-only原本（ネイティブJSON未保存）で、1条件の局所証明として保持。現在のappへ固定座標/固定revisionをハードコードしない。

既存: planSvg.ts:1606–1666 accessibilityClearanceBlockers、2392 labelBlockers、2480 leaderGeometryBlockers に既に回転円・移乗領域が含まれる。chooseZoneLeader は候補clearがあれば優先するが、一つもないと負経路を維持。frozenZoneRoutes と既存外壁レール修復は他注記の経路凍結・blocker照合を既に実施（2500–2630）。最後に負経路も6px白ノックアウト/1.5px leader/dotとして描く（2655–2658）。新ルータを重複追加しない。

実SVG観察（数値は図上参照経路、物理安全ではない）:
- Golden source 55560a4429cef8f9a3e48e722e6bfdd51b6b73267fa1781964a7262c196ee34e: 3/3 negative: rows2 8.33/0,3 47.33/0,5 8.33/4.67。row3のみ実遮蔽解消を確認済。
- HIBIKI V4 source 0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d: 4/7 negative (1 28.39/0,2 28.39/0,8 30.86/0,9 59.24/0)。既存row7修正とH1は変更しない。
- ATELIER B upstream daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a: 5/6 negative (1 8.33/0,2 8.33/0,3 192.07/0,5 165.40/0,7 91.55/0)。既存row7局所修正版も元negativeを保持。長いrow3/5の実画像・glyphとの関連監査を優先。
- YORU source 35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296: 0/3 negative（marker不足は別問題）。
negativeだけで全12件が視覚遮蔽と断定しない。

次の共有seamは小さな任意観測器（既存observePlanOpeningSchedule:1297と同構造、ただし独立callback）。buildPlanSvgInternalへoptional observer、frozenZoneRoutes確定後（既存rail repair後）にのみ immutable geometry snapshot:
* project/level/revision/scale、source zone id+row number+kind+name、zone polygonとcard bounds、exact original points, clear/clearance/route mode/bends、各blockerの種類+source IDを収集。アクセシビリティ circle中心、r、軸線、移乗、washbasinの元文字/状態、他fixture/opening/wall/annotation/rail予約を識別。一般矩形は conservative intersection diagnosis; 実glyph/renderとは区別。
* 普通SVG生成/option全て不変、observerは部分出力を要求しない、既存dense HOLDも保持、observer off/on同SVG hash。native snapshotと同一canonical revisionを実試験捕捉する。現在スクリプト scripts/render-plan-svg-audit.test.ts (SHA e95decb7986488bb735d276287af9e6ee5f0df9bcc9a155b2dba9f8507ffb776) は createInitialDocument() の updatedAt付きSVGのみ書く。新試験は実canonical + actual SVGを同時保存し、歴史的Golden原本を同一revision扱いしない。
* first gate: negative frozen route/blocked-mark classification only; 3実case + YORU no-op. 実SVG/ordinary A0/A1 byte-equal、fixture/geometry/phase/schedule/scale全て不変。単体源・screen geometryの一致、zero source state mutation。狭いgateなら後でroot actual、まずsource-only。
* private reference routeを追加できる条件: typed canonical+capture owner/epoch/eligibility、元の陰性と元文字(要調整も含む)を保持、矩形/concave多角形/回転/複数restroom/移乗/洗面/不明/lockedの全不明をfail-closed。合成候補を任意の図面に即適用しない。提案は青写真ではなく事前ROI・source inverse・non-target 0・glyph margin・collision-check・全体独立目視が必須。旧JSONや既存H1/tenant flagと共存させない。現時点でgeneric UI/source adoptionはしない。
見落とし低減が目標であり、JIS認証・実印刷/物理適合・法的通行・通常PDF変更を主張しない。
