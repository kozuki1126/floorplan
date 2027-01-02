import {validateReleaseCatalog,type CatalogEntry} from './nativeCatalogRelease';
// Authored model reference catalog, same-origin packed distribution. All entries reference-only.
const rows:readonly CatalogEntry[]=[
  {
    "id": "native-001-hrc-2a",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HRC-2A",
    "label": "HRC-2A 急速冷却機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      0.0,
      0.0,
      -500.0
    ],
    "modeledMaxMm": [
      500.0,
      520.0,
      0.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "47640bc5c8c16b4c8f711420c1262a6c724634162ae3c5fe55929b1c57d351d4",
        "bytes": 362804,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-002-860132",
    "revision": "1",
    "manufacturer": "三甲",
    "model": "860132",
    "label": "菓子トレー 860132",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -160.0,
      0.0,
      -65.5
    ],
    "modeledMaxMm": [
      160.0,
      15.0,
      65.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8703bed85fbee13fcca1d1a49f8f8b6dd7628dfc7674008d85bbd3661453065c",
        "bytes": 21504,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "049e677ca7bcab69a7d0ab3fd0b553ff42d49f6e309a68f7b0a42f91ca3a8f02",
        "bytes": 12672,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "f2df8c6b49fa46e9e49360de02e2ebee5a62a80fd07acaefdbfee7924e0dc9a6",
        "bytes": 5564,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-003-860133",
    "revision": "1",
    "manufacturer": "三甲",
    "model": "860133",
    "label": "菓子トレー 860133",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -85.0,
      0.0,
      -63.5
    ],
    "modeledMaxMm": [
      85.0,
      17.0,
      63.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8aa3aea03d61bed8b3bee3446e412208a81273381ac2aa023ee15990b7a685d7",
        "bytes": 21604,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "2ea044af06ad90c691fd5611939e49586525fb1718cb65b3cefb66e9fc259edd",
        "bytes": 12192,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "7d8d8515f4f0770cb4ce3cb6725c837c3aa8e45083c85376def9dc867f925ea5",
        "bytes": 5564,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-004-jhs-150r",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "JHS-150R",
    "label": "JHS-150R 青果棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -750.0,
      0.0,
      -390.0
    ],
    "modeledMaxMm": [
      750.0,
      1500.0,
      390.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ea2cbb5c470cdbedaed8f4f9effd58278bb3c096cf20a6e1bc71e355e36e995c",
        "bytes": 141144,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "64866794149a0fc087f639d3e9191f923429086d0219f76dadce286094e3236a",
        "bytes": 103856,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "23a02d9d20f7b58efce12565950f4d417aa183dc89ea9275a78f2d7f457ea326",
        "bytes": 85192,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-005-hmhs-054",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "HMHS-054",
    "label": "HMHS-054 壁掛け手洗い器",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      0.0,
      0.0,
      -470.0
    ],
    "modeledMaxMm": [
      500.0,
      550.0,
      0.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c2ac76fd7c92e781587e6cb0d68613245422f1686b192297e122a34598f650bc",
        "bytes": 135128,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "e2c25fe50033a906facbf5687909c5894c6cab9fae27682e9a6768b47bb24a44",
        "bytes": 75520,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "d7fe995c5a54bd800510256575e182d643b2dcc82d233942e9a2f439693393c5",
        "bytes": 45604,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-006-blwg-186ln",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BLWG-186LN",
    "label": "BLWG-186LN 下膳台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      0.0,
      0.0,
      -600.0
    ],
    "modeledMaxMm": [
      1800.0,
      850.0,
      0.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "531811f1dacf5c8868ea79b107468ff090be69bdce6ba67c895f2d5dac7a606c",
        "bytes": 430492,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "fa6734d336b81259e284bd65e69b21ec98a6a380740bd18233e665714742a1d4",
        "bytes": 245188,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "f204f8353e44b95440a774dba16a353e252cdcc4f9610f015a2f3db8c6dea6cf",
        "bytes": 156444,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-007-jcmcs-180l",
    "revision": "1",
    "manufacturer": "JCM",
    "model": "JCMCS-180L",
    "label": "JCMCS-180L 冷凍陳列ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -501.0,
      0.0,
      -347.0
    ],
    "modeledMaxMm": [
      501.0,
      850.0,
      347.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e11db0c2ba8dafc63e53eeb6d246d8cc1fff5e208d240898395081cbd7e70815",
        "bytes": 530020,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "35fd61cf5f0ff2952197ee25420e8e458a1047e40a999c3c39bd6991e586bcfe",
        "bytes": 304052,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "bcb24e1bfadbb2d16e68385763f245710863b777f3119fbae8a3b4823613f329",
        "bytes": 137580,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-008-10700001010",
    "revision": "1",
    "manufacturer": "Kantec",
    "model": "10700001010",
    "label": "Kantec 10700001010 トレーカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      0.0,
      0.0,
      -451.0
    ],
    "modeledMaxMm": [
      496.0,
      980.0,
      0.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "71ba2f1299cd4bf1c0156a11de030a26c95f8ccfd3799f691c5f08d2245136f3",
        "bytes": 283120,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "5c6585261f5a8239d690a824e78338399da05353706f71fa3b18b05bc1e3e220",
        "bytes": 174240,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "far": {
        "sha256": "9f7bac15d2154ad338deb12a81aed27e7c9d0969405d4b8b69ea2c763e673b38",
        "bytes": 120992,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-009-rcd-d120nh",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "RCD-D120NH",
    "label": "三洋 RCD-D120NH 袋詰台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      800.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "99c27a5ddb41196132fbc39028efd96b370dddc1909639740493c858f8939c13",
        "bytes": 55084,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "e570bf2a8457c566d6be556b154646317e8024004f761bccdef0abeb7e59c4a2",
        "bytes": 39332,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "64c47195cbca9f4d90524d754b735c2ac7fb802c5ce4304c5581a68360a139eb",
        "bytes": 30088,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-010-emw-914-b6",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "EMW-914-B6",
    "label": "愛知ディスプレイ EMW-914-B6 両面完成棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -450.0
    ],
    "modeledMaxMm": [
      450.0,
      1400.0,
      450.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e6cf0edec4c102f66e62399fc346e5d504a02a7c50b065d12b0eb8db166358fb",
        "bytes": 57200,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "93a90bb1f2b5275477f8c641274973a862e843f0ea4076596eba8b2a55664bbf",
        "bytes": 47588,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "8e09d84cf99a8328414b7b872af7571e715637a4dd2c05fbf8f7c85f8d3422fb",
        "bytes": 42768,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-011-mwhb-084",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MWHB-084",
    "label": "マルゼン MWHB-084 配膳下膳ワゴン",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -500.0,
      0.0,
      -245.0
    ],
    "modeledMaxMm": [
      500.0,
      1000.0,
      245.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f0422815844a1c73c276e508d05bd203912a870f18d47792cf1eabd199f6d395",
        "bytes": 289644,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "6eb53a52b030e41a80ccc7e55555c87cff9c417667fb92f6a2610980df6b92c6",
        "bytes": 190420,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "d3ea6f2ffdb43fcb09cf68909137a7a1f491e6d89fbf394c4d515d5de0e2a453",
        "bytes": 129100,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-012-srm-rvz319s",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SRM-RVZ319S",
    "label": "Panasonic SRM-RVZ319S 薄型冷蔵ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      450.0,
      1900.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "75e1fdf1ef6bc174cd651293195e9d0b2484bc9cbbce8e06c2e34061366fcc83",
        "bytes": 253484,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "9cf9ab6ade504ffcb97be581614ba61ed71f6a9395db649ba06b9bef525486a7",
        "bytes": 186732,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "537989ae49c3cfb976adea25a34fa2b38d5479f120abbac1109b063ed81981e4",
        "bytes": 138112,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-013-mlwt-py",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MLWT-PY",
    "label": "マルゼン MLWT-PY 卓上ヒートランプ",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -285.0,
      0.0,
      -175.0
    ],
    "modeledMaxMm": [
      285.0,
      385.0,
      175.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f917991108948c63b3bd954b9ae1b607455c07981995df735ce390cb7738bed5",
        "bytes": 149200,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "0c18ac2a7ae5bb6be4e981ad60ce5e88f03172a0926df07661b25e9ccbeb3a98",
        "bytes": 127504,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "2215af6cbbd87fd507307aa94b948b63fd19cdaedf109f8e693743043fe210ef",
        "bytes": 117804,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-014-cvr-60",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "CVR-60",
    "label": "三洋 CVR-60 コンパクトレジ台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      300.0,
      820.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f98bc288d615dea966b26fc4cd5d5931fedb273907bb53bcda15774116ea5eb3",
        "bytes": 32368,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "86ab4615374cc9622a8b12e5a9a50145731b97837334ebe137a63ec23d718c23",
        "bytes": 27368,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "5b0ddc686ef72885555d42a991e9dd148d290305e4dae7acec9244190b2cae24",
        "bytes": 24288,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-015-mj45b",
    "revision": "1",
    "manufacturer": "日本ヒーター機器",
    "model": "MJ45B",
    "label": "日本ヒーター機器 MJ45B スチーマー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -250.0
    ],
    "modeledMaxMm": [
      200.0,
      743.0,
      250.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e296050c1a6eb49cd95204647bbaf03bb200082f414699277aff471af4fda833",
        "bytes": 112164,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "68940b03bb84a3c9010895179e45447a4c6ad9bc883b2a21267290730dbd3523",
        "bytes": 82600,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "1bfc106d2814fa3b01cdda66bf4e213e666ac39cce94523e458a5fcf8653336c",
        "bytes": 61488,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-016-ewct-720",
    "revision": "1",
    "manufacturer": "ニチワ電機",
    "model": "EWCT-720",
    "label": "ニチワ電機 EWCT-720 保温カート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -410.0
    ],
    "modeledMaxMm": [
      275.0,
      850.0,
      410.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "84725d94c6e329cf4efd11f7f27e560f4f3c153fc89078fb76b876848ba4ccf3",
        "bytes": 213456,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "8d8702e53d29906bcb9d85d63f101c38dc3eea212a5fcbf1d05638132d3d5366",
        "bytes": 133252,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "9ff754b067ed6541be9dcb81eea3e57fa77f9d751d2dc712b730713fa0ef58b9",
        "bytes": 98648,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-017-cw36t-r2",
    "revision": "1",
    "manufacturer": "日本ヒーター機器",
    "model": "CW36T-R2",
    "label": "日本ヒーター機器 CW36T-R2 卓上飲料ウォーマー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -102.5,
      0.0,
      -217.5
    ],
    "modeledMaxMm": [
      102.5,
      490.0,
      217.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f3af8061ae58ba6fe16bde9e6509e569e7201a91f61322714a31c865b6d2b47e",
        "bytes": 69276,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "c33711b8039ac135ff1d0c7f6e7d95983fbd2488bf2f4c2e3646858e21a0485d",
        "bytes": 65668,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "e3cad3654ee38d6279373f30b4290e77f3f7d0fc21d0b8a47bd72903a828f702",
        "bytes": 63264,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-018-ud-5000pg-lt-b",
    "revision": "1",
    "manufacturer": "SARAYA",
    "model": "UD-5000PG-LT-B",
    "label": "SARAYA UD-5000PG-LT-B（41714）",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -172.0,
      0.0,
      -187.5
    ],
    "modeledMaxMm": [
      172.0,
      1171.0,
      187.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b0de594e9507f02efac0f66af1ebe6349487916058ec6649048a48fc92b50005",
        "bytes": 148432,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "e3fdf183872094772b0c97823badb34adb5aaaea0c229aee1d686be79a0d77a7",
        "bytes": 88320,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "4feae449707db3ec238f0ee039660dfba95ba813f2ae36a9af03d42e62146585",
        "bytes": 57404,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-019-is-921-t2t7-u-s",
    "revision": "1",
    "manufacturer": "東芝テック",
    "model": "IS-921-T2T7-U-S",
    "label": "東芝テック IS-921-T2T7-U-S 縦型画像認識スキャナ",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -221.5,
      0.0,
      -90.5
    ],
    "modeledMaxMm": [
      221.5,
      702.0,
      90.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d3ed38dda6c8dcb9824afa1e4c769ecc4068c63de8d6365ad57ca63a0f93b35a",
        "bytes": 70612,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "a5d6072adeaec41a632af2aa0c0f9014b062dd8e9d8ab83a33af21cb26be467e",
        "bytes": 57028,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "0e9924e29be422c61381cb7640823a536a99331b25f9448f9e1af529ba9ba53e",
        "bytes": 38048,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-020-tsu-790-n1wcf2",
    "revision": "1",
    "manufacturer": "東芝テック",
    "model": "TSU-790-N1WCF2",
    "label": "東芝テック TSU-790-N1WCF2 サッカー台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -932.5,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      932.5,
      680.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "fa021e53529e56667ff7bb016a5c172cdf8a03a21feee3b21dbd7a8ebbf71134",
        "bytes": 44908,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "e6b74bd0a6c63beb680ad34b071c02ac689e341e002afe5b5afd0088e3b25cf2",
        "bytes": 39220,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "5ad400731397bbca587855bc127363c2d6d2ac846791e4e70400b7d6e486803c",
        "bytes": 35576,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-021-mrs-060fwsr2",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "MRS-060FWSR2",
    "label": "フクシマガリレイ MRS-060FWSR2 高背冷凍",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -371.7
    ],
    "modeledMaxMm": [
      300.0,
      1900.0,
      371.8
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "848f36cacfb2a967dc68f2832d33c4ec66a26ec495fc46421a428ce764a7f6f4",
        "bytes": 68740,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "283115f7b2fae2cd4219ac9c6228c9ab3e72e62dc247ffad695ca51cc462068e",
        "bytes": 56832,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "909cba85381519757bc986eb7400105ee0fe0d6b995cd0914415e2f0e737a37f",
        "bytes": 47496,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-022-ss-n1c",
    "revision": "1",
    "manufacturer": "東芝テック",
    "model": "SS-N1C",
    "label": "東芝テック SS-N1C キャッシュレスセルフレジ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -517.5,
      0.0,
      -345.0
    ],
    "modeledMaxMm": [
      517.5,
      2137.0,
      345.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7e4a5ff08dd772cf83db0a8b9cdaaf88eddce778f041447915d93de2d2cc3aca",
        "bytes": 62592,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "b30f64c7ab5f0ef21faf987058fb30463ec3d55d9db75b55d10addd4f634f904",
        "bytes": 52044,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "462772f7b547cd72b8c904b55092e77b2e23edd4bc4107434017b5d1a2add860",
        "bytes": 49200,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-023-rd-5151",
    "revision": "1",
    "manufacturer": "ニチワ電機",
    "model": "RD-5151",
    "label": "ニチワ電機 RD-5151 ラックディスペンサー",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -280.0,
      0.0,
      -347.5
    ],
    "modeledMaxMm": [
      280.0,
      910.0,
      347.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7f089d6a605287d8a630332b28f204fa833d50675cad41db7ef0bee1b9e3a6f1",
        "bytes": 142272,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "f37901383cbc687daf1adda9cf252c8c461fb9ff8711afcc41dd749266b431bd",
        "bytes": 72632,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "88443098d18c7affbe7385f87eb6a64423d5c0c040233eea630299da2bcd10e8",
        "bytes": 52408,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-024-meu-43gksa5l",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "MEU-43GKSA5L",
    "label": "フクシマガリレイ MEU-43GKSA5L 高背5段冷蔵",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      1900.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b76dcdd796f5e81a21c1086a69c9b9ba64fc7dc1cfc6b7eac5d1924902c3ac96",
        "bytes": 79716,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "572e824bba6a6d51faedfd79b17519a08c313c2a898038d7d4d072381898e3ac",
        "bytes": 50140,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "41aee6818a309773b1e386ed9bcee75fb5d7bd3d448cf9b19815779daec00533",
        "bytes": 33268,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-025-ss-n1g",
    "revision": "1",
    "manufacturer": "東芝テック",
    "model": "SS-N1G",
    "label": "東芝テック SS-N1G 現金対応セルフレジ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -649.0,
      0.0,
      -396.0
    ],
    "modeledMaxMm": [
      649.0,
      2137.0,
      396.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ee7e5b9bc27be0b08736d369227dbec0b20f2b963ce6b4ebe0d474cd78886fd2",
        "bytes": 80780,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "eb9a14932fe04bf27c53eb02f25f790349fa20c268c891d8194c549844d8b1c9",
        "bytes": 70132,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "b77bc120465b70cebb2c3bec6b9d8b133c489a790739e534f4aadcaa286d3e1d",
        "bytes": 67284,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-026-td-7246",
    "revision": "1",
    "manufacturer": "ニチワ電機",
    "model": "TD-7246",
    "label": "ニチワ電機 TD-7246 清潔トレー供給器",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -395.0,
      0.0,
      -320.0
    ],
    "modeledMaxMm": [
      395.0,
      910.0,
      320.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6a6268a040eb7d2d86395ddb6114b86322d0cc1e1cc9c032373e853a3407c934",
        "bytes": 136876,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "ce773bc2e151c3a9f66b7c9ced6285bc4c53dec47be1b1c69c28eef01e8f5301",
        "bytes": 66456,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "1850c17a6118418abd8e3ab0d832124daa2d30a8c5a3fe51d230accab18d5302",
        "bytes": 46032,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-027-sc-84shd",
    "revision": "1",
    "manufacturer": "ニチワ電機",
    "model": "SC-84SHD",
    "label": "ニチワ電機 SC-84SHD 包丁・まな板殺菌庫",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -150.0,
      0.0,
      -240.0
    ],
    "modeledMaxMm": [
      150.0,
      1550.0,
      240.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a05743dbf0bf3bb662eb5f28db6ffb3a4d780eb74a1d20429208c1e78d98465e",
        "bytes": 97096,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "c41388a80779eff42722f40d0afdf14cc9e7d3ca07feceb7d3b1c1a62799c00a",
        "bytes": 57512,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "2cb094d94943840536d5da65b4094f83940b769370008f4037f2cdfc4430fe96",
        "bytes": 39612,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-028-dsf-g375",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "DSF-G375",
    "label": "三洋 DSF-G375 ガード付き2段陳列台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -375.0
    ],
    "modeledMaxMm": [
      450.0,
      950.0,
      375.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7cf824e5c859acdbdf6fe5fcf1890d81a2e81d1294935c91634b4fe31cb3f0ab",
        "bytes": 723272,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "9ba1224c8b10d17247ce77653617fc11596fe2f0bea77455e960495d0a710435",
        "bytes": 313512,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "cc930d0449fd84f1f8101454da72d029cbefb13b0173319ce161236ec318ef7e",
        "bytes": 60152,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-029-ldc-080rx",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "LDC-080RX",
    "label": "フクシマガリレイ LDC-080RX 3段ドロワー冷蔵庫",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -377.5,
      0.0,
      -313.3
    ],
    "modeledMaxMm": [
      377.5,
      800.0,
      313.3
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ad83ed9556a3cdc008f278570b981ecfc7f4d7e72c8f8d6bf3a029b7a68a2bdd",
        "bytes": 66264,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "dbe056f2f23df2e8dba2fcb81069ce562f972d4ebbb3a5467e7fa8568aab9980",
        "bytes": 52992,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "8b3e0169e6ccd715311403f48a20ae62dafe90d169973b06e537e5eb3ee5bfbb",
        "bytes": 38876,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-030-sar-365ch",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SAR-365CH",
    "label": "Panasonic SAR-365CH 薄型HOT＆COLD5段",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -260.0
    ],
    "modeledMaxMm": [
      450.0,
      1650.0,
      260.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "cebcb6340db8a439183b1ba01730777adcb4b7f4ef837377d82dba86e941b224",
        "bytes": 376516,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "511ad11e3d8dd07b3fbac4b8749940bba0ceb41ab96e3921459ca5eba4e4360f",
        "bytes": 142592,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "f6df4e39df11a37bffb4b29766297fcce481a8df4993090b117bb90bef0f5282",
        "bytes": 62112,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-031-gst-fbb",
    "revision": "1",
    "manufacturer": "鈴茂器工",
    "model": "GST-FBB",
    "label": "鈴茂器工 GST-FBB ごはん盛付ロボット",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -197.0,
      0.0,
      -263.0
    ],
    "modeledMaxMm": [
      197.0,
      609.5,
      263.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c507aff9e6ba99c98cfabd9d3b55b7bce816cb6fc6803e756b4a243a9fe0d249",
        "bytes": 263964,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "da8e8c3fce96fdef7e20196cdf01e193c58df4ccef5a54e22e61303c07ea243c",
        "bytes": 210328,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "cb6cb2be9067847bbc33ae425476905c818dadfbedd0511040ef05f242929363",
        "bytes": 53100,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-032-hn-6r",
    "revision": "1",
    "manufacturer": "本宏製作所",
    "model": "HN-6R",
    "label": "本宏製作所 HN-6R 6輪ネスティングカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -642.5,
      0.0,
      -212.5
    ],
    "modeledMaxMm": [
      642.5,
      1585.0,
      212.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "09ac73e29f4d8b84ebd980633857a76e905ec4f6cce135b3f4336febf6f4c131",
        "bytes": 71028,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "c481365a2346eb1b23c44f6d7fed53160a75a2cac67061d0f09f0aa352649e1e",
        "bytes": 63912,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "8df526e4b5891b3ce32020d1f5cb37efbd0de7ed7a8924e5aa11ef1da37a8ee7",
        "bytes": 56808,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-033-mbct-r34",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MBCT-R34",
    "label": "マルゼン MBCT-R34 リターン式コンベアトースター",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -185.0,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      185.0,
      405.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9fee2958b8b264305138ebafcad018d2a1b1f941b12c88020e5eda79e4bf19ba",
        "bytes": 258604,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "6b77dcdcaa996c799c026e59ef85e3bc973f3f03d94397e0d3bd9721180556c4",
        "bytes": 101608,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "9b21fa017de71b5109dd08b375f5e7bf94dc32bd3f0107e4ee82a0173a18aeb5",
        "bytes": 66560,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-034-jwe-580uc",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "JWE-580UC",
    "label": "ホシザキ JWE-580UC ドア型食洗機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -320.0,
      0.0,
      -327.5
    ],
    "modeledMaxMm": [
      320.0,
      1432.0,
      327.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c996fa39e6913ae21d080859fd6bb94440cc7284044045becd1b3ac9c4346118",
        "bytes": 211224,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "90bfd04a453cb2e297ac0d779ca9871651e19062a538d435d0b502637f3582c3",
        "bytes": 67312,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "b43163ff19ef339e3db97971f2d4569a57621318b5d80406ec17087e27382d23",
        "bytes": 49512,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-035-61-669-17-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-669-17-1",
    "label": "ストア・エキスプレス 61-669-17-1 Rエンド完成棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -834.0,
      0.0,
      -380.0
    ],
    "modeledMaxMm": [
      834.0,
      1350.0,
      380.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "237d94a2c6cec0ffbaa5fae0eb45f58acc0a5925b7df28c6e7b09fb7db668698",
        "bytes": 796796,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "8179c258f04223b908c86ebab345bdaa35f13c9ad74cc6842ac6741520fcfdf6",
        "bytes": 613072,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "far": {
        "sha256": "458e4389ca1311dd8a11dfe2f50cb4139319a27328b8ac4fb8ae0f8af9ec64e8",
        "bytes": 210656,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-036-dtw-120",
    "revision": "1",
    "manufacturer": "サンワ通商",
    "model": "DTW-120",
    "label": "サンワ通商 DTW-120 青果・特売平台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -412.5
    ],
    "modeledMaxMm": [
      600.0,
      697.0,
      412.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3ec30b1ffd2a4713143cbcda9fcf282660dc5e87491564d976ef446e904bffe3",
        "bytes": 49168,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "b66aa65d55bf88aca6903935ea0b32132ce01dfa4f75314c23efcd0d47f4c640",
        "bytes": 42108,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "1556b9a76ecbcaff1b24a269ec63170a57180d07ea54e80b08bf049a35dc2e85",
        "bytes": 37304,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-037-bdds-126l",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BDDS-126L",
    "label": "マルゼン BDDS-126L ソイルドテーブル",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -612.5,
      0.0,
      -335.0
    ],
    "modeledMaxMm": [
      612.5,
      970.0,
      335.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f310f6eddc0340fcfd583dcf4be090ed0b5fac92b2286a2d0b628532f6e32ff5",
        "bytes": 140104,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "1c24c33b0c4b24f8856092b28cdf1c172d137eaf2da310da654c75fb5a0caaf0",
        "bytes": 85652,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "c06befcb7befe6907aaa67810be2fd770b9ae1bc7d08a06559dc282703fa248f",
        "bytes": 60028,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-038-bddc-076r",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BDDC-076R",
    "label": "マルゼン BDDC-076R クリーンテーブル",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -362.5,
      0.0,
      -335.0
    ],
    "modeledMaxMm": [
      362.5,
      970.0,
      335.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "77335913eba02fb71b5c73b798301d4afd58598803d83d6ef5fd1a6b3965606a",
        "bytes": 65804,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "a042d7cb530ae1fe7892340c5781348d23633667c4cbe52d0c4ba41b02fe42f5",
        "bytes": 47788,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "7dcd7cb14c9817046ed78c38115e4f86b347d096e6060bb9880d331cce2ede35",
        "bytes": 40764,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-039-61-819-24-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-819-24-1",
    "label": "ストア・エキスプレス 61-819-24-1 帽子5点掛け卓上",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -87.5
    ],
    "modeledMaxMm": [
      200.0,
      540.0,
      87.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f00962bdc748fe410ae3c5496d8cbe9ddcf1b482a7d9eab461876cb4ea6b8baf",
        "bytes": 294868,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "3d0d445e71d08b7c7411fda0b98e8471011baf0b022537c0a76b55d1a38c4863",
        "bytes": 136344,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "4f634df46d5508515518f586c4fe4bab98f238a7511ff949d36212f2846c480c",
        "bytes": 54552,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-040-61-818-73-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-818-73-1",
    "label": "ストア・エキスプレス 61-818-73-1 浅箱3段",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -223.0,
      0.0,
      -170.0
    ],
    "modeledMaxMm": [
      223.0,
      1350.0,
      170.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7244640c430b31b54a0d781aa499f568390d5868f708aceca1581ed32faa1bdb",
        "bytes": 153736,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "8df671d092ac835fbd256f2896ec99c09d203d17421b99bb33d33234d33a8d5b",
        "bytes": 103756,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "45f0f72df32f82fca270b4452985a522164311ea877cd0dd13229dd4bc34f392",
        "bytes": 49116,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-041-mddtb8e",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MDDTB8E",
    "label": "マルゼン MDDTB8E ドア食洗機（旧8E）",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -328.0,
      0.0,
      -356.0
    ],
    "modeledMaxMm": [
      328.0,
      1445.0,
      356.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8bf1f978066187de229fea1c635e121d3068df409d6d5d7c8e2431dfc282a24a",
        "bytes": 251864,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "8782a032c420907391c23c73eb1fbd8c224d52a053d35eea822ce21a66ef4335",
        "bytes": 122320,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "a826ff20a64c7fb40f33e6eb1beef907b9fc14539c958ac8a9d15339ebf2befc",
        "bytes": 51652,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-042-61-819-26-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-819-26-1",
    "label": "ストア・エキスプレス 61-819-26-1 バッグホルダー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -125.0,
      0.0,
      -125.0
    ],
    "modeledMaxMm": [
      125.0,
      505.0,
      125.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "313246372d51538c707320891f2526539bc496f2ea21ae126b5f7d961501b122",
        "bytes": 31772,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "69d6bf8934228d0b560feb6c4ce6910e7349d4444e48645c666e3b539ef713bf",
        "bytes": 25896,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "c3ee75b1c8df48d0900a11690b2bb4bf06b212e30c7142c211778555bb8df8de",
        "bytes": 20788,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-043-61-828-52-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-828-52-1",
    "label": "ストア・エキスプレス 61-828-52-1 低型ショーテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -540.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      540.0,
      574.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "686cb9ebfd56c3700b11e15701839d42c2d69d9a9b8b169b03fc105f6320b288",
        "bytes": 25124,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "d6dd5d866deaa7bfa526a69f175fb1eb52cb68ef26a471dd0606a0ecd399c673",
        "bytes": 22712,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "e4bfda566af696eccacb5821ba56e959c757569679ab7fe6437be94316f614d2",
        "bytes": 20304,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-044-cd-7db",
    "revision": "1",
    "manufacturer": "サンナップ",
    "model": "CD-7DB",
    "label": "サンナップ CD-7DB 紙コップディスペンサー",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -71.5,
      0.0,
      -80.0
    ],
    "modeledMaxMm": [
      71.5,
      430.0,
      80.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9bd69af426065f671622917afa7b7c468fbe872a4299e0de615074e2056b2478",
        "bytes": 179012,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "56ae1fbe65eda46295cbfe1a504187299b317abfc2306c4ce81da038603ea331",
        "bytes": 66928,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "04b392e2a940926f85c2ee4a9f56b63f5ed03a8c5c499ad1d684aa6c1e3fdf51",
        "bytes": 33236,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-045-61-656-85-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-656-85-1",
    "label": "ストア・エキスプレス 61-656-85-1 A4両面サインスタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -135.0,
      0.0,
      -135.0
    ],
    "modeledMaxMm": [
      135.0,
      1350.0,
      135.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "78f1d694614f754f2a8a050c7971c3fa8ec3b6d685027cc5e6bb4df278ed3b40",
        "bytes": 28672,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "79505391ef1da369e646cc2105470e76d09dc9157f560fa86ef44bad5784454e",
        "bytes": 25916,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "b4b0319d02abf20cd45ebc36b7f0520503f03b6de4d749805c4ce0e22a0da27d",
        "bytes": 24040,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-046-wms-imbf",
    "revision": "1",
    "manufacturer": "西山工業",
    "model": "WMS-IMBF",
    "label": "西山工業 WMS-IMBF ボトルフィラー",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -180.0,
      0.0,
      -162.5
    ],
    "modeledMaxMm": [
      180.0,
      1280.0,
      162.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "24ca0716c1710cf96f8fcb24c6a0f3b6c3089e3b2ca86deba88164eb66d77521",
        "bytes": 138652,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "fbbbc8c1260678b1b81480d2d580e5bc177ca755ea0cae2f8e033ba4c580f3e3",
        "bytes": 71376,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "84332bd4d1d1bef6f5e3bb1122c7c5bb0ed3bb223853e01d10025a768f6a7935",
        "bytes": 35456,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-047-su-660-510-7",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "SU-660-510-7",
    "label": "テラモト SU-660-510-7 ベルトパーテーション",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -180.0,
      0.0,
      -180.0
    ],
    "modeledMaxMm": [
      180.0,
      906.0,
      180.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f3d8dbbe0f3716b180ae7f45bdbb4186f0fb77fe06b7bd882be73a14f7e42731",
        "bytes": 32516,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "9fa6973416ed49763cecf64c00659ccbaea2b0179707001c82da9d06e041cb3b",
        "bytes": 23228,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "a77516636f184cddff8461c3b4a9a2b0e25828e5ba05e5a7ae4f4c20f8c8dfe5",
        "bytes": 15716,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-048-ds-10wcf",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "DS-10WCF",
    "label": "FMI DS-10WCF 2連コールドディスペンサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -128.5,
      0.0,
      -264.0
    ],
    "modeledMaxMm": [
      128.5,
      580.0,
      264.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "fd13b54c37b6cfb9b6eaca2c3b48cf2131c5c4313cb0a2d93fa0430d2254d13a",
        "bytes": 216476,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "17715a20e24157fe28e171c9096fbb86049286986e37ed6de2e5996f7285dd58",
        "bytes": 112672,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "7ee463d89fa7fcfff919abfee46741f0c1bc71bfef8bf00dbe1e55b4cea05bf2",
        "bytes": 67432,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-049-csd-1",
    "revision": "1",
    "manufacturer": "サンナップ",
    "model": "CSD-1",
    "label": "サンナップ CSD-1 卓上カップ/リッドスタンド",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -52.0,
      0.0,
      -52.0
    ],
    "modeledMaxMm": [
      52.0,
      245.0,
      52.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "47800d781d0392d1362cabf277ae6d16bda24d046d2db23d855c141c9d6a35b2",
        "bytes": 56196,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "4d0fec38cdb4e7b1a37d024f4ee0aa42c54ebdcb15399df1ad2d11803b43c5f5",
        "bytes": 26672,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "39eba62312ced67437605fcffbe1a8d5a849166fbaf82b5517f354661ec0ac90",
        "bytes": 13276,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-050-64098-06",
    "revision": "1",
    "manufacturer": "友屋",
    "model": "64098-06",
    "label": "友屋 64098-06 レジ袋什器",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -165.0
    ],
    "modeledMaxMm": [
      200.0,
      1350.0,
      165.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d382206155add8dd77a66b35920c2bdc136fd537fa42d1e15859c77426ce5191",
        "bytes": 74176,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "0e0172c109e662bd7709e6502b7fc7daa3188868d66885578edfe311db783891",
        "bytes": 57468,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "edddc3769cc56dd559d3c61574e690b704206bf381b9e4d0c1c41658f7be832c",
        "bytes": 34268,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-051-eoc-15",
    "revision": "1",
    "manufacturer": "TKG",
    "model": "EOC-15",
    "label": "TKG EOC-15 ホワイト（EOC155）卓上収納",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -215.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      215.0,
      375.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2743ebc555f8f32972a3afec6024315d66701c7d042088f099f79e6bb66067ec",
        "bytes": 205120,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "4cc72e2f242cda0c7832a9a2c21c8bd86ba994f1bc446fbf720ef0724cd95588",
        "bytes": 57476,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "fdb4df99a5771c79736e2b2a87996f1a88e0b297d74fb5b7455eeedcbccd0dcd",
        "bytes": 21684,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-052-rfno-t5025na",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFNO-T5025NA",
    "label": "アール・エフ・ヤマカワ RFNO-T5025NA 杖置付き手荷物台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -220.0,
      0.0,
      -125.0
    ],
    "modeledMaxMm": [
      220.0,
      560.0,
      125.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f3a92b6f19f188fc9d8d0e4491c91d1816361fdb0eaa8f5cc167d4e836416805",
        "bytes": 60000,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "5afa58db405235a56143074260bb351ac4e0c0842e50947559bd1aed1be7a162",
        "bytes": 46312,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "26d387a3d769a5f2b7e9e2d38fe210ea4c6765cdf60cbf9fc21bbc04029f5637",
        "bytes": 34752,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-053-th-cv080-xa",
    "revision": "1",
    "manufacturer": "象印",
    "model": "TH-CV080-XA",
    "label": "象印 TH-CV080-XA 8Lスープジャー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -182.5,
      0.0,
      -157.5
    ],
    "modeledMaxMm": [
      182.5,
      375.0,
      157.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "49a47a16284ea3a327eb5fa1067761be5665a8deaa4992060f8f4a6e496eca59",
        "bytes": 199488,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "9d07b136b56463dda4c51585201fbd9dde98e49d0b1aa12578b4df20dc308e8a",
        "bytes": 94540,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "b58229d1be87e52a3c9794b1c4617e0467b1ecd2042c2c6e452ed2fa06e4c7f2",
        "bytes": 67324,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-054-m-212c",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "M-212C",
    "label": "マルゼン M-212C 2口コンロ",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -297.5,
      0.0,
      -210.0
    ],
    "modeledMaxMm": [
      297.5,
      191.0,
      237.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7ee215d3281ceae448f5fcdb46e89f148cc198e542770a233a5814cd384a4275",
        "bytes": 286444,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "6dbfcf1a8a3e912ac8f5c06c1281be36e02857c825f75823a08d7f6ae071c952",
        "bytes": 206900,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "df56f66a7ccd749ff07a0c90086326b739bd0f279eca6c2a747219213827deab",
        "bytes": 85268,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-055-rfkcd-a3bk",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFKCD-A3BK",
    "label": "アール・エフ・ヤマカワ RFKCD-A3BK A3記帳台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -280.0,
      0.0,
      -175.0
    ],
    "modeledMaxMm": [
      280.0,
      1082.0,
      178.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "555de50b3b0e561a41f6ee6ae560ae0c23b543615cb9ab7296c3d48102312e78",
        "bytes": 88576,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "3820a7f16c5ff9e2d44327dcddc6c779d698123451fae3dc5feaf33d2eb6dc54",
        "bytes": 69124,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "928e5acc211781a0e4480632420eb35d8720ecd40ca07c19e22aec5bd5327c6f",
        "bytes": 50352,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-056-os-600n",
    "revision": "1",
    "manufacturer": "タイジ",
    "model": "OS-600N",
    "label": "タイジ OS-600N 温蔵ケース",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -193.0
    ],
    "modeledMaxMm": [
      300.0,
      465.0,
      175.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "25347cfac33a0830b939c30191ef615e0071088689820bbd91845c7bc8c0ac2a",
        "bytes": 185072,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "ae1f07ec4d13d54a8de216e89935518e246fa56cd8ea498d08650e2daa039d2c",
        "bytes": 159768,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "60b344ecae9db3b79b1ba92dc3bf12a3e102492bc749dbafc4ae350f3049e395",
        "bytes": 134996,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-057-tre-wt-120",
    "revision": "1",
    "manufacturer": "タニコー",
    "model": "TRE-WT-120",
    "label": "タニコー TRE-WT-120 BG付き作業台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      1000.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ef4806befdce104c84aa309a642cbc08676382ab6fcc049584687c2b4cc7f8e9",
        "bytes": 85268,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "d26edb08346f9d7b06c9151c7b0687224b56d7e3ab53a80ed867bf79b4ffeeea",
        "bytes": 62600,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "e12225553552b34bfb510f21f837a38f5bbf416ff4a85108b7e52ecea9682af5",
        "bytes": 39176,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-058-bds-126g",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BDS-126G",
    "label": "マルゼン BDS-126G 食器戸棚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      1800.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a53feaff9c540d31a85983ea8292e74fcf896496cde5cd1e55aa4c5fde38a539",
        "bytes": 75780,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "ca0c2813595e892b87970f2effff36ff13f68edc1688f7cd71c775665f01949e",
        "bytes": 67392,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "6c9db61479206c2e3b9aed1bf6fc80d9e9862588a18ddd8398c2ba74903ac004",
        "bytes": 60428,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-059-m-9000",
    "revision": "1",
    "manufacturer": "東芝テック",
    "model": "M-9000",
    "label": "東芝テック M-9000 70キー本体",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -247.5,
      0.0,
      -244.5
    ],
    "modeledMaxMm": [
      247.5,
      379.0,
      244.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "195e868caddb66811b25cc6c90fb47f910f39e35752bce31712ad70c42fe07fc",
        "bytes": 588464,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "d9917973af0b95f7a8a5c08598e6d1bff63f55c4d0af1f65f68a77825b49534e",
        "bytes": 134984,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "5c8d756112449f77d32e5795e6219de22cec7fa39ad280b5174579f6f2c388ff",
        "bytes": 45004,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-060-eok-6",
    "revision": "1",
    "manufacturer": "ニチワ",
    "model": "EOK-6",
    "label": "ニチワ EOK-6 おでん保温器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -248.5,
      0.0,
      -167.5
    ],
    "modeledMaxMm": [
      248.5,
      280.0,
      182.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0043e748885037d333727d57a318bbf3dec8ab3c082021ed7f98a50302495c09",
        "bytes": 544908,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "6aa9aaa1f86a5a34eaffbf42c16f862cfec09eadc80b03ce05ab7f28fa37e793",
        "bytes": 306412,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "82f06c4b851b65e1c2d5633587cc690817252cf2a4fa6f840a231558c2573d58",
        "bytes": 77524,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-061-bak-123p",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "BAK-123P",
    "label": "愛知ディスプレイ BAK-123P 低型パン陳列什器",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -350.0
    ],
    "modeledMaxMm": [
      600.0,
      1200.0,
      350.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c89fc58b54c5b00b522b280f916afcfd78ce6e2484ba37198d45bf3dfef27778",
        "bytes": 97780,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "dfb88de82cf6fe819794815ed195d4bcdc114490d7d96cce50c59c6e43d8c3e9",
        "bytes": 79372,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "231989ecec0af829cab0f77d80c94a3a5d0714df1c3d684aa0503647467bb5da",
        "bytes": 60968,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-062-mef-18e",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEF-18E",
    "label": "マルゼン MEF-18E 電気フライヤー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -225.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      225.0,
      910.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a0bb6345fef409edc0927ca8e85554513ddfde7fcc0208f371b11d72205bb914",
        "bytes": 277548,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "def1bb4e3616fdf9bffbfac19e32e80cee2a010b34f1f85eed0bcb099428020f",
        "bytes": 166412,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "66fb96409fe4180bd78e3f2eb6335a01fbffeb9a211423409b4c818940bd9531",
        "bytes": 136844,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-063-nkb-90",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "NKB-90",
    "label": "愛知ディスプレイ NKB-90 パン陳列箱棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      450.0,
      1500.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e90f56a3d360bc1e0f97428dd2c97b710a4d5a78f16f8f4881a9fa42a622749c",
        "bytes": 59116,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "611a7fff517f15773f292eba1d4c113b61550dffe15270b8cf73bf9acba8bc33",
        "bytes": 54300,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "5ac5b6121a4523b889e327696a31f7b932eea11df44564fad0b9e7969eaf529f",
        "bytes": 47444,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-064-rft-120mncj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RFT-120MNCJ",
    "label": "ホシザキ RFT-120MNCJ 台下冷凍冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -313.0
    ],
    "modeledMaxMm": [
      600.0,
      800.0,
      313.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "afbec4c514538d641f949c5ae8b0515df18d2bdee415e4de4882dcf5d923d803",
        "bytes": 85216,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "3829e225444278510f99d09766beacccdc28f3c17edd46546c037907100c43fd",
        "bytes": 65852,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "6e4518f87ee2b18173227d6f32eca7cfcddac618dfae09389691e8ea452aed9e",
        "bytes": 51276,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-065-hs-750lag2",
    "revision": "1",
    "manufacturer": "ニチワ",
    "model": "HS-750LAG2",
    "label": "ニチワ HS-750LAG2 床置温蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -375.0,
      0.0,
      -375.0
    ],
    "modeledMaxMm": [
      375.0,
      1945.0,
      420.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e248e8c7debc981c97532dccc53fd3cd8d877a8d9f097ba873dfcbac6a8ab34f",
        "bytes": 1057576,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "b58796d2d3c1b42cd61f90d57593f7c9b39b1764281c95400ce436c6ca3bada3",
        "bytes": 440928,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "far": {
        "sha256": "a414862f40a601d30f7bb9b2caa58803643aeae650430f234781168ee8894f75",
        "bytes": 117496,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-066-pl-zrp63ea7",
    "revision": "1",
    "manufacturer": "三菱電機",
    "model": "PL-ZRP63EA7",
    "label": "三菱電機 PL-ZRP63EA7＋PLP-P160EWF3 天井カセット空調",
    "physicalMode": "ceiling",
    "admission": "reference-only",
    "modeledMinMm": [
      -475.0,
      -58.0,
      -475.0
    ],
    "modeledMaxMm": [
      475.0,
      241.0,
      475.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "328eae26ff95917387e58c71b95578137243f7a33a9c883a25e96b8684e0a2c2",
        "bytes": 248568,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "0970ce5b99dd11a4e22519bfbaea498e85a382d20628002077e33475f3bb1deb",
        "bytes": 171248,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "5d58f9d85ea6e89a4d38804ddbe0a2b625f8a2af96555472074254f3fdd2a7fc",
        "bytes": 132740,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "天井取付参考。通常床置不可。固定・設備接続・施工・価格は未確認。"
  },
  {
    "id": "native-067-efc-30fsb2",
    "revision": "1",
    "manufacturer": "三菱電機",
    "model": "EFC-30FSB2",
    "label": "三菱 EFC-30FSB2 厨房用有圧換気扇",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -214.5,
      -246.0,
      -155.0
    ],
    "modeledMaxMm": [
      214.5,
      220.0,
      117.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "fc744d496b401ca7b8d0c08cc89f80a9df1c209a2fa4341c08d1c266023cdc4d",
        "bytes": 884556,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "8a79f72773f35304f6a0136e5322a2929e4e523e63e652cad245d970928889a2",
        "bytes": 245240,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "3deab67ed51fc9c06dcd87c084c0725ca706ac37f922d991369b6476cc176e78",
        "bytes": 103088,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-068-mgtx-126e",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MGTX-126E",
    "label": "マルゼン MGTX-126E 旧型ガステーブル",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -310.0
    ],
    "modeledMaxMm": [
      600.0,
      1000.0,
      310.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0ae2ddfcb7f751abf0f80c997232d4e29c854ffb6fc1698dc676a5960e4d1b11",
        "bytes": 158960,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "9b1a81fb9b4dfc13710006d55e33d50eb1c04ddff3f1f5b481c8c0f9d61eb285",
        "bytes": 126056,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "1286b4fd09c8fe2200d5ed75e9c9a6a4c44791983fe2b29db4566216cd3d5c11",
        "bytes": 71824,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-069-cs-568cg2e",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "CS-568CG2E",
    "label": "Panasonic CS-568CG2E 壁掛け空調室内機",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -395.0,
      0.0,
      -170.0
    ],
    "modeledMaxMm": [
      395.0,
      249.0,
      170.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d3052b3db732660f0c1efc6af22bcd7a03ab5ab53f5f053372e62923ed073f7b",
        "bytes": 61248,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "f736301000572f719106d3d2fe72c700dea63067da273c798d57ebb4ecf912b0",
        "bytes": 45408,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "b395dc0cd2723c2755aa7fdb184cccfecb77a57a5830604d3580b093fa19d01e",
        "bytes": 36388,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-070-mrey-03",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MREY-03",
    "label": "マルゼン MREY-03 省スペース電気ゆで麺機",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -127.5,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      127.5,
      1040.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0e6b409b248462e054d0e90bbe20d3159c78f3ab8cba3e69be5557dfa3040ffd",
        "bytes": 272372,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "b43ed08bf67fdcdadacb79da6217eddd2737a695df78a96e3ed393e82faa7f35",
        "bytes": 166624,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "b22efaf91f677f18f61df0be7e70dc7b89153458d0d844f33ec40bc00dc7d548",
        "bytes": 110804,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-071-tic-2cpi",
    "revision": "1",
    "manufacturer": "タニコー",
    "model": "TIC-2CPI",
    "label": "タニコー TIC-2CPI 卓上電磁調理器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -150.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      150.0,
      125.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d802426996bf10510e786083bb55fd2d5db3d0f10fef3e01e1d4e6a7f43557a9",
        "bytes": 104644,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "970ec799bcb4da65fe1011a45de51adbe2e05636c83983cfa57a7c9639be0d3f",
        "bytes": 75484,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "3cfdd55942b1d1857e741c0a10f098b487380c8ae54de29e118a41f36dd70617",
        "bytes": 53288,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-072-blt30-09",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BLT30-09",
    "label": "マルゼン BLT30-09 狭小下膳棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -150.0
    ],
    "modeledMaxMm": [
      450.0,
      800.0,
      150.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "fe2c92760b73270508e9f2a98e8d492e7d8967bbcd24bd96bdb4a074f7d19df9",
        "bytes": 344492,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "1939265433ed9c30f0adde7d26008ad7b23a0c4e68cf9ba0719ea9c70b35d65e",
        "bytes": 132480,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "9b0afff519044a73d15a58963100eb1c67fe015913bad26bb0946897e2fbf619",
        "bytes": 43588,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-073-pl-zrp80ea",
    "revision": "1",
    "manufacturer": "三菱",
    "model": "PL-ZRP80EA",
    "label": "三菱 PL-ZRP80EA 天井カセット本体",
    "physicalMode": "ceiling",
    "admission": "reference-only",
    "modeledMinMm": [
      -420.0,
      0.0,
      -420.0
    ],
    "modeledMaxMm": [
      420.0,
      298.0,
      420.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "91491d4f4e12aca7444961d304dc7c7d5bf0d2d9c7f14fe0e5075fa723b0e3a6",
        "bytes": 58508,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "4fd19cf80d323a0ffccf3c7798c57dab5dc6cc9ddd06f125bb741b02f8438add",
        "bytes": 44256,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "4f678a246083ac04b58e7d0c6cbfb8ca5956d2155681912d5c922f006e5a2484",
        "bytes": 29096,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "天井取付参考。通常床置不可。固定・設備接続・施工・価格は未確認。"
  },
  {
    "id": "native-074-bdw-096",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BDW-096",
    "label": "マルゼン BDW-096 ダストテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      450.0,
      950.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8208067ee253f9a6a7223e8c415e606910966f3b1f05198580b2637d14381582",
        "bytes": 384552,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "ecce0131a30b1799257a683727e8e89b5c6a4ce07acbc3cc0fec37cb2aebe480",
        "bytes": 215580,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "7a8499a01e3747b49bdb8b7fa0d87a568bf0e9f799032ed5b02aea4ff8cc0cca",
        "bytes": 130996,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-075-e7w-913",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "E7W-913",
    "label": "愛知ディスプレイ E7W-913 両面完成陳列棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -462.5,
      0.0,
      -415.0
    ],
    "modeledMaxMm": [
      462.5,
      1350.0,
      415.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5311aae44d921a40493c9d3efe0de9dfd999e1867a56a3a3958d684a917f9717",
        "bytes": 103360,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "02422a08a1ee205b91667ef4775f4dacc3acd7d4ab2d946e6984bba6890c2ef3",
        "bytes": 87344,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "c08e73f4700da0678044dee59ca00a66fb4c9d95148c62b92c21a61dbdfd08e1",
        "bytes": 45016,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-076-rc-1d-15l",
    "revision": "1",
    "manufacturer": "テックサス",
    "model": "RC-1D-15L",
    "label": "テックサス RC-1D-15L トレーラックカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -233.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      233.0,
      1750.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0d92de181c226f5ffc09db990c54616e19d5b32ea20fcc59fa66afa5c0468ffa",
        "bytes": 332200,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "0e0a010b460be354774398680e0d40895d7414b197374608a8c203879d0300ac",
        "bytes": 218608,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "c783e5127cb98f5307a5a84f6271d3a9e97d990ec5f40757677bb6b035a21d54",
        "bytes": 173328,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-077-ykk-94sr",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "YKK-94SR",
    "label": "愛知ディスプレイ YKK-94SR 木製片面完成棚",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      450.0,
      1800.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ef6574f31658133ca9d3f71d88b85201981cca2c49b8f4da496f5cfca7495fd1",
        "bytes": 84768,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "0b4895a9eb92a99d0c5b6b0006af9e57a705d50382b9a8c2fc9b08ca810ace7e",
        "bytes": 80048,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "121f356ba8f9c701790d623f2a056bf87781026beef5c25673dd84ea2fbe7343",
        "bytes": 66416,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-078-hsr-127",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "HSR-127",
    "label": "愛知ディスプレイ HSR-127 青果用2段平台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -390.0
    ],
    "modeledMaxMm": [
      600.0,
      1110.0,
      390.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "451438a490aa06d3ac20d69e705fabf62b3c9109dd7844853d6e7b8ef521740d",
        "bytes": 43200,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "a7cd84030468c3c17a32f87adb091618b4f83b859a085b662631659045d335f3",
        "bytes": 40788,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "f9f990a2c0e85299e9a89c365d2092e5d87a61d26201793e92e745eaad3ca277",
        "bytes": 38388,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-079-bsg2-126r",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BSG2-126R",
    "label": "マルゼン BSG2-126R 右残渣受け付き二槽シンク",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      950.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "17c0618d7c0a42ed001335c3fd3f7dbf42f239a2b9e2851aa4d81d83d0afb59c",
        "bytes": 1145032,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "1d279828de2046eb0a5762ba6e8ef8c0bcf491bc09ff01b5743541b6d7624bed",
        "bytes": 471264,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "far": {
        "sha256": "57e580d3b8be66abb8a0b62576025a69c7eea31d4eee61d81d1a6fd589848555",
        "bytes": 169200,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-080-e7-913",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "E7-913",
    "label": "愛知ディスプレイ E7-913 片面完成棚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -462.5,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      462.5,
      1350.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "191bbbc34689d6ca284ee19c9abeceb6607391558a3853730ef3dfe45a25db26",
        "bytes": 87208,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "ae8d06cb03eb4dda639af2a3617e30caec324ced12d1911ea0ff39b980b18f5f",
        "bytes": 62764,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "6de2a44a975137d9246269ee1fd125dff66b5ccb4272d6259e168a3a0583df05",
        "bytes": 26772,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-081-mdps2",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MDPS2",
    "label": "マルゼン MDPS2 器具洗浄機",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -370.0
    ],
    "modeledMaxMm": [
      300.0,
      1300.0,
      370.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d2b78364b40e0bb35f8b87fae70788accddfb741caa7326fe0af937fa98d1fa9",
        "bytes": 154712,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "ad142416850b5ea295351f6d49ecc6c51f448410b6287b13a899101e65cd87e3",
        "bytes": 142932,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "3bc21588c25b4dcb0b030ef931f11a1449bc8b4bb3b632f67fde119aca0b4cf9",
        "bytes": 43872,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-082-vs-250n",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "VS-250N",
    "label": "中部コーポレーション VS-250N 葉野菜脱水機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -215.0,
      0.0,
      -201.0
    ],
    "modeledMaxMm": [
      215.0,
      457.0,
      201.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3f9e7bf89dacb79ac2f0417380e1949b32b6850541763313b9b438cfa1e75d03",
        "bytes": 227236,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "bf8364143074008d0d422eb4a1abd383c0f2cb619d068a10c85a035351fc99e9",
        "bytes": 87880,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "7a26ff7ccfb7c4b4eb0eb50e297530e782812ee8056443a747ad11d4506264a3",
        "bytes": 55328,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-083-sar-cdz246ch",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SAR-CDZ246CH",
    "label": "Panasonic SAR-CDZ246CH 小型冷陳列ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      300.0,
      1495.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8227e99272dcd66380514d91a3558a8e850cc78ef4b766a93b5f61dd70dfe420",
        "bytes": 241064,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "9c82a6b7880dab16b3b7ba5b49cfc7168cbfa65f739d33abbbd595b0fd23fe56",
        "bytes": 128244,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "14c885c70636b12e49c520ac7ddbd2e7f463cacdb47cf09c186bdd7ef2b9a6b1",
        "bytes": 61864,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-084-sar-sfv490flu",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SAR-SFV490FLU",
    "label": "Panasonic SAR-SFV490FLU 日配用大型冷陳列ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -595.0,
      0.0,
      -330.0
    ],
    "modeledMaxMm": [
      595.0,
      1900.0,
      330.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4552908da79067f27a3baaf54e20669fd8adc841f28752a1652398def5ea3189",
        "bytes": 185156,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "f9cc700e00cb626af52038f5bb1f966017121ef5da758a53918e9b20b9d33ecb",
        "bytes": 112732,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "b04a8f51ab15366b4e2f0c888a99d96797e5cf476e501da84f4a4fce4bca4aff",
        "bytes": 61192,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-085-ss-250f",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "SS-250F",
    "label": "中部コーポレーション SS-250F ミニ野菜スライサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -158.0,
      0.0,
      -148.4
    ],
    "modeledMaxMm": [
      158.0,
      515.0,
      148.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9ba963217b0267e238f00d5d2adb26edecca83cd68e61692607a3b6724c84bef",
        "bytes": 136564,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "297d3f649fee542db6c667113f3a95141efc122a6816a412ac2223b51cf12110",
        "bytes": 74160,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "6da85dc3101aa2566c25f947ef684ca123cc7ab14bd8a297dc4090d22d11991a",
        "bytes": 45980,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-086-scr-z090",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SCR-Z090",
    "label": "Panasonic SCR-Z090 平型冷凍陳列ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -452.0,
      0.0,
      -357.0
    ],
    "modeledMaxMm": [
      452.0,
      920.0,
      357.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5eb92e8dc4749a46c1621fc6f3fdf9c6102893c78d03eef8f4c58089b8fd61ca",
        "bytes": 47020,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "4eb7ead35a0e6f489dc01decbc7c858c6c029d13cf9cc77863e59e29eb9b72e9",
        "bytes": 44612,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "a5d99e5fa9369630e7e1badfa28528bf656674855adbfe8440b5d3040c0d46ae",
        "bytes": 42212,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-087-gpd-060rx-g",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "GPD-060RX-G",
    "label": "フクシマガリレイ GPD-060RX-G 両面冷蔵庫",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -305.0,
      0.0,
      -450.5
    ],
    "modeledMaxMm": [
      305.0,
      1950.0,
      450.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c79d824445810635563fb4b14800d393233a1e7aeecb7dd92fa778efabe09f61",
        "bytes": 778792,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "79dfd5042697d752195e6dd40bc923c6a2db32ac036375fc8e024cbf0cc099b8",
        "bytes": 365332,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "f872b2897e45f8837162e46bd6f57195b50448418bbc8f321d39df69e21c5a21",
        "bytes": 244248,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-088-qxf-005sclt",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "QXF-005SCLT",
    "label": "フクシマガリレイ QXF-005SCLT 小型ブラストチラー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -375.0,
      0.0,
      -330.0
    ],
    "modeledMaxMm": [
      375.0,
      850.0,
      330.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b516f049c2c68696f0c03c4adc92d8703b28d4b3db6c5bcb63dc53dbe697ebd0",
        "bytes": 209692,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "7470e0fff0e4a0dec86c07c065859a15cea2fa3f40a68525578bc601969312ec",
        "bytes": 129512,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "c581817d885e66250305742c9a0f4d3bdc84cdfc7d55df436e9cd491320f24c7",
        "bytes": 104156,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-089-smr-hz180",
    "revision": "1",
    "manufacturer": "Panasonic",
    "model": "SMR-HZ180",
    "label": "Panasonic SMR-HZ180 冷蔵ケース",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -375.0,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      375.0,
      1395.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "22c7a2351535dc743d7bd16e1f822d64466e138cab24e04ec018b4be34a6732f",
        "bytes": 188480,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "bd64fe8cd8d0fa4f12be9f4ee6d4a4f97fe43508236715f4c250e06e337fe93d",
        "bytes": 131140,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "0c80012c35ba843fed5635e8a254d5c53aeb3541f7c9a0dbf18997b475e62610",
        "bytes": 74132,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-090-v-280a",
    "revision": "1",
    "manufacturer": "TOSEI",
    "model": "V-280A",
    "label": "TOSEI V-280A 卓上真空包装機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -159.0,
      0.0,
      -228.0
    ],
    "modeledMaxMm": [
      159.0,
      375.0,
      228.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "94c193a0b2258d975646b3e66b961d81ccec91644924ff8e38061a3bfcfb2545",
        "bytes": 205900,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "50fdd3f3750dcf47657e9ecce0a53cf42f43dd25fdc2cd45afd98d5d7c7f0afb",
        "bytes": 120756,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "24e7742f41c20fdb6d2d0a2c60ea6be7c5fd9ffda022ab2c394b8dc8e84ee240",
        "bytes": 65932,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-091-rch-120",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "RCH-120",
    "label": "愛知ディスプレイ RCH-120 袋詰め作業台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -250.0
    ],
    "modeledMaxMm": [
      600.0,
      750.0,
      250.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "bd59aee671209d9930cb29560e7ebd1883c43f66edbb5d2945365bb9a27134a8",
        "bytes": 62448,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "532c06b16f6371ee20b837e5c9e01755a6ef0eaa963efc5942d086a3d0d61d94",
        "bytes": 60040,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "4d69ebdfb79bb940fc6b80e321c653111e2bf7917289b956efa7bb69bbe14ca5",
        "bytes": 42020,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-092-lnc-120rx-sc",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "LNC-120RX-SC",
    "label": "フクシマガリレイ LNC-120RX-SC 舟形シンク一体型冷蔵台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -313.3
    ],
    "modeledMaxMm": [
      600.0,
      800.0,
      313.2
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "91b3c1ae558fb9ed9f0a2da36a432b3adbd4072f493b82e1b4b71cbe73c02c72",
        "bytes": 184508,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "8b098d28573f60fc36e1f7e835afb068f78c4fa9ea70e0cda465b09966bfa6d3",
        "bytes": 105804,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "2880ad331b2bed2f48b8e1dc4e75bbb686dc9e91d9202bd0692d03da585a2ca6",
        "bytes": 74484,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-093-mch-100",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MCH-100",
    "label": "マルゼン MCH-100 箸殺菌庫",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -155.0,
      0.0,
      -270.0
    ],
    "modeledMaxMm": [
      155.0,
      580.0,
      270.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d799e996ed0d4cc531dab48a0f32731260a417ed1144c2273cd251dbfbaad5aa",
        "bytes": 149392,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "7b16f26240c76d8f55f22e3011f913cea943976f0d9e9871315d1e8989a6c65e",
        "bytes": 89832,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "438f28d96c8247ad46dde087b97a9ac6784410fc58154fa3a2695e85436e1cff",
        "bytes": 70460,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-094-rfhc-1200nj",
    "revision": "1",
    "manufacturer": "R.F.ヤマカワ",
    "model": "RFHC-1200NJ",
    "label": "R.F.ヤマカワ RFHC-1200NJ ハイカウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      600.0,
      1000.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d5c81f50ec8c8e04dce3ed7f3545afb4267b03e8032dc311cbd39ceacff95e7f",
        "bytes": 41408,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "f3e0bf7da92f1de817c94b54007f98a59138cf2f9b8ee9168c47b226edc187b1",
        "bytes": 31564,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "e978e4827b36333cb1d1ef3a61b186cc2b2eac3d6f30bb763542ecf8e492b152",
        "bytes": 12344,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-095-hp-10n",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "HP-10N",
    "label": "中部コーポレーション HP-10N 球根皮むき機",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -250.0,
      0.0,
      -242.5
    ],
    "modeledMaxMm": [
      250.0,
      622.0,
      242.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "75d82b847b7273155e78724d30ccc2d6b6cf99e80e0b258984f318f5e2d986a3",
        "bytes": 223684,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "b0fd9bebda85b4e14673ed2af7684fdfbbd2558c10247bb16946acab05bbe37d",
        "bytes": 102988,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "2d35c03a5718b48de8cbe7b8bae6ba25befeec87abffc73495e6978b6a716fa6",
        "bytes": 59932,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-096-square",
    "revision": "1",
    "manufacturer": "Square",
    "model": "Square",
    "label": "Square ターミナル（日本販売機種）",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -43.2,
      0.0,
      -71.1
    ],
    "modeledMaxMm": [
      43.2,
      63.5,
      71.1
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3774bfd33e13fd4e7ce65f92a682b1eea52d0988dc4fab94e8103fd58516669b",
        "bytes": 27112,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "db40005d843ba9f4c122e5fe34cfcb4baa182d5929cb626545d1cd55aecdb5c2",
        "bytes": 20864,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "7e63b774d37b7525936008f373ea1d6a3b0b0003864b76709d050dc92dda5650",
        "bytes": 12164,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-097-hj-3a",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "HJ-3A",
    "label": "中部コーポレーション HJ-3A 手動柑橘ジューサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -100.5,
      0.0,
      -107.5
    ],
    "modeledMaxMm": [
      100.5,
      500.0,
      107.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b469636ca58e689956a683f0519ced37e9c657a0cd68bd18826f01933a82e625",
        "bytes": 131560,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "10a418ee2ce80b7c52ac16c6eb8fe802e8cb22714267f616b24c782b2f77eb74",
        "bytes": 68972,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "955aa2db10efb09dfd44a58cb062fb8f11ad751a6566c818f5871a406c6d3524",
        "bytes": 37740,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-098-dm-d30b212",
    "revision": "1",
    "manufacturer": "EPSON",
    "model": "DM-D30B212",
    "label": "EPSON DM-D30B212 顧客用表示器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -65.0,
      0.0,
      -50.0
    ],
    "modeledMaxMm": [
      65.0,
      68.0,
      50.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3c3f52f1de34a304cf2c8bcc9d8e5617cd274b34c2393f485d5ac532c3340f5d",
        "bytes": 44124,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "86b25dc4d11b2e63931b9ba4688f8606187d9392d2734964ddf4d7622b16a87b",
        "bytes": 32780,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "7ae9385f68851ad72a80acfd7d3acd0806d8f2d6a5b2f2df4d1eb109665d20a4",
        "bytes": 20584,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-099-ci-7548ae",
    "revision": "1",
    "manufacturer": "日世",
    "model": "CI-7548AE",
    "label": "日世 CI-7548AE ソフトクリームサーバー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -240.0,
      0.0,
      -402.0
    ],
    "modeledMaxMm": [
      240.0,
      908.0,
      402.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "92fb7201932ad157c8754581c66d79f2460dbc55501a5e72cd6670b792327b8c",
        "bytes": 303368,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "df7f09fcb06ebe8e06b9c09cf80a943c2324ee18c71a0884b44384b0fac5b51c",
        "bytes": 141152,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "3c52307d122a0418dee0e9d637e63adab5cb3c2ae751e6f79a737792fc9f4dc8",
        "bytes": 104880,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-100-td-2320d",
    "revision": "1",
    "manufacturer": "ブラザー",
    "model": "TD-2320D",
    "label": "ブラザー TD-2320D 感熱ラベルプリンター",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -59.5,
      0.0,
      -112.0
    ],
    "modeledMaxMm": [
      59.5,
      158.0,
      112.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0663577d89bcbd331e2e70cdb63475b1829730096a8697c81bf736068fe94a90",
        "bytes": 64556,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "54531adc80705b725cbb0e89fe1ec7879569d52bb18b9b99b5a608a4f6da90f5",
        "bytes": 41604,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "c549d1ccbe43fc463f5048bb180f24d7555a121b1d1ae788bee0f5b285832b52",
        "bytes": 22016,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-101-dic-10a-p",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "DIC-10A-P",
    "label": "ホシザキ DIC-10A-P アイスコーヒー二口機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -290.0
    ],
    "modeledMaxMm": [
      200.0,
      670.0,
      290.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "15b817cfb5b7097f91b8728b4f4114ad42a3efef590b16b7e71482a9f19e1b7c",
        "bytes": 189824,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "f3db5dc50f543184314ab115be93da11dc7ef524fe2b4acc8be3e535ed264c41",
        "bytes": 137388,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "009e0fe0354b8eeef2200c2b7df915f74cf025f71842b2e38679f1c8e11af2a5",
        "bytes": 107568,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-102-dl-1htf",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "DL-1HTF",
    "label": "ホシザキ DL-1HTF みそ汁専用ディスペンサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -150.5,
      0.0,
      -250.5
    ],
    "modeledMaxMm": [
      150.5,
      662.0,
      250.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9210ab59bc1516e5689289308d4c53759ffcd576e5f4c849870c76b8bb717a71",
        "bytes": 165060,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "e72cd43d8570c467b020397756f87b9195a0d9ceab19d6c64b5f93a1dced97d9",
        "bytes": 104632,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "e82619a8cfa5ec7ef5eba312534be74bf5fdb65a946d43a4ab5e1541a21a5cf7",
        "bytes": 88224,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-103-mews-ca600",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEWS-CA600",
    "label": "マルゼン MEWS-CA600 45L電気スープウォーマーカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -315.0,
      0.0,
      -323.0
    ],
    "modeledMaxMm": [
      315.0,
      835.0,
      323.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "aadc04cb6fc9cf506a2de13a34586b87b5c009e8532333209c40f54e424f5113",
        "bytes": 317416,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "dff9374d27b8f55932ac1007c139a8cda9018d77e3e651fe19daebc6fd13bef6",
        "bytes": 161372,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "36ce18b501d4e48befb37f5a7d3309920cb44b4f64388fdf1d17c14412ffc1be",
        "bytes": 112320,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-104-mjd36m",
    "revision": "1",
    "manufacturer": "スター精密 mJ-Drawer",
    "model": "MJD36M",
    "label": "スター精密 mJ-Drawer MJD36M BK キャッシュドロア",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -165.0,
      0.0,
      -177.5
    ],
    "modeledMaxMm": [
      165.0,
      104.0,
      177.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d4a5f72a4e07e66000e81b816901277e8e592cb466fd2c96ad25cec43dc8c6da",
        "bytes": 44876,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "9ef467b434f83b41ea3537b66d5532fc07551caf37bf626ecf017feec19e6575",
        "bytes": 32456,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "e23ef7c9eb0fc1dbd8aa2aea43e6890ebd5812d9f8c1fba3ec26a93e97320853",
        "bytes": 24364,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-105-msd-k4838h",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MSD-K4838H",
    "label": "マルゼン MSD-K4838H 埋込型トレー保温ディスペンサー",
    "physicalMode": "embedded",
    "admission": "reference-only",
    "modeledMinMm": [
      -285.0,
      -645.0,
      -215.0
    ],
    "modeledMaxMm": [
      285.0,
      35.0,
      215.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0371d6bc8e7f6a4fbd7e4c89e366981c1cbdc7ac8be945d468f376211b742a65",
        "bytes": 375620,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "cc55991fe3b71c4ff41e8d21e645c6f824cb2360badb0171a987ef52d7a9ab7b",
        "bytes": 194272,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "e0197cbbd30bbffb0b1b066ae9128f7c22004059695fae205af72e5c5252b607",
        "bytes": 160048,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "埋込取付参考。通常床置不可。開口・支持・施工・安全・価格は未確認。"
  },
  {
    "id": "native-106-61-801-71-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-801-71-1",
    "label": "ストア・エキスプレス 61-801-71-1 白 間仕切り鏡・ハンガーラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -235.0
    ],
    "modeledMaxMm": [
      300.0,
      1810.0,
      235.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "059b9351409aa4de1c0a46d4628eb3d572a5cf49184db745fb74ab0e41d1c1cf",
        "bytes": 122580,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "a7d4660bfa53fd758bf4ace29ac48a063a4be72b7cb2177d3ed50f1708724358",
        "bytes": 90196,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "f6c61dfafe4742bad856a2f65a3a22b680d8ae023ca67b38027bde9049df461d",
        "bytes": 62144,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-107-ds-189-700-7",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "DS-189-700-7",
    "label": "テラモト DS-189-700-7 飲み残し回収FT",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -160.0,
      0.0,
      -230.0
    ],
    "modeledMaxMm": [
      160.0,
      950.0,
      230.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "47a3199b391d61820ff354200c563c8286099fc56caee18aa2034961dc47b360",
        "bytes": 199496,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "258ff16c585c8deea4478f33591c9e15727f89303715d9320d03db711bf2d177",
        "bytes": 141728,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "9967e0123034c2daf8174ba12124a430729ce32d40c7a1942a65734a53c86ae1",
        "bytes": 107176,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-108-61-427-35-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-427-35-1",
    "label": "ストア・エキスプレス 61-427-35-1 白木製試着室W1170",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -585.0,
      0.0,
      -450.0
    ],
    "modeledMaxMm": [
      585.0,
      2100.0,
      450.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5401a533925e66510a907a2b462e5c0fde1381563d24652fbe1e44434e4a2a5b",
        "bytes": 28640,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "d246e61f827fc5abd0a3a93e49da7c50e47c45bb73b92ebfeae6dcf8c49df3ec",
        "bytes": 26808,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "33d1b0ae42a940e3ec91cc24a5529174a653478a286b6189f935d14ac6f668df",
        "bytes": 20884,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-109-mcf-075tb",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MCF-075TB",
    "label": "マルゼン MCF-075TB 卓上包丁まな板殺菌乾燥庫",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -365.0,
      0.0,
      -250.0
    ],
    "modeledMaxMm": [
      365.0,
      580.0,
      250.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7c8d55e41216eb5308a4c859b3ad438e056331e11162a37cb1938066a43570f5",
        "bytes": 193008,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "322262c7c11b18b7843caeda95300d44bb59240b63886de04677a8b5a8b33810",
        "bytes": 128180,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "5143d9395ecad4f1f288b4508bf2015fa0087b5a604cd9ca746ba16f6f8ea6e0",
        "bytes": 92672,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-110-mwdz-066",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MWDZ-066",
    "label": "マルゼン MWDZ-066 ドライざる受カート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -325.5
    ],
    "modeledMaxMm": [
      300.0,
      600.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2775b9ef8539c7ee6c22675dde4e507e6ee0bef07f867396cd7f84604ace8eb7",
        "bytes": 452228,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "cefb938940464ff7792d4a256037f4fe4f35ca1014df90fc2b27947885c043a2",
        "bytes": 229076,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "445c4502c7c346bedc5965c8d5db4b7ffd92af3053b4dc5afb155532d4cc29d5",
        "bytes": 132704,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-111-61-819-15-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-819-15-1",
    "label": "ストア・エキスプレス 61-819-15-1 黒スクエアスチール試着室本体",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -450.0
    ],
    "modeledMaxMm": [
      450.0,
      2100.0,
      450.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e39adbc78d474230d96499ce85533f31b07d766c022f46324b6ad79fe4c3f109",
        "bytes": 51696,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "a4b96dce31daba24153fbcf627624ab2f9a31c13e61098dc65ebebfa4010bff0",
        "bytes": 44480,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "02e51b26aa709c5c35aa7f9fb147c159b4d1747eb3380b9bc66cad4eab76a614",
        "bytes": 32976,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-112-10700002010",
    "revision": "1",
    "manufacturer": "カンテック",
    "model": "10700002010",
    "label": "カンテック 10700002010 トレーカート専用ゲート",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      300.0,
      1500.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "bd807680d334598ae7c737be31fc6a12b29313ba25db4555c30e4b91ff395037",
        "bytes": 93444,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "c3897285ec33ba62dd589e3d97a7c541d98a18c98981e89cf8931ea033e1370c",
        "bytes": 80956,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "b6fff464e44d250b89bfad02184ab02b9c9e3523b1fa5f712b56305fc3b539ee",
        "bytes": 68460,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-113-61-779-26-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-779-26-2",
    "label": "ストア・エキスプレス 61-779-26-2 黒4WAY角パイプラック",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -404.0,
      0.0,
      -404.0
    ],
    "modeledMaxMm": [
      404.0,
      1540.0,
      404.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "41933f116897b034dbbe3f59f428466eb80655aa1047f225f5b3dab93abb3a1a",
        "bytes": 72700,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "8f302c1bca2b6f560cf9c4bec170e189b34f4caaa00457a846f52e0a8b8f807a",
        "bytes": 58732,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "15143dfde96fef7568504d84152f8ef386bd15d9a6e0f626e66fc1b4edf908c7",
        "bytes": 51996,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-114-swa-600",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "SWA-600",
    "label": "テラモト SWA-600（CE-497-060-0）清掃用具収納庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      300.0,
      1790.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7d652339b0eb060729f074fcc76edfadbd514158adbd18824cd229d88982990c",
        "bytes": 180908,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "cfe73b201c3dd445a885db88c3a2f695ac997f1a0b4820085ebfb4a819611598",
        "bytes": 148384,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "efef7793060fec37bf14d0d5eff594177f11ff52228edbb8d4b11584ffb55c59",
        "bytes": 115880,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-115-61-801-80-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-801-80-2",
    "label": "ストア・エキスプレス 61-801-80-2 黒ロビーベンチ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      600.0,
      400.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "53419fa71a3d2d601292ce6e27cb8e3594281abcbdd06e4d1b88522fa683c999",
        "bytes": 34976,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "df376c2d38abecaf92a7864d3759e1d44e0ce7d9b77b21af694ec8f88380be45",
        "bytes": 22588,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "e0e3e818befb0b0181d97a45988487def11e29768ad031eb5b8fed8452e9d2e8",
        "bytes": 15312,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-116-ph-400nrc-w",
    "revision": "1",
    "manufacturer": "サラヤ",
    "model": "PH-400NRC-W",
    "label": "サラヤ PH-400NRC-W（52116）壁付ペーパータオルホルダー",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -127.5,
      0.0,
      0.0
    ],
    "modeledMaxMm": [
      127.5,
      180.0,
      110.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9fe06eb9d8f7efebc6bf6e3c43d873da7841c9e8c15c87644cb9aa8751ec3054",
        "bytes": 88992,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "36d8c1d81c7c6260563c943eca7dfb6cddff309414aa9053a517588a2e29cd41",
        "bytes": 60520,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "0132134aa344e5fd56842186243899ffc7c34166af8d1d99277efa85773ad958",
        "bytes": 41304,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-117-md-8600s-phj",
    "revision": "1",
    "manufacturer": "サラヤ",
    "model": "MD-8600S-PHJ",
    "label": "サラヤ MD-8600S-PHJ（41934）壁付石けん液ディスペンサー",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -61.5,
      0.0,
      0.0
    ],
    "modeledMaxMm": [
      61.5,
      266.0,
      100.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4e36af58886fa165b9478bd8fd8cf0bf81e95f96a32a339b10549f01bddcf8f8",
        "bytes": 93996,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "3b13ddedc7ce0196f98c13762757b4fd502bad0ef518c27c59b0a64673f64566",
        "bytes": 65324,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "c839f76823956ffdf3a683a25b3a3d56a0272a92fde5cd87731073946311bd1d",
        "bytes": 48136,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-118-sk22a",
    "revision": "1",
    "manufacturer": "TOTO",
    "model": "SK22A",
    "label": "TOTO SK22A 壁掛け掃除用流し（陶器本体）",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -280.0,
      0.0,
      0.0
    ],
    "modeledMaxMm": [
      280.0,
      635.0,
      456.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "1eaea8036462bb1d879f5cda62cee4f2c5f06f58ff7725ac83ef29807a40836b",
        "bytes": 48932,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "613ce1101e8160dfb0036ec1edd557055df6e08a21e49ea8370a28fa4eecc1d2",
        "bytes": 34224,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "d1accd6ec8ea4c12556641a76eb2a74dc151d2ab0b0e7ac3956e0cac64d26beb",
        "bytes": 21228,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-119-61-124-3-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-124-3-1",
    "label": "ストア・エキスプレス 61-124-3-1 白両面角バーパネルスタンド",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -225.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      225.0,
      1500.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3a10552c64fa55da7204d71412b6c09d3ddbffe9b51caf8692206d8ff2f52acc",
        "bytes": 58596,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "892b35bf6179da3bcb412707399c67cd4c6f63ddffed9b7187131786f3fb3899",
        "bytes": 54464,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "9657eb042bb5b387e9e2088b39e683941d9a59d5714edfedacc14b2cf098ccdf",
        "bytes": 47116,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-120-bs-sbk",
    "revision": "1",
    "manufacturer": "ぶんぶく",
    "model": "BS-SBK",
    "label": "ぶんぶく BS-SBK バッシングステーション",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -482.0,
      0.0,
      -210.5
    ],
    "modeledMaxMm": [
      482.0,
      1300.0,
      210.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a037b7cc4194b9e232ca1a665232c85abaf40b5c436af04b93ad3df26088cf5d",
        "bytes": 259336,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "66cb9bf36786108deeafcf9019f30d9d8ca1850212143d89077293a19bd10970",
        "bytes": 182096,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "5b34fe0d82d29128e47e290888b0931441d1105a317ba65ccd138703d876f207",
        "bytes": 156268,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-121-61-842-17-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-842-17-1",
    "label": "ストア・エキスプレス 61-842-17-1 ライトブラウン両面ネックレススタンド",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -100.0,
      0.0,
      -25.0
    ],
    "modeledMaxMm": [
      100.0,
      335.0,
      25.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0e75fa6d87bf6299025e4d8a286971e7527e032203fdc1a48beb782b6c3356e3",
        "bytes": 111176,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "d8ffcc39945480ca96f7451517575caaa64954fab353415226cb2b5b280672d9",
        "bytes": 74184,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "b4250b71a3fe9df302d1f1f1a4768607463a8a874887bde6ff67d70fdc52998b",
        "bytes": 33372,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-122-gs3-nx15h",
    "revision": "1",
    "manufacturer": "ホーコス",
    "model": "GS3-NX15H",
    "label": "ホーコス GS3-NX15H シンク下床置グリース阻集器",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -235.5,
      0.0,
      -150.0
    ],
    "modeledMaxMm": [
      263.5,
      207.5,
      150.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2c1becef6f47f226ea92e1fc7667ef65cacaeb1cf149ead5eaeed438247f8d2a",
        "bytes": 375472,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "f3a182dabe6368196e51ba452cca51a79e61268e31344326c03afad2101a9001",
        "bytes": 195260,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "63f2c287d1a86e3621115f8898f83b11a5ae3b16f72faf38e41a522a1f00e98c",
        "bytes": 82848,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-123-61-162-6-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-162-6-1",
    "label": "ストア・エキスプレス 61-162-6-1 卓上アクリルメガネディスプレイ",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -75.0,
      0.0,
      -75.0
    ],
    "modeledMaxMm": [
      75.0,
      360.0,
      75.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f6c9d5f99555cc91046f1b37c7a15e9c39a62eabfab371ab0ba66e93ea0597fc",
        "bytes": 28616,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "08cd1a5c5b494273ba3648433c2874b18e32fbb382255a2bceab5a81d86f03ce",
        "bytes": 21260,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "a58bc139a5c1021beac97a1f20d38d7dc718550fd80ad825a426ab8437f091b7",
        "bytes": 18184,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-124-ehpn-ca6s7",
    "revision": "1",
    "manufacturer": "LIXIL",
    "model": "EHPN-CA6S7",
    "label": "LIXIL EHPN-CA6S7 小型電気温水器6L",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -87.5,
      0.0,
      -145.0
    ],
    "modeledMaxMm": [
      87.5,
      447.0,
      145.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "424e3fdb295835c182d834eb1b6433d220886132cf30bb4b3243e643ae16b73e",
        "bytes": 115800,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "eeb20182bb1fb38dbc36e203246234a99ff02281cdd9f197a117f5a511420ff0",
        "bytes": 86304,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "0d190ffb1a0e78369ca3c3b719184062798b9137cdb28f44db264c11faa9dece",
        "bytes": 68532,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-125-61-427-65-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-427-65-1",
    "label": "ストア・エキスプレス 61-427-65-1 オフホワイトリング差し付き接客トレー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -132.5,
      0.0,
      -95.0
    ],
    "modeledMaxMm": [
      132.5,
      20.0,
      95.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "571a392d0385485fa1e6113c89b5c6ebe8ed0a147ab54f7299fd8c6c775a0034",
        "bytes": 40264,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "356fb5249a96dbcd17a43e4d4643417749131c0bc8cf8e318d8f6212c6d9317a",
        "bytes": 22832,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "d311843f3dbee2c88e5f7c5b8e8b0cdb3ac62b1e31f09ad423d4bba547a9c8a9",
        "bytes": 13980,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-126-61-810-2-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-810-2-2",
    "label": "ストア・エキスプレス 61-810-2-2 白木製卓上ミラー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -100.0,
      0.0,
      -45.0
    ],
    "modeledMaxMm": [
      100.0,
      320.0,
      45.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8dac8307cf20b5985e0a2ae51080c25d56a8ee3625cfadd9af66dde9c57d6870",
        "bytes": 34596,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "be8a6c2171420bde4c3a29f3af29bd5045da19190e24e0b10fb87f8800404753",
        "bytes": 29492,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "5ead2936002e1accde5f8527590b9f84faa4f65fd8bb9d3e05c935b7084051fe",
        "bytes": 25160,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-127-nfx-lc",
    "revision": "1",
    "manufacturer": "メイスイ",
    "model": "NFX-LC",
    "label": "メイスイ NFX-LC 業務用活性炭浄水器",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -55.0,
      0.0,
      -55.0
    ],
    "modeledMaxMm": [
      70.0,
      303.0,
      55.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3e9f933825ee81d01aed57371c381e4a79c95b8a9fa9f5a1bd8d2d4f224707d0",
        "bytes": 148356,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "cb8be870ad1d5ab545499a8f9e771b165b80da1d721756345fe2de0996193a56",
        "bytes": 53304,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "dc2414e0272644503676359b353cb98de6994b7a812f71b089aa8868411620b5",
        "bytes": 31764,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-128-ct-90a",
    "revision": "1",
    "manufacturer": "ホーコス",
    "model": "CT-90A",
    "label": "ホーコス CT-90A グリスフィルター洗浄槽",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -312.0,
      0.0,
      -150.0
    ],
    "modeledMaxMm": [
      429.9,
      805.0,
      150.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "35d1120efc4d02d1f434a4955bb48e7fa56ea0f80ab1ff83fc3657cc15f5bbcf",
        "bytes": 142268,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "41c8a78743633e27e5839274193ca0513f7ccce95788ec0022e6f93950f4652b",
        "bytes": 82588,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "69c6d6e80d21280d409ca61bbb255392c2a67a3893d1bf077e257ba9df4cbaa0",
        "bytes": 52688,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-129-61-780-2-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-780-2-2",
    "label": "ストア・エキスプレス 61-780-2-2 アイボリーアクリル3段卓上陳列台",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -175.0
    ],
    "modeledMaxMm": [
      200.0,
      330.0,
      175.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9b86d89eeda980b19aca92619a491e2da739116bf0f34493f8695b026617b294",
        "bytes": 19824,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "9b86d89eeda980b19aca92619a491e2da739116bf0f34493f8695b026617b294",
        "bytes": 19824,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "9b86d89eeda980b19aca92619a491e2da739116bf0f34493f8695b026617b294",
        "bytes": 19824,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-130-bcs6-1235s",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BCS6-1235S",
    "label": "マルゼン BCS6-1235S ステンレス引違戸吊戸棚",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      0.0
    ],
    "modeledMaxMm": [
      600.0,
      600.0,
      350.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f4cc84463d4a269179631a391af741254b7982cb396758563a3f7fba3776e8c3",
        "bytes": 62712,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "8baea55aab9ccc5db18cb66f248b963c5aa54a7f3b8f8cd0fba0a1926d8775f6",
        "bytes": 56676,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "cff9d8e8263300dc913bddae9e48eb7acc7d97c3fe86344fc7f289de381426c2",
        "bytes": 44316,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-131-61-797-42-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-797-42-1",
    "label": "ストア・エキスプレス 61-797-42-1 木製トレー付き白ワゴン",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -470.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      470.0,
      905.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9bd005badd8bd744c1b75b2a50a8abdb254fbd8acd91dd779f42d7ea30dc0866",
        "bytes": 81652,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "faeb718909a8f129cc47784db8779a83e4a341cf91af96a3545f517ef8e569c1",
        "bytes": 76080,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "d633f8b414480409a8f0655a20edd37a9e04291be26cd473cbe1a427a79dcfbe",
        "bytes": 50568,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-132-bhd-126n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BHD-126N",
    "label": "マルゼン BHD-126N 引出し引違戸付調理台 BGなし",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      800.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e8913a9ffc9c42198fc8e5d48d7f817d0ffc6ea2b4ebe81dd05c4adeb9c029a4",
        "bytes": 151760,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "0e403156502afbd031e8f33e9809eb0f91e218aac882fa155cd6f4335ad7d58b",
        "bytes": 133676,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "85c8be2f3c92f49382508e0238a02ff7a505c12aa2694b6d314d0d376d65bdd3",
        "bytes": 97036,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-133-61-838-9-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-838-9-1",
    "label": "ストア・エキスプレス 61-838-9-1 黒三方枠付オープンレジ台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      600.0,
      1100.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4b0dce904272961128b42f8d1baf042193767a0699ca99426421053d3ddc5aae",
        "bytes": 128864,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "38bfe9eb387fd273aa63e728053826e3a4c69b2bb2813bf257938a3a6b820826",
        "bytes": 102756,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "f21191d701959060dc4105e5750218daa338e55802455caa82c60919e150e42a",
        "bytes": 43648,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-134-mj-1003",
    "revision": "1",
    "manufacturer": "メリタ",
    "model": "MJ-1003",
    "label": "メリタ MJ-1003 コーヒーノックボックス",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -88.0,
      0.0,
      -94.0
    ],
    "modeledMaxMm": [
      88.0,
      120.0,
      94.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "dc5281aa72887e74bacaf0fa563073e3e1a82fd45a136efc1e49e9a619eddf2e",
        "bytes": 144164,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "a3993f522b788d5c31d5d4e8a87576f1881b2ad667bb58cd8227056bc4258361",
        "bytes": 82920,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "2b9dbb81a71dcdd8f4764af05628324c1769360d4654e82093be45cf374266be",
        "bytes": 52276,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-135-61-63-5-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-63-5-1",
    "label": "ストア・エキスプレス 61-63-5-1 クロームシェルフワゴン",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -453.5,
      0.0,
      -228.5
    ],
    "modeledMaxMm": [
      453.5,
      1281.0,
      228.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "64ce7f689b81eaf773d574d6f391484277bdc4a9d46e4fa26c0bdcac95e46d0f",
        "bytes": 648056,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "5b5976e2eb59a5d68a29ddb1f629099e267ba397122638e946247f2d7f145fb3",
        "bytes": 367292,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "far": {
        "sha256": "cbd1d1804f8bf584d05ecf7ad54e65c004c3c60a02872d8d11bca23b4e3d913e",
        "bytes": 114440,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-136-to-692",
    "revision": "1",
    "manufacturer": "スギコ産業",
    "model": "TO-692",
    "label": "スギコ産業 TO-692 / TA2460 壁掛角盆ラック",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      0.0
    ],
    "modeledMaxMm": [
      200.0,
      300.0,
      82.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b44f491cad5c8c3b654d93b41a904a35fcbd4a27537135d8ba23042632134a11",
        "bytes": 234392,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "e6a1004f838f5d6925103d10b7864cbaa6db27405703b6f714d83012cb8690b2",
        "bytes": 87156,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "91e218cb1e538e343d59c40361b37d4c95469ba9d7b3ede307322753ce256e11",
        "bytes": 35792,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "壁付参考。通常床置不可。取付・壁強度・施工・価格は未確認。"
  },
  {
    "id": "native-137-61-797-72-12",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-797-72-12",
    "label": "ストア・エキスプレス 61-797-72-12 レジ袋スタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -165.0
    ],
    "modeledMaxMm": [
      200.0,
      1350.0,
      165.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6ca0dd57e8e18a0a46ce04e7b46af4ca02bbcfbadc81840d89b51cb3f7ff912c",
        "bytes": 121920,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "5eaab2cb6beb6cd9e4dc8964ae8de3ae188d269a3f8cf3c093d69e91b85ccd55",
        "bytes": 86228,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "fdf07b14ad0bb2bf53376b2c9759b08845f8cc82a8dd8675a4f7c854726a9973",
        "bytes": 82380,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-138-jre-613",
    "revision": "1",
    "manufacturer": "FMI/Blendtec",
    "model": "JRE-613",
    "label": "FMI/Blendtec JRE-613 ラピッドリンスステーション",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -105.0,
      0.0,
      -267.0
    ],
    "modeledMaxMm": [
      105.0,
      200.0,
      246.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "21a7ea87096f8c7a66e9b0f89d43744deecbc6048eec98d08d18c2b4b5b41835",
        "bytes": 111880,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "6fffd1522eba02a2ee2e6ede68262f56886c931fe8f81a97330d979e82e041c1",
        "bytes": 65644,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "634d4ea1457398c93707d4c342b6c2528d69833bcb54146f3f5d7aca0780688d",
        "bytes": 34424,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-139-tcd-60w",
    "revision": "1",
    "manufacturer": "太陽ビルメン",
    "model": "TCD-60W",
    "label": "太陽ビルメン TCD-60W 33L脚長カゴ置き台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -250.0,
      0.0,
      -182.5
    ],
    "modeledMaxMm": [
      250.0,
      485.0,
      182.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "421e6d9c9f37f3e90b91e00e4d083c6f832653ec475742ab6f93e795cb84c9b8",
        "bytes": 151064,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "fc544e208b013e2902c68599db1240bc9af9b12a6cbca9ae45019ee19ed661b9",
        "bytes": 78908,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "5598a71ec075aa648d5300e45f89f7e205a7d16ffb05ddd600219e43adb8c0b5",
        "bytes": 67568,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-140-ibs37148",
    "revision": "1",
    "manufacturer": "Cambro",
    "model": "IBS37148",
    "label": "Cambro IBS37148 可搬原料保管容器 140L",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -375.0
    ],
    "modeledMaxMm": [
      275.0,
      710.0,
      375.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "29df4426e9d33a16112a91ecbe4cf2d891dd896bf2c652ffcd3f46f74bd9286d",
        "bytes": 255532,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "5e1b7908704d49f3c2d659ea6992e89583618519fbdc6a3eb4a77aaac3ab9b86",
        "bytes": 155680,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "181ccb6203585c7a6851a4ef53e74186e13fafac6a7f7f255f7a9ee2d3172f27",
        "bytes": 100976,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-141-swd-35",
    "revision": "1",
    "manufacturer": "太陽ビルメン",
    "model": "SWD-35",
    "label": "太陽ビルメン SWD-35 ベージュ33L買物カゴ",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -255.0,
      0.0,
      -182.5
    ],
    "modeledMaxMm": [
      255.0,
      245.0,
      182.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f754e29390f3cd70ce70a4691963ed28426b55838727c3a87d9d8db94c21ed17",
        "bytes": 284124,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "12200e2129bcfafb2b30c5df07e18f770660b74afe1f4e03a99168493c5c62f8",
        "bytes": 156372,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "4bfc66ff85efc77373e081714bacc6857937fe41cd9283d887822d4a9dd699db",
        "bytes": 85032,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-142-mrw-d7",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MRW-D7",
    "label": "マルゼン MRW-D7 ドラフト式水圧洗米機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -200.0,
      0.0,
      -217.5
    ],
    "modeledMaxMm": [
      200.0,
      1010.0,
      217.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c965955d9097a3486572638630e720fa4df146fe033a36f5952a16cd2da370f7",
        "bytes": 305104,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "6d083ac37af9b0921deaf253beec61aa211d29773f279f2cb08cf5058e37b19e",
        "bytes": 144164,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "ce8885a429fb0476b9717e465aa6e221cc72d7048da3bc9ad1c2c5907406d1b9",
        "bytes": 75704,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-143-61-817-34-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-817-34-1",
    "label": "ストア・エキスプレス 61-817-34-1 深型ショッピングカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -271.0,
      0.0,
      -423.0
    ],
    "modeledMaxMm": [
      271.0,
      930.0,
      423.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a83785930400f2f761aeec8149db7e748b3493441c1fa09e9c7633742a545848",
        "bytes": 676180,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "df9b81b5a61fccce815554a417194d720ba12eb876ce8a2e45e1941649087110",
        "bytes": 341264,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "far": {
        "sha256": "1ecfe46b760ffdaeee05bbf090a2e35cb4d75735b60f3c6b01121cf65d3d7cba",
        "bytes": 206812,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-144-hw-60kcwp",
    "revision": "1",
    "manufacturer": "A&D",
    "model": "HW-60KCWP",
    "label": "A&D HW-60KCWP 防塵防水台はかり",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -165.0,
      0.0,
      -308.0
    ],
    "modeledMaxMm": [
      165.0,
      752.0,
      308.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "48778a4bd25626a6f7b4c077e7494184c79dadad4ad25643e998f5bad58cc74a",
        "bytes": 197028,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "3773e3e5ac9f983f31b0bf577c8fdffd377d6061322fbcc0b5be7acb5cd6ff14",
        "bytes": 133616,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "5407f7babdc0fc02c677b4cd735adb2621e1602ec7936510df5773ff61d23823",
        "bytes": 95740,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-145-61-813-48-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-813-48-1",
    "label": "ストア・エキスプレス 61-813-48-1 カート収納庫D1200",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -360.0,
      0.0,
      -600.0
    ],
    "modeledMaxMm": [
      360.0,
      570.0,
      600.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "08a5a7a61a982ea062e48ab5809d0dd42603bee5de1334d2c418840895c5fd13",
        "bytes": 96272,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "0fd6a5095ecbbd2d1c93e9606a716cbe3a5d7d1d6be57b2b6e18d20eef2f06c3",
        "bytes": 59196,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "80af0227ac9afd5a096d901a731c6c436a68f687b1b28a90fcc5fcbe2a4911e4",
        "bytes": 51936,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-146-adcsc480",
    "revision": "1",
    "manufacturer": "Cambro",
    "model": "ADCSC480",
    "label": "Cambro ADCSC480 可変式食器保管カート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -343.0,
      0.0,
      -343.0
    ],
    "modeledMaxMm": [
      343.0,
      807.0,
      343.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3d7636cf433a6dd8ba76786f47d2cb37d2344496294204ef57ac679e4664918f",
        "bytes": 394624,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "8fb30139ac496652578f94b55bc52db061559f10808085f83073704e0a662470",
        "bytes": 256272,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "5b06bf82a5878ececa2779350bccb9e860f450cf7bf6463f9b3b5fc68f728ad3",
        "bytes": 180444,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-147-rsd-60nh",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "RSD-60NH",
    "label": "三洋スーパースタンド RSD-60NH くず入れ付レジ台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      300.0,
      800.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "26d6f56168beaab51d965243ca0a5095cc981038ff121769ad6fda945d4eebbd",
        "bytes": 60056,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "mid": {
        "sha256": "6bcbedbc3c8352e9f59b2d419b8f62d0614422a4e202c0fe30e16bd63b5fe921",
        "bytes": 50928,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "3555fd53817fcfc9a453c8cbf28c1af77f50494439f4a55561a04458bdf8f29f",
        "bytes": 45480,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-148-ics100l110",
    "revision": "1",
    "manufacturer": "Cambro",
    "model": "ICS100L110",
    "label": "Cambro ICS100L110 黒 可搬保冷氷容器",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -285.0,
      0.0,
      -385.0
    ],
    "modeledMaxMm": [
      285.0,
      730.0,
      385.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "94eb5ea741a4d6c792fb92e683acab77261d24c6eacde5063d81416ef88134fb",
        "bytes": 439748,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "2c92f5725f5ecaa329a1a91df9435b6638f575a7583e46c3dc7a892895a59859",
        "bytes": 268896,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "90e3d40dee72c02e50a1ede252a3902d87ceb31c6f8fab1fe6644bc4ec37bc09",
        "bytes": 183220,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-149-cvp-b90",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "CVP-B90",
    "label": "三洋スーパースタンド CVP-B90 CVSポイント台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -462.5,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      462.5,
      820.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c5615d187a6242a9378d132deb38a010726f00d0e955c5af139c9e9b067a2c7c",
        "bytes": 651216,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "4c779993a55b5f781a5b7f63c26474ccd71d50e9078cbebdb1a17ef1970c15cc",
        "bytes": 241544,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "1216b23b225b42bbc87004ad7d2d31c31495e4190b247c6d55a8638ca397022a",
        "bytes": 114800,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-150-cvp-cb55",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "CVP-CB55",
    "label": "三洋スーパースタンド CVP-CB55 コーナー型ポイント台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      275.0,
      820.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "23859d3ba7de676e4b57296aa71b74ecfecb1184ba54ae7519994257ab75b465",
        "bytes": 732484,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "7087ef99fd7b289391a23671dbbb26659d2b6dd4ab25fb415a0b0522a2fe1576",
        "bytes": 326608,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "e358af649f56df004abaad447939452b6cd80a0d715cfd65e6a4805282fdc5d2",
        "bytes": 162500,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-151-mm120a",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "MM120A",
    "label": "中部コーポレーション MM120A ミートミンサー",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -110.0,
      0.0,
      -262.5
    ],
    "modeledMaxMm": [
      110.0,
      418.0,
      262.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "adf42b76202247c167bab693f846d07e1edc8f0065cfec6eb3d9af17accacc9a",
        "bytes": 390360,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "39de587aa354ddc654d310c7c783b172372e4860ebe11c6a139e50a5fa235837",
        "bytes": 278372,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "9cfe3a67f7e4a61d581d722d9662f0326886a388a3cccc7e11f21103188f6084",
        "bytes": 66012,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-152-rfmr2-nh",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFMR2-NH",
    "label": "アール・エフ・ヤマカワ RFMR2-NH 木製マガジンラックII ハイ",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -145.2
    ],
    "modeledMaxMm": [
      275.0,
      948.0,
      145.2
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2e55467b835f7291bf5028372cbcc1c1dfac02002980e48a3ac0a813e2244c64",
        "bytes": 99764,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "edb74f71e4058ab4d4ec3b6ca18fa4c777a75baee9dd6f26972def89f9c291c3",
        "bytes": 60908,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "85bff19a75e28b760d086129a99803874fcebb63b6a7125f871ccca3459c0b93",
        "bytes": 52900,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-153-6056610",
    "revision": "1",
    "manufacturer": "EBM",
    "model": "6056610",
    "label": "EBM 6056610 18-8まな板立ドーリー",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -287.5,
      0.0,
      -257.5
    ],
    "modeledMaxMm": [
      287.5,
      700.0,
      257.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d16a58cbea47f317d8c667204309cffd223380b1a714debb030c6b065bfc4c88",
        "bytes": 200792,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "d39f852ba87efdef0f1f5339f92a51712eb27028e1af3960d0a820ebe2aaf18d",
        "bytes": 151152,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "2cb294735ba0ab2ab480635547b25e8750cc38eaa985c9c47736bdf81d83c7cd",
        "bytes": 96172,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-154-wkp-8565",
    "revision": "1",
    "manufacturer": "ワコーパレット",
    "model": "WKP-8565",
    "label": "ワコーパレット WKP-8565 カーゴプレスタ標準L型",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -425.0,
      0.0,
      -325.0
    ],
    "modeledMaxMm": [
      425.0,
      1700.0,
      325.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "faa1acbd899d0333579bda839d54d41b2cae7cad1cab4dbc6b0226009bcb6055",
        "bytes": 205032,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "fa7a1bea928d577837a67549f1fcbfda7fa9902549f2cede75bfea7c4a34a36b",
        "bytes": 138344,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "f4e63fba53cde17d4f77472c4d82bbbe1b963d1a265b73344c3c30cb2a3ecc7e",
        "bytes": 113156,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-155-mekn-2t",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEKN-2T",
    "label": "マルゼン MEKN-2T 二連電気たい焼器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -355.0,
      0.0,
      -290.0
    ],
    "modeledMaxMm": [
      355.0,
      355.0,
      416.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5f5e9c51c7e45a53fdd4bc3328799414fbd968adf8317d01a0f3b7338143d92c",
        "bytes": 477412,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "mid": {
        "sha256": "e23129bef8b95fdb9f71b46a4528c581a487837d4451f6b737cfb2b6a77dc984",
        "bytes": 294836,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "bc6b80d7a63413a4fe0910844f5e78a853c4ad40896cec54bf4c2c0be45fec12",
        "bytes": 212112,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-156-aol1844-4",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "AOL1844-4",
    "label": "三洋スーパースタンド AOL1844-4 軽量ボルト式バックヤードラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      600.0,
      1800.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "bf1653c6f0b3bbba72cf2b06b598d91ad6b81b840b575bc53ada96bffa2b3d1c",
        "bytes": 375984,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "f40ea634d94e439b107b14bd7d9e4b33cd55413deeccbffb77415dcc7779a00d",
        "bytes": 217492,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "far": {
        "sha256": "33c7daf795a2fbe6fdf43f081b6a2a82aee73f38c438088c5152330b8da5dbcd",
        "bytes": 59260,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-157-cm-360",
    "revision": "1",
    "manufacturer": "ニチワ",
    "model": "CM-360",
    "label": "ニチワ CM-360 電気クレープ焼器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -205.0,
      0.0,
      -205.0
    ],
    "modeledMaxMm": [
      205.0,
      145.0,
      245.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c25b41c3788c77a02cb403c317cc88a88136fd0762dc319fae77545ee91bce38",
        "bytes": 268752,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "5b13547bbe2bacf87c3b173da66c73ba9a9417626cea3d1d6bf1be4ede9f920b",
        "bytes": 211984,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "836001c9f5950f4a5540077c77f35be0b66527dc3266d995ee0a702ae7968413",
        "bytes": 118820,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-158-61-784-16-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-784-16-2",
    "label": "ストア・エキスプレス 61-784-16-2 2段足ブレーキ付運搬台車",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -380.0,
      0.0,
      -240.0
    ],
    "modeledMaxMm": [
      380.0,
      850.0,
      240.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d4bb32bb8ad4c2f148bd05c3de709ee64950fe0854483aa534e138637dd9642d",
        "bytes": 162792,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "f2e548c7eba480a8285326fa30bfcedc2e0f081011f9c2353f945c118372e77d",
        "bytes": 107352,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "1cd0463b356067b8216db42e068d39f8eb849c6aba8cd45b39a6e7e3af2ef74c",
        "bytes": 83752,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-159-hc-18c",
    "revision": "1",
    "manufacturer": "中部コーポレーション 初雪",
    "model": "HC-18C",
    "label": "中部コーポレーション 初雪 HC-18C(BK) キューブアイススライサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -115.0,
      0.0,
      -133.0
    ],
    "modeledMaxMm": [
      115.0,
      392.0,
      142.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "917e7a324c216328cba7d718ed258ac6f3864639c470be2703b61f1b092a0ed4",
        "bytes": 69308,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "d7f9399ec736ce4a175e1f7ce8c990d1815213682382e7d1cb1ccb67328282d6",
        "bytes": 49568,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "d14af1a1697f9cb0f80204c6f3f449460391e58aff9a1290c7844519a8623ab0",
        "bytes": 36616,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-160-61-779-63-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-779-63-1",
    "label": "ストア・エキスプレス 61-779-63-1 木製簡易作業台",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -225.0
    ],
    "modeledMaxMm": [
      335.0,
      900.0,
      225.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "563fbb86b879aabfa8f5d458c35b61f6cf6f4ee01073bc2dd9a4ed640a1930c1",
        "bytes": 85344,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "4927c39f839beee0b350f67748231b981602d0f65b45815fe6ebf284111095af",
        "bytes": 69620,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "88941fd75f72c5adab1d520c189fdfeea7251d8d3aa35d690b768ee1a781e194",
        "bytes": 61736,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-161-rs-1200n",
    "revision": "1",
    "manufacturer": "山金工業",
    "model": "RS-1200N",
    "label": "山金工業 RS-1200N 包装ロール材スタンド",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -685.0,
      0.0,
      -283.0
    ],
    "modeledMaxMm": [
      685.0,
      1548.0,
      283.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "cbf2d25e5704938c828d4198bbd34527ea3cef7b5240c952a4d1161b3f68798e",
        "bytes": 187892,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "010f7448726723262b1dbdb55bb13aa5bf1c9bf0a75abfd0e7eaeb2561af47ba",
        "bytes": 124164,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "6df9ed9d278179ec891fe60e0fac6cefb218fc500359d5d99906a2b85217c45f",
        "bytes": 63008,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-162-bw-076c",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BW-076C",
    "label": "マルゼン BW-076C 炊飯器台 BG付",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -375.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      375.0,
      950.0,
      327.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "340abdb81946acf1efd22f0d2ba6ceaaecadf2f81f14a865cc779e1c7ae9821a",
        "bytes": 149604,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "f8a2fca7fdea219c04b37db3c7e1cd6c6aff89aba87b6b4909bf9f74c273698c",
        "bytes": 95532,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "2a8d00f3653423f3db8f33728421a395f0f57169a5ce1b2d301a408717e09bde",
        "bytes": 59196,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-163-cld-23",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "CLD-23",
    "label": "三洋スーパースタンド CLD-23 検品・チェックリスト台車",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -197.5,
      0.0,
      -275.0
    ],
    "modeledMaxMm": [
      197.5,
      1000.0,
      275.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e09d2cb6a6a32b4ac03c22851cba162427cc596d946934f62d45fc6d230a7a74",
        "bytes": 53092,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "0bc57ed9884e563876964e3d73d9ad476b0b123ba4f7eb3703bec073b9eb7d79",
        "bytes": 50684,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "9eadbbe30fc271b570452a934e1056a42a1b6d2294211164bf1818c69cd19b5d",
        "bytes": 48284,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-164-muse-044t4",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MUSE-044T4",
    "label": "マルゼン MUSE-044T4 卓上ミニセイロ4口電気蒸し器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -195.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      195.0,
      283.0,
      240.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "db689265ed8338857bb203eb6c0b6657bd4fbf1f1ec388033694dde7b8b1c06d",
        "bytes": 160244,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "bcb52f76497d5394295ac1b58c266f7eedb504748e26a6039da6bdcb68bfdfcd",
        "bytes": 111496,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "far": {
        "sha256": "9c7117e408f3f3fb094735cca4fe70723aa9fc774c1bfbda878d495488e4b2b0",
        "bytes": 82464,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-165-lc-6001",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "LC-6001",
    "label": "三洋スーパースタンド LC-6001 ランバーカート",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -500.0
    ],
    "modeledMaxMm": [
      300.0,
      875.0,
      500.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7f3b87f3d5398586635edd524405f69aee966d230f524b683193043d8647b291",
        "bytes": 162092,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "596218d3c5606cdd00a4d716420ebe00ee49460ee3f264090482dc6dce2e320a",
        "bytes": 109464,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "f4e2276ae658f92fdd03529dacc04c4b0da9b21303d8c0d3ab53e4e118024350",
        "bytes": 102972,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-166-mpo-b066t",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MPO-B066T",
    "label": "マルゼン MPO-B066T 電気卓上ピザオーブン",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -280.0,
      0.0,
      -292.5
    ],
    "modeledMaxMm": [
      280.0,
      450.0,
      367.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0296a856c462b3b67822a64fcde272ce7d9c70c82a132ddf4ff01e53436a8767",
        "bytes": 207020,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      },
      "mid": {
        "sha256": "69c5237a4da391b21f95f1d90066b4350aebd036ae373c811841ae39cfc11da8",
        "bytes": 176696,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "51ea3342f6e46aaa8744e88d0223ad47a748f2c5dcb4f5ff59b5647aa311e4e5",
        "bytes": 142928,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-167-61-837-76-3",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-837-76-3",
    "label": "ストア・エキスプレス 61-837-76-3 脚付ガラスショーケース黒",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      450.0,
      1100.0,
      232.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0949b48d128b754d2943fc6fe6dda7f477ecd8cdec560516f152606c9ba7fa1f",
        "bytes": 73752,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "mid": {
        "sha256": "d23fbf505b9ada99e9bf7a91afe2705e051a3475f0dd62b08cb80990a4a5d5bc",
        "bytes": 58428,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "f2987b6d2f8c0db581d2cfcbf0c222715ed7b86b85884e1c3aebbeda3d3eac5b",
        "bytes": 55440,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-168-bka-bcy103s",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "BKA-BCY103S",
    "label": "三洋スーパースタンド BKA-BCY103S 書店中央両面斜面棚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -335.0
    ],
    "modeledMaxMm": [
      450.0,
      1500.0,
      335.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f006f248f13342e4faa463ad0242425086083d84ac61b194eae20071b17dda14",
        "bytes": 32620,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "f006f248f13342e4faa463ad0242425086083d84ac61b194eae20071b17dda14",
        "bytes": 32620,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "f006f248f13342e4faa463ad0242425086083d84ac61b194eae20071b17dda14",
        "bytes": 32620,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-169-mrep-h056",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MREP-H056",
    "label": "マルゼン MREP-H056 電気スパゲティ釜",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      275.0,
      1080.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "db8beeb53174c5ca185a0ffe282c5518b34360097c70b6798465da986ea8a318",
        "bytes": 1152116,
        "pack": {
          "sha256": "d6d8630f9b1aaac577b096c1d5430ba2535437bf496bfa796aea0dd160efa973",
          "bytes": 786128
        }
      },
      "mid": {
        "sha256": "74126f7b8459cedbe77dad36f521c534fc5a01653964907ac5dfe0fb0c352917",
        "bytes": 666984,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "far": {
        "sha256": "a11bb8edb728ad22de6182a590cb8de9b094d531204a15eb9a37e116d6aed033",
        "bytes": 415500,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-170-bkh-ns103",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "BKH-NS103",
    "label": "三洋スーパースタンド BKH-NS103 書店中置平台ストッカー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -550.0
    ],
    "modeledMaxMm": [
      450.0,
      470.0,
      550.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9c88505f8019e019e9255385be83f5706005eb3a5b49b6a4d5116466bc32e471",
        "bytes": 14200,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "9c88505f8019e019e9255385be83f5706005eb3a5b49b6a4d5116466bc32e471",
        "bytes": 14200,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "9c88505f8019e019e9255385be83f5706005eb3a5b49b6a4d5116466bc32e471",
        "bytes": 14200,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-171-bkb-bhn420s",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "BKB-BHN420S",
    "label": "三洋スーパースタンド BKB-BHN420S 書店壁面ストッカー付き独立棚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -462.5,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      462.5,
      2150.0,
      300.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a496d06ef203af37e8db9cd14b8e6f4e7f346e8e3845d2207161b9b165bc33ed",
        "bytes": 23064,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "a496d06ef203af37e8db9cd14b8e6f4e7f346e8e3845d2207161b9b165bc33ed",
        "bytes": 23064,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "a496d06ef203af37e8db9cd14b8e6f4e7f346e8e3845d2207161b9b165bc33ed",
        "bytes": 23064,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-172-mgzs-057b",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MGZS-057B",
    "label": "マルゼン MGZS-057B ガス餃子焼器タイマーなし",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -275.0,
      0.0,
      -415.0
    ],
    "modeledMaxMm": [
      275.0,
      1050.0,
      505.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "841ddaf25190c6844a145ebf3738a58a4498d707b192db2b6828efc377e19512",
        "bytes": 206252,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "8f156dab9abbce1a9d50b2e6ff5bb1a43c3b72c0e215ddf2e7eb010c6edea61c",
        "bytes": 146672,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "bb9943d95e39409e749170d01a1b5b19a2ae5b350430a6d89bbc415d3181bb07",
        "bytes": 119564,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-173-61-834-90-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-834-90-1",
    "label": "ストア・エキスプレス 61-834-90-1 ラテラルロコ灰木天板3棚完成",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -402.0,
      0.0,
      -209.5
    ],
    "modeledMaxMm": [
      402.0,
      1350.0,
      209.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6f5055212db1f04742fa69f7b64020de9e026f89f2cec20ce9480dc11f100902",
        "bytes": 38068,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "6f5055212db1f04742fa69f7b64020de9e026f89f2cec20ce9480dc11f100902",
        "bytes": 38068,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "6f5055212db1f04742fa69f7b64020de9e026f89f2cec20ce9480dc11f100902",
        "bytes": 38068,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-174-61-126-6-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-126-6-2",
    "label": "ストア・エキスプレス 61-126-6-2 黒4面回転ネット",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -274.2,
      0.0,
      -236.9
    ],
    "modeledMaxMm": [
      274.2,
      1650.0,
      284.8
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5d4de30a5532f2034d7ee7e92646a5e468603f2d08240ebcacf24cf11b5e778c",
        "bytes": 245936,
        "pack": {
          "sha256": "563accce4f299eef5a2cea777c7225228c945f3df5c313e3dec2438c5854f6e1",
          "bytes": 785894
        }
      },
      "mid": {
        "sha256": "14548203d2009916d4adf1bd2905880162a9e6ca4967ae184d16f396df840668",
        "bytes": 170344,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "far": {
        "sha256": "ed216429afb1bfc83502f9bd3217848b7c89b6563dd4321853cef5eeb3dc56f8",
        "bytes": 117472,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-175-nt-84",
    "revision": "1",
    "manufacturer": "ニチワ",
    "model": "NT-84",
    "label": "ニチワ NT-84 電気たこ焼器84個",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -350.0,
      0.0,
      -215.0
    ],
    "modeledMaxMm": [
      350.0,
      400.0,
      218.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "12a15765e485945c05e9fa9b8068ad06d2058bacbcecb3b6605fe9cb34e2f4f4",
        "bytes": 1043200,
        "pack": {
          "sha256": "a8fdab5e7d1465ed673c3b04e552ef722a92e668477dbb5976ce5e995df21d99",
          "bytes": 786247
        }
      },
      "mid": {
        "sha256": "2ea87b72314cb198a3a64a72cedc3d68c7a8f14f53c3b62bca4203d878e6ba81",
        "bytes": 597628,
        "pack": {
          "sha256": "bbf72307bdd8a6a6cbe6d2047798eb99e829763a5832bade242383a9f5038862",
          "bytes": 786034
        }
      },
      "far": {
        "sha256": "6e8cf7125fb345667e5dc046ece8744c21740615a1b0e697eb357bfb180a7e79",
        "bytes": 388360,
        "pack": {
          "sha256": "0f97ed837ed25b8ff41d41cd0487c655ded1f155be6880bb3196682a5e2bef77",
          "bytes": 785722
        }
      }
    },
    "warning": "支持面設置参考。床置不可。取付・支持荷重・電源・安全・価格は未確認。"
  },
  {
    "id": "native-176-ph-725",
    "revision": "1",
    "manufacturer": "ハヤミ工産 HAMILeX",
    "model": "PH-725",
    "label": "ハヤミ工産 HAMILeX PH-725 ディスプレイスタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400.0,
      0.0,
      -340.0
    ],
    "modeledMaxMm": [
      400.0,
      1704.0,
      340.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "76bbfeb7ed67a18acda7d9793cd5c1be50bb68fa2cc1edc79e1f320481aad8c3",
        "bytes": 131172,
        "pack": {
          "sha256": "1aab49590123152a1f4d93c6884118281b47f1d033c45bf20aee5ba394be1c16",
          "bytes": 785619
        }
      },
      "mid": {
        "sha256": "493d4bb6c1c23f55992f381311983d95790d384386fd3944d90a666adb864fa3",
        "bytes": 91092,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "d6949c4b8ea139158f2673983bea0f396593c8f353bff82901a27d0120bc922c",
        "bytes": 60888,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "床置参考。実据付・固定・耐荷重・安全・価格は未確認。通常配置は別の原寸・設置検証後。"
  },
  {
    "id": "native-177-cdwa-604",
    "revision": "1",
    "manufacturer": "ニチワ",
    "model": "CDWA-604",
    "label": "ニチワ CDWA-604 電気カップ・ディッシュウォーマー台下4引出型",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -300.0,
      0.0,
      -300.0
    ],
    "modeledMaxMm": [
      300.0,
      800.0,
      320.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "37c9c9df99966a7d6198b4c556800dc8e9b41d10dd2746e332501501a642d947",
        "bytes": 164960,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "75065f7fe084373710c72e56b846431912c31788e91667fe78a2c29b773287e5",
        "bytes": 142724,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "62577fa55cee9c33df8cf004f9ef7a2b8bd2d3f15e12defdff7c9210bec0eeea",
        "bytes": 111476,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-178-pn-me432",
    "revision": "1",
    "manufacturer": "シャープ",
    "model": "PN-ME432",
    "label": "シャープ PN-ME432 43型サイネージ",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -482.3,
      0.0,
      -40.4
    ],
    "modeledMaxMm": [
      482.3,
      552.5,
      31.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "068653221219e24156d473f070b1894f0239c3ddccb6d0ea4d3614a2ff8efbe6",
        "bytes": 133848,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "mid": {
        "sha256": "69ed33403b0c64e958f58571f0e78d3502e28d48e409cfcef7739cf60b12315a",
        "bytes": 93324,
        "pack": {
          "sha256": "183d05b282982ea84a1ae722b9d5240a64d4a3071d21f43fc6e7fd723f8b4c9b",
          "bytes": 784661
        }
      },
      "far": {
        "sha256": "f4e8401d2fc6126ec8391dd4c55ecf1b9be7b13a2724e064d085fd6745b2cc9a",
        "bytes": 70560,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "原寸静止外形の参考。設置基準・支持・機能・価格は未確認、通常配置不可。"
  },
  {
    "id": "native-part-1-suga5a-z269",
    "revision": "1",
    "manufacturer": "オカムラ",
    "model": "SUGA5A Z269",
    "label": "オカムラ SUGA5A Z269 棚板部品",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -450.0,
      0.0,
      -200.0
    ],
    "modeledMaxMm": [
      450.0,
      28.0,
      200.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "713ca0ad7fa1f83db2741d61033358f3b374efe2976672c8427e5d2fcdaa629a",
        "bytes": 8400,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "mid": {
        "sha256": "713ca0ad7fa1f83db2741d61033358f3b374efe2976672c8427e5d2fcdaa629a",
        "bytes": 8400,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      },
      "far": {
        "sha256": "0e0025fb73ed1c3900d116e2a7133a7d1e3bef4f8f5df780e1edbf87ea3bec36",
        "bytes": 6136,
        "pack": {
          "sha256": "cf97e971fec276c51629c2625b86cf0463c2e668e1119d40ea61f5be8b8c1229",
          "bytes": 561835
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-part-2-61-819-16-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-819-16-1",
    "label": "61-819-16-1 ベージュハトメ式カーテン",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -1080.0,
      0.0,
      -1.8
    ],
    "modeledMaxMm": [
      1080.0,
      1900.0,
      1.8
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "1afbcef85540a2f9a62ed1f5316b50dced092cc8dbfc5339b7c1d23aca9b1ecb",
        "bytes": 226228,
        "pack": {
          "sha256": "2763cd9896d6dcfd4c535c88833ee3a5faa22fdcac4c7159fc8b6f76d8fa6819",
          "bytes": 785571
        }
      },
      "mid": {
        "sha256": "2ca69f34f993c1d9a4d796889991ab57545ce3cfe63044ded84cf89a705516f3",
        "bytes": 132372,
        "pack": {
          "sha256": "875dab425cb1f857f776a71256fc1edaf1df55f8cf7b75f7f5ef7d9617bf5ad3",
          "bytes": 785064
        }
      },
      "far": {
        "sha256": "04a96cf3f0c991e58f05e70deba604df8f3ff427723c2011c8a10cb753f45d0d",
        "bytes": 70508,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-part-3-61-45-19-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-45-19-2",
    "label": "61-45-19-2 角バー用2段シューズフック",
    "physicalMode": "component",
    "admission": "reference-only",
    "modeledMinMm": [
      -72.5,
      0.0,
      -120.0
    ],
    "modeledMaxMm": [
      72.5,
      158.0,
      120.0
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "cbbc383803dd1f535984594817913eaccb96d928369d000235a22d3cb8f9665a",
        "bytes": 39772,
        "pack": {
          "sha256": "1d46733d30ed3e8504734b5c25ffca5f397babe28f253e966bfa97ab651885f0",
          "bytes": 785376
        }
      },
      "mid": {
        "sha256": "03159fd0f83d183e80580cde2d9cc3b257f17aa573894a3c90c6389b0ec29f81",
        "bytes": 19036,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      },
      "far": {
        "sha256": "7e8aceed58cf18798aa02234b913daa00bcf43e3c55e2637f1a2d0b56d1b3f64",
        "bytes": 11684,
        "pack": {
          "sha256": "d834e2058629d70fc77c0e97059dba2cdb5cb17485eabc005fc7421a7c2616a3",
          "bytes": 783970
        }
      }
    },
    "warning": "部品参考。単体の通常配置不可。対応製品・固定・荷重・価格は未確認。"
  },
  {
    "id": "native-179-pn-st43l",
    "revision": "1",
    "manufacturer": "シャープ",
    "model": "PN-ST43L",
    "label": "卓上ディスプレイスタンド 2脚一組",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -243,
      0,
      -133.8
    ],
    "modeledMaxMm": [
      243,
      578,
      133.8
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b559076bc8c003e31521cd15665c50cb004d57db2df3548ae34b17442d95569b",
        "bytes": 36968,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      },
      "mid": {
        "sha256": "f70ad50382f9cc4840ca4b521acb80361573d59ff3121d7daa73435aeeafcad2",
        "bytes": 30620,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      },
      "far": {
        "sha256": "c127e9992363ffb9827a84920d6a4829993a455141d078821fd0060efd7969dc",
        "bytes": 27192,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      }
    },
    "warning": "卓上設置用の独立部品。床置・画面自動接合不可。取付・自立・荷重・価格は未確認。"
  },
  {
    "id": "native-180-lbc-090rx",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "LBC-090RX",
    "label": "2段引出し冷蔵機器",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -300
    ],
    "modeledMaxMm": [
      450,
      550,
      326.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3cf6bd70efd8e745c84f7db83cf3c8075661c37062a17e01099023c8add74555",
        "bytes": 139288,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      },
      "mid": {
        "sha256": "70628e37ff29df7d12b1963d3467af9452db225c1e4c8bedd5ec5b94a3329a87",
        "bytes": 123104,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      },
      "far": {
        "sha256": "25bfa9dbb4c94c83e26979dd103732d53852866f22e56e31c411d2a4556ed1a2",
        "bytes": 114976,
        "pack": {
          "sha256": "dafa2619ba52c01ac894e264f0cc22636d8324454124da403d8488b77ab382f6",
          "bytes": 51594
        }
      }
    },
    "warning": "閉・停止状態の参考外形。引出し・放熱・支持・価格・施工は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-181-rfpfs-trbk",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFPFS-TRBK",
    "label": "7段×3列パンフレットスタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -371.5,
      0,
      -238.5
    ],
    "modeledMaxMm": [
      371.5,
      1419,
      238.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e2e8d27c53731106a7c0c1644539b02247f589881b28f6b8ac07fe8be4a53d9d",
        "bytes": 330300,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      },
      "mid": {
        "sha256": "b2cfc8401fdd224d0626b14f5a3a2fc2e710362efc26f078f761189493cf8d65",
        "bytes": 245820,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      },
      "far": {
        "sha256": "537871b986ee46738256c1c49a01e09ee50764f8712b14f46c7bfb01eee95d03",
        "bytes": 191216,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      }
    },
    "warning": "空の静止外形参考。折畳・耐荷重・転倒・実収納・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-182-mesm-064",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MESM-064",
    "label": "卓上電気サラマンダー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -227.5
    ],
    "modeledMaxMm": [
      300,
      530,
      292.4
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c80e203190d4ccbcf2d33a820623ca8626afb4bc7acc9b3279cd1787a642fe14",
        "bytes": 241408,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      },
      "mid": {
        "sha256": "60c28228836f9a710c6b0051491e9bf28d2750b887bef4c5501e1f08c349ed77",
        "bytes": 168236,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      },
      "far": {
        "sha256": "0a014eb1f42783f58d94e8a37880044bfc537f9caf5d8d091e04819d53443d42",
        "bytes": 125468,
        "pack": {
          "sha256": "18c3ad8a772e2d3018947ec9d6732955b15d68bf6302d880f5bcbbcb7288c0a0",
          "bytes": 142353
        }
      }
    },
    "warning": "取手を含む静止外形参考。床置・自動支持不可。熱・電源・支持・清掃・価格は未確認。"
  },
  {
    "id": "native-183-rfsr-7535dm2",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFSR-7535DM2",
    "label": "ワイド6段シューズラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -375,
      0,
      -175
    ],
    "modeledMaxMm": [
      375,
      930,
      175
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a0cedf317dd337cfe51a7fddf08593018fbb2387b0a9d440763a61f03fe464d8",
        "bytes": 210916,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      },
      "mid": {
        "sha256": "b129f22e97eb3b57541708126012b4460ce79797fd08b0ccc83606bbf7325194",
        "bytes": 103816,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      },
      "far": {
        "sha256": "35d21d257c481e1ab2eacedbbf9f74eb1bb46299c19ac4500c1ea07194e3fae6",
        "bytes": 26528,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      }
    },
    "warning": "壁面設置限定・上下積み禁止の静止参考。固定・荷重・棚支持・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-184-sf500x950",
    "revision": "1",
    "manufacturer": "愛工舎製作所",
    "model": "SF500×950",
    "label": "スーパーシーター 生地伸展機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -1175,
      0,
      -457.5
    ],
    "modeledMaxMm": [
      1175,
      1160,
      457.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "21d66680cc7dc50cb33d95dcd6dfe6d20dbd65601650ace58fbf4a8ec946211a",
        "bytes": 347008,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      },
      "mid": {
        "sha256": "cd784316e0058ec2808247897e80b3b3e7f60289dcdc5614884ea8d1c577ddcc",
        "bytes": 212976,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      },
      "far": {
        "sha256": "61f98bbf825f882ab118e59e2092e2433aef6be670905e74fefc7a24b20548fe",
        "bytes": 145836,
        "pack": {
          "sha256": "a90bcc6f48ce94323c51642412abf3708ae4e3db1a356a44993816a1ab1e8332",
          "bytes": 137876
        }
      }
    },
    "warning": "ベルト展開・ガード閉・停止時の外形参考。折畳・荷重・操作・安全機構・電源・衛生・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-185-rfmus-12bk",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFMUS-12BK",
    "label": "ミーツ傘立て 12本",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -210,
      0,
      -110
    ],
    "modeledMaxMm": [
      210,
      550,
      110
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "48a0e2c9ef2fab08c1a249b4ca8bc32762894dcbfcb9165e342dcf5175c82be9",
        "bytes": 185088,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      },
      "mid": {
        "sha256": "1a2a46ff4fa80a6414b0fda366a4b8873c92f04d3b78f2998493fbbb4b15acfa",
        "bytes": 134040,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      },
      "far": {
        "sha256": "30c8185144ed78c5ca0b7385a20f1066ed0d7b61b29a1059e4ecb850abe9897d",
        "bytes": 88788,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      }
    },
    "warning": "空・静止時の外形参考。傘支持・受皿取外・水密・転倒・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-186-st-30",
    "revision": "1",
    "manufacturer": "愛工舎製作所",
    "model": "ST-30",
    "label": "ステラ自動分割・まるめ機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -405,
      0,
      -360
    ],
    "modeledMaxMm": [
      405,
      1790,
      360
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "22ac209b0c57e1fbc9888590e01b7143b03eb9a1e12d066c3ed721b7b0c95379",
        "bytes": 314440,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      },
      "mid": {
        "sha256": "63befa1a3a0cf320a701f044c5f40f0e88daf1755fbeab2e77513bf38d0c24d6",
        "bytes": 211096,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      },
      "far": {
        "sha256": "d20063f9574904e766df7629d906a2cd5d5e5312b25f5e72b86f972d6e8567c9",
        "bytes": 162272,
        "pack": {
          "sha256": "43558a72ae540633895a5d1746ac882baf1fbf5abe00ba71f45df717a846acc2",
          "bytes": 179541
        }
      }
    },
    "warning": "閉フード、停止時外形参考。分割動作・内部機構・荷重・保守・電源・衛生・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-187-rftc-5073na",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFTC-5073NA",
    "label": "コンパクト電話機台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -175
    ],
    "modeledMaxMm": [
      250,
      730,
      175
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "022e5350c858df981e4a03a9f341bdbd6e3ac45d5d1e817a7f83ee8d0c152bf0",
        "bytes": 32764,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      },
      "mid": {
        "sha256": "d5b50e189a91b2d1804d9e3a44387624ce295c5ed495c101b164279f8dff4125",
        "bytes": 30360,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      },
      "far": {
        "sha256": "a6d9eee0560b4e63e0321c0f7fc50080eb3e0fc37b5fc93f95d9501dd7d32ea0",
        "bytes": 29156,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      }
    },
    "warning": "固定脚の空・静止参考。上置き機器の支持・耐荷重・接合・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-188-stealth885",
    "revision": "1",
    "manufacturer": "FMI / Blendtec",
    "model": "STEALTH885",
    "label": "防音フード付きブレンダー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -110,
      0,
      -117.5
    ],
    "modeledMaxMm": [
      110,
      440,
      117.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "24963cb0e973db797bf4aab39fbadb36b1fda51e3c4d8453b7f1a3b5cfd6a088",
        "bytes": 153124,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      },
      "mid": {
        "sha256": "6ca3571d81b16c2c8e7218b02283ade064da4df65c88a0be363d793e5a6960a0",
        "bytes": 102440,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      },
      "far": {
        "sha256": "158db9a21a26106449c32ba9fcdddbcbda471d55fd76cdde9a4035d1b4491b49",
        "bytes": 58808,
        "pack": {
          "sha256": "c119d6ba9c8c200a20283dbecfd89b538ba121f57813925757968d652c218eaf",
          "bytes": 96890
        }
      }
    },
    "warning": "閉フード空ジャー・停止時の外形参考。床置/自動支持不可。開閉・電源・支持・衛生・透過材・価格は未確認。"
  },
  {
    "id": "native-189-sy-45",
    "revision": "1",
    "manufacturer": "豊國工業",
    "model": "SY-45",
    "label": "掃除用具ロッカー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -227.5,
      0,
      -257.5
    ],
    "modeledMaxMm": [
      227.5,
      1790,
      257.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "da98a0d14d69f34200e35ec4e20e15bcb5af78e0713a34b57c2bd39439bfe670",
        "bytes": 54076,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      },
      "mid": {
        "sha256": "b3a95be181785b1de04732987922a84722804cdd295ef619200ea9e2ae6d8982",
        "bytes": 50768,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      },
      "far": {
        "sha256": "c3c444adfa6f7a73237a2174ee14d4e8c925adcebccfa67d086ba0c7a6423cdc",
        "bytes": 41844,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      }
    },
    "warning": "閉状態外形参考。内部付属物・換気・開閉・転倒防止・据付・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-190-r-2d",
    "revision": "1",
    "manufacturer": "FMI / Robot Coupe",
    "model": "R-2D",
    "label": "卓上カッターミキサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -123,
      0,
      -152.5
    ],
    "modeledMaxMm": [
      112,
      376,
      152.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d33f50a517f0586d17bd1c15d7a818c7578d862ac31d7a8424fd28ef67983fb1",
        "bytes": 136232,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      },
      "mid": {
        "sha256": "3cdee81819574cca3ff4f5f55385543ebe2f4e4aea0c345dbb8cadad6ced88a5",
        "bytes": 83828,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      },
      "far": {
        "sha256": "f4a129dd83a905b18a4e91b043b98e85286b47dde8d4a23b34853c1a68ba0c1c",
        "bytes": 57592,
        "pack": {
          "sha256": "05912ff68924153cc984d72ffda322de9af1116e8dd60ed1c37a3298d00310db",
          "bytes": 85250
        }
      }
    },
    "warning": "空槽・閉蓋・停止時外形参考（コード根元を含む）。床置・自動支持不可。運転・電源・支持・衛生・安全機構・価格は未確認。"
  },
  {
    "id": "native-191-rftlc-8059wh-mh",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFTLC-8059WH-MH",
    "label": "TEMPO 幕板ハーフ低カウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400,
      0,
      -298
    ],
    "modeledMaxMm": [
      400,
      720,
      298
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "522e7627b13976548334e039b2e767d064a5964f9d9a808e6a22d2f89168c3f1",
        "bytes": 22100,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      },
      "mid": {
        "sha256": "e0ddd1b1bdb2d0624be2da3e4389f6b5bbe140ed6d205315971c03139b7cba5d",
        "bytes": 16900,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      },
      "far": {
        "sha256": "5c1401f9d1ffdda54a4868ab07b30c65d7987e3170df7b126a8bf37c60e44c56",
        "bytes": 14348,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      }
    },
    "warning": "静止・独立固定脚の外形参考。配線・連結・荷重・車椅子適合・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-192-ms25ha",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "MS25HA",
    "label": "卓上ハムスライサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -200,
      0,
      -239.5
    ],
    "modeledMaxMm": [
      200,
      358,
      239.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9a839b8e19cea056c9e78cc892b3d9a7e87403dea103983e21add6bb91412b10",
        "bytes": 108256,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      },
      "mid": {
        "sha256": "13b921ca380ba43f786c3c491ca0c703734221c91e7a45c94d14817d488f5aef",
        "bytes": 72044,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      },
      "far": {
        "sha256": "b52cf1bc09e88715fbfb581d0e7ede48ede1ba1977dabddfa3ede7123593cb70",
        "bytes": 53864,
        "pack": {
          "sha256": "221eae2339b3084d081be9a00b2d1d734151e1785025292ae0de47f0a7a112cc",
          "bytes": 66229
        }
      }
    },
    "warning": "停止時外装・空台・ガードの形状参考。刃物・切断機構は未実装。床置・自動支持不可。支持・電源・衛生・安全機構・価格未確認。"
  },
  {
    "id": "native-193-tlk-s2-tw",
    "revision": "1",
    "manufacturer": "豊國工業",
    "model": "TLK-S2-TW",
    "label": "スタッフ2人用スリムロッカー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -304,
      0,
      -257.5
    ],
    "modeledMaxMm": [
      304,
      1790,
      257.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4d387dffb696a407c8e82386025c888625ebf0232acee9feab4a0435cd0fb41f",
        "bytes": 337144,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      },
      "mid": {
        "sha256": "4480b74115f71a9820fea6838ecd8630af66bee4a0e57db8a813b5463260218b",
        "bytes": 177548,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      },
      "far": {
        "sha256": "c1cd870677e6a33658b0637354bfb717f535aa31dd04e9ad34d7a08559decb61",
        "bytes": 95724,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      }
    },
    "warning": "閉・空の外形参考。内部付属物・実換気穴・施錠・開閉・転倒防止・据付・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-194-at700z",
    "revision": "1",
    "manufacturer": "ハクラ精機",
    "model": "AT700Z",
    "label": "卓上パンスライサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -295,
      0,
      -282.5
    ],
    "modeledMaxMm": [
      295,
      320,
      282.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e0f6cab80602a2c7e57d15907512ec8ac3d807131c49965d70f8114e201a595c",
        "bytes": 96864,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      },
      "mid": {
        "sha256": "07a201eb10394b66a2d2af8da381b760adab8afa93aecbcfa790894fbb433b22",
        "bytes": 70008,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      },
      "far": {
        "sha256": "dbba6b49b7f4ad4ee486ff2604c98549df5b4c945ad3ad6b0806b165a2c994e8",
        "bytes": 57296,
        "pack": {
          "sha256": "5e3bcd4db04b9b734d69d4a8fd793a363cd6ef3f7587e140fcd322eb8bf1d865",
          "bytes": 112328
        }
      }
    },
    "warning": "停止時外装・空台・固定ガードの外形参考。部品形状は一部写真推定。切断機構なし、床置・自動支持不可。支持・電源・衛生・安全・価格未確認。"
  },
  {
    "id": "native-195-61-801-79-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-801-79-2",
    "label": "背付き1人用ロビーベンチ 黒",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -285
    ],
    "modeledMaxMm": [
      300,
      680,
      285
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e2465ca392cbeb73d5f500bb5ba2fd06cec71f32e9242d83305968cec9ff0274",
        "bytes": 39996,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      },
      "mid": {
        "sha256": "9d5a53ca1400c2a1ca605c327b4f93b0051d780182ff8b7efd4703f01eedf617",
        "bytes": 25260,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      },
      "far": {
        "sha256": "35443bfe543060364a81b57fa876fb1f8027566d49903bfd777c37344d80be32",
        "bytes": 17668,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      }
    },
    "warning": "空・静止外形参考。座り心地・荷重・着座・防炎・連結・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-196-bwd-096n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BWD-096N",
    "label": "引出し付き調理・盛付け台 BGなし",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -300
    ],
    "modeledMaxMm": [
      450,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "dc6b5d5b01184d564ed36872f75f0c20f546b6891a28ea2947c45e338fc7bc79",
        "bytes": 171596,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      },
      "mid": {
        "sha256": "2b6171902efea736714e1d025e144cc2291f13699dbd67c3ff9a5b11027ceae3",
        "bytes": 141528,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      },
      "far": {
        "sha256": "94e5477ac733debe46ded41a06d50ba79aebe9a20d84b2dd8b731188fb4fa97f",
        "bytes": 126528,
        "pack": {
          "sha256": "3d3027f8e9f31c4380f7ed710e87124c8203121c5f1cebaee4cee6d5b30cb3b6",
          "bytes": 63632
        }
      }
    },
    "warning": "閉引出し・下棚外形参考。下棚開口配置は推定。引出し操作・脚調整・天板支持・荷重・衛生・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-197-ds-248-330-7",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "DS-248-330-7",
    "label": "SRダスティL 分別回収ボックス",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -340,
      0,
      -170
    ],
    "modeledMaxMm": [
      340,
      794,
      170
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b46e9d89fefdb769084e0cb6b30c756b369a7206eab176e08d9bcae05639d7a7",
        "bytes": 113372,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      },
      "mid": {
        "sha256": "23aaaea27052e8b5cc067b51af46f79c058b98aea0cc94121e0468a3d0821d01",
        "bytes": 97904,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      },
      "far": {
        "sha256": "9be1ee913f623fbd5312427cb6aefedd4f9f2dcc7dd3be88fb587889b3f8c5a9",
        "bytes": 73352,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      }
    },
    "warning": "空・両側投入口の静止参考。中缶寸法は資料差あり、実容量・回収操作・衛生・設置・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-198-bpr-126",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BPR-126",
    "label": "固定脚4段パンラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      1800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6629c809f29a2ea0134085cbf5e12a2db51f942d52c6d8c79f1450da5b6a94f6",
        "bytes": 311284,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      },
      "mid": {
        "sha256": "a90486ce29b7b358fc6307edc166e461580a386c5c31e37bf5ad8576934bf27e",
        "bytes": 280176,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      },
      "far": {
        "sha256": "ec744645c73d5ab7854380ed54e1536541e56adbea199f6b588e062a0e8b111e",
        "bytes": 249340,
        "pack": {
          "sha256": "941aa2fdff5cea8f337511ee9ea91f660ec618babf9eb3d489dc874c145b2fb3",
          "bytes": 101949
        }
      }
    },
    "warning": "空・静止棚参考。スノコ幅・間隔は一部推定。棚荷重・器具互換・固定・脚調整・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-199-bwg-126n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BWG-126N",
    "label": "低位固定脚ガスコンロ台 BGなし",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      650,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6c591482ae3b659dbad8ac8e861af549cab18a48d9f652588434a5db8c69096c",
        "bytes": 122180,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      },
      "mid": {
        "sha256": "0efc27b483a05be3b4e3d6ac6f46b3dc25265453d1f847ca2fecfa11c75e40bb",
        "bytes": 92156,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      },
      "far": {
        "sha256": "6cded2a6068be28cd4313fcdb2a79010f30a503d831c914879179f63dad761f7",
        "bytes": 77152,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      }
    },
    "warning": "低位静止台単体。コンロ本体は含まない。荷重・上置き支持・ガス・熱・排気・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-200-chxz20rf0022",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "CHXZ20RF0022",
    "label": "BARSTOOL PLUS ライトグレー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -227,
      0,
      -240.5
    ],
    "modeledMaxMm": [
      227,
      1005,
      240.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "987f3c84bcbb2e2c25748c0b7afd8b2065c912b03f66a51b4037b28e78ad6c33",
        "bytes": 50680,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      },
      "mid": {
        "sha256": "38360584de8f4029236cda791a15dd4fa535b6fdf5e64a873056e4c5db2ec37d",
        "bytes": 36864,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      },
      "far": {
        "sha256": "04a7f1914f32f8f898e0332ef8da3cc396a304f16c0f958cd85b4e82ef35058b",
        "bytes": 26856,
        "pack": {
          "sha256": "31e65e3281d20c514232adece2648d536529a91ac4d008b8721a22c4b8626ab8",
          "bytes": 66167
        }
      }
    },
    "warning": "空・静止外形参考。着座・荷重・転倒・防炎・布色・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-201-rfps-8011nb",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFPS-8011NB",
    "label": "プラン木製3段ローシェルフ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400,
      0,
      -195
    ],
    "modeledMaxMm": [
      400,
      1141,
      195
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "364b03df0237f0b063fe6557fd5bb8642763cbe97f41d8e6f42217e980af6bdb",
        "bytes": 184036,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      },
      "mid": {
        "sha256": "b49ac524a0015ec64b939f243874733c6a96a57672a8a40e515262b519e08513",
        "bytes": 122884,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      },
      "far": {
        "sha256": "36ecb48405557f2c5c2bb68764da8ab29b7215d32f2f99da8f287ebf5e442eea",
        "bytes": 16652,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      }
    },
    "warning": "空・静止外形参考。棚支持穴は外観表現、実荷重・連結・固定・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-202-msw-066x",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MSW-066X",
    "label": "固定脚水切台 BG付き",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      950,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6d7beba059bf590b22e0e10674a9e0a73efb0cee51374957d46d614aff4be8c6",
        "bytes": 163032,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      },
      "mid": {
        "sha256": "cec9fc007622dab698afad4079557de5cef1f47f0dd822e4a38669d2f5c24d0a",
        "bytes": 119608,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      },
      "far": {
        "sha256": "1e108504695206baf759c01b92c5cff135f48f7f2557e071b95e2764fffc0c8b",
        "bytes": 97876,
        "pack": {
          "sha256": "34775bec527315973db762613fd8c1f92e0af4c631b9274182a02b438498692e",
          "bytes": 84362
        }
      }
    },
    "warning": "天板FL800・BG含H950の静止参考。排水勾配・穴径一部推定。ホース・配管施工・衛生・荷重・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-203-rfpsh-1240dm-bl",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFPSH-1240DM-BL",
    "label": "プラン棚付きサイドハイテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -200
    ],
    "modeledMaxMm": [
      600,
      1085,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "88fe1ab628b666c3446a74e3e09444affdbfd31c5b345af1e5b5a360b6c6e3ee",
        "bytes": 20500,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      },
      "mid": {
        "sha256": "1e9e778cdffb5e83fa230d36b532c266b98423f862fb70b175c0432ece8fa733",
        "bytes": 18088,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      },
      "far": {
        "sha256": "3f72f28b420e8f8dec304d37ca40221ca299219757cfbbca54870896a4a910ce",
        "bytes": 15688,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      }
    },
    "warning": "固定棚・右フック付き静止外形参考。荷重・固定・フック安全・価格は未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-204-bwc-60",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BWC-60",
    "label": "五角形コーナー作業台 スノコ板付き",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -425,
      0,
      -425
    ],
    "modeledMaxMm": [
      425,
      950,
      425
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "1a356aff33c8fa29d41ee160b9f30ed6a99ea67824d00b8ba00bbb477cd9e99a",
        "bytes": 109724,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      },
      "mid": {
        "sha256": "110817c2c849957565c3836d54cac00840f056b4aab8050fcaec84df23cf7c4b",
        "bytes": 72532,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      },
      "far": {
        "sha256": "f2e30e805920846568fa40686a497ce3bb0986e5f0ecb818b1cb503f4c9ace8d",
        "bytes": 53848,
        "pack": {
          "sha256": "e91ea6264314501c40ac813bc802074e8032c5ae7662a133168992849c99e31e",
          "bytes": 47723
        }
      }
    },
    "warning": "公称850×600×800mm、BG込み外形850×850×950mm・250mm面取り五角形。矩形寸法による自動配置不可。脚・スノコ穴一部推定、荷重・接続・衛生・価格未確認。"
  },
  {
    "id": "native-205-rfdbc-1040nb-op",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFDBC-1040NB-OP",
    "label": "Stazione オープン収納カウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -500,
      0,
      -200
    ],
    "modeledMaxMm": [
      500,
      1000,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4acbc824e628296424cac2497b94bc2e90cb498e36e61a07f34727672befcc20",
        "bytes": 32284,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      },
      "mid": {
        "sha256": "f67de7797804163f4e759de4cf56c45886a661e995ab7621d1796ab4420f7d3f",
        "bytes": 29204,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      },
      "far": {
        "sha256": "8b4e84bbf8f0d8335ba43d9f46d842b8fbdb68610839bb6e01c821f67a36aa35",
        "bytes": 26364,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      }
    },
    "warning": "空・静止外形参考。配線切欠と棚位置一部推定、配線・耐荷重・熱・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-206-bw-t096n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BW-T096N",
    "label": "三方枠調理台 BGなし",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -300
    ],
    "modeledMaxMm": [
      450,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "1b8f19f672169c051c9f9437b630ad4da56f77f2768ea53526f12c5bd57e185a",
        "bytes": 87212,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      },
      "mid": {
        "sha256": "49b1f9a2a9514bcfe15194bdc20c5fd02c0fec159c83564a808393c0e9861ec9",
        "bytes": 51816,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      },
      "far": {
        "sha256": "dcecbee24f331b9d96ad0944aeed3d2e22263f9a5694f3025ebdec7d73f65351",
        "bytes": 34120,
        "pack": {
          "sha256": "42774d1555bffaaa9be4444c917023b15e4847ddcabae8b1033eb859741abf71",
          "bytes": 45856
        }
      }
    },
    "warning": "前梁と下棚なしの静止外形参考。差込機器・荷重・支持・衛生・設置・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-207-rfcfc-1155na",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFCFC-1155NA",
    "label": "カフェステーションカウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -550,
      0,
      -278
    ],
    "modeledMaxMm": [
      550,
      1000,
      278
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "170ae0cfa85154c2dbb33aeb08c0dd660ccb842da74515cfe676ee3105ee435d",
        "bytes": 30432,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      },
      "mid": {
        "sha256": "29e67df8a0ce0d69ce286f38251d5bc2b955e1cd5ad104c376928866b7e58961",
        "bytes": 28028,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      },
      "far": {
        "sha256": "bd65829c72cfd7763bc89f6ad863b7a6c2863a0ac485cb8e4ab9e28bcb4176bd",
        "bytes": 25620,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      }
    },
    "warning": "客側幕板・浅棚付き静止外形参考。棚/機器支持・荷重・接合・熱・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-208-msh-5se",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MSH-5SE",
    "label": "食器消毒保管庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -300
    ],
    "modeledMaxMm": [
      250,
      1750,
      315
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "76643bdd8c4469b807313cae126cc0320ae7aec43ed45d9a9a7efcb578c7a023",
        "bytes": 409260,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      },
      "mid": {
        "sha256": "fd14faaf4e0b3ad0a517016f21d8c2499b036deb894555ac3c3cd506540c5859",
        "bytes": 388808,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      },
      "far": {
        "sha256": "aa380ed9f9d20ab2aeb3ca1a15eabdfa4a3ea7d2d8599d7ba46dfae571d16106",
        "bytes": 372108,
        "pack": {
          "sha256": "abaac44be2a59971333e950d109b97ceca91d1e8cfb426a73630b2dacfd7f7ff",
          "bytes": 110178
        }
      }
    },
    "warning": "公称500×600×1730mm、上部ダンパー/取手含む参考外形500×615×1750mm・前突出一部推定。閉扉停止時。開閉・放熱・電源・排水・衛生・固定・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-209-rfdbc-1040nb-db",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFDBC-1040NB-DB",
    "label": "ゴミ分別収納カウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -500,
      0,
      -200
    ],
    "modeledMaxMm": [
      500,
      1000,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "42dfe75748fadcb3342184ad290d93961c679b092eca306d7400daeb486c5b85",
        "bytes": 54252,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      },
      "mid": {
        "sha256": "9249abfb3105110875c2b9aabe5755ff01f145091b0b88af13276cb1bf85231b",
        "bytes": 41540,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      },
      "far": {
        "sha256": "12de5e2c22b8d2614fdb52693cfe51eee00ad12b40f4292ee3c7040b8454566b",
        "bytes": 34224,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      }
    },
    "warning": "2投入口貫通、扉閉の空状態。角/傾斜一部推定。ゴミ箱なし・収容適合/衛生/開閉/荷重/価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-210-pte-100h2wa1-bk",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "PTE-100H2WA1-BK",
    "label": "卓上給茶機 粉末茶2系統",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -225,
      0,
      -263.5
    ],
    "modeledMaxMm": [
      225,
      750,
      263.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5aec1b0e2966df355f778cdd14ba6f6f060630d84bbbea6d50a7d3bcb2f7047f",
        "bytes": 125268,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      },
      "mid": {
        "sha256": "ffe536d03881c15a3a5315de40d74c4d84c021040cf89c79982db21d6827e647",
        "bytes": 107904,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      },
      "far": {
        "sha256": "ba2b5f3cac4c1263354ed78eea5d957a8b54d48c2ed400456668befd0be7f534",
        "bytes": 99132,
        "pack": {
          "sha256": "bd026b0e718bdbdf3aea89a776a0acfd7d8adff05e3b69ceda94fc505b1a822d",
          "bytes": 59928
        }
      }
    },
    "warning": "卓上型・閉扉停止時。床置き・自動支持禁止。脚最大高/開閉・給排水・電源・支持荷重・衛生・価格未確認。"
  },
  {
    "id": "native-211-ds-194-445-0",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "DS-194-445-0",
    "label": "エコ分別カラーペールW45本体",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -144,
      0,
      -212.5
    ],
    "modeledMaxMm": [
      144,
      520,
      212.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e0664f927b454d6dbbd1491b7cf52bef3a23accc7334be390729665309ac5de0",
        "bytes": 26424,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      },
      "mid": {
        "sha256": "51eb4809094ea59292dcf12657680edff75360f9c89afe664c81d272b0a21d3b",
        "bytes": 14464,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      },
      "far": {
        "sha256": "b0e8e383319bbdb7e27d4680ec0769b80ab263a05826eb2725f8a907d4215b2c",
        "bytes": 9992,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      }
    },
    "warning": "蓋なし中空・袋留め一部代理。ゴミ箱収容は外寸算術候補のみ、実適合/回収・袋保持・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-212-tr-58m",
    "revision": "1",
    "manufacturer": "テクノリサーチ",
    "model": "TR-58M",
    "label": "卓上カップトップシーラー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -145,
      0,
      -180
    ],
    "modeledMaxMm": [
      145,
      570,
      180
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "17147fc4a43928c3cfa08a88338b66f676ba2507d58f6f35593339da2b4e164a",
        "bytes": 123860,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      },
      "mid": {
        "sha256": "9a7041b61c4751a2986de53240cbdcdc8925758361aa1a3a75574ddb5dc51503",
        "bytes": 87108,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      },
      "far": {
        "sha256": "76b74e16f51c2ac704aad2ebaad8868da6ac743b7ef465e8d82eef8871af5753",
        "bytes": 72160,
        "pack": {
          "sha256": "7c3ea384843159eeb570eaa2fb4546d91949b139e3d91248b6a1583148162fcf",
          "bytes": 68333
        }
      }
    },
    "warning": "卓上型・停止時の公称外形参考、キャリア/巻径等写真推定。床置/自動支持禁止。実型適合・ストローク・熱・安全・電源・衛生・価格未確認。"
  },
  {
    "id": "native-213-rfrct-1575oa",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFRCT-1575OA",
    "label": "リスタ2本脚カフェテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -375
    ],
    "modeledMaxMm": [
      750,
      720,
      375
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "097f05047920f7229b80eca21897ae85f53bb1bbf4ec5c73d4c7d52d713a05c4",
        "bytes": 66808,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      },
      "mid": {
        "sha256": "84e8c6f11e791879d328ca51fb893e7c0df54a84c5ca95e9269005f6a1a03d30",
        "bytes": 34852,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      },
      "far": {
        "sha256": "4e3e6dbac46e69689ee562f782940c86fab18ab5f34179c010a6537822494ab0",
        "bytes": 20516,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      }
    },
    "warning": "丸角天板と2本固定脚の静止外形参考。着席人数・椅子干渉・耐荷重・安定性・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-214-ci-1712at",
    "revision": "1",
    "manufacturer": "日世",
    "model": "CI-1712AT",
    "label": "卓上ソフトクリームサーバー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -187.5,
      0,
      -310.5
    ],
    "modeledMaxMm": [
      187.5,
      913,
      310.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c01a051d7263c17c7817d1a2bd04e8ea9066d1650f61c367643311ca2afc1e64",
        "bytes": 214880,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      },
      "mid": {
        "sha256": "a8b84efa06fe2d40cb4f9729997db119c2731c7989867defc654679a7d739786",
        "bytes": 161548,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      },
      "far": {
        "sha256": "daafc3ac599c5bd16d0052602abe184f590cc83bd1fd072115be0a3ac20ec2ca",
        "bytes": 128460,
        "pack": {
          "sha256": "3f2ae2d6e84e8710a6ef8b1be0142116dca7b02887deb1fd13b852929a260113",
          "bytes": 109689
        }
      }
    },
    "warning": "卓上型・前受皿含む外形375×621×913。閉静止、脚位置・曲管等は一部推定。床置/自動支持禁止。放熱・排水・電源・衛生・支持荷重・実操作・価格未確認。"
  },
  {
    "id": "native-215-rfc-fobk",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFC-FOBK",
    "label": "フォリオループ脚チェア 黒",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -267.5,
      0,
      -280
    ],
    "modeledMaxMm": [
      267.5,
      750,
      280
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b366409160b31df05ff43143e921df74dca27c2a21caae56c7ab35304565a0c0",
        "bytes": 36916,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      },
      "mid": {
        "sha256": "bae7e51b8c64024ccb0335c5327ac51b591d7f5108063562a30a42c2c137ecee",
        "bytes": 21200,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      },
      "far": {
        "sha256": "22629fb051818122394ff15ba9c98bb00e4822d2ab0b51d547efa96e363c8d06",
        "bytes": 15128,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      }
    },
    "warning": "座高450mm、固定ループ脚・背座分離の静止外形参考。支持/曲面一部簡略。積重ね/耐荷重/転倒・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-216-lsc-120rx-b",
    "revision": "1",
    "manufacturer": "フクシマガリレイ",
    "model": "LSC-120RX-B",
    "label": "サンドイッチテーブル冷蔵庫 B型",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      810,
      326.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d81c110e6ccc97607872659d085fbd3723ee4adcc8f4fa8c18eef8c78c7ab851",
        "bytes": 155636,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      },
      "mid": {
        "sha256": "7f88643bb981d7ba69af24f920c21ddbdff6e3401bef9978862a76dcccac5581",
        "bytes": 135516,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      },
      "far": {
        "sha256": "3ec816249c6faf5e5b8b16ee535bcd4da58950d9e439b9429c63c13d458be6a5",
        "bytes": 125400,
        "pack": {
          "sha256": "79e2ed004dbdba635a8c486f234c26fd1af4064b03f1209f2736886272ebbe3c",
          "bytes": 80370
        }
      }
    },
    "warning": "公称1200×600×810、前取手込み参考D626.5。B専用開口、空閉停止時。脚位置/開口区切り一部推定、蓋/パン・温度・荷重・接続・衛生・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-217-rfrct-h7560wh",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFRCT-H7560WH",
    "label": "リスタ カフェハイテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -375,
      0,
      -300
    ],
    "modeledMaxMm": [
      375,
      1000,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "bfc2d63e53f774e66e43ce5cc15d6b4e9a81c77daea7086558df60a72d500f61",
        "bytes": 17156,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      },
      "mid": {
        "sha256": "3dc240b34038fabfaa4f8ca7e6a7fce651893b8d8ca1e0240e3e2807ffac1c78",
        "bytes": 11084,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      },
      "far": {
        "sha256": "ca82368acc3c75efc50b2a4e2d987f65f39c4ed278d50a8599fb56fa2f195815",
        "bytes": 8008,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      }
    },
    "warning": "固定1本脚・角ベース・空の静止外形参考。ハイチェア適合、荷重・安定・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-218-pds-1",
    "revision": "1",
    "manufacturer": "エイシン電機",
    "model": "PDS-1",
    "label": "ポテトダンプステーション",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -252.5,
      0,
      -300
    ],
    "modeledMaxMm": [
      252.5,
      1440,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "07c31a7765399eadb4bfc2fefe6926adc5bc4cd4a886964382f9da210d78edf7",
        "bytes": 375428,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      },
      "mid": {
        "sha256": "4dcbcb1cd985ba97caa45ba9e460c409a51527bc450553aa28b30f82e476c659",
        "bytes": 334628,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      },
      "far": {
        "sha256": "3e904636540e36cf244740e5fab1d64332d5cbdc1002a61a6f902267f6dbf149",
        "bytes": 313800,
        "pack": {
          "sha256": "60b17eb6c444adce6ffa862f2ff29acfb716c7f54fe39e5e04a6d62d7ffa0650",
          "bytes": 106687
        }
      }
    },
    "warning": "空・停止時の公称外形参考。実スリット/140穴、部位寸法/脚/引出一部推定。実加熱・引出操作/支持荷重・衛生・電源・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-219-ps-1",
    "revision": "1",
    "manufacturer": "タイジ",
    "model": "PS-1",
    "label": "卓上フーズクーラー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -96.5,
      0,
      -172.3
    ],
    "modeledMaxMm": [
      96.5,
      283.5,
      172.3
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4a609679bac4c540bef55763577a07b6e45e1d246a66d3e41d468e2825585476",
        "bytes": 170572,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      },
      "mid": {
        "sha256": "3d1b2b89b88b94562796837b28bcf3d30a0d6bb542e1d3bbc4e6fcd0f7b102ff",
        "bytes": 139552,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      },
      "far": {
        "sha256": "943522550fc4f72985f43d821fccc43ba40d75b2573f969bd094fec0262b5361",
        "bytes": 121184,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      }
    },
    "warning": "本体193×344.5×272.5mm、付属パンと閉蓋含むH283.5。卓上型、床置/自動支持禁止。冷却・排気・清掃・支持・衛生・光学・価格未確認。"
  },
  {
    "id": "native-220-rf21508e-l8258",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RF21508E-L8258",
    "label": "Dハイチェア ベージュ銀脚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -210,
      0,
      -215
    ],
    "modeledMaxMm": [
      210,
      830,
      215
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c735ed38a69807d1d605f9f8213b0186542934ba1af967fe847b2fc1a4f1b730",
        "bytes": 89348,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      },
      "mid": {
        "sha256": "4c272c8df6b51821af6b1a0686c5d5c0a8c9bc610759ad6d81aea8ac0a56bf4d",
        "bytes": 57356,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      },
      "far": {
        "sha256": "a2d6b8c8352fb1e84ad31206fdab288d94221b8d3214ffd0145e5449439ba480",
        "bytes": 32960,
        "pack": {
          "sha256": "e18181e9e85344615cfd15e24fc563f775249d266da8ca94cd67f25a57f1c8e6",
          "bytes": 110937
        }
      }
    },
    "warning": "座高730mm、前/後足掛け275/240mm、静止空単体。曲面・脚径等一部推定。耐荷重・転倒・高卓適合・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-221-hs-1",
    "revision": "1",
    "manufacturer": "タイジ",
    "model": "HS-1",
    "label": "卓上フーズウォーマー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -96.5,
      0,
      -172.3
    ],
    "modeledMaxMm": [
      96.5,
      283.5,
      172.3
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "59e17d03f1f0cf966e12288f00f48fe797ea33f63c3fb0a69f14653b04fef1fe",
        "bytes": 122908,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      },
      "mid": {
        "sha256": "350b697eb8b468d342dbe84562492e21c3bba7a5e8a942b24f8e5b56b24ffca1",
        "bytes": 94348,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      },
      "far": {
        "sha256": "c100d96cf2deb4b907f75be6c8d87325d7f87bd36f29bde2ace4d130a65578c4",
        "bytes": 76748,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      }
    },
    "warning": "本体193×344.5×272.5、付属パン・閉蓋込みH283.5。卓上型・床置/自動支持禁止。保温・熱源離隔・支持・衛生・光学・価格未確認。"
  },
  {
    "id": "native-222-rftrc-11wh",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFTRC-11WH",
    "label": "テンポ W1100 レジカウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -550,
      0,
      -309
    ],
    "modeledMaxMm": [
      550,
      1000,
      309
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "659d28be20768a820805ba93d38c2811b59ac81edb96bf0056d619b93a0a064e",
        "bytes": 47684,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      },
      "mid": {
        "sha256": "30fba294df46f05d3866c6614ae365510e0590ac54fdd1416448e7538767e2d7",
        "bytes": 38408,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      },
      "far": {
        "sha256": "2f5aa305d26ebad90d2c3e981de847418a3703fb61f5e5716acc0e2e948ca4b8",
        "bytes": 30992,
        "pack": {
          "sha256": "bd9f09a8d62c26aaf15b79110c3808c0884115b792598f3010c7eff1828d34c6",
          "bytes": 62121
        }
      }
    },
    "warning": "空・閉引出・固定外形参考、本体D500、客側+Z。貫通切欠の全配線経路・耐荷重・機器支持・操作・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-223-rftrc-60oa",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFTRC-60OA",
    "label": "テンポ W600 レジカウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -309
    ],
    "modeledMaxMm": [
      300,
      1000,
      309
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "354f47b622b93adeab4bf987ddc3c3d8a9d52eea0a40c16e2c36fa8898772e27",
        "bytes": 39280,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      },
      "mid": {
        "sha256": "62d795a4c709278260b24cd6840e0fc7bd9448c7e32c143c62283e489c256272",
        "bytes": 31108,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      },
      "far": {
        "sha256": "d2ed1499d698a0646e8099307e404f50441909427311e15e8c6bc7ca8b9d9c18",
        "bytes": 24844,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      }
    },
    "warning": "空・閉引出・固定外形参考、本体D500、客側+Z。貫通切欠の全配線経路・耐荷重・機器支持・操作・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-224-mef-3tae",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEF-3TAE",
    "label": "卓上電気フライヤー 3L",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -110,
      0,
      -200
    ],
    "modeledMaxMm": [
      122,
      355,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "26ed0eba12c194c7e4bbe043182ba3065451d0e960d8419807e3c2876878637a",
        "bytes": 167268,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      },
      "mid": {
        "sha256": "bf4ecb7aad8a98a0863cecdeb80c86d3de9b6db8ab02e13a431fdad116eb5ffb",
        "bytes": 116604,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      },
      "far": {
        "sha256": "0f5b66a15c421cc844d68a6a7634ceca7b670492d09f26aa1516c732138995b9",
        "bytes": 85896,
        "pack": {
          "sha256": "ff072a0916a8463b1c1f7ad5cfd6daef1287cf6f8f6755ec25a3d210c7400a64",
          "bytes": 86916
        }
      }
    },
    "warning": "卓上型、公称W220/D400/H200・頭部含H355、前後左右の操作包絡別。右持手12mm推定、参照外形W232。空停止。床置/自動支持禁止、開閉・熱・電源・排油・衛生・荷重・価格未確認。"
  },
  {
    "id": "native-225-megm-h057c",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEGM-H057C",
    "label": "電気多目的焼物器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -270,
      0,
      -350
    ],
    "modeledMaxMm": [
      290,
      450,
      420
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "24dcac6f49714baee295032788e65e26863f8a78f795b346147ac4f5f67fc0fc",
        "bytes": 208204,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      },
      "mid": {
        "sha256": "87429b9c419211a97a884d669bef56af1b07088527a7e5a1761ec7294086496a",
        "bytes": 157132,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      },
      "far": {
        "sha256": "625f9ab4e0c7521bbd3932dda692142412255be42a0b0bcd5408fbe5d6869b48",
        "bytes": 126316,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      }
    },
    "warning": "公称540×700×300＋BG150、前ガード70/右ノブ20推定含む静止外形。卓上・専用架台別、床/自動支持禁止。熱・開蓋・配管・電源・支持・衛生・価格未確認。"
  },
  {
    "id": "native-226-00000018270",
    "revision": "1",
    "manufacturer": "KANTEC",
    "model": "00000018270",
    "label": "袋スタンド H1100",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -217,
      0,
      -150
    ],
    "modeledMaxMm": [
      217,
      1100,
      150
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7ae78a18405219da8b6ca61054010a1125ed64c8310300a5db6b92b682312f5a",
        "bytes": 35064,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      },
      "mid": {
        "sha256": "1c682544f0f9c56ec9d638a890d15456898925136217349efa18fba4270b4c06",
        "bytes": 24152,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      },
      "far": {
        "sha256": "cb40764b0a5c9ab2e535dd82cb6b63b04cf568f167f5e3a74960af114a8cdfda",
        "bytes": 23480,
        "pack": {
          "sha256": "2f7e947f39b3aa1d55a9b188db315f94f904f99a4e21d1fa27babb9160756d9e",
          "bytes": 87757
        }
      }
    },
    "warning": "空の2段4クリップ固定参考形状、接合境界補正済。袋保持・スライド・取付・耐荷重・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-227-megm-5ftb",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEGM-5FTB",
    "label": "MEGM専用架台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -270,
      0,
      -287.5
    ],
    "modeledMaxMm": [
      270,
      515,
      287.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4cf98365b6c8acc975ca37946c4a200da2cccf8f6a6d7ea7a1aa0ee99421e217",
        "bytes": 93712,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      },
      "mid": {
        "sha256": "14ecddbab5a06d3854627335096ae3d0b8445768bb85be18b9f6a7eaa550a257",
        "bytes": 66836,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      },
      "far": {
        "sha256": "ea9a45e7b8b29454256178ba5b8d7ffd918533c5e1092e6a4cb979bfeb576b2e",
        "bytes": 47576,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      }
    },
    "warning": "公称540×575×500、ストッパー込みH515、空の固定脚架台参考。指定機器の脚寸法対応のみ、接合/耐震/自動支持/荷重/価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-228-34000000010",
    "revision": "1",
    "manufacturer": "KANTEC",
    "model": "34000000010",
    "label": "スタビハーフ 立位補助",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -230,
      0,
      -200
    ],
    "modeledMaxMm": [
      230,
      470,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "34d48f23b8bc51a9bbaf91eeb543d38b6aaa01a74377ca45e82270da224d6f76",
        "bytes": 26572,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      },
      "mid": {
        "sha256": "e3a40819dee39e4e7ea019f3be04f294ad97ee74ade68e7875ee4fb0d5474a82",
        "bytes": 18324,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      },
      "far": {
        "sha256": "981de6bfd4d90c908f65b1dd0f75e8bc4e452c9c6a90e1a159b1b7ae340c8404",
        "bytes": 16500,
        "pack": {
          "sha256": "bdfbe7c40af398587852791f2b0b51cc8a411e4f7ea315fb5f86ca94e6cdb830",
          "bytes": 43858
        }
      }
    },
    "warning": "最長設定の空外形参考。レバー視覚位置一部推定、調整/人体適合・耐荷重・転倒・価格未確認。通常配置は別途検証後。"
  },
  {
    "id": "native-229-rfpca-na",
    "revision": "1",
    "manufacturer": "RFヤマカワ",
    "model": "RFPCA-NA",
    "label": "プラン インサイドワゴン",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -200,
      0,
      -237.5
    ],
    "modeledMaxMm": [
      200,
      590,
      237.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a229a64e5767c616a7c75a2e8c8be7cd341b5bb483715d8cf02fa125a19b95d4",
        "bytes": 36844,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      },
      "mid": {
        "sha256": "bce0256602ac92ba91a4dd94f9fa04849d48de73524c9c8ca1a89701dbfb3fe1",
        "bytes": 32472,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      },
      "far": {
        "sha256": "ae918e00308bc59da8039b40df0584e0292eb65e8bd81d34b6d258103ddcb94f",
        "bytes": 30308,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      }
    },
    "warning": "閉引出・キャスター付の空静止外形参考。車輪・ロック・引出可動・荷重・木目・価格未確認。固定床自動配置不可。"
  },
  {
    "id": "native-230-meio-l044",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MEIO-L044",
    "label": "卓上芋焼器 LED付き",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -215,
      0,
      -215
    ],
    "modeledMaxMm": [
      215,
      665,
      285
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "09fbe519ce74da0f7fe5638cf1339c62f4f5fb50a126a4795f1548bd94e3324c",
        "bytes": 357804,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      },
      "mid": {
        "sha256": "33fb53bfa0c4c748583b1da2a049d29ff0a0d3c785037d47dd1c30f7ef9f0331",
        "bytes": 274124,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      },
      "far": {
        "sha256": "18b4ebe56b80b4a8524ae46bef31d8f0b999607dc16b5ef6184dabb0ef2dca27",
        "bytes": 237480,
        "pack": {
          "sha256": "ea5114854cc931a94813f9deba152667fc7fea76b6b21420be1f48b0899f8b3f",
          "bytes": 95855
        }
      }
    },
    "warning": "公称430×430×665、前取手70mm含むD500。閉停止時、石と曲面一部代理。卓上型・床置/自動支持禁止。開閉包絡・熱・電源・支持・衛生・価格未確認。"
  },
  {
    "id": "native-231-61-654-6-11",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-654-6-11",
    "label": "小型スキマ型ワゴン ブラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -222.5,
      0,
      -125
    ],
    "modeledMaxMm": [
      222.5,
      1350,
      125
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "09c990757782713a10a03d93b7ecf359f1fdc8f0459446e09f119e64c8cad4fb",
        "bytes": 173180,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      },
      "mid": {
        "sha256": "5198ed3d658ce9b57847f374d2ceae885d70662d3754b432991aaef43a7c03c8",
        "bytes": 112136,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      },
      "far": {
        "sha256": "9bea1aafaccb6aa7a2cf52a15a402ab5c3eaea11d43d265683204b5cb19226b9",
        "bytes": 70792,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      }
    },
    "warning": "空のキャスター付き網型静止外形、遠景は網間引き、別売バスケットなし。固定床自動配置不可、折畳み・荷重・車輪・取付・価格未確認。"
  },
  {
    "id": "native-232-mrek-045t",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MREK-045T",
    "label": "電気卓上ラーメン釜",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -225,
      0,
      -265
    ],
    "modeledMaxMm": [
      225,
      540,
      265
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0d2f4260ebee8f3bbaffc8db1d8edc115b14f6f4c756621c6a7c516dd64f7fe9",
        "bytes": 195788,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      },
      "mid": {
        "sha256": "2e107fdd7488cad6e6da46797edec21ec09f98db71f76bf6a89640210cb683d0",
        "bytes": 126108,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      },
      "far": {
        "sha256": "9c15f570a7a5bec47fb6de0d9bc31071e586fc4ace27a4cb145bea9b4d965f84",
        "bytes": 91924,
        "pack": {
          "sha256": "22e164664410046a227935712b56fff52bb2f1365f101e3761b18d231f5b7df7",
          "bytes": 118650
        }
      }
    },
    "warning": "公称450×530×300＋BG150、水栓頂H540推定の空停止参考。卓上型・床置/自動支持禁止。4付属籠未配置、実動作・熱・給排水・電源・支持・衛生・価格未確認。"
  },
  {
    "id": "native-233-rfkd-9060whh",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFKD-9060WHH",
    "label": "記載台 ハイ ホワイト",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -300
    ],
    "modeledMaxMm": [
      450,
      1330,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "91b2d79723cc334694d0c59a8e5150942fc9b3233321b811e5a496e94fbf8a4f",
        "bytes": 56856,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      },
      "mid": {
        "sha256": "e2258ba611deadc4dc1b48718b2274c551fdf093d2cef82dff9eef4180e383ec",
        "bytes": 49500,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      },
      "far": {
        "sha256": "bfdc4f523bdd58dc47bc83f942a666f62c8342e84d92c4a4006371b52e79ade8",
        "bytes": 42028,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      }
    },
    "warning": "空の記載台静止参考、天板高950mm、書類ポケット・ペン収納。固定・耐荷重・転倒・利用適合・価格未確認。"
  },
  {
    "id": "native-234-iws450",
    "revision": "1",
    "manufacturer": "小林熱機",
    "model": "IWS450",
    "label": "蓄氷シンク",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -225,
      0,
      -300
    ],
    "modeledMaxMm": [
      225,
      850,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ba651d43ab597ad53f98f6844638eec5a68276eca99fecfa409d7ede2cb9129a",
        "bytes": 375108,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      },
      "mid": {
        "sha256": "f4d480b5e34630ea2f7e227421d15d6af7d1d005f7d44f6232e97a171197cc3a",
        "bytes": 356860,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      },
      "far": {
        "sha256": "592de6896f7cf9bf25e93217dcf31ef6c1bd74092f1c911c349c9decf78774f9",
        "bytes": 342108,
        "pack": {
          "sha256": "f3115d2e6ffc3f4eb77f7ce19e68923b51fa2f54af8260009fbeda7a655bde97",
          "bytes": 82833
        }
      }
    },
    "warning": "450×600×850mmの空停止参考、天板高750mm・槽・脚は写真推定。冷却・氷・排水・電源・保守余裕・施工・価格未確認。"
  },
  {
    "id": "native-235-61-426-57-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-426-57-2",
    "label": "樹脂製ラック角大 4段",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -208,
      0,
      -147
    ],
    "modeledMaxMm": [
      208,
      1050,
      147
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "be1c22e91fd80d35479efa60d6790342a2c623f1e8abee506fec23a87446c01b",
        "bytes": 118976,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      },
      "mid": {
        "sha256": "390969375581f9d77526de129f779edd10863137c9dba57e8a4b383c59df8183",
        "bytes": 77284,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      },
      "far": {
        "sha256": "045685e0aec9f74527fa75b2ab1d235453e6fc4e22806ff756f378e014167b93",
        "bytes": 59804,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      }
    },
    "warning": "空の4段キャスター付き静止参考。棚高は図面解釈による推定、樹脂は不透明代理。固定床自動配置不可、光学・荷重・車輪・組立・価格未確認。"
  },
  {
    "id": "native-236-rg200c",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "RG200C",
    "label": "大根オロシ専用機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -128.3,
      0,
      -182.3
    ],
    "modeledMaxMm": [
      128.3,
      402,
      231.3
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "826ccb1fa34f43b6c400196671d9f0c659ce6d7408cb9d4a61ff1d3a58aa687b",
        "bytes": 145564,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      },
      "mid": {
        "sha256": "44d53787042c354f0744a6e84ef1803afc735120b0b11841f6b5fd5c94941a8f",
        "bytes": 84316,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      },
      "far": {
        "sha256": "e8ec108319deea06660cc8ecf84923ebaf304176b528d69659a9f746b871e45a",
        "bytes": 48280,
        "pack": {
          "sha256": "35fde46f1520735c8a74b75d8c6d643bc193a39ee9109b3d5bc142ed0ece934a",
          "bytes": 129116
        }
      }
    },
    "warning": "本体図256.5×364.5×402・押棒装着D413.5、入口図/web寸法差あり。卓上停止参考、刃・電源コード未制作。床置・自動支持不可、加工・洗浄・支持・価格未確認。"
  },
  {
    "id": "native-237-rfkd-9060whl",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFKD-9060WHL",
    "label": "記載台 ロー ホワイト",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -300
    ],
    "modeledMaxMm": [
      450,
      1130,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9301cc9695066ed239b2edd40efd5173c1c5af7e3dcb356b510b424448f850be",
        "bytes": 56892,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      },
      "mid": {
        "sha256": "24cdb3edcaf10b973ed4e96c72c64a6ffb4afe645b13a09bbfec5c708974fc3d",
        "bytes": 50720,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      },
      "far": {
        "sha256": "67b823f67d8a3857f31fa1bcdd2cbdff68bb36b6f754b3e6505a53d818079ba2",
        "bytes": 42508,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      }
    },
    "warning": "空のロー記載台静止参考、天板FL750、下棚なし、開口864×732×450mm。車いす適合・利用余裕・荷重・転倒・固定・価格未確認。"
  },
  {
    "id": "native-238-st-1",
    "revision": "1",
    "manufacturer": "サンテック",
    "model": "ST-1",
    "label": "ベルジャンワッフルベーカー 丸型",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -127.5,
      0,
      -222.5
    ],
    "modeledMaxMm": [
      127.5,
      165,
      222.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "9e3152c31a65fb5a03c34a39309a5dabeccb514e89292919ad4df108389772ac",
        "bytes": 220060,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      },
      "mid": {
        "sha256": "c30bb0d6cece01e88fb7527892a614e98417af38a323b55208b8d54e825e71be",
        "bytes": 181044,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      },
      "far": {
        "sha256": "4d5e3403ce2d7c391b556963c1f93d2309377de68575fae6c2c917eb59e86bb2",
        "bytes": 155636,
        "pack": {
          "sha256": "be62cc3af57b3918474b530f28f01afb07ffd271eec9854f2ab00f57a050de99",
          "bytes": 87403
        }
      }
    },
    "warning": "閉OFF本体255×445×165mm、開蓋H440別参考。上下プレート焼成φ174×16、細部写真推定。卓上専用・床置/自動支持禁止。開閉軌跡・熱・電源・衛生・据付・価格未確認。"
  },
  {
    "id": "native-239-61-115-3-2",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-115-3-2",
    "label": "木製ボックススタンド4段",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -200
    ],
    "modeledMaxMm": [
      300,
      1615,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "08bb9de580f5a6e442fe4041f54381feb8ec5a6f13d11c2941a6b1c860ad6c62",
        "bytes": 57812,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      },
      "mid": {
        "sha256": "6abd4d52c6bedb08ebbada00d046ee3533d3101889cbcf0324571e02e93da465",
        "bytes": 49572,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      },
      "far": {
        "sha256": "ab476f01f94e1b47b2efa60509df225d8a8bfc7841be24153a00769db1b3464a",
        "bytes": 37912,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      }
    },
    "warning": "空4箱・閉非収納台座の静止参考、箱内570×370、前70/後153。棚高/継手推定、GLB単色。荷重・転倒・固定・価格未確認。"
  },
  {
    "id": "native-240-mychef12",
    "revision": "1",
    "manufacturer": "FMI／Carpigiani",
    "model": "MY CHEF 12",
    "label": "製菓用マルチクッキング機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -252.5,
      0,
      -391
    ],
    "modeledMaxMm": [
      252.5,
      1210,
      518
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c6c2149ff608569c331858bf29ba2fb2a8a55c7ea25273a2f8f7fdd9c3ff7250",
        "bytes": 471388,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      },
      "mid": {
        "sha256": "757df213ddf654bf2e9c965eccb8673516a0958dee63f8eaae78ab2ea69959e1",
        "bytes": 413260,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      },
      "far": {
        "sha256": "e6589eebdf3af8874ec26ae596a79f71a367f3d4d86a06484ee483a1185673ae",
        "bytes": 384152,
        "pack": {
          "sha256": "0a887cd699ab7e870b5e188c4d60c316a5c197ee24cf459ea5db5c526991e460",
          "bytes": 162404
        }
      }
    },
    "warning": "公称505×730×1160、前後突起込D909・蓋頂H1210推定。停止閉・上棚FL482、キャスター付き参考。固定床自動配置不可、冷温・水電気・清掃・据付・価格未確認。"
  },
  {
    "id": "native-241-fg-60kal",
    "revision": "1",
    "manufacturer": "A&D",
    "model": "FG-60KAL",
    "label": "台はかり 60kg",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -195,
      0,
      -387
    ],
    "modeledMaxMm": [
      195,
      781,
      387
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d81e9608e91e2cb6e662e28ecf53dfcdd02d043f447df38ffbdcf54f9c6ee934",
        "bytes": 99632,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      },
      "mid": {
        "sha256": "fb4070b00eb401d3d81e1e8dfd32d505b3785cc136d03ce3d969d4137aa4a23e",
        "bytes": 58612,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      },
      "far": {
        "sha256": "3b5c8bc7ac7ce49a3d76ec8cd1bbf05a384b011e0976782b4ae2478ae0d25fff",
        "bytes": 42780,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      }
    },
    "warning": "390×774×781mm・荷皿390×530 FL128、公式図実線静止角のOFF参考。荷重・校正・取引証明・電源・表示角可動・価格未確認。"
  },
  {
    "id": "native-242-rw-s086",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "RW-S086",
    "label": "焼き網専用ロストル洗浄機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400,
      0,
      -300
    ],
    "modeledMaxMm": [
      400,
      1012,
      345
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b3f0ea18bd6668a3b04e41459c9337103f40f370d9cce5c30846190da2d64e17",
        "bytes": 167948,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      },
      "mid": {
        "sha256": "d5106c791f9059ffceca73f869e1f1424bef7feccbd9ea3095f66dc411d070f9",
        "bytes": 114660,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      },
      "far": {
        "sha256": "f7853861b35e6be57933da8984988aecb11efe8f4da6ca33844e910d3e8946ea",
        "bytes": 87512,
        "pack": {
          "sha256": "e065f9b4375b11e25adc664b8074056b2e06dee7cef09a5fd9d0bf8791bb8540",
          "bytes": 92219
        }
      }
    },
    "warning": "公称800×600×1000、取手D+45・蝶番H+12推定。停止閉・6固定穴、開扉H1625別包絡。ドラム未制作、アンカー・排水/電源・運転・保守・衛生・価格未確認。"
  },
  {
    "id": "native-243-rs-ta1200",
    "revision": "1",
    "manufacturer": "山金工業",
    "model": "RS-TA1200",
    "label": "縦置きロール材スタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -374,
      0,
      -290
    ],
    "modeledMaxMm": [
      374,
      1704.5,
      290
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2369907ebc1700440254689edfbb19928fc0fc318845c36c3116f1a12dce2bec",
        "bytes": 58208,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      },
      "mid": {
        "sha256": "64e8a62da6229b86ddbee8be4b757c3bdf8b86d54242276b7b1930ef818a5cc5",
        "bytes": 34600,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      },
      "far": {
        "sha256": "1ecc24445ce680a3e6a97c0762506641dc79dc281e8e036bf742912007f53fbe",
        "bytes": 30644,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      }
    },
    "warning": "通常748×580×1704.5mm、交換H1916.5別参考。空・刃なし・盤FL350、キャスター付き静止外形。固定床自動配置不可、交換/切断/芯棒/荷重/移動/価格未確認。"
  },
  {
    "id": "native-244-ssn-uja",
    "revision": "1",
    "manufacturer": "鈴茂器工",
    "model": "SSN-UJA",
    "label": "上出し式シャリ玉ロボット",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -190,
      0,
      -291.5
    ],
    "modeledMaxMm": [
      190,
      1178,
      291.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7dade5b96c95e2d239d66279b3f5c5f9875308ea3f4badf368d919511a47d22e",
        "bytes": 374792,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      },
      "mid": {
        "sha256": "49ed4818bb4438615d1d47d2407ac6ef4c12de3d7d77d6e87a18f1016235e99a",
        "bytes": 198624,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      },
      "far": {
        "sha256": "8bc63200bc0e8029e9075f0c11b0d734521aa3ae0d97be0510ed29ad27d24b86",
        "bytes": 125544,
        "pack": {
          "sha256": "7dec9a8068268dbb83cafd19d837d50e5a87d323ea86be6bbf084071df94e12d",
          "bytes": 121361
        }
      }
    },
    "warning": "標準380×583×1178、受取FL750・ガードFL800、閉OFF・キャスター有。固定床自動配置不可、開扉/レーン接合/稼働/衛生/据付/価格未確認。"
  },
  {
    "id": "native-245-nels-1",
    "revision": "1",
    "manufacturer": "本宏製作所",
    "model": "NELS-1",
    "label": "搬入カゴ車 グリーン鋼床板",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400,
      0,
      -300
    ],
    "modeledMaxMm": [
      400,
      1700,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8f3658a9f6eb17ca6fcd5dae606f0f7575ce016d9de1c39ec2dccc4baafd12ff",
        "bytes": 100040,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      },
      "mid": {
        "sha256": "caea78c4cfbf4e6fa584eca2b4507e3bcab0102ed2eadf27e88272500077864b",
        "bytes": 63364,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      },
      "far": {
        "sha256": "4ead315b67b1a57db510f57b97d214846e9c0ca6154507805f5e73614c419e01",
        "bytes": 55264,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      }
    },
    "warning": "800×600×1700、内730×540×1470、空・前バー閉・キャスター付き、棚板等オプション無し。固定床自動配置不可、積載/折畳/移動/荷重/価格未確認。"
  },
  {
    "id": "native-246-ct-mill",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "CT-Mill",
    "label": "計量式ドリップコーヒーミル",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -112.5,
      0,
      -217.5
    ],
    "modeledMaxMm": [
      112.5,
      710,
      217.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a6dc64f3cdf5cdda391cc9571772f04bf93cd8e485ba991f0808f79501d88965",
        "bytes": 206620,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      },
      "mid": {
        "sha256": "64863d48b9c355260ea861d1c299612980978600c32d6bd0d2079017d46fd282",
        "bytes": 150964,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      },
      "far": {
        "sha256": "f762509c0ed099c22ebaf91d3548357da95d9492171ad6741e93f071b7f3479b",
        "bytes": 117788,
        "pack": {
          "sha256": "30f951fcdd92eecdd81895ca7001e93845160b2a2b946140d220b6d4ff296233",
          "bytes": 109787
        }
      }
    },
    "warning": "225×435×710、計量台FL110・出口FL230、空ホッパーOFF。卓上専用、床置/自動支持不可。計量・光学・刃/清掃・電源・支持・価格未確認。"
  },
  {
    "id": "native-247-61-844-50-3",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-844-50-3",
    "label": "白ネットラック5段",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -310,
      0,
      -200
    ],
    "modeledMaxMm": [
      310,
      1500,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "46a6345a10c3127207a6e3d8aa56df3a7f7370e9335ccdf3ec2072aa6533778f",
        "bytes": 619072,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      },
      "mid": {
        "sha256": "ccc0ca0e04702baf4ac1eaca7171a36a9919d133f749617ff518cb022649ecb7",
        "bytes": 237620,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      },
      "far": {
        "sha256": "e738d603e004c0e658228b926b41a39e6f5e832165bc8902bd25c5727b6e8c30",
        "bytes": 114048,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      }
    },
    "warning": "空5段・白ネット、原寸620×400×1500、棚位置内部は写真推定。遠景網間引き、キャスター付き固定床自動配置不可、折畳/可動・荷重・価格未確認。"
  },
  {
    "id": "native-248-vetrina-6",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "Vetrina 6",
    "label": "ジェラート6バットショーケース",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -350,
      0,
      -425
    ],
    "modeledMaxMm": [
      350,
      1270,
      425
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "17995401d80a81bcbcc911e6d8cc8a35fa778555dc564e0ce65048572921abfb",
        "bytes": 322200,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      },
      "mid": {
        "sha256": "3f6b5034aec6dd6bddfc6aacf16c883c8141294143de1abd2c1faa557c267d67",
        "bytes": 278112,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      },
      "far": {
        "sha256": "d5d1e2cd92dc7143bb6ac98e30a0e6a12615c5f1568ad8ec71af2d60f8f9664d",
        "bytes": 256012,
        "pack": {
          "sha256": "ba60640b8ed9470ec9d0837dfb14d6c3f60c8f1284bd5ab5900a4d7e960d348f",
          "bytes": 233476
        }
      }
    },
    "warning": "700×850×1270、空6バット（付属参考・別在庫なし）、停止閉、R500前二重ガラス参考。冷却・庫温・光学・排熱・電源・清掃・据付・価格未確認。"
  },
  {
    "id": "native-249-rfsgd-1275",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFSGD-1275",
    "label": "乾式作業台 W1200",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -375
    ],
    "modeledMaxMm": [
      600,
      740,
      375
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "866a6bd829a4a01635cd6f2e3424ee06b55ebab2b539a6925d3ad74a84959b91",
        "bytes": 44056,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      },
      "mid": {
        "sha256": "b4b5e72b160c015c0e0713f06119ff5a6e8040afa7c9e4ad1703242c496643e3",
        "bytes": 28124,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      },
      "far": {
        "sha256": "c4728b243461dd852d6eade953f7c231974745ce82f4899fb776844e1ffde7d4",
        "bytes": 22248,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      }
    },
    "warning": "空乾式作業台1200×750×740、T25・4脚40角・H型補強、別売棚なし。荷重・組立・湿潤/熱作業・据付・価格未確認。"
  },
  {
    "id": "native-250-mof-20b",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MOF-20B",
    "label": "油ろ過機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -165,
      0,
      -297.5
    ],
    "modeledMaxMm": [
      165,
      315,
      297.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "149c1cbee13306555d57db249095eead3f5fd80baf9079f579be486c3c69f200",
        "bytes": 286884,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      },
      "mid": {
        "sha256": "3479e64916d585886adb747bc89c85bd62428fbc580fb949e971ed48efc71172",
        "bytes": 165020,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      },
      "far": {
        "sha256": "523abeab2b85526aaf6916c1a19be664bdec11dfb842a890da0c25d2f52f8d98",
        "bytes": 111772,
        "pack": {
          "sha256": "d9b674e8b34399decb3905dbaa188bc27f6bec7f19221a4a9c008bf33b767477",
          "bytes": 82748
        }
      }
    },
    "warning": "公称330×550×315、カプラ含D595、20L、空OFF・ホース未接続。内部ろ過代理/カプラ形状推定。キャスター付固定床自動配置不可、熱/性能/支持/衛生/電源・価格未確認。"
  },
  {
    "id": "native-251-rfgst-1212nabk",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFGST-1212NABK",
    "label": "収納付テーブル ナチュラル×ブラック",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -600
    ],
    "modeledMaxMm": [
      600,
      720,
      600
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e0b90731d12281c3d866d4bd1efe593ee5a324ee30813c79804f9d0fd64e5b33",
        "bytes": 53624,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      },
      "mid": {
        "sha256": "576a4b23201d0d5fb0f711bcdb0c6a2026be3f01342bf92164d48c342aef5ade",
        "bytes": 46956,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      },
      "far": {
        "sha256": "930d0bc8f05d5847bce1b8716bc03acf863632147bf224788874f1b85ff3e607",
        "bytes": 38816,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      }
    },
    "warning": "1200×1200×720、T25、中央収納・閉扉・配線蓋/受け参考、電源タップなし。細部写真推定。荷重・配線・増連・扉操作・据付・価格未確認。"
  },
  {
    "id": "native-252-hb750a",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "HB750A",
    "label": "ブロック氷削機 BASYS フィーノ",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -140,
      0,
      -227
    ],
    "modeledMaxMm": [
      140,
      763,
      227
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "11eab96e34744f945db4329528f44789b77a85a5a3a0132ec638ef3ccc75ead4",
        "bytes": 269036,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      },
      "mid": {
        "sha256": "9f37cb27625685115725b3f6262fb63f877695c9e29008f0ed426aabb9b371aa",
        "bytes": 208932,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      },
      "far": {
        "sha256": "b2cd4644b562da1afd35e0d455d59531669904b60e7522641d21483d63634326",
        "bytes": 162832,
        "pack": {
          "sha256": "9248948188a07e3b2ec80d112dbaedbf495b7d67e7c1c4ea6525a8d11c147124",
          "bytes": 91968
        }
      }
    },
    "warning": "280×454×763、空閉OFF、受皿FL51/開口202、透明ガード・押え代理。卓上のみ床置/自動支持不可、刃/氷/ホースなし。開閉・安全・電気・排水・衛生・価格未確認。"
  },
{
  "id": "native-253-ub-280-224-0",
  "revision": "1",
  "manufacturer": "テラモト",
  "model": "UB-280-224-0",
  "label": "24本用傘立て",
  "physicalMode": "floor",
  "admission": "reference-only",
  "modeledMinMm": [
    -261.5,
    0,
    -183
  ],
  "modeledMaxMm": [
    261.5,
    500,
    183
  ],
  "frontAxis": "unknown",
  "lods": {
    "near": {
      "sha256": "e2d605692c761acd7a96b38b96684caf92b5b438e794ce9a21891811a9d9e695",
      "bytes": 111352,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    },
    "mid": {
      "sha256": "9165d4b96339e49dba364d8fd3c2d776bf209d5d71d99f730e586c64093b4b25",
      "bytes": 80048,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    },
    "far": {
      "sha256": "54b1bcceb5bbf73d23eb9093fd5f01ba8101ad1a0eab2366451cdfc3760eb719",
      "bytes": 68864,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    }
  },
  "warning": "約523×366×500、6×4格子・受皿2の展開静止参考。折畳・排水・耐荷重・転倒防止・価格未確認。"
},
{
  "id": "native-254-j-100",
  "revision": "1",
  "manufacturer": "FMI ロボクープ",
  "model": "J-100",
  "label": "業務用ジューサー（2024年型）",
  "physicalMode": "surface",
  "admission": "reference-only",
  "modeledMinMm": [
    -131,
    0,
    -283
  ],
  "modeledMaxMm": [
    131,
    628,
    283
  ],
  "frontAxis": "unknown",
  "lods": {
    "near": {
      "sha256": "7234765a65b57b185ecf7a869de172e508821a0afc06f2c34328cae8df734d06",
      "bytes": 182396,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    },
    "mid": {
      "sha256": "a6e9d475f1ac59fff6382fadb318d7525f1028faae1659a8f010143a1b1611ba",
      "bytes": 122896,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    },
    "far": {
      "sha256": "e0ee6e5b4877ee79272409cc12cac4e59c48d65858ebd6bf6de5aaec1518a025",
      "bytes": 88896,
      "pack": {
        "sha256": "bb0c913e2c0c9e7746a828d5bb0f2d5813e7b47fb2277226cb7a930b08e0ce55",
        "bytes": 110500
      }
    }
  },
  "warning": "262×566×628、投入φ79、短い注出口FL270、空OFF。卓上のみ床置/自動支持不可。別注出口・刃・果実・配線なし。支持・清掃・安全・排液・価格未確認。"
},
  {
    "id": "native-255-p-200",
    "revision": "1",
    "manufacturer": "富士インパルス",
    "model": "P-200",
    "label": "卓上ポリシーラー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -36,
      0,
      -155
    ],
    "modeledMaxMm": [
      36,
      180,
      155
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a88dedfa5e90fe102564897faa9709445c03963c79c67a478b5eb346448d374f",
        "bytes": 45076,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      },
      "mid": {
        "sha256": "7988794aa9b041ae3c557a03ac00c43dbeb0ac5513d8a78951e8c1f060aae27e",
        "bytes": 37196,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      },
      "far": {
        "sha256": "2ca8c9bc1e1d03ed2d6456287b966f43555c4f25c45deab7662dcbef23987d7e",
        "bytes": 28968,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      }
    },
    "warning": "72×310×180、静止開姿勢、シール200×2。卓上のみ床置/自動支持不可、電源線/操作機構未再現。加熱・圧着・電気・支持・価格未確認。"
  },
  {
    "id": "native-256-ct-1005c",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "CT-1005C",
    "label": "カフェトロン アイスコーヒー抽出機",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -230,
      0,
      -282.5
    ],
    "modeledMaxMm": [
      230,
      765,
      282.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d722861dc3fcde7a989fba308225c45211680780a6b3bb0907ca0a76cae117bc",
        "bytes": 852040,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      },
      "mid": {
        "sha256": "29c47aeaf34a194301bd03e0bd2652f1a2cb609d3b9d1f067e1a9dc11e536fae",
        "bytes": 807548,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      },
      "far": {
        "sha256": "7be731c12b031845cd25674a3516bbe3c9cd8e0e3730cf6f086eabcfd88069a9",
        "bytes": 779848,
        "pack": {
          "sha256": "aee892eebff53055f9feef0290abbf1c2e84abe8c407bd97762f7a5a4ac29dff",
          "bytes": 315217
        }
      }
    },
    "warning": "460×565×765、閉OFF、トレイFL83/開口185、開ファンネルH920別。卓上のみ床置/自動支持不可。通風代理、200V・給水/排水・支持/放熱/衛生・価格未確認。"
  },
  {
    "id": "native-257-61-839-7-1",
    "revision": "1",
    "manufacturer": "ストア・エキスプレス",
    "model": "61-839-7-1",
    "label": "手すり付き2段踏台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -217.5,
      0,
      -225
    ],
    "modeledMaxMm": [
      217.5,
      965,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5b5cf6c39687d31272b887320fb802edabc2068fa61552e754479f37f6cb7505",
        "bytes": 71052,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      },
      "mid": {
        "sha256": "ae4d8300cfe2fcc05acff5c09e7343ee7c57a11aa31ae7b41db96d1683c64554",
        "bytes": 51188,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      },
      "far": {
        "sha256": "a215754e0d32d63afebda88951a9d8d85a604ed888a17d6ab2ba70d2a7ba9cda",
        "bytes": 38452,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      }
    },
    "warning": "展開435×450×965、上段FL535/下段FL265。静止展開参考、折畳状態・実昇降・耐荷重・ロック・転倒防止・価格未確認。"
  },
  {
    "id": "native-258-st070a",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "ST070A",
    "label": "フルーツスライサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -135.5,
      0,
      -166.5
    ],
    "modeledMaxMm": [
      135.5,
      382,
      166.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "dfbcba81ece03d6a1f95ff94ca5a363aee74b619ee4b20a77bca9b91fd470b43",
        "bytes": 276072,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      },
      "mid": {
        "sha256": "39848882843e14531edad3ff7fd9ac1a7aade6aa2b289d8eec2e3e820750a700",
        "bytes": 136788,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      },
      "far": {
        "sha256": "8ae9c2205c7e1b06d8c4d76fe2d8cb8409b16cdb0247a4e6b1cc51c682677e30",
        "bytes": 71860,
        "pack": {
          "sha256": "fbb4dedaed8eba57c19cfa8793fd9216967c600b72bbb07a679420b766bff000",
          "bytes": 146059
        }
      }
    },
    "warning": "公称271×333×358、押し棒装着H382の静止原寸。卓上のみ床置/自動支持不可。刃/食品/コード未制作。清掃・支持・安全・運用・価格未確認。"
  },
  {
    "id": "native-259-rsh-180nl",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "RSH-180NL",
    "label": "H型対面サッカー台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -900,
      0,
      -300
    ],
    "modeledMaxMm": [
      900,
      700,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b56a58a27fb8af64df4ac8ac6ecefd177b6ef3cbae4c9c359d2b008e450d4d1f",
        "bytes": 39948,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      },
      "mid": {
        "sha256": "052e1275a4d4abfd4dbff154faff852ea0c50b31e5668eec4d4d127b5d3762a4",
        "bytes": 25896,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      },
      "far": {
        "sha256": "f784c972a436f448a94e2a8934e683f02d0ac96f556dd69a3a7d3dc38f0c77e6",
        "bytes": 19728,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      }
    },
    "warning": "1800×600×700、基部1760×410、H型固定空静止参考。別売ゴミ箱/椅子なし。板厚/仕上げ代理、人体適合・耐荷重・施工・価格未確認。"
  },
  {
    "id": "native-260-pgs-1-100",
    "revision": "1",
    "manufacturer": "FMI UNOX",
    "model": "PGS-1(100)",
    "label": "パニーニグリラー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -165,
      0,
      -230
    ],
    "modeledMaxMm": [
      165,
      180,
      230
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5b2381f7553372abb5c2edccfb2011ae3bd00b8eefbd52c99a0f061c6bea7811",
        "bytes": 160384,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      },
      "mid": {
        "sha256": "d81789d5ae9518769be851949bf2a962e9418d54949a5f5546a8781adea6a25c",
        "bytes": 104912,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      },
      "far": {
        "sha256": "b61c3d9883593f03795c8a6de2030d236b3a173f0e11b04d98833abbfa6d5251",
        "bytes": 69176,
        "pack": {
          "sha256": "fbd6496a62b1e332f1f118bb0c2bae698fb673d850d93d89d0883abdd9e5baae",
          "bytes": 76303
        }
      }
    },
    "warning": "公称330×445×180、突起含むD460、開H535図/H530取説別、閉空OFF。卓上のみ床置/自動支持不可。熱・電源・衛生・支持/開閉・価格未確認。"
  },
  {
    "id": "native-261-rsh-150nl",
    "revision": "1",
    "manufacturer": "三洋スーパースタンド",
    "model": "RSH-150NL",
    "label": "H型対面サッカー台 W1500",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -300
    ],
    "modeledMaxMm": [
      750,
      700,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "87d7b3459d6a3f74914fdff8b796831a94cd47c545e5108bbd9cb26d1ffbcf91",
        "bytes": 39508,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      },
      "mid": {
        "sha256": "9dcb556b05c8ae8ad1655c1ca6edb3cf493b382c9d3b4330b2d28f023494cf1c",
        "bytes": 25840,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      },
      "far": {
        "sha256": "d5ded7d52549c13e064e9c9d1329e9e39b536735e278fc905959914533605e7a",
        "bytes": 19672,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      }
    },
    "warning": "1500×600×700、基部1460×410、独立SKU固定空静止。別売ゴミ箱/椅子なし。板厚/仕上げ代理、人体適合・耐荷重・施工・価格未確認。"
  },
  {
    "id": "native-262-msd-l5151-g4",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MSD-L5151-G4",
    "label": "リフト式ラック・グラス供給台 4オーガナイザー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -265,
      0,
      -320
    ],
    "modeledMaxMm": [
      265,
      1360,
      320
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f646b6e83e66b5c9f8b31f51abcd49e547f4f8e0a47cfbf4229877cad79b8f64",
        "bytes": 177924,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      },
      "mid": {
        "sha256": "e5c3aa41a7bfb5c268ba1a92bab22bd7179f5b4ff73ede1bd8d80979f16c4b00",
        "bytes": 141300,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      },
      "far": {
        "sha256": "a579f9c621b504206885096a9172a013808af7dddafcac3a8d0baa6076e03c5c",
        "bytes": 109280,
        "pack": {
          "sha256": "2477762a4e2c482ace2f751f9953a12f1da5c652912696c37121ef61d0315a74",
          "bytes": 56631
        }
      }
    },
    "warning": "530×640×1360、受台510×510、4空箱・4輪静止。リフト停止FL850代理、実荷重/昇降/走行/衛生・共用計上/価格未確認。"
  },
  {
    "id": "native-263-fjr-150k",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "FJR-150K",
    "label": "青果片面平台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -450
    ],
    "modeledMaxMm": [
      750,
      1000,
      450
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "035accf1d590d4187f628976c6a6252a4f1756ec9e06750cd90bf94d4e175b01",
        "bytes": 125680,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      },
      "mid": {
        "sha256": "299a963b61eaaf18fe7d395f62bcab022f6aee5446794aee2dc2483e736dc3eb",
        "bytes": 103132,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      },
      "far": {
        "sha256": "ac9dc779e3bf75a4425ed1244055392b82912cef8b0a4f7b8e38d44fc06fe5a7",
        "bytes": 88044,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      }
    },
    "warning": "1500×900、前H700/後H1000、大小ストッカー・4仕切及び穴、空格納静止。木目等代理。引出/キャスター/荷重/穴・施工・価格未確認。"
  },
  {
    "id": "native-264-gcklpa",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "GCKLPA",
    "label": "かまど型羽釜炊飯機 LPG型",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -306.5
    ],
    "modeledMaxMm": [
      300,
      440,
      306.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "27e48a77d4c488ccf35617f803bd28b407d1b33e67104d2aedacc98ce56dc750",
        "bytes": 233108,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      },
      "mid": {
        "sha256": "b769a85dd941518369f08400c3cbf2e8d04a4361c53ea5ef70e0c1b03bbd6eb3",
        "bytes": 183564,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      },
      "far": {
        "sha256": "7a80e3178fe4d2c5af9a30e9262b93ba90287ae86da416e1990f73290f52bb2a",
        "bytes": 158068,
        "pack": {
          "sha256": "b8b034ddd166bd246a974ff2a508a4ca1daea668769341b99e44f801087728c4",
          "bytes": 109190
        }
      }
    },
    "warning": "公称600×600×440、突起込参考D613、空OFF、羽釜/木蓋別売なし。卓上のみ床置/自動支持不可。燃焼機構なし、配管・ガス接続・台支持/施工・価格未確認。"
  },
  {
    "id": "native-265-ja-r750",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "JA-R750",
    "label": "円形販売棚台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -375,
      0,
      -375
    ],
    "modeledMaxMm": [
      375,
      650,
      375
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c984502e29f46096b1b6ad7e505833da8febc82583ffff3d4ac77ed156f51175",
        "bytes": 135640,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      },
      "mid": {
        "sha256": "ec9d069fc2344bf189d29f750177c25e8d86e21e8bfe4a06aa77a46e8312b2bd",
        "bytes": 96732,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      },
      "far": {
        "sha256": "4ba5e96907bab52e261fd2571b6a40ad71b42bdf893e75f0aa57b19cd5bc4ce0",
        "bytes": 34440,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      }
    },
    "warning": "φ750×H650、陳列深100・FL550、空静止キャスター付。板目地/底材/車輪代理、荷重・移動・清掃・価格未確認。"
  },
  {
    "id": "native-266-cv-150b",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "CV-150B",
    "label": "バーチカルフードカッター",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -115,
      0,
      -136
    ],
    "modeledMaxMm": [
      115,
      380,
      136
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "35003b032d2199de971f60f696f032f0b2500a4e74fde6ce24da6204a18c08f9",
        "bytes": 84264,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      },
      "mid": {
        "sha256": "1a30f54d40eb567ff402ad7c1ff7a8348a9eb452dbd159b5050c0b17d944da10",
        "bytes": 56648,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      },
      "far": {
        "sha256": "4d4dd60f8648a9d2b18aefa880e1b84a2c751b8695f078c0edb509bbc762aa50",
        "bytes": 38292,
        "pack": {
          "sha256": "0d7aeed95873b69952ddfb342aaa338fb44a62c2de7327667ac5507e981ed61b",
          "bytes": 89952
        }
      }
    },
    "warning": "230×272×380、投入口φ100/カバーφ160、V2内面代理。卓上のみ床置/自動支持不可、空OFF、刃/食品/コードなし。処理/清掃/電気/支持・価格未確認。"
  },
  {
    "id": "native-267-se-21",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "SE-21",
    "label": "木製生花台3段平台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -460,
      0,
      -390
    ],
    "modeledMaxMm": [
      460,
      800,
      390
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8caec0a115941384a73ce30115a32336246ebde7ac49911a2801e0d782a87ca9",
        "bytes": 47936,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      },
      "mid": {
        "sha256": "27a928e060d7eb286f927a452e378a812f87fb4b155e58441c60147b9849a00a",
        "bytes": 43120,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      },
      "far": {
        "sha256": "32986fdb0552f5db71437a2b5f455c1a2c23505477c5f023a32b0b5134b0d549",
        "bytes": 40720,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      }
    },
    "warning": "920×780×800、3段空凹部、移動車輪・パイン色代理。花桶/花/蓋別、内寸/耐水/排水/荷重/移動・施工・価格未確認。"
  },
  {
    "id": "native-268-bue01b",
    "revision": "1",
    "manufacturer": "中部コーポレーション",
    "model": "BUE01B",
    "label": "バームクーヘン専用オーブン",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -439.5,
      0,
      -400.5
    ],
    "modeledMaxMm": [
      439.5,
      896,
      400.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "1ad2bf4c5169a583c304f4cc52c05853860338aa66b73407fb73dab485e37dc6",
        "bytes": 244096,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      },
      "mid": {
        "sha256": "0910e2ebc311448b2973f80d1422a04f6d1bf2b93d4fab2352b68cc53f24ed9c",
        "bytes": 211036,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      },
      "far": {
        "sha256": "0e58834435c9f82622c12100424d6c30a100c8b986ee0c2ca0049b9960486d3b",
        "bytes": 186412,
        "pack": {
          "sha256": "03d3dbad402412cf988e33a4659ca31b539c3ec4003f5822eae84f2b44118c70",
          "bytes": 77723
        }
      }
    },
    "warning": "公称745(+135)×800×895、固定参考原図鎖879×801×896。120kg閉空OFF。卓上のみ床置/自動支持不可、めん棒/生地/回転機構なし。荷重/熱/配線/施工・価格未確認。"
  },
  {
    "id": "native-269-fisher-3043",
    "revision": "1",
    "manufacturer": "Fisher",
    "model": "3043",
    "label": "埋込ディッパーウェル",
    "physicalMode": "embedded",
    "admission": "reference-only",
    "modeledMinMm": [
      -87.5,
      -165.1,
      -87.5
    ],
    "modeledMaxMm": [
      87.5,
      12.7,
      87.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "cac5096d6724963c49b1c6da015f282e0fcb6ffd5b3bc93579607a92058ceff1",
        "bytes": 424068,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      },
      "mid": {
        "sha256": "ec3dded916b4178c6eba1d7d023231102bd6efd4770163584db2533cf94f3776",
        "bytes": 203964,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      },
      "far": {
        "sha256": "fd67d80f15e23820a870aef41496fc66abfa3674e567d4c7639fb0d5cbc1d307",
        "bytes": 104476,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      }
    },
    "warning": "本体/取付穴φ139.7、フランジ175別、天板0基準上12.7/下165.1。別売水栓・配管なし、埋込専用床置/自動支持/切開不可。設置/給排水/衛生・価格未確認。"
  },
  {
    "id": "native-270-scr-svz67ms",
    "revision": "1",
    "manufacturer": "パナソニック",
    "model": "SCR-SVZ67MS",
    "label": "スライド扉式フリーザー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -388,
      0,
      -236.5
    ],
    "modeledMaxMm": [
      388,
      790,
      236.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3e76efafeb532d0ad5bea1eb7196de97b3c50f9e6718346ec844300a6130c3ab",
        "bytes": 261356,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      },
      "mid": {
        "sha256": "04bab0c34d0e2bbfffbc4453d07b26fa6a826c97217730aceb5b7e99fedfa165",
        "bytes": 177648,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      },
      "far": {
        "sha256": "2373b9d6d4f3b32a8eaf43b33c7fb46a8572afec018586f5397e5d2d2f02a2fd",
        "bytes": 136996,
        "pack": {
          "sha256": "9c448667254dab0e03bb83ff335f68a9d6968a234f7a872358abafb049929d8d",
          "bytes": 212507
        }
      }
    },
    "warning": "776×473×790、後設置20別、閉二枚スライド、5L収納枠代理、97L/-20℃は資料条件。実バット/商品なし、冷却/通風/動作/電気/据付・価格未確認。"
  },
  {
    "id": "native-271-ms-15s",
    "revision": "1",
    "manufacturer": "愛工舎製作所",
    "model": "MS-15S",
    "label": "卓上ミキサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -246.5,
      0,
      -327.5
    ],
    "modeledMaxMm": [
      246.5,
      874,
      327.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "40408b88796cf455fa8d00cd2f961241befcce1161293cf808e5c8bba6890008",
        "bytes": 374580,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      },
      "mid": {
        "sha256": "55d2d2d72f96aa2b96f225f79e4a53164657b52790a50b16eadc5585c3b203ae",
        "bytes": 184548,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      },
      "far": {
        "sha256": "c4aeac3da37b713ce47d729fc20b458657cfa6615cc6a58e3003c885960db830",
        "bytes": 106428,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      }
    },
    "warning": "493×655×874、ボウル12L満容量、80kg空OFF。卓上のみ床置/自動支持不可、別売架台/撹拌具/原料なし。混合能力/支持/清掃/安全・電気・価格未確認。"
  },
  {
    "id": "native-272-yamato-f-1",
    "revision": "1",
    "manufacturer": "大和プラスチック",
    "model": "F-1",
    "label": "花桶 黒",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -90,
      0,
      -90
    ],
    "modeledMaxMm": [
      90,
      280,
      90
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "01955286cf1d76ddc7d6e7f6b8ade46b4cd8040fbb3ab674633d8ce0813e4a1f",
        "bytes": 31128,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      },
      "mid": {
        "sha256": "90a5c02df4cef5c3c80d437809080771cc39969156cfe85ba3fd687ae0fafccc",
        "bytes": 11540,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      },
      "far": {
        "sha256": "b11ff40f931571054e9ea32853601c253473c391c1418dcc671f808ca7aad8ea",
        "bytes": 5200,
        "pack": {
          "sha256": "c07b413b1b4929e503ba56c6cfedefb241b24032e3b34c1e19680731800cdef8",
          "bytes": 169750
        }
      }
    },
    "warning": "JAN4903266691196、φ180×H280（内高275）、空、4Lはメーカー公称、SE21等自動支持/床置不可。容量/水密/荷重/花台適合・価格未確認。"
  },
  {
    "id": "native-273-aichi-bk93w",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "BK-93W",
    "label": "トレイラック900",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -470,
      0,
      -225
    ],
    "modeledMaxMm": [
      470,
      1500,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c9947406b56b02a90d2928d76af03610ed0ada88f1249e3826658253f964b7f3",
        "bytes": 61388,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      },
      "mid": {
        "sha256": "5ca11b01beffaa0e1c9111de0d41efce77c5a5d265127e11116549fff31708e6",
        "bytes": 52536,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      },
      "far": {
        "sha256": "5be915f141763cbe9b9fb0919ee4887381d7770e3c48d3cb330abfe368c46d55",
        "bytes": 39724,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      }
    },
    "warning": "940×450×1500、3段トレイ860×400、空。キャスター/高さ調整/載荷/転倒/価格未確認、自動床配置不可。"
  },
  {
    "id": "native-274-fmi-htf-3",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "HTF-3",
    "label": "卓上ジェラートマシン",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -190,
      0,
      -247.5
    ],
    "modeledMaxMm": [
      190,
      420,
      247.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "65aebaaf3f177edec396ba8a91a800f5a265353b8e61678b39e31fc1bee8b5d4",
        "bytes": 339248,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      },
      "mid": {
        "sha256": "68293fcada4be1d1c9f3abdf8f513449f59cd08b1774b211d9032756bfb46bfb",
        "bytes": 303564,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      },
      "far": {
        "sha256": "e212d4a2f5c6aee595d5ef08bd737ec110f603c46af3bed27becd1a7783007df",
        "bytes": 280288,
        "pack": {
          "sha256": "59d59691186a3e3dc17199474bc3459e6bd6ebe924f12725c1d6af473485d6d0",
          "bytes": 145319
        }
      }
    },
    "warning": "公称380×470×420、突起含D495、32kg、空・OFF。卓上のみ自動支持/床配置不可。内部機構/放熱/支持/清掃/電気/価格未確認。"
  },
  {
    "id": "native-275-aichi-bak-b90",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "BAK-B90",
    "label": "バックカウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -225
    ],
    "modeledMaxMm": [
      450,
      1000,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "865443b1b14edef460eca0533ad18b883fd34e07fd08f43ac918602235d40870",
        "bytes": 44772,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      },
      "mid": {
        "sha256": "13f182a3e05ea138684e2cb64fe09906e5647de5b8cde26d304d4bc85566e3f0",
        "bytes": 42364,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      },
      "far": {
        "sha256": "e1bfb37e7021b718bed0b5b496720f9bf454e70f2e6457614185eaf6f496c57d",
        "bytes": 29900,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      }
    },
    "warning": "900×450×1000、作業天板FL700、上天板D250、空閉。アジャスター/耐荷重/引戸/施工/価格未確認、自動床配置不可。"
  },
  {
    "id": "native-276-fmi-htp-6nt",
    "revision": "1",
    "manufacturer": "FMI",
    "model": "HTP-6NT",
    "label": "卓上パステライザー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -252,
      -67,
      -359
    ],
    "modeledMaxMm": [
      252,
      430,
      359
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "625681e464d5d0dbf517f3f56db5ef89ffb024e27f0034a7993c533db1ef7359",
        "bytes": 175156,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      },
      "mid": {
        "sha256": "f9b6c162731ddfaa79bb50bf9f5573449656a65a9500cafa22d55ccd6c0cb23e",
        "bytes": 111812,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      },
      "far": {
        "sha256": "74e710ffc8c1f8fb6713db17e4b014af2035df0907cdf5829bf508a4b4749e5f",
        "bytes": 74736,
        "pack": {
          "sha256": "e2dd4b480ace28c4263939d5037a3e3df2c289aff484af9e06c4c6243ed268ff",
          "bytes": 92314
        }
      }
    },
    "warning": "公称504×409×430、固定閉姿勢504×718×497、支持面下67突出。床/通常卓上自動配置不可。加熱/冷却/配管/電気/支持/清掃/価格未確認。"
  },
  {
    "id": "native-277-aichi-bak-t3",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "BAK-T3",
    "label": "トングスタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -225
    ],
    "modeledMaxMm": [
      250,
      1300,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4a02f1cb8c370664a474f1c98f8d0ae0aff85c923b56420991d548721fda7b78",
        "bytes": 46716,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      },
      "mid": {
        "sha256": "07f724031e7e4d8e31e97bb562d3de78beee0d40a173dbed9f1c00f401f5d807",
        "bytes": 40740,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      },
      "far": {
        "sha256": "743f580af2c64bc786909ceb1fc2cc7fc23b6bb277d250b70bb2782a953b7269",
        "bytes": 32184,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      }
    },
    "warning": "500×450×1300、カウンターFL650、金属レール2本、収納部閉、空。トング支持/荷重/衛生/移動/価格未確認、自動床配置不可。"
  },
  {
    "id": "native-278-irinox-ef-nextr-xs",
    "revision": "1",
    "manufacturer": "FMI / IRINOX",
    "model": "EF NEXTR XS",
    "label": "急速冷却凍結機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -267.5,
      0,
      -327.5
    ],
    "modeledMaxMm": [
      267.5,
      740,
      327.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3a1680719ce90c4464d21156d33a9a4ee2173b36db226f4e8ca370d0b61a57f7",
        "bytes": 62520,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      },
      "mid": {
        "sha256": "8468934d8c980de86e8c1ee82bd7f43987cfe2e1351fbec6c6c1aa0f8633dec4",
        "bytes": 48932,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      },
      "far": {
        "sha256": "21f193b8bc5de3a014f14d5968a2762c0ab007a86c8a97cbc39f06efbe9d1ea2",
        "bytes": 42096,
        "pack": {
          "sha256": "3f117f0d818cb3cf932d52c097a6b2f88099d85ab222acf57d9b1dc549129ba2",
          "bytes": 40358
        }
      }
    },
    "warning": "閉535×655×740、空OFF、72kg、脚最低60。開扉包絡・放熱・支持/冷媒/電気/排水/衛生/価格未確認、自動床配置不可。"
  },
  {
    "id": "native-279-teramoto-ub2880000",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "UB-288-000-0",
    "label": "傘袋スタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -140,
      0,
      -210
    ],
    "modeledMaxMm": [
      140,
      1100,
      210
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b3908478e3143730f78aa758902d4768535e397057e230177daa35162afe38bd",
        "bytes": 131168,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      },
      "mid": {
        "sha256": "6b24bd0065633fb9789080acc505e7f383fad0bcadb122a80142ded32bac464c",
        "bytes": 81708,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      },
      "far": {
        "sha256": "ddbee099395fd9d2053a81c86fd7e2f469c74a43048f402758eba65cd21fdc22",
        "bytes": 57944,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      }
    },
    "warning": "280×420×1100、回収容器225×330×495、公称約25L、空・別売袋なし。転倒/容量/支持/衛生/価格未確認、自動床配置不可。"
  },
  {
    "id": "native-280-tsbrass-b-2282-01",
    "revision": "1",
    "manufacturer": "T&S Brass",
    "model": "B-2282-01",
    "label": "埋込ディッパー洗浄器",
    "physicalMode": "embedded",
    "admission": "reference-only",
    "modeledMinMm": [
      -89,
      -251,
      -116
    ],
    "modeledMaxMm": [
      89,
      58,
      116
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e763875f263240712b8f51f520c5b308e3610d9f095754d7479ac3d81a5de8dd",
        "bytes": 129512,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      },
      "mid": {
        "sha256": "b382250226c4f495bdaa538dfe4263991f4636d3ed714ea5c8ff89a5c5078d00",
        "bytes": 81768,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      },
      "far": {
        "sha256": "40064a16127cfcf0bd2ff88d0764fb590747616d965dcac5a9d0e12fd4f56c8b",
        "bytes": 63428,
        "pack": {
          "sha256": "23456e26b28726daab9c507415f9ce4c765c97411d3d5ca7c77c83728e88c5a7",
          "bytes": 136776
        }
      }
    },
    "warning": "静止参考178×232×309、天板−251/+58、φ146/φ22切欠参考。埋込専用、床置/自動支持/天板加工禁止。国内給排水/衛生/支持/価格未確認。"
  },
  {
    "id": "native-281-teramoto-ot5684200",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "OT-568-420-0",
    "label": "卓上ペーパータオルスタンド",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -132,
      0,
      -98.5
    ],
    "modeledMaxMm": [
      132,
      295,
      98.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6cb6a35289814f8f300ba0d33375e7cc7b01b29cf78720a9c17373d6fc3fd878",
        "bytes": 27824,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      },
      "mid": {
        "sha256": "3e5dd2f5b14a06eb08e91f7533dcd10c9b649b3a1b92cb951834169a91f05ee2",
        "bytes": 21608,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      },
      "far": {
        "sha256": "d995e50a46c7e3b9b03ea2e627f12585465ddb47b7a36c26b946277626a72e12",
        "bytes": 19092,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      }
    },
    "warning": "264×197×295、ステンレス/ABS、紙別売、空。卓上専用、自動支持/床置不可。荷重/清掃/取出し機能/価格未確認。"
  },
  {
    "id": "native-282-sanei-k21-w-13",
    "revision": "1",
    "manufacturer": "SANEI",
    "model": "K21-W-13",
    "label": "壁付ツーバルブ混合栓",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -125,
      -25,
      -14
    ],
    "modeledMaxMm": [
      125,
      99,
      253
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ecdcc4d2d06bf48c08dda9eb612aa2f62af77a1d5a7eb3b4008d5581c21f707f",
        "bytes": 129800,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      },
      "mid": {
        "sha256": "8ee10450f6d3309a06ea5d8bbf2912bc6cbbab2161647e24ac280fc931c1cead",
        "bytes": 74548,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      },
      "far": {
        "sha256": "c981386789893672d6caac57ccc37a0b109992531ecd8ff7d3cdba7e7b57f20a",
        "bytes": 50040,
        "pack": {
          "sha256": "03846bb2cafbdcf9a6cb575fc2754806e6286cba9917bb7a78a2ca1be1c40d5b",
          "bytes": 94644
        }
      }
    },
    "warning": "固定参考250×267×124、取付ピッチ120–220、図示200、供給中心壁datum。壁付専用、床置/自動壁穴不可。接続/止水/衛生/施工/価格未確認。"
  },
  {
    "id": "native-283-teramoto-ce4913400",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "CE-491-340-0",
    "label": "モップハンガー6本掛",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -268,
      0,
      -252.5
    ],
    "modeledMaxMm": [
      268,
      1375,
      252.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d6e03e0675f87e4afa002275e2fdc20fc40a2d4caea673378d272d59fd7a05f3",
        "bytes": 112320,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      },
      "mid": {
        "sha256": "f5b5af1d7ea259db2ef68ab6a72bc16fa2098e6bae2b0180a7754041e114de30",
        "bytes": 92332,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      },
      "far": {
        "sha256": "d6a3de7eb00fea6c496cabfa67f7852d28f95727205f66b0c0222759f3847928",
        "bytes": 89348,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      }
    },
    "warning": "536×505×1375、φ50キャスター、6本掛、空/モップ別売。把持/荷重/移動/衛生/価格未確認。通常床自動配置不可。"
  },
  {
    "id": "native-284-saraya-21505",
    "revision": "1",
    "manufacturer": "SARAYA",
    "model": "21505",
    "label": "壁付つめブラシホルダー",
    "physicalMode": "wall",
    "admission": "reference-only",
    "modeledMinMm": [
      -182.5,
      0,
      0
    ],
    "modeledMaxMm": [
      182.5,
      245,
      36
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8515d371360be83f7d30ec488701c2c4821854a82fce36a5f15932fd2202854f",
        "bytes": 615108,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      },
      "mid": {
        "sha256": "9340879f086835f4fcc6e60e7d14a345ca0eed9619b10c16b54d4674e22003bb",
        "bytes": 342724,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      },
      "far": {
        "sha256": "fd37ef0c1a5d86fda53438af64fa1f18a5cf418672aaa350b2b25b6c35a6cbea",
        "bytes": 204244,
        "pack": {
          "sha256": "b5d0b8afe06ba828122d05e9c4016e38763632ca574afa5b6a9ca178f389d21d",
          "bytes": 128103
        }
      }
    },
    "warning": "10ブラシ装着365×36×245、壁面datum、取付pitch325参考。壁付専用、自動壁穴/床置不可。清掃/衛生/保持/取付/価格未確認。"
  },
  {
    "id": "native-285-teramoto-cl3400000",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "CL-340-000-0",
    "label": "グリーンモップ糸付240",
    "physicalMode": "unknown",
    "admission": "reference-only",
    "modeledMinMm": [
      -120,
      0,
      -22.5
    ],
    "modeledMaxMm": [
      120,
      1400,
      22.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "44c1060e5796a8702d36edca6dd069c93e48c3f8203b23d8891d5dd69e99f996",
        "bytes": 99060,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      },
      "mid": {
        "sha256": "7f9bf8a997bf7d400d305e7725f66ff36feff055c092a3bc2297baf03fac9965",
        "bytes": 64612,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      },
      "far": {
        "sha256": "6a79ccae1433f6491896a832317d118f23d89036ecf5e264450a7790177e576e",
        "bytes": 32724,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      }
    },
    "warning": "公称全長1400/幅240/糸175/柄φ22.2、奥行45は代理。吊り下げ参考、床自立/既存掛け自動装着不可。把持/衛生/価格未確認。"
  },
  {
    "id": "native-286-maruzen-bshdx-044h",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BSHDX-044H",
    "label": "手指洗浄消毒器",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -225,
      0,
      -200
    ],
    "modeledMaxMm": [
      225,
      1250,
      200
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5ce99970077ac01274f0e25b513dec0ac303d194b5e3c857e107e9cc1df6b3cb",
        "bytes": 167060,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      },
      "mid": {
        "sha256": "de4814b636042afbefc40f7e95be2336bfdab6d1e958fd4117b5c9ca465fb1cb",
        "bytes": 105332,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      },
      "far": {
        "sha256": "1beeb6b751ec026f07a1e6a0d6bb538ab68497f174b27856bb9411eaec0ec7ad",
        "bytes": 80060,
        "pack": {
          "sha256": "ddc879197243d5c2fe4d5fb887fdb3142ebeb60a5b735792bbff92272fcdc373",
          "bytes": 143316
        }
      }
    },
    "warning": "450×400×FL850＋BG400、全H1250、16.2kg、空OFF。給水15A、排水25A/50A資料差保留。支持/給排水/衛生/運用/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-287-rfy-shks2-001nw",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "SHKS2-001NW",
    "label": "木製カタログスタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -140.5,
      0,
      -150
    ],
    "modeledMaxMm": [
      140.5,
      1210,
      150
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "48bd1185e7a8cd0540d54590b50f7ea6a11374af121234f79d69970cefe664c2",
        "bytes": 187768,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      },
      "mid": {
        "sha256": "bd1ed57b883aab092dcda939fa81c987df730cda2d7190f2e3b829618c6236a2",
        "bytes": 155244,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      },
      "far": {
        "sha256": "e67da9c355cd98479ec668c57cf27684ff9409237da35c560dd178c7ada87f75",
        "bytes": 71812,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      }
    },
    "warning": "281×300×1210、5段、空。載荷/収納適合/組立/固定/価格未確認、通常床自動配置不可。"
  },
  {
    "id": "native-288-sugico-sh-1206",
    "revision": "1",
    "manufacturer": "スギコ",
    "model": "SH-1206",
    "label": "ホテルパン1200型",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -123,
      0,
      -104
    ],
    "modeledMaxMm": [
      123,
      150,
      104
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f1eb38b813e0de5caeb4859f54315d18311659dc7278e25e25c8402cc48f8ceb",
        "bytes": 12644,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      },
      "mid": {
        "sha256": "17f0e86c67643543036b9e286d41c3d4bcd70f303860f02e27e2b0c78a770a06",
        "bytes": 8040,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      },
      "far": {
        "sha256": "5809831a2a9c18ffe2203b8b47d83421af0618bef6d73146892b1794fb7b159f",
        "bytes": 8040,
        "pack": {
          "sha256": "683c213c5b3eccff68dcfbc4ca64b2c3b60eb1cae367525d834f6e58839d8b67",
          "bytes": 77354
        }
      }
    },
    "warning": "246×208×150、t0.8、公称5.5L、空。容量6L機器の全量受け不可。支持/排出口適合/熱/衛生/価格未確認、床/自動支持不可。"
  },
  {
    "id": "native-289-aichi-nw-90r",
    "revision": "1",
    "manufacturer": "愛知ディスプレイ",
    "model": "NW-90R",
    "label": "片面ナチュラル陳列棚",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -225
    ],
    "modeledMaxMm": [
      450,
      1350,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7fbc0acec8979ba301431aedcb90efcd459c014d5db7a59584d9b012f07e153c",
        "bytes": 86580,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      },
      "mid": {
        "sha256": "42bba2006b318ada964a31420d345f9964a1586eb91ef6ff8a3017f1500e42f2",
        "bytes": 73532,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      },
      "far": {
        "sha256": "1552488bcbf60b6a93773caac999332bee5d2c982708af6ba025292b3dc3a28f",
        "bytes": 68524,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      }
    },
    "warning": "900×450×1350、棚D320×2、FL580、ストッカー845×350×510。空。可動/収納適合/載荷/移動/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-290-cambro-8sfscw135",
    "revision": "1",
    "manufacturer": "CAMBRO",
    "model": "8SFSCW135",
    "label": "透明食品容器8qt",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -107.5,
      0,
      -107.5
    ],
    "modeledMaxMm": [
      107.5,
      230,
      107.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "745dbc12b293e8e6053b3d817bd27c65b1459340d51c35bc1b6d014f36de09b0",
        "bytes": 46664,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      },
      "mid": {
        "sha256": "c8129f8fb3f6f0af00af0fec9473dffa81286239698b4dd37edef5fde1443253",
        "bytes": 42172,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      },
      "far": {
        "sha256": "f0c3304d2461811272220b49e4a5464c48ca513c4355656e5503ef7b4149138b",
        "bytes": 42172,
        "pack": {
          "sha256": "f219ff2a791a400e9862d11c34689a73e46efa77c51d0061692ade680e0ce4b3",
          "bytes": 57776
        }
      }
    },
    "warning": "開状態外形参考215×215×230、PC、公称7.6L、蓋なし。インチ/丸め資料差あり、HTP支持/温度/容量実測/食品衛生/価格未確認、自動支持/床置不可。"
  },
  {
    "id": "native-291-rfy-rfrcb-6047wh",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFRCB-6047WH",
    "label": "無人受付カウンター",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -236
    ],
    "modeledMaxMm": [
      300,
      1005,
      236
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c84e820dd8e1223e23ae3eb882d0a3e25253e452b8d5d5fc2c93bcdb853cb8d7",
        "bytes": 34192,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      },
      "mid": {
        "sha256": "91cece0b79ebe52117a321f1edefde0a93e57ff587711a44f0b9036d50fbc718",
        "bytes": 28076,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      },
      "far": {
        "sha256": "b74b1434e886acff0ec9ac8e84d68bce304bba8921c76dde4182519983e278da",
        "bytes": 23600,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      }
    },
    "warning": "600×472×1005、荷物台FL712、天板D250、配線切欠R50/R55、空、タブレット別。収納/配線/載荷/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-292-hoshizaki-rt63pte1",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RT-63PTE1",
    "label": "小型テーブル冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -315,
      0,
      -225
    ],
    "modeledMaxMm": [
      315,
      800,
      240
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "76c99173b16bd7b428f4d6777003dbd81dfae68abfe61d4379dc7102af118e93",
        "bytes": 170664,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      },
      "mid": {
        "sha256": "a99167b6a8456485d7405818c9b6ccdc895c446e8183af6519de5ff0600f66fb",
        "bytes": 154988,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      },
      "far": {
        "sha256": "2a04ab29efd25b43d3e0afca70e21fb270a742727377cd1a79d82b405ecaef59",
        "bytes": 147100,
        "pack": {
          "sha256": "30425ccae5326b8c74bcb1b881d95f3c37ec5892eaf9b0dea9d6bdba9f112e01",
          "bytes": 78130
        }
      }
    },
    "warning": "公称630×450×800、閉状態突起込D465、72L、空OFF、冷蔵保持/実温度/開扉/支持/換気/排水/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-293-rfy-rfts-twh",
    "revision": "1",
    "manufacturer": "アール・エフ・ヤマカワ",
    "model": "RFTS-TWH",
    "label": "卓上タブレットスタンド",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -80,
      0,
      -115
    ],
    "modeledMaxMm": [
      80,
      415,
      115
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8eee9f1840a9e46009584e35da4f05c7d52bb64b774e52ec939b070c67595755",
        "bytes": 127340,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      },
      "mid": {
        "sha256": "0a55463195c671527eb795be9e4006fe150f087d3a3ea2945c4860f9d8ee2dc4",
        "bytes": 89300,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      },
      "far": {
        "sha256": "0ef93e8adff09281fad91536936a4898ac3409f6648e8d25441fae9b71957ed0",
        "bytes": 56912,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      }
    },
    "warning": "160×230×415、縦静止姿勢、端末別、床自動配置・自動支持不可。固定/回転/配線/適合/価格未確認。"
  },
  {
    "id": "native-294-asvel-a4513-wlo40ag",
    "revision": "1",
    "manufacturer": "アスベル",
    "model": "A4513-WLO40AG",
    "label": "タイトロック WLO-40 Ag 食品保存容器",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -73,
      0,
      -105
    ],
    "modeledMaxMm": [
      73,
      73,
      105
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "946e6f4d9d8e4934e19147ea560c0fd7bc5e7b18ea159c15551560101c0e26e4",
        "bytes": 52900,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      },
      "mid": {
        "sha256": "e3d18064d3e16ae521355c9250d3100cf4486c175b55f3d263222cf2000369ee",
        "bytes": 34104,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      },
      "far": {
        "sha256": "6caba9dc8403608f9049c2900a8ae64196e569fe71f67cc0e1e74544cf52a83b",
        "bytes": 34104,
        "pack": {
          "sha256": "c512b41ce3501373e1c0c9772a485353d1453d2de03f967333860ba64b9b09d8",
          "bytes": 76210
        }
      }
    },
    "warning": "146×210×73、公称1.3L、家庭向け食品容器空・閉、業務適合/温度/衛生/積載/実嵌合/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-295-storeexpress-61797662",
    "revision": "1",
    "manufacturer": "店研創意",
    "model": "61-797-66-2",
    "label": "傾斜ジャンブルバスケット4段12カゴ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -465,
      0,
      -300
    ],
    "modeledMaxMm": [
      465,
      1260,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a62ded33007c5aa8ff384e35a0a17156aeb03d3f1e8f87c24d1f9a92d5eadf1d",
        "bytes": 1373664,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      },
      "mid": {
        "sha256": "02681a2204c0423289f089a683925a1dd8575344e8d90cf0f2aacd06c9a66ad3",
        "bytes": 412576,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      },
      "far": {
        "sha256": "1fd0be78bd5e6eebd6a89db2d74c6fae7185a58004b244bfec06f9b5a68b0861",
        "bytes": 151648,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      }
    },
    "warning": "930×600×1260、4段12カゴ空、傾斜/取付/金属線形状代理、載荷/キャスター/実設置/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-296-hoshizaki-rt80dnj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RT-80DNJ",
    "label": "業務用ドロワー冷蔵庫3段",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -400,
      0,
      -300
    ],
    "modeledMaxMm": [
      400,
      800,
      325
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a2b5257daac56c782b2d82628c86e65941665c8e3f8f74ecd762741374e26079",
        "bytes": 101344,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      },
      "mid": {
        "sha256": "f8eb86ee22a3d03b09ddb85a9aab60baa06dda5a5e390cc8cacb0e488c2574ba",
        "bytes": 81828,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      },
      "far": {
        "sha256": "936bf22a09aa7c2651576c3ad3f569dba7dac1a2fe300482f5539ba0b42475de",
        "bytes": 68732,
        "pack": {
          "sha256": "4a729501cd40644ec1613a32ebcdc11780c9e2862966c74143ce018652c9b022",
          "bytes": 446352
        }
      }
    },
    "warning": "公称800×600×800、閉扉取手込D625、開包絡D995参考、3段空・別売ホテルパンなし、保冷/衛生/開放/換気/支持/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-297-storeexpress-61798902",
    "revision": "1",
    "manufacturer": "店研創意",
    "model": "61-798-90-2",
    "label": "PP角型バスケット付き3段スタンド",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -200,
      0,
      -290
    ],
    "modeledMaxMm": [
      200,
      1040,
      290
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "686880cb919e7d5202404ae46431e15b52d72e338e1c5f41dc307d488bd9ddc4",
        "bytes": 459272,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      },
      "mid": {
        "sha256": "2f08196dc250e4297e1063a59944a7a3c7825840f67e11978609e730e4569ec7",
        "bytes": 189168,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      },
      "far": {
        "sha256": "b1ac78351146350cc91ed4bc3f1006b70cbe5a864b00fa987eb0bb13d5127499",
        "bytes": 90112,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      }
    },
    "warning": "400×580×1040、3カゴ空、背面ガイド・色は参考、編み/実保持/食品直載/載荷/キャスター/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-298-maruzen-bw044n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BW-044N",
    "label": "小型業務用作業台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -225,
      0,
      -225
    ],
    "modeledMaxMm": [
      225,
      800,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e02a79039ac75c7a976e251a09f9c8a30b2e539654ddf0c09458a96ddda504c5",
        "bytes": 56892,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      },
      "mid": {
        "sha256": "bda8abead5b31d211635ae4eda898c967e0763de5890c0279a35b0f6b2f36175",
        "bytes": 36284,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      },
      "far": {
        "sha256": "ea1610d6277216be14fc23bbf88e8785eaf0fca0be503331fcc1d91b48f30a64",
        "bytes": 25940,
        "pack": {
          "sha256": "0c3b8548a6614d1bd4aa7c37ac1b1d4cdf2f6ffede7adb4c3cd37d5e3c19a19e",
          "bytes": 136876
        }
      }
    },
    "warning": "450×450×800、天板40、下棚FL200、空、支持/載荷/清掃衛生/施工/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-299-sanko-550810",
    "revision": "1",
    "manufacturer": "三甲",
    "model": "550810",
    "label": "オリコン50B 透明ブルー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -265,
      0,
      -183
    ],
    "modeledMaxMm": [
      265,
      321,
      183
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "2e2c265f22b923f34021edbe573a10867df923649f7459c3240e62d936e42520",
        "bytes": 113084,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      },
      "mid": {
        "sha256": "369d66c2ebab64b4d722e05edf3c3bc900100895eb5b068befeef7a40632c8dc",
        "bytes": 65384,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      },
      "far": {
        "sha256": "753e126e1458da4fb72635a28ae6d6edae3707f1815da5e3b3f2ff0566c108d9",
        "bytes": 42800,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      }
    },
    "warning": "530×366×321、空・展開静止、内寸491×333×311、折畳/積層/嵌合/光学/荷重/食品適合/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-300-sugico-sh1804",
    "revision": "1",
    "manufacturer": "スギコ",
    "model": "SH-1804",
    "label": "業務用ホテルパン2/3 H100",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -176,
      0,
      -162.5
    ],
    "modeledMaxMm": [
      176,
      100,
      162.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b80680882321b96c17bdc58c43e08a5267f4d139aaa415dc4334255d62c4de89",
        "bytes": 12644,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      },
      "mid": {
        "sha256": "0388eb39d0461c4e167e59838ce6f6afc948ea61927640939c71435b338e0ada",
        "bytes": 8040,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      },
      "far": {
        "sha256": "87e2e775412e7ccb427365c92017ce83609c80d53f92c631b476d521f4567413",
        "bytes": 8040,
        "pack": {
          "sha256": "fabc993167b64d10fcdf2c73de3744489f0ab3a8f943002146f8356b63c65e9c",
          "bytes": 32204
        }
      }
    },
    "warning": "352×325×100、公称8.4L、SUS304 t0.8、空開・蓋なし、機器適合/支持/温度/衛生/載荷/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-301-sanko-80242001",
    "revision": "1",
    "manufacturer": "三甲",
    "model": "802420-01",
    "label": "サンキャリー5337",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -299,
      0,
      -216.5
    ],
    "modeledMaxMm": [
      299,
      271,
      216.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6d826e9a482e74b79db141219b0d1184c3c566aaca50c87c4db2768f5382ea9e",
        "bytes": 122620,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      },
      "mid": {
        "sha256": "4b00e60539fcd1826a739878a4c155539ccbd76be5918b426283eb1d96e8baa0",
        "bytes": 89876,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      },
      "far": {
        "sha256": "17811d1459e6896173a557e398c66514ce87370387c79a548977136849606453",
        "bytes": 70976,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      }
    },
    "warning": "598×433×271、空静止、積載面536×371 FL151、φ100 4輪参考、実嵌合/連結/載荷/ブレーキ/走行/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-302-maruzen-msdl4045",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "MSD-L4045",
    "label": "トレー供給機 オープンリフト",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -230,
      0,
      -310
    ],
    "modeledMaxMm": [
      230,
      900,
      310
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "47280dc8b91ea2ba74187638fdb989549be24c58d761a58a349e234dd4289d7a",
        "bytes": 75204,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      },
      "mid": {
        "sha256": "934dba32bac5ec9a52145ea0a7a9b4a646f5c0042741f8b1b9b843bcc8b04795",
        "bytes": 68704,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      },
      "far": {
        "sha256": "5101d797d46ceb32824d3d0842081dfcedd373d122399f42772e4f7839fa67f3",
        "bytes": 65440,
        "pack": {
          "sha256": "9a1e8ec5b6f23e54938f874f8774209c937baf0e11a3fc02be6b046a3467b131",
          "bytes": 48684
        }
      }
    },
    "warning": "公称420×580×900、バンパー込460×620、受台400×450（HTML差）、空・静止参考、昇降/載荷/車輪/トレー適合/衛生/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-303-nikken-1592001",
    "revision": "1",
    "manufacturer": "NIKKEN",
    "model": "1592001",
    "label": "ロールポリスタンドⅡ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -180,
      0,
      -165
    ],
    "modeledMaxMm": [
      180,
      750,
      165
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6cacefff913b6ae501e626e937a238bcdd7ec597783436fcf4d2e465ac14b84e",
        "bytes": 64240,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      },
      "mid": {
        "sha256": "35accbacf34cd0f388aef01a468b29dd3b5d2cbcdc1e4106b3c58beb10e5dccb",
        "bytes": 48304,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      },
      "far": {
        "sha256": "9b13b6a7c32b5638bcb06cc8f2d473f2fb6fa1751dd240ce414edc66aa6e7e42",
        "bytes": 38088,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      }
    },
    "warning": "360×330×750 最大静止姿勢、調整H470–750参考、空ロール受け、実袋適合/高さ調整/支持/転倒/衛生/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-304-teramoto-ot5696807",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "OT-569-680-7",
    "label": "ミセルボックス500 片面投入口",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -235
    ],
    "modeledMaxMm": [
      250,
      1800,
      235
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "15fbaa47d71373e3099d1512be7ebfd36a39fe8127ead8cbda713f7633969264",
        "bytes": 50340,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      },
      "mid": {
        "sha256": "d0f659dfd54acd53045e811c03d878f0a24fc5b700017d2c0df559e01247fb8f",
        "bytes": 42308,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      },
      "far": {
        "sha256": "fc64164be8927c6732ad02113b3d5a5ba7766b820c44b7a7056025d57e5e7a61",
        "bytes": 38272,
        "pack": {
          "sha256": "1b42da95ca48c5f6a850624e3f91235c29e64dafcce2fe7f5580326ee24925e4",
          "bytes": 41418
        }
      }
    },
    "warning": "参考500×470×1800、47.5L、中容器代理、無地掲示/色参考、実取出し・昇降・転倒・衛生/施設許諾/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-305-nichiban-bs2200",
    "revision": "1",
    "manufacturer": "ニチバン",
    "model": "BS-2200",
    "label": "バッグシーラー 卓上参考",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -115,
      0,
      -35.5
    ],
    "modeledMaxMm": [
      115,
      150,
      35.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "dc062382fb6aaa29a4a62f77eae3ffc71485a628bfbcdf0e4bb87b57c1f5dd89",
        "bytes": 59740,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      },
      "mid": {
        "sha256": "ae0fc7f538e2eda8c41c052dbd1116523a21ad5ec536cd97bddcfd3e44c056f5",
        "bytes": 40900,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      },
      "far": {
        "sha256": "2cc0f52dece0479e885ef8bd256d1979fc42042a1f6e4c057479d8f2812df834",
        "bytes": 33152,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      }
    },
    "warning": "230×71×150、空静止外装、リール参考、テープ/刃/作動機構なし、封緘機能/安全性/実支持/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-306-teramoto-ce8920000",
    "revision": "1",
    "manufacturer": "テラモト",
    "model": "CE-892-000-0",
    "label": "MMモップ絞り器C型",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -171,
      0,
      -242.5
    ],
    "modeledMaxMm": [
      171,
      288,
      242.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b24bd9ffb2f5fcd5152bd42ae2c5336ff6e21758b6d11ec18fb4687d3ef05005",
        "bytes": 126924,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      },
      "mid": {
        "sha256": "96e0677c05b37ecf225ceb992a7de605a7d5aad2ae0dfe79dc761defdd9a4e3e",
        "bytes": 82492,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      },
      "far": {
        "sha256": "6d3d21a4997949b224a9264dc7acbbee642c742f4a1ccf8316694cb524b968d7",
        "bytes": 51036,
        "pack": {
          "sha256": "b9e1d54f6d0522c9323cf03c76178d5e015b8ec3cea58857448a3bf015847987",
          "bytes": 68213
        }
      }
    },
    "warning": "342×485×288、約14L、空静止、持手折畳参考、実作動/展開外形/荷重/衛生/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-307-alpha-neo3w",
    "revision": "1",
    "manufacturer": "アルファロッカー",
    "model": "neo-3W",
    "label": "6口一時荷物預かりロッカー",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -420,
      0,
      -227.5
    ],
    "modeledMaxMm": [
      420,
      1790,
      227.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "4421ebd8938b7c26d05478929a35808d0637866d385890be6c0ba52245706318",
        "bytes": 41880,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      },
      "mid": {
        "sha256": "0ccc7d8b115c0b7b972056fe8281ee33e60f0f6a0af8f0af01e73c51508b600a",
        "bytes": 28512,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      },
      "far": {
        "sha256": "5b55172c30f8007cc3feeafb61e0ee4cc78d1bab1d735e217396a89763240a24",
        "bytes": 24748,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      }
    },
    "warning": "840×455×1790、6閉扉、空外装・内部/鍵/料金機構なし、実防犯/容量/固定/載荷/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-308-benkei-g2595",
    "revision": "1",
    "manufacturer": "弁慶 本間製作所",
    "model": "G-25-95",
    "label": "業務用グラス洗浄ラック25仕切",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -250
    ],
    "modeledMaxMm": [
      250,
      130,
      250
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "3afefa34795042d7c02c982ace3af05a53767802159a1daef95c7c20b89454f9",
        "bytes": 226632,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      },
      "mid": {
        "sha256": "57df7e1079ca8bde0fccc88a4a65f3f29be82ec4621d1d3cd1c89c367092abfb",
        "bytes": 169060,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      },
      "far": {
        "sha256": "44a835c6c01a798a0be8eb7ef417d3249e9fe95723325eec9f67249a1cc0cb05",
        "bytes": 156096,
        "pack": {
          "sha256": "53e2b45db6b743881dfc844720cd7d45e5882a5c6eb05eaaf5e1a1dfe57822ad",
          "bytes": 97508
        }
      }
    },
    "warning": "500×500×130、25仕切/排水、空、実グラス・洗浄機適合/積層/支持/耐熱/衛生/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-312-tanico-tdw4rc",
    "revision": "1",
    "manufacturer": "タニコー",
    "model": "TDW-4RC",
    "label": "食器洗浄機専用架台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      495,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ebeeac4a9481162bba2cb73ca77c7766000a01b07ed5ccb879ac3b5c74ed0e9f",
        "bytes": 65040,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "mid": {
        "sha256": "77c84f61149a0f2c06a98d0dcbbc103345ae6fdfd957fbb0fca19c275f3945dd",
        "bytes": 51624,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "far": {
        "sha256": "de8d280599b90127594777ab0f8c0cd0a844383cd8e85d51473abf8b19eb2279",
        "bytes": 44880,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      }
    },
    "warning": "600×600×495、2段空ラック収納、天板・位置決め形状は参考。耐荷重・固定・食器洗浄機/ラック実適合・衛生/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-313-tanico-tdwe4c1",
    "revision": "1",
    "manufacturer": "タニコー",
    "model": "TDWE-4C1",
    "label": "アンダーカウンター食器洗浄機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      850,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f04b73498cfb9258b4284e68491838705b987724adac6e8f2da5a1f19571fa7d",
        "bytes": 53832,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "mid": {
        "sha256": "6b0d8368fc9a2ca0c39206aae5d91e2ab2e17b6f014d8cb9a8e342ecc1834756",
        "bytes": 42172,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "far": {
        "sha256": "1464f661ed9d06024f2c136fd76b8c6b8b6f7afbd28741abc05f7a1ffbeb6e42",
        "bytes": 36300,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      }
    },
    "warning": "600×600×850、閉停止姿勢、給排水・電源・開扉・専用架台/ラック実適合・衛生/価格未確認、床自動配置・自動支持不可。"
  },
  {
    "id": "native-314-daiwa-lnxa1261cd",
    "revision": "1",
    "manufacturer": "大和冷機",
    "model": "LNXA-1261CD",
    "label": "4ドア業務用縦型冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -342.5
    ],
    "modeledMaxMm": [
      600,
      1905,
      342.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "fdff7980f42dca1647da309d2abecb159ba85b85dba9f8710220b4fe8a802c86",
        "bytes": 46504,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "mid": {
        "sha256": "ef024393961a6a20d1ea5a6e6e01f7db455066df71824815c8077bc902e840ea",
        "bytes": 38724,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      },
      "far": {
        "sha256": "2c36e8ae522b05cb94dcf2364109c8f3f01688b5e714e18b07f20a444c719bfb",
        "bytes": 36128,
        "pack": {
          "sha256": "097afde000ad3d82245584929d309d20ca9026069981af9c78c7e25d15173ce2",
          "bytes": 58463
        }
      }
    },
    "warning": "公称1200×650×1905、取手込参考D685、冷蔵専用846L、閉姿勢・背面詳細代理、開扉・冷却・電源・荷重・施工/衛生/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-315-maruzen-rgr1265d",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "RGR-1265D",
    "label": "5口オーブン付ガスレンジ",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      1000,
      380
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "69925e1456065fb2d045945bf4769079a3f75e2153b4962c64a7187450ff4513",
        "bytes": 187884,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "mid": {
        "sha256": "9ce60d9b2c1aff7e7dbf5c8e19446688cbdeea33b9ec1a55d1712ccef8eeb6d6",
        "bytes": 134880,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "far": {
        "sha256": "ea5bc6536cd77a28987eebc0c11921c5a485ce896ee2a4a5d2e3ed679938a1dc",
        "bytes": 106620,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      }
    },
    "warning": "公称1200×600×800、BG込みH1000・取手込閉D680、閉OFF参考。加熱/ガス/排気/火気/開扉/荷重/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-316-daiwa-4461cdsf",
    "revision": "1",
    "manufacturer": "大和冷機",
    "model": "4461CDSF",
    "label": "舟形シンク付冷蔵台",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      850,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a8af725d617d44628f2048fb2206ee405af5616427713f53fe2a047b8067815d",
        "bytes": 205572,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "mid": {
        "sha256": "e0cc0b6f243ea66d1f514ac0497c67ed83ff1daaf31ce73026f2cc8ea75fe308",
        "bytes": 142464,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "far": {
        "sha256": "abbf9932240d7de15f7804c9768681abca60797c90803ece129cb8f25122bb7b",
        "bytes": 106208,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      }
    },
    "warning": "1200×600×850、槽1120×490×180、空閉参考、排水・冷却・支持・衛生・据付/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-317-daiwa-ddwyue41150",
    "revision": "1",
    "manufacturer": "大和冷機",
    "model": "DDW-YUE4(11-50)",
    "label": "小型アンダーカウンター食洗機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -225
    ],
    "modeledMaxMm": [
      300,
      800,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f387284dea0bac239e834299504167511b0e9b76708740405419a2b6b9ad4a40",
        "bytes": 89308,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "mid": {
        "sha256": "467ddb830daa0199b49dd0f9830f1d4a34e247f500f6eb988923b33043eef4e1",
        "bytes": 70072,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "far": {
        "sha256": "7fe5e490f2c2e8143d038777c816b65d8787c7ab6ed0f0fe52e946400eac3785",
        "bytes": 63336,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      }
    },
    "warning": "600×450×800、350角ラック専用、開扉参考D731、閉OFF、給排水/電源/ラック/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-318-daiwa-knxa1261cd",
    "revision": "1",
    "manufacturer": "大和冷機",
    "model": "KNXA-1261CD",
    "label": "標準2扉コールドテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      800,
      320
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "78b00556e60d4ae727e6df056d97e46eb373ed3813c72f5dc339333eacd78338",
        "bytes": 217760,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "mid": {
        "sha256": "f3f91988152e964fe95e19074da26281ff488b1924fcc539db7b95a73da8877e",
        "bytes": 126852,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      },
      "far": {
        "sha256": "9ead9b339066a8c3125ec3a9162744f48335601996935732c4bfdcd76fb21c6d",
        "bytes": 73416,
        "pack": {
          "sha256": "23d37dc6ad897520268eaea242c0151bab7cf5d67ced97170d60441a105e786b",
          "bytes": 223330
        }
      }
    },
    "warning": "公称1200×600×800／取手20mm代理閉D620、冷蔵246L、閉外装、温度/開扉/排熱/支持/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-jwe-400tuc",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "JWE-400TUC",
    "label": "小型アンダーカウンター食器洗浄機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "6f879338d6cb64a7c34ed696c1abe8caa5260fe32d5df75576f8f49738c78214",
        "bytes": 105980,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "6e3a71c07d221efd73793162e7b8a3a0aaf3bf8abf80bd121c0ba7108197a1a0",
        "bytes": 64644,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "040ed5f018786ac97ac99b9eb8a8f0bc003a4a41a391fcf65776254c9562f15e",
        "bytes": 27708,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "600×600×800、旧制作原本復旧、閉OFF、給排水・電源・開扉・ラック実適合・衛生/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-hrf-120bt3",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HRF-120BT3",
    "label": "縦型冷凍冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -341.5
    ],
    "modeledMaxMm": [
      600,
      1910,
      341.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d6d4a2f7aa03ecebcd803a5c62c6bbbefcc00125157b859c8caa8298a6af5d39",
        "bytes": 119316,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "499bed501f893fb37903e05db596440149121a3e142018b594238c49a873acc4",
        "bytes": 46592,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "ac98c3052168a126537da4c6a1d549f6b4e1338af3f8a1d573aaa5c7c43d7c8f",
        "bytes": 26472,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称1200×650×1910／取手込閉D683、右上冷凍・閉外装参考、冷却/扉/排熱/支持/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-rt-150mncj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RT-150MNCJ",
    "label": "標準2扉コールドテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -313
    ],
    "modeledMaxMm": [
      750,
      800,
      313
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "d568976ead7b023bb5e8a9492f7c7db3039c14c3faf134036f4214b871f2fe7e",
        "bytes": 87260,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "3b903f73ef7741335f0ac5d3b2f2468969a5c4cf67bc0f478c738dd4862bdde9",
        "bytes": 51948,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "a5884ca676777e628c9ea6aabf73da1239bc582bfc2ab0d36e4639f7348a3809",
        "bytes": 30916,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称1500×600×800／取手込閉D626、閉外装、冷却/扉/排熱/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-rts-90std",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RTS-90STD",
    "label": "薄型冷蔵ショーケース",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -450,
      0,
      -229.5
    ],
    "modeledMaxMm": [
      450,
      800,
      229.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "8c5f4dd32f58b058de577cdc67d4f9dd841d3fc483593cccc7d05a2ba34584a4",
        "bytes": 107936,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "f514dc0edc6e56593fedb7952a15700016119a966efe11bf453ffd2ebb75a667",
        "bytes": 68796,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "3af4196f52458589583c223dae06ec120b9bbea617bf6f55384f2c09c4ea2a46",
        "bytes": 34708,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称900×450×800／閉D459、空閉、ガラス光学/冷却/表示/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-hr-120bt",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HR-120BT",
    "label": "縦型4ドア冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -341.5
    ],
    "modeledMaxMm": [
      600,
      1910,
      341.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ff687f3757eb6a50a82b84b0b8bcbebaa7b9670baf52ba43d5c2d1ed0396f265",
        "bytes": 118100,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "931635215c68e996f7aa5d2c062aa677569b75d2be58b74dab325b0fce2f64ba",
        "bytes": 44772,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "7a006cd94e823fe3d4a19350b816b98e4f238400cd26274ca5d2fb720c3adfa0",
        "bytes": 25300,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称1200×650×1910／取手込閉D683、閉外装、冷却/扉/排熱/転倒/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-hr-120b3",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HR-120B3",
    "label": "縦型4ドア冷蔵庫 三相",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -400
    ],
    "modeledMaxMm": [
      600,
      1910,
      433
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "0b168011d00799116a0b83eedddae55fe671c446848314956f8dcc8a8e651b5d",
        "bytes": 120116,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "63ee8820d0dee259711419e77c51faa00442fa1118dabae1c033dadd4c4e686a",
        "bytes": 71920,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "16f4919ff29a113139b11e44166176ebdb9eb013fcb79a083ec7760301f08a5d",
        "bytes": 26400,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称1200×800×1910／取手込閉D833、閉外装・視覚再検証保留、電源/冷却/扉/排熱/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-usf-120at3",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "USF-120AT3",
    "label": "縦型冷凍ショーケース",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -350
    ],
    "modeledMaxMm": [
      600,
      1945,
      385
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "16248439c5385062896e59849a0d26425fa5405d64cbb468b5df23f816411c2a",
        "bytes": 278824,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "ae6b149d36e1d20b1405fdb9952805cb8464def5c5aec0e07817974316f772c6",
        "bytes": 129924,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "5a54258706799c459b04513a5deb9177c218ad45c3fbe85fd826c9911ff86f18",
        "bytes": 31104,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称1200×700×1945／取手込閉D735、原本静的有効・扉/ガラス光学/視覚/冷却/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-fs-63bt3",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "FS-63BT3",
    "label": "縦型冷凍ショーケース",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -312.5,
      0,
      -342.5
    ],
    "modeledMaxMm": [
      312.5,
      1910,
      342.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "c31897a333517ede08eb108da9497be74c0b9732e251ee4270097294314dd2c9",
        "bytes": 122220,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "mid": {
        "sha256": "35b6d864d95a0d3357233ff2d2cb4479f4fbbaeabf91cf427c08de0b83c6a021",
        "bytes": 39164,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      },
      "far": {
        "sha256": "59be3939617598398a2de75e64be58ba0f1b66c369a8c2ca556533ff0f3d7a66",
        "bytes": 27924,
        "pack": {
          "sha256": "d287c24fcbe04dcb73fa0f4f197e287d1dd6381a1969b71471c59e03ba8c563f",
          "bytes": 316136
        }
      }
    },
    "warning": "公称625×650×1910／取手込閉D685、旧OFFパネル・静的外装参考、全体視覚保留、冷却/ガラス/扉/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-legacy-hoshizaki-im-25m-2",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "IM-25M-2",
    "label": "小型キューブアイス製氷機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -197.5,
      0,
      -225
    ],
    "modeledMaxMm": [
      197.5,
      770,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f21bd56f5ec351798eafbba884266a21ada81b7665b391496ad4649403cede87",
        "bytes": 166152,
        "pack": {
          "sha256": "c03df0509fddae3573e52447037116d7cf6aed25b715a4fab4084ab2b6545ac1",
          "bytes": 47340
        }
      },
      "mid": {
        "sha256": "c30a89b68ed016557e147a263a9971dc9dbc3b811d4edb40c0cc523e468fc9e4",
        "bytes": 98760,
        "pack": {
          "sha256": "c03df0509fddae3573e52447037116d7cf6aed25b715a4fab4084ab2b6545ac1",
          "bytes": 47340
        }
      },
      "far": {
        "sha256": "a90ab02d7304cf2956405330a019a45b6b2b9f0b6316e37da5a52ed5dfb6617d",
        "bytes": 32652,
        "pack": {
          "sha256": "c03df0509fddae3573e52447037116d7cf6aed25b715a4fab4084ab2b6545ac1",
          "bytes": 47340
        }
      }
    },
    "warning": "395×450×770、旧制作原本復旧、閉OFF、実製氷/貯氷/給排水・排熱・電源/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-319-hoshizaki-hf120bt",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HF-120BT",
    "label": "縦型4ドア冷凍庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -341.5
    ],
    "modeledMaxMm": [
      600,
      1910,
      341.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "a416d8038c1a1d8edd2a3bf9f15896cbb553bcd049986fecca292be550d97d9f",
        "bytes": 51500,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "mid": {
        "sha256": "08691244caeb6cb420ee9b5bc71f2b230f4c20a3e2fea7a37c8be991f71b267b",
        "bytes": 44296,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "far": {
        "sha256": "b7087f6995ea4b95b0d236b6d89a4565a01742f6690b1e1e951248106cd8e1af",
        "bytes": 41896,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      }
    },
    "warning": "公称1200×650×1910／閉D683、冷凍専用812L、閉静止、冷却/扉/支持/電気/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-323-hoshizaki-im35p",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "IM-35P",
    "label": "キューブアイス製氷機35kg級",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -250,
      0,
      -225
    ],
    "modeledMaxMm": [
      250,
      800,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "30e007a02c49320c32afd219a021f84d92a25ce32cbecc0f1b4b582448e848ab",
        "bytes": 350752,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "mid": {
        "sha256": "d9e0d1136d9c6cd48d5a20a0b0e3f28ba80df2b900d482b3e29fc09a0483fe27",
        "bytes": 226864,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "far": {
        "sha256": "052539351a8c975fe0e24bd9a4da7e4c4931b9539e31963758a19ce004ab18a9",
        "bytes": 149252,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      }
    },
    "warning": "500×450×800、開終端参考D764、閉OFF・通風孔/給排水外側参考、製氷・給排水・電源/排熱/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-324-hoshizaki-rw120sncgmlt",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RW-120SNCG-ML-T",
    "label": "舟形シンク付き冷蔵台1200",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      850,
      322
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "b5e63ae8a3fa8ed1526b9621a8928ee3f00b1178e1a9b979fa7827918ac26b06",
        "bytes": 185140,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "mid": {
        "sha256": "deab5fc968bb342f4c4a756bc5231f9968780dff6737d20d39cd601e792afdf4",
        "bytes": 128284,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "far": {
        "sha256": "0db7b91d764d38805b700494c5a1877f13d59981f9a8d3c23ff3f5b424e6ea5c",
        "bytes": 96864,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      }
    },
    "warning": "公称1200×600×850／前縁込参考D622、舟1120×479×199、138L・空閉、開扉/排水/冷却/支持/衛生/据付/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-325-hoshizaki-jwe450ruc3",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "JWE-450RUC3",
    "label": "小型ドア式食器洗浄機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      1380,
      319
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "84546551acebfe559d76203333a49b9426220d4aee262e56e48695257d8eb7d5",
        "bytes": 141324,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "mid": {
        "sha256": "1d5055f0bcb5346519192165e2c811788dbd7b07ee510a0eece323f24294e6c0",
        "bytes": 129668,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "far": {
        "sha256": "8ed59080b8b3cc81b4d9288acd3213d01ace81bfc0e3cf058c2fc35f58a452f0",
        "bytes": 123796,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      }
    },
    "warning": "公称600×600×1380／閉D619、開参考D665、500角ラック、閉OFF。給排水/電源/ラック適合/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-328-hoshizaki-im45p",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "IM-45P",
    "label": "キューブアイス製氷機45kg級",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -315,
      0,
      -225
    ],
    "modeledMaxMm": [
      315,
      800,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "de0806345b6346a33fd84e32fa38112630263ecde181546adaaabc70d1315eac",
        "bytes": 395220,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "mid": {
        "sha256": "694b8f00ee61bda78680dba41a8995c5d3041ac6a0740543fd3bbe3b1c679f85",
        "bytes": 258764,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      },
      "far": {
        "sha256": "4d67d850ead0e4e01affcf5a06e265c2827a448dc271c6b2a0b7e3c8deecae15",
        "bytes": 154936,
        "pack": {
          "sha256": "ed193067a8bd4a3ab2d8910cd1d239ac3342bbe3abdd3b552d512725cba7c59c",
          "bytes": 361686
        }
      }
    },
    "warning": "630×450×800、開終端参考D764、閉OFF・通風孔/給排水外側参考、製氷/給排水/電源/排熱/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-329-hoshizaki-rw150sncgmlt",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RW-150SNCG-ML-T",
    "label": "舟形シンク付き冷蔵台1500",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -300
    ],
    "modeledMaxMm": [
      750,
      850,
      322
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "aca9318453ed337a9ea360aa1cc51d361f3986b038fd0a379c713e261df1f392",
        "bytes": 184920,
        "pack": {
          "sha256": "344843566b49f15a6447c77910e245cf2811fca2b9f34c629711a5cfc6a7ad23",
          "bytes": 49088
        }
      },
      "mid": {
        "sha256": "f2753a07e40037f4bacd000b6a896a4ebdac95bf24c4578805bd7fcb17fc4600",
        "bytes": 128076,
        "pack": {
          "sha256": "344843566b49f15a6447c77910e245cf2811fca2b9f34c629711a5cfc6a7ad23",
          "bytes": 49088
        }
      },
      "far": {
        "sha256": "afe41822bb6ed692ac1d42553474253e01da2b862ae03a03f9cfb27f7223009f",
        "bytes": 96660,
        "pack": {
          "sha256": "344843566b49f15a6447c77910e245cf2811fca2b9f34c629711a5cfc6a7ad23",
          "bytes": 49088
        }
      }
    },
    "warning": "公称1500×600×850／前縁込参考D622、舟1420×479×199、196L、空閉、配管/冷却・衛生/据付/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-326-hoshizaki-rt180sdj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RT-180SDJ",
    "label": "標準3扉コールドテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -900,
      0,
      -388
    ],
    "modeledMaxMm": [
      900,
      800,
      388
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "34261b4f39c5948376160b4ff860285bfefe677dde650eb65f4346394c2a441e",
        "bytes": 56124,
        "pack": {
          "sha256": "b380be92ad7f6213c84537d401881bbcbd30ba08bfa16c8dd043536067f2f954",
          "bytes": 20512
        }
      },
      "mid": {
        "sha256": "5177a9a573012ba092afa211bcc25d9132364bc944f7b183b9c5b2a8b4a61b2c",
        "bytes": 47196,
        "pack": {
          "sha256": "b380be92ad7f6213c84537d401881bbcbd30ba08bfa16c8dd043536067f2f954",
          "bytes": 20512
        }
      },
      "far": {
        "sha256": "c8cc0124243e5b41b31bce05b90a1ac2f24126da9330d9a59a57c2b7dd2c6705",
        "bytes": 38704,
        "pack": {
          "sha256": "b380be92ad7f6213c84537d401881bbcbd30ba08bfa16c8dd043536067f2f954",
          "bytes": 20512
        }
      }
    },
    "warning": "公称1800×750×800／取手込閉D776、冷蔵549L、閉静止、実開扉・冷却・排熱・支持・施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-331-hoshizaki-im95p",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "IM-95P",
    "label": "大型縦型キューブアイス製氷機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -350,
      0,
      -262.5
    ],
    "modeledMaxMm": [
      350,
      1200,
      262.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "f0ad44259c451266aebdefb3d65a70d9eb55995c1ba9bd24b1b92d97a04eaafc",
        "bytes": 508348,
        "pack": {
          "sha256": "4ce2f8f25bc697bd3e1cf0d9d8c87e786b75b962fd2139cd6bfe5ab2a4b37ea6",
          "bytes": 169314
        }
      },
      "mid": {
        "sha256": "d5131e059cd65589c8250fb05d9dae74885ee1213e3d80e9b2e44980c85001db",
        "bytes": 329708,
        "pack": {
          "sha256": "4ce2f8f25bc697bd3e1cf0d9d8c87e786b75b962fd2139cd6bfe5ab2a4b37ea6",
          "bytes": 169314
        }
      },
      "far": {
        "sha256": "be2b98c1c1346560271e4c0308da8798ed5beff395f48a004d4dd620b101ea9c",
        "bytes": 191484,
        "pack": {
          "sha256": "4ce2f8f25bc697bd3e1cf0d9d8c87e786b75b962fd2139cd6bfe5ab2a4b37ea6",
          "bytes": 169314
        }
      }
    },
    "warning": "700×525×1200、開終端参考D864、閉OFF・通風孔/給排水外側参考、製氷・給排水・電源/排熱/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-327-maruzen-bsf1126",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BSF1-126",
    "label": "独立舟形シンク1200",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      950,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "5ab5ed5209c5f2e6bcfe2917e748c9100e30db10179e3df307bf8e89a66d8f9f",
        "bytes": 274764,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "mid": {
        "sha256": "c42f7884a750bc6125a2773144f0857974a926441af17754aabf16c8cdc2066a",
        "bytes": 227740,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "far": {
        "sha256": "94bc8cf732550e6b8cda0fc5ce44e1b8ded340547a6d30630a2d02424d88291e",
        "bytes": 181428,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      }
    },
    "warning": "公称1200×600×800、BG込みH950、舟1120×460×200、中央下げ縁、排水/荷重・衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-332-hoshizaki-rt120snj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RT-120SNJ",
    "label": "標準2扉コールドテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -600,
      0,
      -300
    ],
    "modeledMaxMm": [
      600,
      800,
      326
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "551e1f6e96b245071bd383145324804c9029b08097c5eedb39c13484f3d530e8",
        "bytes": 122332,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "mid": {
        "sha256": "e43c5cb3518df5ade6ac41f17f2ed47af89912946bfb4a945cb86596e5378255",
        "bytes": 84768,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "far": {
        "sha256": "014084950908a711f3a95dfe14fa3f733fcde6a36d09e6b0061c9365fc7e35ec",
        "bytes": 63624,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      }
    },
    "warning": "公称1200×600×800／取手込参考D626、243L、閉、冷却/電源/排熱/扉/荷重/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-333-hoshizaki-cm100m",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "CM-100M",
    "label": "チップアイス製氷機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "bc22b3d12bebafa730ebc12f73e098d721207c201229dc4797326c801200cf5d",
        "bytes": 152368,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "mid": {
        "sha256": "8b8c96be9f71850d6e4d9f54259a10a948c1ad53f8356c87f832dd030eec697d",
        "bytes": 109400,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      },
      "far": {
        "sha256": "05da88c6bc85bfafc0f7aec7b35a15f5de84699393e5b70d5940df82cc676ded",
        "bytes": 78872,
        "pack": {
          "sha256": "7e52b70d7d0736950092c56cb1753f9c6508e2bd9edc3839c39140ad47e720bb",
          "bytes": 236611
        }
      }
    },
    "warning": "600×600×800、開終端参考D880、閉OFF、貯氷34kg参考、製氷/給排水/電源/排熱/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-330-hoshizaki-rft150sdj",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "RFT-150SDJ",
    "label": "2扉冷凍冷蔵コールドテーブル",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -388
    ],
    "modeledMaxMm": [
      750,
      800,
      388
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e539a32e89b9ddbb7fb66f8cf29313f7e858a9d84c2cac3e9a8703863256ea55",
        "bytes": 44644,
        "pack": {
          "sha256": "567af253ca40c6fa849c23c67fb6ad200c057163287b6ca41e680ea9cbde0ab2",
          "bytes": 17362
        }
      },
      "mid": {
        "sha256": "65ea6be594b11270604617f18f79f3b5a94cc1e1ae7f04c91b05b17ffae857aa",
        "bytes": 38596,
        "pack": {
          "sha256": "567af253ca40c6fa849c23c67fb6ad200c057163287b6ca41e680ea9cbde0ab2",
          "bytes": 17362
        }
      },
      "far": {
        "sha256": "fabfaf9fe00723da9163a4264b5a1dd2f04e048af5ce3815384db0d1201e7999",
        "bytes": 31000,
        "pack": {
          "sha256": "567af253ca40c6fa849c23c67fb6ad200c057163287b6ca41e680ea9cbde0ab2",
          "bytes": 17362
        }
      }
    },
    "warning": "公称1500×750×800／取手込閉D776、左冷凍209L/右冷蔵197L、閉、開扉/冷却/排熱/電源/据付/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-334-hoshizaki-ssb85dtl",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "SSB-85DTL",
    "label": "小型スライド扉冷蔵ショーケース",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -425,
      0,
      -225
    ],
    "modeledMaxMm": [
      425,
      1080,
      232
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "7ca8efcfbde8fa241b375d4d96fff85740aa930f4fb33e1258a212501edd7a39",
        "bytes": 329812,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      },
      "mid": {
        "sha256": "5f75e196044d69735d9beb8efd6f08110b731a29b0a79d86481a9761119c5fe0",
        "bytes": 194072,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      },
      "far": {
        "sha256": "6503f0f38e46a7fe62fac966911a6d154db782f558122eeaa0ba1b025f2cfec2",
        "bytes": 114404,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      }
    },
    "warning": "公称850×450×1080／前方突出込参考D457、173L、単板ガラス/棚1/前脚2後キャスター2、静止空。ガラス・棚の実光学/走行/冷却/支持/保守/施工/価格未確認。床自動配置不可。"
  },
  {
    "id": "native-335-hoshizaki-fm120m",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "FM-120M",
    "label": "フレークアイス製氷機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -300,
      0,
      -300
    ],
    "modeledMaxMm": [
      300,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "ae0fe734dedec10f2a7b0ddde5ed4d50656322b18a0ee92b7727e61920503fc5",
        "bytes": 152432,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      },
      "mid": {
        "sha256": "8adfb91e705f2c79f010404148a84f8d858c2bae0ead91448dabad726c31ac00",
        "bytes": 109464,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      },
      "far": {
        "sha256": "6eda6392d4a3e2646845fa7c9c08c09e78e2ba4ea351dc18c377c0706ba6dd6b",
        "bytes": 78936,
        "pack": {
          "sha256": "216e29caae78032be683a751d8e7b16e0dde3d7f2c6f1cdfc0c148de61eaa969",
          "bytes": 125910
        }
      }
    },
    "warning": "600×600×800、共通外装参考・フレーク方式別型式、開端D880参考、製氷能力/機能/給排水/電源/排熱/衛生/据付/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-336-hoshizaki-jwe680c",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "JWE-680C",
    "label": "大型ドアタイプ食器洗浄機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -320,
      0,
      -327.5
    ],
    "modeledMaxMm": [
      403,
      1469,
      407.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "dde64bbeda99367a59bf142e6020b74b32cd526106777bf12d6c5cf23d29a0f2",
        "bytes": 110688,
        "pack": {
          "sha256": "845c36ed7d87edacd869a3e08394409d4aabf2b200454b501303bea023274bc8",
          "bytes": 40934
        }
      },
      "mid": {
        "sha256": "2c7e43d8ebcac89b84734b25b31c05bc3df21b78dcc04c902c52736b569dd901",
        "bytes": 72136,
        "pack": {
          "sha256": "845c36ed7d87edacd869a3e08394409d4aabf2b200454b501303bea023274bc8",
          "bytes": 40934
        }
      },
      "far": {
        "sha256": "3051b017e1ba07f4107905b858f22afbae7e83fcd69ebd9f91bfd845461f8069",
        "bytes": 56960,
        "pack": {
          "sha256": "845c36ed7d87edacd869a3e08394409d4aabf2b200454b501303bea023274bc8",
          "bytes": 40934
        }
      }
    },
    "warning": "公称640×655×1432、右操作盤と取手含む閉参考723×735×1469。外部ブースター別、開扉/熱/給排水/電源/洗浄/支持/衛生/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-337-hoshizaki-im25p",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "IM-25P",
    "label": "小型キューブアイス製氷機",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -197.5,
      0,
      -225
    ],
    "modeledMaxMm": [
      197.5,
      770,
      225
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "090645b17c9eeba6c19f5cf8de38b105d96c6cef0b76040892ce64c4292dc5c8",
        "bytes": 276696,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      },
      "mid": {
        "sha256": "0129b009c33bccfab50f74251a78de7ffcff94285dc44f5638d28bdb2415a0fc",
        "bytes": 182848,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      },
      "far": {
        "sha256": "6ed309fff3d1dffbd3a5a56e2ce466acaf3737bc3c00b49df8e389448e549058",
        "bytes": 121500,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      }
    },
    "warning": "現行IM-25P、公称395×450×770、旧IM-25M-2とは別型式。静止閉状態、開D738参考、給排水/排熱/衛生/電源/製氷/支持/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-338-hoshizaki-hr63bt",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "HR-63BT",
    "label": "小型縦型冷蔵庫",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -312.5,
      0,
      -341.5
    ],
    "modeledMaxMm": [
      312.5,
      1910,
      341.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "82c41a7ac2dfc23908b003ac471de0e09887c325aa20373a56e7fbb7eb5e209c",
        "bytes": 39072,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      },
      "mid": {
        "sha256": "012eff5d65374c264f96ab750de8f270f0b50f58d2bf23c55e82fff8b98f88eb",
        "bytes": 33020,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      },
      "far": {
        "sha256": "0bb54bdd312781eaee4277cf624ac933f354e0119d85dd8ca67cd8be3f2c65d7",
        "bytes": 31000,
        "pack": {
          "sha256": "97afe51919d69a9efe51c30284510e3de4d311b5e10fe576fc9b9b62ffa68c3a",
          "bytes": 120260
        }
      }
    },
    "warning": "公称625×650×1910、取手含む静止閉参考D683。冷蔵専用、仕様差/開扉/排熱/給排水/電源/冷却/支持/施工/価格未確認、床自動配置不可。"
  },
  {
    "id": "native-339-hoshizaki-dcm70m",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "DCM-70M",
    "label": "卓上チップアイス・水ディスペンサー",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -175,
      0,
      -262.5
    ],
    "modeledMaxMm": [
      175,
      695,
      262.5
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "44860bcd21cfcf29b7f2e4dcefcc19de4820fa566ab8ecb8a65c31c0f6aa323c",
        "bytes": 110196,
        "pack": {
          "sha256": "9a85c4c3eeb4194c16b32eab3a109e36a63df7ae131ba751aea111b53694c549",
          "bytes": 38857
        }
      },
      "mid": {
        "sha256": "a4d3edd44a99bc6d791342de712101c4cd4fab2d7fe3582fc1c87864a3483441",
        "bytes": 88648,
        "pack": {
          "sha256": "9a85c4c3eeb4194c16b32eab3a109e36a63df7ae131ba751aea111b53694c549",
          "bytes": 38857
        }
      },
      "far": {
        "sha256": "9c9ab4b8aaa3650ca46822079cc73e93cfa2e5b5a710b9209b019285b1adfd4d",
        "bytes": 75244,
        "pack": {
          "sha256": "9a85c4c3eeb4194c16b32eab3a109e36a63df7ae131ba751aea111b53694c549",
          "bytes": 38857
        }
      }
    },
    "warning": "公称350×525×695、卓上datum・閉乾燥OFF。給排水/電源/製氷・注水/排熱/衛生/荷重/支持/施工/価格未確認。通常床置き・自動支持不可。"
  },
  {
    "id": "native-340-hoshizaki-kd90d1",
    "revision": "1",
    "manufacturer": "ホシザキ",
    "model": "KD-90D1",
    "label": "卓上冷蔵ディスプレイケース",
    "physicalMode": "surface",
    "admission": "reference-only",
    "modeledMinMm": [
      -466,
      0,
      -205
    ],
    "modeledMaxMm": [
      466,
      770,
      195
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "e5a06f4d93b936bc80a38280983fd391a9bebe932c61ce99f23e3650063dffb5",
        "bytes": 164248,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      },
      "mid": {
        "sha256": "4d2e4d76f5908f8eb74e5b2c936aadb7b403f84c80c28cfdb96067599e92e919",
        "bytes": 113988,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      },
      "far": {
        "sha256": "e5d2034e125352be285b624c5cae1a0e0d35af3d740a8667329a651a764f3813",
        "bytes": 90704,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      }
    },
    "warning": "公称932×390×770、背面取手含む参考D400。ガラス2棚、食品の一時展示用。光学品質/冷却/電源/支持/衛生/施工/価格未確認。通常床置き・自動支持不可。"
  },
  {
    "id": "native-341-maruzen-bsf1156n",
    "revision": "1",
    "manufacturer": "マルゼン",
    "model": "BSF1-156N",
    "label": "独立舟形シンク バックガードなし",
    "physicalMode": "floor",
    "admission": "reference-only",
    "modeledMinMm": [
      -750,
      0,
      -300
    ],
    "modeledMaxMm": [
      750,
      800,
      300
    ],
    "frontAxis": "unknown",
    "lods": {
      "near": {
        "sha256": "36f4a3128012f7836f299392a8c39bc3fd5e5960e26b3996a45e9b648b68f2e3",
        "bytes": 228684,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      },
      "mid": {
        "sha256": "a459633ffcda5e3915a5ff647e68683fec9d6bedbb82769d1eebad0347838ae5",
        "bytes": 153180,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      },
      "far": {
        "sha256": "3a4fffa1782d737cff173b91dd711512620ddda7ace6458322fd91699d8aced2",
        "bytes": 118556,
        "pack": {
          "sha256": "34aae230c40555efa372b9065c44a912fbb6cba1818933c4cd883c6575650321",
          "bytes": 134145
        }
      }
    },
    "warning": "1500×600×800、槽1420×460×200、バックガードなし。排水/衛生/支持/耐荷重/取付/食洗ラインとの接続/価格未確認、床自動配置不可。"
  }
];
export const NATIVE_REFERENCE_CATALOG=validateReleaseCatalog(rows);
