# 共通cold shader遅延の比較・診断候補（静的）
2026-12-25 JST. 実アプリを再起動していない。WebGL software SwiftShader証跡のみ、放置HOLD保持。
## 既存実証
case | before→checkpoint→second | first live ms | stabilized elapsed ms | actual gate
app26 walls 4/doors2 |23→30→35|3102.2|3283.7|degraded-baseline
BL007 mixed-final |23→30→35|2284.8|2487.2|pass
BL007 export baseline |23→30→35|2790.0|3003.0|degraded-baseline
BL007 realtime baseline |23→30→35|2902.6|3011.9|pass (existing outcome; not reclassifying)
BL007 realtime candidate |23→30→35|2393.7|2512.4|pass
NKB export baseline |21→28→33|3348.0|3418.0|degraded-baseline
Header320 A0 |21→28→33|2676.0|2864.2|pass
Header320 B |21→28→33|2945.9|3002.7|degraded-baseline
SHA256 actual receipts in same order:
9cc12300348e04f85ec88e8f30aefad551bdc5af4ccdaa5b1ba3c3b8905e518a
91acb0d7f77a9fdfe8ebdb994b164f4f2630ba8e5198ed6a5899f49faac6ad34
2743617d0e990a6b883c5b8151f8320f470570621a3fc4281049c0f3e3198343
cf0bd39d695122dbef927a011eeadc6284436f605d0db58502035396b52433f2
5e1a7db5922897420469e1c07860f15f62687e40358aa0d973e788256cd18f2f
5854fc144017b902383090c23f08e2fdd4eb4cdd4725f5790c955a19ec9dc59d
a6394d5d2cc0eb2a4f7a87bd31de28c46ddac5e7c919ba85cce7a040c4d26b3e
beb4108cac9c21c4358aba3826728c2744abb9d8fd96bc929983ab540a2aadb2
Same +7/+5 in first two frames even where PASS. IDs local, names blank; no claim semantic same. app26 first render alone >3000ms; checkpoint3140.4, second124.9, total3283.7. Actual ready11, fail0, other6 budget proxies, GL0/context intact, exact Near export separate. Old mixed BL007 240 draws/76756tri vs app26 281/82220; same program delta; not evidence new walls created additional five programs.
## Prioritize real draw shader family attribution; not raising thresholds
r185 WebGLRenderer.compileAsync traverses materials and gathers lights; shadowMap.render occurs only real render, before setupLights/main, offscreen/transmission possible. All compared main normal live samples shadow enabled and environment allocated. app26 exact compile wall48.1ms vs cold first live3102.2ms. Source cutaway sets alphaHash/needsUpdate when fade crosses threshold and updates castShadow; candidate compiled before live cutaway updates. Common late shadow-map or receiver/cutaway variants priority hypothesis, not established actual cause; other first-draw shader linking, texture/driver work remain possible. Current names blank; code/ids alone cannot map to materials.
## Static isolated implementation candidate (no tests run)
src/lib/liveProgramFrameTrace.ts immutable 03872c4c1ad6f34ba40ccca0eaccde58ca75bc7e
src/lib/liveProgramFrameTrace.test.ts immutable b0771f8bb01f441ca218e826c43cd670df52d95d
ThreePreview.tsx exact 4-replacement recipe df9c17a4eefe4f3f7651ce8eeff5deb4c72c2ee8; base Git dc615382c2f034d113377c11e83e4c2b0e353337 SHA256 ca948dd86cde939051decba53cf1d248e94507df048dbbc95dfbfbdfff092537.
Diagnostic query diagnoseLivePrograms=1 only, default no wrappers; first fast normal pending candidate 2 live frames per renderer. Per draw shadow/main/offscreen callback window before/after IDs, feature bits, geometry attrs, owner role, cutaway pre/post, unmatched IDs; no onBeforeCompile or cache key changes (default customProgramCacheKey derives callback text). Bounded 2048 objects/4096draw/64 events/256 program/128 cutaway; own callback descriptors restored in finally, inherited callbacks deleted restoring prototype, same this/args/order and exception behavior. No extra render, compile, GL query, material changes; no scheduler/stage/gate/rollback/score changes. Canvas debug data only, hash of program key is fingerprint not security/semantic certification. Never use instrumented timing as strict PASS. No source/ref applied.
QA target: unit tests explicit query + mocked real program list mutations, before/after shadow and regular spans, unobserved delta, overflow, callback and exception restoration. Static source replacement exact before hash. Then one isolated diagnostic run using current 26 from ordinary viewing-fast before 3D, capture both frames; stop on original outcome, inspect attributable count and unknown. Existing strict gate (3000ms/6frame/2 stable), renderer software distinction, scene/doc/native export controls unchanged. No retries/production setting change. If one common material/pass family accounts for late variants, separate one narrow correction with actual same input A/B/A and original gate (e.g. align existing cutaway state before shader compile only if shown necessary; preserve visuals). If not, diagnose true source instead of moving thresholds. 
