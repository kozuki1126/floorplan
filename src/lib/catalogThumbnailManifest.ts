import type {ThumbnailManifestEntry} from './catalogThumbnailAcquisition';
/** Locally rendered exact Near illustrations only; neither manufacturer photos
 * nor visual/installation approval. TRE original universal alpha gate stays HOLD;
 * separately qualified S1 source-conditioned silhouette candidate only. */
export const CATALOG_THUMBNAIL_MANIFEST=Object.freeze([
 Object.freeze({presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',nearSHA:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',imageSHA:'dc153f1457c8bda4ad8355d7a0252b2c3463447cd0d3f2f4f26eff027bccd26d',filename:'storeexpress-61-830-18-1-white-smalltop-open-h1100-aa53d4ee19006db6-dc153f1457c8bda4.webp',bytes:9142,mime:'image/webp',width:128,height:128}),
 Object.freeze({presetId:'hoshizaki-hr120bt-handle683',nearSHA:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',imageSHA:'2eff2cfd87e240d2d98c3a88b8171828636abd7990a58895658d9b8b855f9502',filename:'hoshizaki-hr120bt-handle683-53735430e5395689-2eff2cfd87e240d2.webp',bytes:6706,mime:'image/webp',width:128,height:128}),
 Object.freeze({presetId:'tanico-tre-wt150nb',nearSHA:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',imageSHA:'891cfac040b2338c476ac6c6f2ec218649d890e227a987c9bb13ea6030543a67',filename:'tanico-tre-wt150nb-3e21cdca239a0639-891cfac040b2338c.webp',bytes:6054,mime:'image/webp',width:128,height:128}),
] as const satisfies readonly ThumbnailManifestEntry[]);

/** Source-image qualification record, independent of runtime acquisition and actual UI.
 * The original universal 20% coverage lower-bound failure is NOT reclassified.
 * It is evidence of an open-frame silhouette, not actual product appearance. */
export const TRE_THUMBNAIL_SOURCE_EVIDENCE=Object.freeze({
 originalUniversalAlphaStatus:'HOLD',originalUniversalAlphaPct:19.232177734375,originalUniversalAlphaMinimumPct:20,
 originalHoldGit:'5c004f050ebe915e8790e67182a0ab0be08af672',sourceOnlyS0Git:'ade4081e16b9af579325d4880acb78e5dd6aade7',
 sourceConditionedS1Git:'d160f24234135dbe7cd510f113b191de6b67a2c7',sourceConditionedS1ReceiptSHA:'73311edb404bf1dc0435561c7cdece3a2cccd1de073a17f9afdd251a9518a1ce',
 sourceConditionedCoreIoU:0.9978548444762245,sourceConditionedChecksPassed:15,sourceConditionedChecksTotal:15,
 sourceConditionedScope:'silhouette-only',appearanceVerified:false,installationVerified:false,
} as const);
