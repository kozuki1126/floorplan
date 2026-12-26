import type {ThumbnailManifestEntry} from './catalogThumbnailAcquisition';
/** Locally rendered exact Near illustrations only; neither manufacturer photos
 * nor visual/installation approval. TRE alpha coverage failed the frozen gate. */
export const CATALOG_THUMBNAIL_MANIFEST=Object.freeze([
 Object.freeze({presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',nearSHA:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',imageSHA:'dc153f1457c8bda4ad8355d7a0252b2c3463447cd0d3f2f4f26eff027bccd26d',filename:'storeexpress-61-830-18-1-white-smalltop-open-h1100-aa53d4ee19006db6-dc153f1457c8bda4.webp',bytes:9142,mime:'image/webp',width:128,height:128}),
 Object.freeze({presetId:'hoshizaki-hr120bt-handle683',nearSHA:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',imageSHA:'2eff2cfd87e240d2d98c3a88b8171828636abd7990a58895658d9b8b855f9502',filename:'hoshizaki-hr120bt-handle683-53735430e5395689-2eff2cfd87e240d2.webp',bytes:6706,mime:'image/webp',width:128,height:128}),
] as const satisfies readonly ThumbnailManifestEntry[]);
