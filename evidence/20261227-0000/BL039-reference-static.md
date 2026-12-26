# BL039 tabletop reference core static pin only; no tests/build/browser executed
Plan f90121ebc96b9b8515991e8410da1fcc5b0224f3, exact OEM source https://www.yamato-scale.co.jp/products/50064/. New files only: src/lib/uds211w10TabletopReference.ts (preimage absent, Git93dfe048438177559e9a060571543a30628d8068), src/lib/uds211w10TabletopReference.test.ts (preimage absent, Git7636c7a799a1c297b5970ff4f0dd432e68707d64). Exact working directory BL039 static. Source comparator uses bundled trusted original manifests and once-per-source cached baseline key crosscheck, not user-supplied key alone. User-selected host and 0.1mm/degree pose mandatory, strict margin no 2mm tolerance. Source H175 separate top1025 vs registered H168 top1018; independent collision diagnoses. Current host and candidate GLB manifest SHA pins. No new asset, no App/CSS/registry/sample/ledger/support policy change. Existing SWD not altered.
Target command later in independent stage only: npx vitest run src/lib/uds211w10TabletopReference.test.ts --maxWorkers=1 && npx tsc -p tsconfig.app.json --noEmit. Additional full later only on root authorization. Actual renderer/UI/physical claims absent.
Exact dependency and source hashes:
f49d5f33246f4af408f326fbbd72537c035a0e14b40132ade4b604610466cc47  src/lib/fixturePlacement.ts
f9d6ad60b4da83904f82c0eb8a035417d71c9f92b3c8ac039e5f2d74323791ad  src/lib/planningReservationReference.ts
b9b2ff4f22d9e990d297bd213a38eb776d9e1d801ea70b5a4b59511b9841ceb3  src/lib/businessSampleDocument.ts
95814af90747fa85e406974b28ef758180ed9015edccc439bb084435e52147b6  src/lib/mbco5eReservationComparison.ts
b8f016483de1dcca3e69401d8385e369c47b3af4f835c405c81009d5298e6398  src/lib/builtinAssets.ts
1f14f46599f719d8b1d64c7a2722840bdfb5325c739fa4c1a7f9217677bccf80  src/lib/businessSampleLibrary.ts
005bbf01622b6ca1b8281e3aa53daa4cc9072430033359e1556773a405c0891c  src/lib/storage.ts
1612f579ee59bdd33879a7fa1958751eddec9a67b707e27e726237c39aef6b9a  src/lib/verifiedImportRegistry.ts
2b0874297ad6ae5859498393ee31dfb15fd45afb3d1862bc37dc3468e8123653  src/lib/geometry.ts
f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15  assets/samples/business-samples-linked.json
8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2  assets/samples/bakery-workline-width-variants.json
5946b4bf0d32a7b909760b4e9057f0a3a1619ab920f70aa17bf28fd0b9b7816c  assets/samples/bakery-tre-nb-width-trial.json
a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b  assets/samples/bakery-nkb120-display-trial.json
975d1f3fc5a4d40fdf2a069175104327ec464bc45a27fb249c7503a102716ad4  assets/samples/bakery-equipment-line.json
14ba2b9a652e126b7b54cb3486fbebb57ee830a2ada9fdde63b7e2000e327871  assets/samples/bakery-mixer-line.json
d03c24aa4817901d81628bf4292aa880eff11207a9f4a77ebd03290aaccce26f  assets/samples/bakery-mbk4-stand-trial.json
8d03d7a39eadd6a5fd3d05d825bc5f87129515ef62ae6632e226df3453cd2c16  dist/index.html
e8153827fdf8f178fbd9805d33c550beb0afaa598cc85db2bbac99454260c3d2  /workspace/scratch/ccdb7c42ce26/bl039-scale-tabletop-static-v1/src/lib/uds211w10TabletopReference.test.ts
7db113a4030240cd43788a1b1855da47118a5549a467002cd0be575c42ee5dcd  /workspace/scratch/ccdb7c42ce26/bl039-scale-tabletop-static-v1/src/lib/uds211w10TabletopReference.ts
