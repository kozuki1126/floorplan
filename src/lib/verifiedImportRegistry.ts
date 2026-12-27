import type { VerifiedImportManifest } from './verifiedImportScale';

/** Only independently authored, round-trip measured asset bytes with known provenance.
 * This does not establish manufacturer endorsement, appearance, installation or safety.
 * No GLB extras, imported document metadata or filename are admission credentials.
 */
export interface VerifiedNativeAsset extends VerifiedImportManifest {
  presetId: string;
  revision: string;
  lod: 'near' | 'mid' | 'far';
  sha256: string;
  byteLength: number;
  /** Optional source provenance for a distinct compact revision; never an admission credential. */
  derivedFromNearSha256?: string;
  /** Material-batched revision derived from an authenticated original far GLB. */
  derivedFromFarSha256?: string;
  placementMode: 'floor' | 'surface' | 'wall' | 'ceiling';
  /** Optional restriction: exact registered GLB dimensions, not complete real-world occupied extent. */
  dimensionScope?: 'nominal-body-with-fixed-backguard-front-projection-unverified' | 'derived-closed-body-with-handle-open-installation-clearance-unverified' | 'manufacturer-reference-h910-catalog-h900-setting-unverified';
}
const refrigerator = { presetId: 'hoshizaki-hr75bt3', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 750, depth: 650, height: 1910 }), placementMode: 'floor' as const };
const stove = { presetId: 'maruzen-m822e', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 600, depth: 320, height: 164 }), placementMode: 'surface' as const };
const showcase = { presetId: 'hoshizaki-ssb48dt', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 485, depth: 450, height: 1410 }), placementMode: 'floor' as const };
const mgtxNominalAsset={presetId:'maruzen-mgtx126f-backguard1000',revision:'0.1.3',dimensionsMm:Object.freeze({width:1200,depth:600,height:1000}),placementMode:'floor' as const,dimensionScope:'nominal-body-with-fixed-backguard-front-projection-unverified' as const};
const sarOpenGlass = { presetId: 'panasonic-sar-es120fu-open-glass', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1170, depth: 870, height: 830 }), placementMode: 'floor' as const };
const rftColdFreezer = { presetId: 'hoshizaki-rft120mtcj-handle476', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 476, height: 800 }), placementMode: 'floor' as const };
const yh650 = { presetId: 'toto-yh650-white-empty-wall', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 325, depth: 110, height: 97 }), placementMode: 'wall' as const };
const jtsb116lh = { presetId: 'mitsubishi-jtsb116lh-wall-reference', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 300, depth: 221, height: 755 }), placementMode: 'wall' as const };
const gk2509s3 = { presetId: 'mitsubishi-gk2509s3-wall-reference', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 900, depth: 215, height: 153 }), placementMode: 'wall' as const };
const bkw62k = { presetId: 'combiwith-bkw62k-open-reference', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 286, depth: 280, height: 676 }), placementMode: 'wall' as const };
const daikin = { presetId: 'daikin-f40ztep-w-indoor-closed', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 770, depth: 233, height: 285 }), placementMode: 'wall' as const };
const byfpVisible = { presetId: 'daikin-byfp56d-visible8', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 620, depth: 620, height: 8 }), placementMode: 'ceiling' as const };
const epdClosed = { presetId: 'chiyoda-epd0945c-m-closed', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 900, depth: 450, height: 900 }), placementMode: 'floor' as const };
const sixhSingle = { presetId: 'okamura-6h75lg-za75-single1240', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1240, depth: 450, height: 2100 }), placementMode: 'floor' as const };
const h80OpenDrawer = { presetId: 'ikea-metod-h80-5-open-drawers', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 800, depth: 405, height: 2080 }), placementMode: 'floor' as const };
const rts90 = { presetId: 'hoshizaki-rts90std-front459', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 900, depth: 459, height: 800 }), placementMode: 'floor' as const };
const hrf120 = { presetId: 'hoshizaki-hrf120bt3-handle683', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 683, height: 1910 }), placementMode: 'floor' as const };
const ft90Closed = { presetId: 'hoshizaki-ft90snj-handle626', revision: '0.1.4', dimensionsMm: Object.freeze({ width: 900, depth: 626, height: 800 }), placementMode: 'floor' as const };
const bw096 = { presetId: 'maruzen-bw096-bg950', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 900, depth: 600, height: 950 }), placementMode: 'floor' as const };
const bw156 = { presetId: 'maruzen-bw156-bg950', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1500, depth: 600, height: 950 }), placementMode: 'floor' as const };
const rt150 = { presetId: 'hoshizaki-rt150mncj-handle626', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1500, depth: 626, height: 800 }), placementMode: 'floor' as const };
const checkoutFlat = { presetId: 'storeexpress-61-838-6-1-black-flat-open-h910-reference', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 910 }), placementMode: 'floor' as const, dimensionScope:'manufacturer-reference-h910-catalog-h900-setting-unverified' as const };
const bs1096 = { presetId: 'maruzen-bs1096-bg950', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 900, depth: 600, height: 950 }), placementMode: 'floor' as const };
const bs2096 = { presetId: 'maruzen-bs2096-bg950', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 900, depth: 600, height: 950 }), placementMode: 'floor' as const };
const sar350tvc = { presetId: 'panasonic-sar350tvc-open-three-shelf-glass-sides', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 890, depth: 600, height: 1500 }), placementMode: 'floor' as const };
const kzBoardDouble = { presetId: 'storeexpress-61-535-29-1-black-board-double', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1226, depth: 876, height: 1200 }), placementMode: 'floor' as const };
const kzBoardSingle = { presetId: 'storeexpress-61-26-5-1-white-board-single', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 926, depth: 478, height: 1200 }), placementMode: 'floor' as const };
const treWtNbWide = { presetId: 'tanico-tre-wt150nb', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1500, depth: 600, height: 850 }), placementMode: 'floor' as const };
const treWtNbNarrow = { presetId: 'tanico-tre-wt90nb', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 900, depth: 600, height: 850 }), placementMode: 'floor' as const };
const hr120bt = { presetId: 'hoshizaki-hr120bt-handle683', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1200, depth: 683, height: 1910 }), placementMode: 'floor' as const };
const mrycl06 = { presetId: 'maruzen-mrycl06-fixed-lift1190', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 600, depth: 700, height: 1190 }), placementMode: 'floor' as const };
const mbk4 = { presetId: 'maruzen-mbk4-stand770645850', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 770, depth: 645, height: 850 }), placementMode: 'floor' as const };
const mihl10 = { presetId: 'maruzen-mihl10-back1325-reference', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 600, depth: 765, height: 1325 }), placementMode: 'floor' as const };
const mrs060 = { presetId: 'galilei-mrs060fwsr2-15-closed-rear7435-reference', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 602, depth: 743.5, height: 1500 }), placementMode: 'floor' as const };
const nkb120 = { presetId: 'aichi-display-nkb120-back-open-box-shelf-reference', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 1500 }), placementMode: 'floor' as const };
const vtb20 = { presetId: 'glory-vtb20-closed-ticket-reference-d360-estimated', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 600, depth: 360, height: 1600 }), placementMode: 'floor' as const };
const mpr3 = { presetId: 'makitech-mpr3-c-cage-8576561700-reference', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 857, depth: 656, height: 1700 }), placementMode: 'floor' as const };
const checkoutCutaway = { presetId: 'storeexpress-61-830-2-1-white-cutaway-h900-reference', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 900 }), placementMode: 'floor' as const };
const checkoutSmalltop = { presetId: 'storeexpress-61-830-18-1-white-smalltop-open-h1100', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 1100 }), placementMode: 'floor' as const };
const mgf18k = { presetId: 'maruzen-mgf18k-bg-chimney1015', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 430, depth: 600, height: 1015 }), placementMode: 'floor' as const };
const as25c = { presetId: 'aicohsha-as25c-closed', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 566, depth: 847, height: 1055 }), placementMode: 'floor' as const };
const mbkh4e = { presetId: 'maruzen-mbkh4e-handle680-closed', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 770, depth: 680, height: 1000 }), placementMode: 'floor' as const, dimensionScope:'derived-closed-body-with-handle-open-installation-clearance-unverified' as const };
const bw126Bg = { presetId: 'maruzen-bw126-bg950', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 950 }), placementMode: 'floor' as const };
const tre3s120Bg = { presetId: 'tanico-tre3s120-bg1000', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 1000 }), placementMode: 'floor' as const };
const vedbo = { presetId: 'ikea-vedbo-10417456-white', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1600, depth: 950, height: 750 }), placementMode: 'floor' as const };
const agvG390x = { presetId: 'sdrs-agvg390x-handle4745', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 423, depth: 474.5, height: 1378 }), placementMode: 'floor' as const };
const kz1200 = { presetId:'storeexpress-61-651-3-1-black-net-double', revision:'0.1.0', dimensionsMm:Object.freeze({width:926,depth:876,height:1200}), placementMode:'floor' as const };
const kz1650 = { presetId:'storeexpress-61-651-3-4-black-net-double', revision:'0.1.0', dimensionsMm:Object.freeze({width:926,depth:876,height:1650}), placementMode:'floor' as const };
const zapA25706 = { presetId: 'zap-a25706-single-mesh-925515', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 925, depth: 515, height: 1200 }), placementMode: 'floor' as const };
const fosSingle = { presetId: 'rakudana-fos-900-470-1500-single-2shelf', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 900, depth: 470, height: 1500 }), placementMode: 'floor' as const };
const frbc121ebClosed = { presetId: 'fujimak-frbc121eb-closed', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 840, depth: 880, height: 1950 }), placementMode: 'floor' as const };
const bsm126rBg = { presetId: 'maruzen-bsm1-126r-bg950', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 950 }), placementMode: 'floor' as const };
const mehx = { presetId: 'maruzen-mehx-t126-closed632', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 632, height: 800 }), placementMode: 'floor' as const, dimensionScope: 'derived-closed-body-with-handle-open-installation-clearance-unverified' as const };
const wireWagon = { presetId: 'storeexpress-61-753-26-4-black-wire-maxdepth', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 600, depth: 450, height: 860 }), placementMode: 'floor' as const };
const jcmc310 = { presetId: 'jcm-jcmc310-closed', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1104, depth: 743, height: 852 }), placementMode: 'floor' as const };
const cl513 = { presetId: 'yamazaki-cl513000xmb-closed', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 455, depth: 400, height: 1790 }), placementMode: 'floor' as const };
const basketStand = { presetId: 'storeexpress-61-778-61-2-black-net-basket-three-tier', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 320, depth: 345, height: 900 }), placementMode: 'floor' as const };
const kallaxUpright = { presetId: 'ikea-kallax-20351884-white-upright', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 765, depth: 390, height: 1465 }), placementMode: 'floor' as const };
const billy = { presetId: 'ikea-billy-80-202', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 800, depth: 280, height: 2020 }), placementMode: 'floor' as const };
const mih02c = { presetId: 'maruzen-mih02c-raised135-static', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 300, depth: 450, height: 135 }), placementMode: 'surface' as const };
const mod2 = { presetId: 'cimbali-mod2-empty-hopper', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 215, depth: 405, height: 625 }), placementMode: 'surface' as const };
const cimbaliM26 = { presetId: 'cimbali-m26dt2cptts-handle600', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 604, depth: 600, height: 558 }), placementMode: 'surface' as const };
const ssc05msd = { presetId: 'maruzen-ssc05msd-fixed740625715', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 740, depth: 625, height: 715 }), placementMode: 'surface' as const };
const ssu1 = { presetId: 'toshibatec-ssu1-156-20deg', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 237, depth: 200, height: 657.5 }), placementMode: 'surface' as const };
const qt30h = { presetId: 'toshibatec-qt30h-12-black-18deg', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 295, depth: 265, height: 142 }), placementMode: 'surface' as const };
const qt300 = { presetId: 'toshibatec-qt300-15-white-max419', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 359, depth: 280, height: 419 }), placementMode: 'surface' as const };
const xfxLight = { presetId: 'panasonic-xfx450denle9', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1250, depth: 230, height: 50 }), placementMode: 'ceiling' as const };
const mshcRampReference = { presetId: 'maruzen-mshc30se-ramp-reference', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1350, depth: 1300, height: 2000 }), placementMode: 'floor' as const };
const webSpeezaS = { presetId: 'teraoka-webspeeza-sl-s', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1700, depth: 450, height: 1380 }), placementMode: 'floor' as const };
const nocriaX = { presetId: 'fujitsu-as-x404r2', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 798, depth: 396, height: 293 }), placementMode: 'wall' as const };
const lateralShowcase = { presetId: 'storeexpress-lateral-showcase-90-180', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 954, depth: 419, height: 1800 }), placementMode: 'floor' as const };
const griddle = { presetId: 'maruzen-meg066', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 600, depth: 630, height: 400 }), placementMode: 'surface' as const };
const twinSink = { presetId: 'maruzen-bs2-126n', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 800 }), placementMode: 'floor' as const };
const digitalSignage = { presetId: 'first-comabo-cm691-yellow-open', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 330, depth: 380, height: 887 }), placementMode: 'floor' as const };
const shoeMirrorStool = { presetId: 'storeexpress-61-139-7-1-shoe-mirror-stool', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 760, depth: 355, height: 400 }), placementMode: 'floor' as const };
const fittingRoom = { presetId: 'storeexpress-61-427-34-1-white-curtainless', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 870, depth: 900, height: 2100 }), placementMode: 'floor' as const };
const garmentRack = { presetId: 'storeexpress-61-818-91-2-black-min1160', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1250, depth: 470, height: 1160 }), placementMode: 'floor' as const };
const shoppingBasket = { presetId: 'yamato-sl20-red-darkgray-folded', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 510, depth: 360, height: 240 }), placementMode: 'surface' as const };
const shoppingCart = { presetId: 'yamato-pvn901ec100', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 521, depth: 571, height: 951 }), placementMode: 'floor' as const };
const plywoodBench = { presetId: 'yamazaki-yb168lwn', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1480, depth: 395, height: 430 }), placementMode: 'floor' as const };
const standSupportChair = { presetId: 'yamazaki-yb173lle-min600', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 430, depth: 375, height: 600 }), placementMode: 'floor' as const };
const bakeryRackCart = { presetId: 'maruzen-mbrc620', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 495, depth: 620, height: 1705 }), placementMode: 'floor' as const };
const brilliantSign = { presetId: 'yamazaki-yo52lpc', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 460, depth: 300, height: 680 }), placementMode: 'floor' as const };
const guidePole = { presetId: 'yamazaki-yg41lpc', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 406, depth: 406, height: 972 }), placementMode: 'floor' as const };
const umbrellaStand = { presetId: 'yamazaki-ya97lidbl', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 972, depth: 208, height: 540 }), placementMode: 'floor' as const };
const openDustCart = { presetId: 'yamazaki-ca387000xmb', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 710, depth: 660, height: 950 }), placementMode: 'floor' as const };
const dishDispenser = { presetId: 'maruzen-msdl5151', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 530, depth: 640, height: 900 }), placementMode: 'floor' as const };
const knifeBoardCabinet = { presetId: 'maruzen-mcf085b', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 850, depth: 500, height: 1530 }), placementMode: 'floor' as const };
const teaDispenser = { presetId: 'hoshizaki-pte100h3wb-wh-min840', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 450, depth: 527, height: 840 }), placementMode: 'surface' as const };
const dualWastebin = { presetId: 'yamazaki-yw20lid', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 500, depth: 500, height: 990 }), placementMode: 'floor' as const };
const handwashStand = { presetId: 'maruzen-bshd064h', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 600, depth: 450, height: 1250 }), placementMode: 'floor' as const };
const coldWorktable = { presetId: 'hoshizaki-rt120mncgml', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 626, height: 800 }), placementMode: 'floor' as const };
const combiOven = { presetId: 'hoshizaki-mic3a-min403', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 500, depth: 553, height: 403 }), placementMode: 'surface' as const };
const dishCupboard = { presetId: 'maruzen-bds156', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1500, depth: 600, height: 1800 }), placementMode: 'floor' as const };
const riceCart = { presetId: 'maruzen-cr44', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 450, depth: 450, height: 150 }), placementMode: 'floor' as const };
const fryer = { presetId: 'maruzen-mef5tae', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 300, depth: 420, height: 200 }), placementMode: 'surface' as const };
const digitalScale = { presetId: 'yamato-uds211w10-min168', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 248, depth: 270, height: 168 }), placementMode: 'surface' as const };
const waterDispenser = { presetId: 'hoshizaki-diw30ap', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 260, depth: 500, height: 660 }), placementMode: 'surface' as const };
const riceCooker = { presetId: 'tiger-jno-a361xs', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 360, depth: 426, height: 383 }), placementMode: 'surface' as const };
const dishwasher = { presetId: 'hoshizaki-jwe400tuc', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 600, depth: 600, height: 800 }), placementMode: 'floor' as const };
const microwave = { presetId: 'hoshizaki-hmn18d', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 422, depth: 476, height: 337 }), placementMode: 'surface' as const };
const iceMaker = { presetId: 'hoshizaki-im25m2', revision: '0.1.3', dimensionsMm: Object.freeze({ width: 395, depth: 450, height: 770 }), placementMode: 'floor' as const };
const cassettePanel = { presetId: 'mitsubishi-pl-zrp80ea-plp-p160ewf-panel', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 950, depth: 950, height: 40 }), placementMode: 'ceiling' as const };
const stig = { presetId: 'ikea-stig-10498419-black-63', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 400, depth: 420, height: 900 }), placementMode: 'floor' as const };
const satisClosed = { presetId: 'lixil-ybc-s40s-dv-s826-bw1', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 400, depth: 650, height: 542 }), placementMode: 'floor' as const };
const totoVessel = { presetId: 'toto-ls705-nw1', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 400, depth: 400, height: 125 }), placementMode: 'surface' as const };
const mobileCounter = { presetId: 'storeexpress-61-809-53-2-white', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 900, depth: 450, height: 920 }), placementMode: 'floor' as const };
const nordenOneLeaf = { presetId: 'ikea-norden-70422394-white-one-leaf', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 890, depth: 800, height: 740 }), placementMode: 'floor' as const };
const ticA2 = { presetId: 'tanico-tic-a2cpi', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 300, depth: 450, height: 125 }), placementMode: 'surface' as const };
const okamura63 = { presetId: 'okamura-63y6am-za75', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 1200, depth: 450, height: 2100 }), placementMode: 'floor' as const };
const rts = { presetId: 'hoshizaki-rts120std', revision: '0.1.1', dimensionsMm: Object.freeze({ width: 1200, depth: 450, height: 800 }), placementMode: 'floor' as const };
const rack = { presetId: 'tanico-tre-pr-150', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1500, depth: 600, height: 1850 }), placementMode: 'floor' as const };
const worktableNB = { presetId: 'tanico-tre-wt180nb', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1800, depth: 600, height: 850 }), placementMode: 'floor' as const };
// Manufacturer product table plus individual drawing verify the no-backguard RN envelope; R is separate.
const sinkRN = { presetId: 'maruzen-bsm1-126rn', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1200, depth: 600, height: 800 }), placementMode: 'floor' as const };
const sandsberg = { presetId: 'ikea-sandsberg-09420394-black', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 1100, depth: 670, height: 750 }), placementMode: 'floor' as const };
const sandsbergChair = { presetId: 'ikea-sandsberg-chair-80605430-black', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 390, depth: 470, height: 770 }), placementMode: 'floor' as const };
const teraoka104 = { presetId: 'teraoka-web3800p-g3-customer104', revision: '0.1.0', dimensionsMm: Object.freeze({ width: 360, depth: 368, height: 332 }), placementMode: 'surface' as const };
const panasonicLX = { presetId: 'panasonic-cslx903d2', revision: '0.1.2', dimensionsMm: Object.freeze({ width: 799, depth: 385, height: 295 }), placementMode: 'wall' as const };
const sarEs90Trial={presetId:'panasonic-sar-es90fu-four-side-open-island-reference',revision:'0.1.0',dimensionsMm:Object.freeze({width:870,depth:870,height:830}),placementMode:'floor' as const};
const w900Trial={presetId:'storeexpress-61-829-91-1-white-flat-open-w900-h900-reference',revision:'0.1.0',dimensionsMm:Object.freeze({width:900,depth:600,height:900}),placementMode:'floor' as const};
const rcsTrial={presetId:'sanyoss-rcs612n-white-open-cart-in-reference',revision:'0.1.0',dimensionsMm:Object.freeze({width:1825,depth:600,height:1200}),placementMode:'floor' as const};
const common = { fidelity: Object.freeze({ dimensions: 'manufacturer-listing-verified' }), coordinateSystem: Object.freeze({ anchor: 'support-plane-centered' }) };
const VERIFIED_NATIVE_ASSETS: readonly VerifiedNativeAsset[] = Object.freeze([
  Object.freeze({...common,...w900Trial,lod:'near' as const,byteLength:100148,sha256:'78dcba9bfdc0c603bf49e4e40375a3125c77bd385e17c23f1905a2a48aa33710'}),
  Object.freeze({...common,...sarEs90Trial,lod:'near' as const,byteLength:138392,sha256:'d703322284e8aa13d0ac416e693bdbb3e952401249da42adc4b13990d2604629'}),
  Object.freeze({...common,...sarEs90Trial,lod:'mid' as const,byteLength:70800,sha256:'0183b739032fc545b09e2b562f288662b8335deaec73b0c6c13998b65432d683'}),
  Object.freeze({...common,...sarEs90Trial,lod:'far' as const,byteLength:29220,sha256:'4d6e563a85a499a7eb6f9125bd506df4e5a3496de79e169a2287576a5ed493eb'}),
  Object.freeze({ ...common,...rcsTrial,lod:'near' as const,byteLength:156036,sha256:'8abbdce6dfc6aaee9305d93e6c56acd0c58845e8b35e1e573ca3ed2158e45f35' }),
  Object.freeze({ ...common,...rcsTrial,lod:'mid' as const,byteLength:16024,sha256:'2ee53f56a52fb4d0b1d9b8bcc1f94af9721b54248fe9bf1a63ed686e607ef92d' }),
  Object.freeze({ ...common,...rcsTrial,lod:'far' as const,byteLength:14920,sha256:'16554bc79455aa10b1131103af3d59cdf41b8656621937f1735269de2d67c910' }),
  // MSHC-30SE body D1000 + manufacturer's depicted 300mm forward ramp reference.
  // Total occupied envelope is not a claim of standard ramp supply, attachment, rise or installation.
  Object.freeze({ ...common, ...mgtxNominalAsset, lod: 'near' as const, byteLength: 353144, sha256: 'c8457ad295b7bf758901f4acbe185087263f213f5bfe805042f41b8a6ee72e15' }),
  Object.freeze({ ...common, ...mgtxNominalAsset, lod: 'mid' as const, byteLength: 92984, sha256: 'cf3516f84c9e3c4d7376132862ff3efc805fb301e78eb43acc5f6c9201a947ea' }),
  Object.freeze({ ...common, ...mgtxNominalAsset, lod: 'far' as const, byteLength: 32852, sha256: '36ad4215154f645f06111c90f958daf0876c26aff7716b193aef14a58314c4db' }),
  Object.freeze({ ...common, ...sarOpenGlass, lod: 'near' as const, byteLength: 155608, sha256: 'f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2' }),
  Object.freeze({ ...common, ...sarOpenGlass, lod: 'mid' as const, byteLength: 90880, sha256: 'c9bcda71ac13c6e258f85712b82a058bb3c5ff4d7f75a96fee890a708931182f' }),
  Object.freeze({ ...common, ...sarOpenGlass, lod: 'far' as const, byteLength: 40116, sha256: '4d312af33786c10d0d331954e7665bbc3f8a3ae2097dfd6e57a9e03e33de1608' }),
  Object.freeze({ ...common, ...rftColdFreezer, lod: 'near' as const, byteLength: 129832, sha256: '9cd6fb6c2dc371d2f7962545bca5420422e2d7986acc7c774d9d6dcc94eaf48b' }),
  Object.freeze({ ...common, ...rftColdFreezer, lod: 'mid' as const, byteLength: 79024, sha256: '62eef138bebf9f9f37ce49101f8993c76fac4429794f4cc7ddc8852446c0f6a6' }),
  Object.freeze({ ...common, ...rftColdFreezer, lod: 'far' as const, byteLength: 36008, sha256: 'f69e3c079805034074834134f3b9fda86e3224c82811ba14bc5365337508aab8' }),
  Object.freeze({ ...common, ...yh650, lod: 'near' as const, byteLength: 14884, sha256: '60291bc8ced5099682df2c59d8643bce40eaa39ad936a1e71aa06756cd53a9af' }),
  Object.freeze({ ...common, ...yh650, lod: 'mid' as const, byteLength: 11372, sha256: '2534942e3bad81d8f2335220a0e9fefff3b3f813362775787aa77812a9599717' }),
  Object.freeze({ ...common, ...yh650, lod: 'far' as const, byteLength: 9836, sha256: 'c58944e9d54567aa5cd412870f0fbdab31bfcb0e6ff12fb39442c0403b888051' }),
  Object.freeze({ ...common, ...jtsb116lh, lod: 'near' as const, byteLength: 28296, sha256: '56b42093ba0d6b11e7034541ea5d844cc773ee3b6e1af76f70ec86bb34402d69' }),
  Object.freeze({ ...common, ...jtsb116lh, lod: 'mid' as const, byteLength: 20372, sha256: 'b8f3da4c06d3064e61012c07aec3efdab40b28e9fbb10bb09e48dbfdd054c16b' }),
  Object.freeze({ ...common, ...jtsb116lh, lod: 'far' as const, byteLength: 19936, sha256: 'aae543a487fe5526a5407df991de8cefe2fbea3417969480bb70ff3c342cf03a' }),
  Object.freeze({ ...common, ...gk2509s3, lod: 'near' as const, byteLength: 30288, sha256: 'b554d947d8082fc276db5f425e953e708de80c5ec8b9ad56cf27e11556de8e0c' }),
  Object.freeze({ ...common, ...gk2509s3, lod: 'mid' as const, byteLength: 28344, sha256: '66eedc671b3d67c577e3e58b4fff1893e51d86852f582b6f9af312ce7246de93' }),
  Object.freeze({ ...common, ...gk2509s3, lod: 'far' as const, byteLength: 26400, sha256: 'd1a1841c8e09d7fe74375ebdcd0dc3fb952386d7a3942cf9932714c56a6aa28e' }),
  Object.freeze({ ...common, ...bkw62k, lod: 'near' as const, byteLength: 47824, sha256: '40c3da706114fe808dc5be3e11751c490633683aa835e29f258287713c681d47' }),
  Object.freeze({ ...common, ...bkw62k, lod: 'mid' as const, byteLength: 27608, sha256: '97aa6c186e50dd7439380c1bb5d0ac8f2d797ca1513a229b4eae29e80ab450cc' }),
  Object.freeze({ ...common, ...bkw62k, lod: 'far' as const, byteLength: 17560, sha256: '75e87f8bd7934472a53bd6bea856b8d7a1b439dddbcc46364b9e217a5af8ba9b' }),
  Object.freeze({ ...common, ...daikin, lod: 'near' as const, byteLength: 23768, sha256: 'c3fcb86cfe246d4f523f3bf2cb2777535962f33e36b6d6246ffbbfa017d4fe3a' }),
  Object.freeze({ ...common, ...daikin, lod: 'mid' as const, byteLength: 18480, sha256: 'c9b823b08b39b1421cfcb28309d987be6e9ec7af8eb589dde30e9d6024306032' }),
  Object.freeze({ ...common, ...daikin, lod: 'far' as const, byteLength: 14084, sha256: '45eebae3740e72b3d009d77a404862f6912f5945e43abdc514210bf34d5666d5' }),
  Object.freeze({ ...common, ...byfpVisible, lod: 'near' as const, byteLength: 426220, sha256: 'f49ff1566f864eea730b41c1ca46e6082ca05aec039b8b89e106b22f9721c309' }),
  Object.freeze({ ...common, ...byfpVisible, lod: 'mid' as const, byteLength: 130724, sha256: '837b1205fdf1149a41f021ea9950a2df8baa649ba5d0c85fb54026ebd667d298' }),
  Object.freeze({ ...common, ...byfpVisible, lod: 'far' as const, byteLength: 24344, sha256: '1220abb7e60132abdb7a0acf048e24c53664e7c9541ff5ce803a37e450d7a093' }),
  Object.freeze({ ...common, ...epdClosed, lod: 'near' as const, byteLength: 750508, sha256: '509d1e182513c7f24b07123ff8f889b22a2404a9b4341431ed0a2b5dee135df3' }),
  Object.freeze({ ...common, ...epdClosed, lod: 'mid' as const, byteLength: 205988, sha256: '164db32c276f9c8397930bfc7a7c4d14c3d6e589d7acf2c6c3f3027f8cf04218' }),
  Object.freeze({ ...common, ...epdClosed, lod: 'far' as const, byteLength: 29188, sha256: '87b65c2e7cdeb22ea32c2a454658e9f41e971c5dab4ed9bfd0874025f911b235' }),
  Object.freeze({ ...common, ...sixhSingle, lod: 'near' as const, byteLength: 69104, sha256: '83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f' }),
  Object.freeze({ ...common, ...sixhSingle, lod: 'mid' as const, byteLength: 54412, sha256: '9fdafa67ca9fbe4aa838d70424d052cd0fd19815176564d09d7fd122e1c70f93' }),
  Object.freeze({ ...common, ...sixhSingle, lod: 'far' as const, byteLength: 28484, sha256: '4608ce0680576b9464967e034d01389223da3283016a52d66befd3cbb5052d75' }),
  Object.freeze({ ...common, ...h80OpenDrawer, lod: 'near' as const, byteLength: 67276, sha256: '8535ecbf0b333b1c9fa3008d052609be37cd9b92f911788613e42c489a1286ae' }),
  Object.freeze({ ...common, ...h80OpenDrawer, lod: 'mid' as const, byteLength: 36740, sha256: '7728b1c86c68c3044ed01c4ab5f05d164e12ee044d3eab57fd6c7171af341fa9' }),
  Object.freeze({ ...common, ...h80OpenDrawer, lod: 'far' as const, byteLength: 24344, sha256: 'fddb277631b952bc90b7a71db3cac0d893b79a71776c963fb30c6a4cedbac672' }),
  Object.freeze({ ...common, ...rts90, lod: 'near' as const, byteLength: 108428, sha256: 'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb' }),
  Object.freeze({ ...common, ...rts90, lod: 'mid' as const, byteLength: 69284, sha256: '094a55a309c98edfe786d0cf01c7c6b8b308718fd1b6fff808488516be00dc5b' }),
  Object.freeze({ ...common, ...rts90, lod: 'far' as const, byteLength: 35196, sha256: '8d554e3f260f863faf0816d8067e0d94ec83ae4d6616c187981466cef805c8bf' }),
  Object.freeze({ ...common, ...hrf120, lod: 'near' as const, byteLength: 119968, sha256: 'eb7cb2f93b3378700347b9f0ed2eb4cc2008f400c1039caaa2a175e432f03e89' }),
  Object.freeze({ ...common, ...hrf120, lod: 'mid' as const, byteLength: 47244, sha256: '9f64fae614ba2c96d39760bed5b61ed8abe81fc0fa5243acb7840d2c6caf52d8' }),
  Object.freeze({ ...common, ...hrf120, lod: 'far' as const, byteLength: 27124, sha256: '2ab6f82c0bce9b2354040422ab5f9f7444fd0b34b759739d0de7d54b4d425604' }),
  Object.freeze({ ...common, ...ft90Closed, lod: 'near' as const, byteLength: 51120, sha256: '107821b886109f496619fd40720851f5d4dec44b72da9f0c525abe0bebd314ff' }),
  Object.freeze({ ...common, ...ft90Closed, lod: 'mid' as const, byteLength: 38036, sha256: '30c93b4233e3cd734cc5ea6503bab77b3c8a0dcf573d5e1c77c5231178e126be' }),
  Object.freeze({ ...common, ...ft90Closed, lod: 'far' as const, byteLength: 30328, sha256: '5e4b0ca6c1753516dddc5de564137e2ab98fd1aa5ff3e5e5455cb049fdef4fd3' }),
  Object.freeze({ ...common, ...bw096, lod: 'near' as const, byteLength: 48208, sha256: '67bef48c8036bb421bc093b7f245e8417640bc51554dca88f826afe958cd568d' }),
  Object.freeze({ ...common, ...bw096, lod: 'mid' as const, byteLength: 28904, sha256: '8f765b5b4e0ef3144d87268539d3f1a9955be0d975e23f146e2e1748caef4ae0' }),
  Object.freeze({ ...common, ...bw096, lod: 'far' as const, byteLength: 11760, sha256: 'a481fa739d930a4e8ef654c7112b34ca2df777de105bea9b778647388a334bc3' }),
  Object.freeze({ ...common, ...bw156, lod: 'near' as const, byteLength: 48176, sha256: 'e23f6a82caf4c6be57964f58cdf9ed22933fda055dfc450a7f6fe18cd44cf418' }),
  Object.freeze({ ...common, ...bw156, lod: 'mid' as const, byteLength: 28876, sha256: '509ac67e82d1385a03efe89a37aaeb461ea50663e037ad3a837aa8d370a40adc' }),
  Object.freeze({ ...common, ...bw156, lod: 'far' as const, byteLength: 11728, sha256: 'ad2c56cf9a9f4af78be97f3eeb7b75d8830e59970249e5a40b398e52c24e1bff' }),
  Object.freeze({ ...common, ...rt150, lod: 'near' as const, byteLength: 88040, sha256: 'a657ed7806b8de809f74443f56837dec173e33dc0af7ade5701e2bc41c898cd4' }),
  Object.freeze({ ...common, ...rt150, lod: 'mid' as const, byteLength: 52728, sha256: '98ea9aeaee3796b605ec9953b07a0523526eda87267835cd5354de8df2190b42' }),
  Object.freeze({ ...common, ...rt150, lod: 'far' as const, byteLength: 31696, sha256: 'a34ea2475b231ce8cd5188a71f32f81c2f5e64bc695576f5077f19c4254bcb0a' }),
  Object.freeze({ ...common, ...checkoutFlat, lod: 'near' as const, byteLength: 43716, sha256: 'dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6' }),
  Object.freeze({ ...common, ...checkoutFlat, lod: 'mid' as const, byteLength: 28184, sha256: '0a2f91b7e5593f44e2a2d26d2f526dd064b0efa671f6bd921ff60d5b0d8f1f2e' }),
  Object.freeze({ ...common, ...checkoutFlat, lod: 'far' as const, byteLength: 22996, sha256: 'ff79930a0c46d35468d6bed234eb0cedb035a50eef6b1d022d98b4daceba7c02' }),
  Object.freeze({ ...common, ...bs1096, lod: 'near' as const, byteLength: 55072, sha256: '2f08ae2f5835c4c207cf57327473736c274afc35c5966a76b5f155f28923402f' }),
  Object.freeze({ ...common, ...bs1096, lod: 'mid' as const, byteLength: 37044, sha256: 'ff22f7851b5539ff697d917a34c22e576b977a9a33a64b684717effd1be1295b' }),
  Object.freeze({ ...common, ...bs1096, lod: 'far' as const, byteLength: 20488, sha256: 'a8a0fb5710828e78bc5c583304ee4daa66d681aaa68e50af6ddd578315b14602' }),
  Object.freeze({ ...common, ...bs2096, lod: 'near' as const, byteLength: 75932, sha256: '680cacf5dc6c35f8fe7f26aeaf3ee3903b8e865b27455d5e3d72c8fd90cea8b2' }),
  Object.freeze({ ...common, ...bs2096, lod: 'mid' as const, byteLength: 47800, sha256: '177e554e668db72b0953947d9ceea447cf0a515dd1b68d1c67bd600aa759483f' }),
  Object.freeze({ ...common, ...bs2096, lod: 'far' as const, byteLength: 26888, sha256: 'b8a061b22692f487c9f0d21028ecd05fea0c6fe7f77def8d55b02b0fea3a1c37' }),
  Object.freeze({ ...common, ...sar350tvc, lod: 'near' as const, byteLength: 66852, sha256: '69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f' }),
  Object.freeze({ ...common, ...sar350tvc, lod: 'mid' as const, byteLength: 50984, sha256: '24b784788470c4a5c226bcaab391d379f6b1fefc38c58efbfafb0b25b57b144b' }),
  Object.freeze({ ...common, ...sar350tvc, lod: 'far' as const, byteLength: 31132, sha256: '07f7ffa89cecd5cca0cac37cf83a75b8a52585b3ef79fe452722c54d5ecf3eca' }),
  Object.freeze({ ...common, ...kzBoardDouble, lod: 'near' as const, byteLength: 61876, sha256: 'e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf' }),
  Object.freeze({ ...common, ...kzBoardDouble, lod: 'mid' as const, byteLength: 56496, sha256: '69e788372ceb056d9e302a17749b3ac9641a996944d7fd9946347cca47dc91cf' }),
  Object.freeze({ ...common, ...kzBoardDouble, lod: 'far' as const, byteLength: 28364, sha256: '7aee6d2aa37ec901c83eb487cd5f9100f740ca761fcd5e75a51104bd3bf17e6a' }),
  Object.freeze({ ...common, ...kzBoardSingle, lod: 'near' as const, byteLength: 42424, sha256: '02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b' }),
  Object.freeze({ ...common, ...kzBoardSingle, lod: 'mid' as const, byteLength: 37044, sha256: '5a2f5df650ec4b56625ebb3808a00f86ab09a8c7ecc718e149754dd687f14cc7' }),
  Object.freeze({ ...common, ...kzBoardSingle, lod: 'far' as const, byteLength: 22296, sha256: 'f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba' }),
  Object.freeze({ ...common, ...treWtNbWide, lod: 'near' as const, byteLength: 70140, sha256: '3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd' }),
  Object.freeze({ ...common, ...treWtNbWide, lod: 'mid' as const, byteLength: 45940, sha256: 'd4724089be40a38121cc66777682d66debe48bcba7b1e6878bfe113b19bcd244' }),
  Object.freeze({ ...common, ...treWtNbWide, lod: 'far' as const, byteLength: 24720, sha256: '02ff33d56489c28d9b6b3dae6bac6fc8e1a75d0ded76925273cce58364be8ab1' }),
  Object.freeze({ ...common, ...treWtNbNarrow, lod: 'near' as const, byteLength: 63680, sha256: '0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f' }),
  Object.freeze({ ...common, ...treWtNbNarrow, lod: 'mid' as const, byteLength: 39480, sha256: '963181f426a1b674f221518545aa0bcecfc62b308c980d51560d8c4f065672fa' }),
  Object.freeze({ ...common, ...treWtNbNarrow, lod: 'far' as const, byteLength: 20852, sha256: 'c4e4b7fd2b1309b94892d9aad59f74d39bace16f2c4f3d9fa52648e496d5ad97' }),
  Object.freeze({ ...common, ...hr120bt, lod: 'near' as const, byteLength: 118700, sha256: '53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64' }),
  Object.freeze({ ...common, ...hr120bt, lod: 'mid' as const, byteLength: 45368, sha256: '5dcadd4cb94805723b9682f705e399a0fa264134b93ade1776e7fe641a052a4f' }),
  Object.freeze({ ...common, ...hr120bt, lod: 'far' as const, byteLength: 25896, sha256: '656e249f06d179d6ce2141ea41dddfd99273631b6154b006a87307236b1a7bb3' }),
  Object.freeze({ ...common, ...mrycl06, lod: 'near' as const, byteLength: 171776, sha256: 'd42920180d00eede02e3d10d8a01b01576eeecf8b23bb65e68f9ecf588a6529d' }),
  Object.freeze({ ...common, ...mrycl06, lod: 'mid' as const, byteLength: 93108, sha256: 'cb92fecd086610c6a99d1202e7ccaf49f59acbb9c4ac549beb9f6a94aba43358' }),
  Object.freeze({ ...common, ...mrycl06, lod: 'far' as const, byteLength: 30524, sha256: '6f62e2bce365a394143571cda701d05bd31eade5a4dd3fa30441b4ebf9e90eb7' }),
  Object.freeze({ ...common, ...mbk4, lod: 'near' as const, byteLength: 59316, sha256: '6384ef3c6ae9731a8b2a95b457910b23f6056cc58b4fe3b417cdb98ac0d8a9b0' }),
  Object.freeze({ ...common, ...mbk4, lod: 'mid' as const, byteLength: 43568, sha256: '7f90fb998188c0406ac8017096dc0ed2000311e444599cd8566812046dd448dd' }),
  Object.freeze({ ...common, ...mbk4, lod: 'far' as const, byteLength: 29692, sha256: 'e5aee0e19fdae047921fd7ca4c7f592581553a8e6d726e3f6c1c1cd776defc4e' }),
  Object.freeze({ ...common, ...mihl10, lod: 'near' as const, byteLength: 62928, sha256: 'ea3ba41e4594519045024f9bc2562c12c850d6e283f0822f696a5c872c248247' }),
  Object.freeze({ ...common, ...mihl10, lod: 'mid' as const, byteLength: 40888, sha256: '66de2e5564e3dd7a3d604ead72423c295ad3c22d591b2be6146ebfd14e75a4a0' }),
  Object.freeze({ ...common, ...mihl10, lod: 'far' as const, byteLength: 24676, sha256: 'a207d9303d50942e2ba718a459831eda32de746fae92cff7b0cf9318e574349d' }),
  Object.freeze({ ...common, ...mrs060, lod: 'near' as const, byteLength: 41032, sha256: 'c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff' }),
  Object.freeze({ ...common, ...mrs060, lod: 'mid' as const, byteLength: 34792, sha256: '2f6547661786fdaf0e39a2f19100eaf54a8f78d9b8ae0304f7245dbc5d487cff' }),
  Object.freeze({ ...common, ...mrs060, lod: 'far' as const, byteLength: 25192, sha256: 'e4ca8ec2a9006fc8625aad0b9e3cfc9cab1f0554c76ffb1045f42b057083b49d' }),
  Object.freeze({ ...common, ...nkb120, revision: '0.1.1', lod: 'near' as const, byteLength: 63396, sha256: 'a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a' }),
  Object.freeze({ ...common, ...nkb120, revision: '0.1.1', lod: 'mid' as const, byteLength: 50460, sha256: 'b478a697971297e93ea00298f3ba18ba08cb1a8f26bb36405c1d18361d3eca20' }),
  Object.freeze({ ...common, ...nkb120, revision: '0.1.1', lod: 'far' as const, byteLength: 32452, sha256: 'b231a0ab9b07b414a3a443c0cf5d0ba1c91dbf8f18cc8de9cff8ee6003646895' }),
  Object.freeze({ ...common, ...vtb20, revision: '0.1.1', lod: 'near' as const, byteLength: 125424, sha256: '4dbde01c0181db628c0349b2f86a295453a8930ad3978704d00a36d66456548f' }),
  Object.freeze({ ...common, ...vtb20, revision: '0.1.1', lod: 'mid' as const, byteLength: 120204, sha256: 'e55af5927d095e80771de878a132987797266b91749eec6107d71b313c37a462' }),
  Object.freeze({ ...common, ...vtb20, revision: '0.1.1', lod: 'far' as const, byteLength: 28648, sha256: 'f33a655df6555dc21ed1f9c4747f98602fe8bc1f3ed2dec87302415e56b268bb' }),
  Object.freeze({ ...common, ...mpr3, revision: '0.1.1', lod: 'near' as const, byteLength: 216688, sha256: 'f58200791ab4174a932c29404dd34a29b8ba921c6df6b8c5bccf649d87c973bc' }),
  Object.freeze({ ...common, ...mpr3, revision: '0.1.1', lod: 'mid' as const, byteLength: 96352, sha256: '582488d8d0190dcbc7b8fff46ea023ba5e145d378b4737a53e9bb5a6a3c679f0' }),
  Object.freeze({ ...common, ...mpr3, revision: '0.1.0', lod: 'far' as const, byteLength: 31300, sha256: 'd12a36b395dc418b1b22bf6a35d9c2a78db3f6db9942fb0b611fd52e184d5885' }),
  Object.freeze({ ...common, ...checkoutCutaway, revision: '0.1.0', lod: 'near' as const, byteLength: 184804, sha256: '5b91d0c30f763b310abb7e4ac5f8f79f28bf9b40ee2dd98e62f7c26e2e6eb15a' }),
  Object.freeze({ ...common, ...checkoutCutaway, revision: '0.1.0', lod: 'mid' as const, byteLength: 74824, sha256: '8397e19abf2abe2ad7a2f2d5a0a88620dd65d23253885679f12feb7bae7c8679' }),
  Object.freeze({ ...common, ...checkoutCutaway, revision: '0.1.0', lod: 'far' as const, byteLength: 30564, sha256: '7c017e1125ccaf7f0e663d959675a641accf9cbfc354e3693bc18832323e83c1' }),
  Object.freeze({ ...common, ...checkoutSmalltop, lod: 'near' as const, byteLength: 85952, sha256: 'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2' }),
  Object.freeze({ ...common, ...checkoutSmalltop, lod: 'mid' as const, byteLength: 55372, sha256: '2020f9ccf944ff28d2f92765d637d41b725e2c37b6639ac918c1c99194ade122' }),
  Object.freeze({ ...common, ...checkoutSmalltop, lod: 'far' as const, byteLength: 24744, sha256: '0d85e0dea86b59bfcfd596928b7331b99d6ac20b9f6b44c5d2177d99f1f83b7a' }),
  Object.freeze({ ...common, ...mgf18k, lod: 'near' as const, byteLength: 45092, sha256: '74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28' }),
  Object.freeze({ ...common, ...mgf18k, lod: 'mid' as const, byteLength: 39316, sha256: '51e99c2d2b437da49e34cda2315a03a083dedc0c5f0f46e2f6d2c60691a9747f' }),
  Object.freeze({ ...common, ...mgf18k, lod: 'far' as const, byteLength: 25872, sha256: '5ef41cfaf4740e804dd71bc8b0c758a366c8f940275ba3f3ea3fedb48ee04193' }),
  Object.freeze({ ...common, ...as25c, lod: 'near' as const, byteLength: 110184, sha256: 'e14909a9c08715586521bb76abd0eee17965d25b31bebb8dfb293248f9a30b29' }),
  Object.freeze({ ...common, ...as25c, lod: 'mid' as const, byteLength: 68836, sha256: '44b088e69824e1945437c2199f36baf507f07459a82ea2a63e6e155c84ff6c92' }),
  Object.freeze({ ...common, ...as25c, lod: 'far' as const, byteLength: 26056, sha256: 'a61a5fb5b89148c184603f04bccfba9feec95efe93bd2bb2a87e82653cdfddb8' }),
  Object.freeze({ ...common, ...mbkh4e, lod: 'near' as const, byteLength: 84432, sha256: '887f7805105d3e8a70a784af1545a9404da938b2991d9e6e481c30b8ef0184a4' }),
  Object.freeze({ ...common, ...mbkh4e, lod: 'mid' as const, byteLength: 58168, sha256: '87868d9fe7d6b296929a3b1749e64e3d646b6a138e6a13075d07893973c933bb' }),
  Object.freeze({ ...common, ...mbkh4e, lod: 'far' as const, byteLength: 29788, sha256: 'ea9c79fb4ad5cc8548cfa696861373b6ad98d6b6a68f75b9a00075f9e7e00e1b' }),
  Object.freeze({ ...common, ...bw126Bg, lod: 'near' as const, byteLength: 48220, sha256: 'f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c' }),
  Object.freeze({ ...common, ...bw126Bg, lod: 'mid' as const, byteLength: 28920, sha256: '876834e34366ef6677a0a316764b411cdf251e32f9b386bdd587811226e57a42' }),
  Object.freeze({ ...common, ...bw126Bg, lod: 'far' as const, byteLength: 11772, sha256: '5051766832863d92379496353ffb26fd189ac3ca0cadd034f988d21a5ceba8b2' }),
  Object.freeze({ ...common, ...tre3s120Bg, lod: 'near' as const, byteLength: 70872, sha256: '993c71d8c6bed64ce7e8deffafdf09d7a09c505095d48e6716cc93177596c905' }),
  Object.freeze({ ...common, ...tre3s120Bg, lod: 'mid' as const, byteLength: 44752, sha256: '7fdc6a66bccf208adc8411d55c8fe5a84281b9820f3b723dc967233a29cef2af' }),
  Object.freeze({ ...common, ...tre3s120Bg, lod: 'far' as const, byteLength: 25836, sha256: '7aef1b06890cb0fbe86f5a06a8ee58fd9fdbda36bb4305ed6bba87239b78b8bb' }),
  Object.freeze({ ...common, ...vedbo, lod: 'near' as const, byteLength: 35304, sha256: '6b92a0dd95dab497c407939d0e8f1be61073c2ba028edf07f706c11f790f85c3' }),
  Object.freeze({ ...common, ...vedbo, lod: 'mid' as const, byteLength: 21668, sha256: 'a4780d4afb6879de648c70d6a37068adb50fa4b8bacea15d1c678b562671037e' }),
  Object.freeze({ ...common, ...vedbo, lod: 'far' as const, byteLength: 16100, sha256: 'f1f8c15dc8e049047420d0e6dc54dbaf397f324c8f86a16a01d3028b46357330' }),
  Object.freeze({ ...common, ...agvG390x, lod: 'near' as const, byteLength: 122228, sha256: '908dcfc0187ffbc695918d0c13ef68b3f09372751763903cc83d7e47c9e152f0' }),
  Object.freeze({ ...common, ...agvG390x, lod: 'mid' as const, byteLength: 95344, sha256: '125f85344984cd1866f08699804da8f5cf0a2f5838be5f37f895d352055562ae' }),
  Object.freeze({ ...common, ...agvG390x, lod: 'far' as const, byteLength: 32380, sha256: '2d1551d732a7d7f9745045d09bc2664dfa74e222727cb34b2834502aa9f0a5ba' }),
  Object.freeze({ ...common, ...kz1200, lod:'near' as const, byteLength:69560, sha256:'a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc' }),
  Object.freeze({ ...common, ...kz1200, lod:'mid' as const, byteLength:39360, sha256:'3454788aff4002f1f75606b552e74517e731636ab5ef865de9100009c801af84' }),
  Object.freeze({ ...common, ...kz1200, lod:'far' as const, byteLength:22076, sha256:'1be6c1381e76e40cc5a6d8fd0a0d8aa7ecccd7d0821ac71e8b685ff975e83542' }),
  Object.freeze({ ...common, ...kz1650, lod:'near' as const, byteLength:81440, sha256:'efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0' }),
  Object.freeze({ ...common, ...kz1650, lod:'mid' as const, byteLength:45196, sha256:'ad88fe267b6e31d391bafc7fa2eee1edcd82d1c452b0ae5dfe30914ea2db3d4b' }),
  Object.freeze({ ...common, ...kz1650, lod:'far' as const, byteLength:24020, sha256:'706b777825f0fa965554e448f8ad68ec2b7dd7e604c0ad165241d995abef5cba' }),
  Object.freeze({ ...common, ...zapA25706, lod: 'near' as const, byteLength: 100144, sha256: 'e23fa36f72e24900f01be4223f6b75a8216c646823bd915cdcb3d04e6ee6a5f5' }),
  Object.freeze({ ...common, ...zapA25706, lod: 'mid' as const, byteLength: 69272, sha256: '5d5babdbde5fee8dc7649a07e09ce5f7c6f7110b9653a31ebb644429bbea4cc0' }),
  Object.freeze({ ...common, ...zapA25706, lod: 'far' as const, byteLength: 24012, sha256: '764d7f40a07e8b63698279f9b0e1b71aa7573a8393ab6425051032443093d84d' }),
  Object.freeze({ ...common, ...fosSingle, lod: 'near' as const, byteLength: 35560, sha256: '4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb' }),
  Object.freeze({ ...common, ...fosSingle, lod: 'mid' as const, byteLength: 29508, sha256: '0ecfc6b028bc37fd0b4221efe765a70e6ccbfa44365f24273594f03d06b8d3d8' }),
  Object.freeze({ ...common, ...fosSingle, lod: 'far' as const, byteLength: 26480, sha256: '7b8ca487969944c97f24faa1b8cb98ec99e1d36e034cd7462b8b03611621cdb8' }),
  Object.freeze({ ...common, ...frbc121ebClosed, lod: 'near' as const, byteLength: 174120, sha256: 'b723530521a9b74f2c204b285855e0a9c88d17744d0bb0bc2249bddf8ccbf086' }),
  Object.freeze({ ...common, ...frbc121ebClosed, lod: 'mid' as const, byteLength: 88668, sha256: '86d6a36789c1df59b6d92e9307da6e7f58eccf5c47d9b4cd945ffa153618bfb9' }),
  Object.freeze({ ...common, ...frbc121ebClosed, lod: 'far' as const, byteLength: 30968, sha256: 'ddcb440e4e20144fa4bc32e9ebcbb6fab0dadf705cfdfb1a1b86947b9e340412' }),
  Object.freeze({ ...common, ...bsm126rBg, lod: 'near' as const, byteLength: 59032, sha256: '09dca71c091c269da3217d28fe14afa338110e7a462620805046aa90db3d41d8' }),
  Object.freeze({ ...common, ...bsm126rBg, lod: 'mid' as const, byteLength: 38600, sha256: 'ffe6f9b0bb565cf1f572cc57ec761e171ebd54526a25ccd7a3b164ea717ca5b0' }),
  Object.freeze({ ...common, ...bsm126rBg, lod: 'far' as const, byteLength: 27416, sha256: '2fff254aa6dd559b668692c856d1b8959c75fc9bd9cde4bfd32b9bc31a1e225e' }),
  Object.freeze({ ...common, ...mehx, lod: 'near' as const, byteLength: 307308, sha256: '643e79169062ec28d53c2a5ce1cf5a32a200b4e8ca148e8352edd88c6ca881fd' }),
  Object.freeze({ ...common, ...mehx, lod: 'mid' as const, byteLength: 122096, sha256: '3dce59c519d9c527e12f800117c3e397b37e308e3443ee29509e2b856dbbb9de' }),
  Object.freeze({ ...common, ...mehx, lod: 'far' as const, byteLength: 37884, sha256: '1ed40bb6a1a3f134a3cb1ce1d1c111c2ac0665b567bd3cfabc73346966a25da6' }),
  Object.freeze({ ...common, ...wireWagon, lod: 'near' as const, byteLength: 293820, sha256: '6423cdeac8f3e9f251833de62343d54bf95705a9e86577e94421b6fdc07634f6' }),
  Object.freeze({ ...common, ...wireWagon, lod: 'mid' as const, byteLength: 90976, sha256: '06e1d810228e2b450794119d6b1ab5b5b3e6415f844c1af0e80c54dc57a210ea' }),
  Object.freeze({ ...common, ...wireWagon, lod: 'far' as const, byteLength: 28472, sha256: '7e18ec0b720c70ccd72fba233f8726fa5d0a0ff1f380de4e880ebaea9f829abe' }),
  Object.freeze({ ...common, ...jcmc310, lod: 'near' as const, byteLength: 71868, sha256: '2cfcdfe81d7f8b571b326c638d2cc7a5905cb5f8b4fa4ce82b4b3e7a3f0def32' }),
  Object.freeze({ ...common, ...jcmc310, lod: 'mid' as const, byteLength: 39992, sha256: '3c3ab6fe853945e1637874dede190261d8176174547a4d8701fee2719d6ec067' }),
  Object.freeze({ ...common, ...jcmc310, lod: 'far' as const, byteLength: 25920, sha256: '5d1f31d7e94eb7b7b1ac13218eccba9f18c84c230e6e1163f6f37e2047d98dc8' }),
  Object.freeze({ ...common, ...cl513, lod: 'near' as const, byteLength: 48036, sha256: 'ae9f095ddcb5f370b7914b3286aa6a4af7e21f8d3ef969623e1246bc7c4fc42d' }),
  Object.freeze({ ...common, ...cl513, lod: 'mid' as const, byteLength: 32192, sha256: '0415edb07f3e322dd25a443a275adca30a0db29075d2b195585b805a3a2a78ee' }),
  Object.freeze({ ...common, ...cl513, lod: 'far' as const, byteLength: 23212, sha256: '9b864fdb74e23256c849fd096e253bbbeed1f5c601f0b557dd1bc1fb3c48adb0' }),
  Object.freeze({ ...common, ...basketStand, lod: 'near' as const, byteLength: 484000, sha256: 'a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96' }),
  Object.freeze({ ...common, ...basketStand, lod: 'mid' as const, byteLength: 162068, sha256: '9a92bd0b87ac63ddf4298cf03ba3cd4f442f8ac878bcb54cc8767210305ac3fa' }),
  Object.freeze({ ...common, ...basketStand, lod: 'far' as const, byteLength: 28876, sha256: '29d8bb834d1a9b36d9f784e50e4cc5ede88e3d3a836ae2afb51a981b2baf556c' }),
  Object.freeze({ ...common, ...kallaxUpright, lod: 'near' as const, byteLength: 76888, sha256: '60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b' }),
  Object.freeze({ ...common, ...kallaxUpright, lod: 'mid' as const, byteLength: 37284, sha256: '096391a2f021f4e9e72464a7de98f7052c1f2c359d73c6bcc0f9e4cf21b4bb6a' }),
  Object.freeze({ ...common, ...kallaxUpright, lod: 'far' as const, byteLength: 14428, sha256: 'e46774f1b5980f2b3fbfda1fcd7ec75b83496e9b7007bef445a8c848f33b5f4a' }),
  Object.freeze({ ...common, ...billy, lod: 'near' as const, byteLength: 99820, sha256: '67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0' }),
  Object.freeze({ ...common, ...billy, lod: 'mid' as const, byteLength: 46272, sha256: '9fc330790fb1ffc1e8485a2b87e53c5013b8a49fbd25d6729ba7d180044f91c1' }),
  Object.freeze({ ...common, ...billy, lod: 'far' as const, byteLength: 12088, sha256: '5fe2d149ce854fa0962494366b3725007ff5005a4e4f09e5a0e7fccf2e8ff1c1' }),
  Object.freeze({ ...common, ...mih02c, lod: 'near' as const, byteLength: 74836, sha256: '7166dbda083841a586909572f54d361f418956ec145a740994d6ed6845987de6' }),
  Object.freeze({ ...common, ...mih02c, lod: 'mid' as const, byteLength: 43940, sha256: '8d3e419069805d2b050a732f52c2268a1f09a906d55e6ec9aaf2c008ac9102ee' }),
  Object.freeze({ ...common, ...mih02c, lod: 'far' as const, byteLength: 32436, sha256: '35bbe938bf5645095a815573b9830960d5e394d5f21775b8c09165bcbe0ef321' }),
  Object.freeze({ ...common, ...mod2, lod: 'near' as const, byteLength: 42216, sha256: 'fbb424b1616f3791139e88cbf87082f62210ef5f714ee6fddfbed1ec746eea6c' }),
  Object.freeze({ ...common, ...mod2, lod: 'mid' as const, byteLength: 26080, sha256: '8e796932edee529d128d55f03f3c035729a4f504fb05a38afa91fd65f4a1485d' }),
  Object.freeze({ ...common, ...mod2, lod: 'far' as const, byteLength: 16704, sha256: '2210ea9154d60fd2095642086d00dcbecac200b7cdc21f926267cac82b5959c8' }),
  Object.freeze({ ...common, ...cimbaliM26, lod: 'near' as const, byteLength: 210868, sha256: 'e3951d04a35c65b464307e0a2420a4f4b40f4263fdd95371024453b9540152c1' }),
  Object.freeze({ ...common, ...cimbaliM26, lod: 'mid' as const, byteLength: 150144, sha256: '25d3221de7cfbdc856e71f2606b3fe64f90328a27bff390a4695b66e77534874' }),
  Object.freeze({ ...common, ...cimbaliM26, lod: 'far' as const, byteLength: 33532, sha256: '29fc70057ac2dd671ddd3274b055709894ab5f7e8ddcf7070e0ce9024e058cf2' }),
  Object.freeze({ ...common, ...ssc05msd, lod: 'near' as const, byteLength: 142768, sha256: '1b5316504349744ac011ae1166ae0f4bbfad5e471cfb02181106115fd7d2be3a' }),
  Object.freeze({ ...common, ...ssc05msd, lod: 'mid' as const, byteLength: 103976, sha256: '1beeb000580b609943ebc4c1367fa150fc3300c9b91612c22fa0d481cb4a8c44' }),
  Object.freeze({ ...common, ...ssc05msd, lod: 'far' as const, byteLength: 34564, sha256: 'e7bdf19ad0598fe3a5f8ae2f0716175dfbcc4e4a6eab2f55a1b54c46d4beab2d' }),
  Object.freeze({ ...common, ...ssu1, lod: 'near' as const, byteLength: 18060, sha256: '8e89993c07402757b6cea2ec8a94320f40fa9e1fda8964ab3e5e2962b4879f78' }),
  Object.freeze({ ...common, ...ssu1, lod: 'mid' as const, byteLength: 16760, sha256: '59e67a8c38f3c94764aae831be639447ec063d8989ee887f3872bd688306e85a' }),
  Object.freeze({ ...common, ...ssu1, lod: 'far' as const, byteLength: 16108, sha256: '1984a7c6783a159bcdeda17d89eb632aed49ce52c45a371ebee4a77f6c4abc15' }),
  Object.freeze({ ...common, ...qt30h, lod: 'near' as const, byteLength: 43524, sha256: '08d90b02fab010d5ee1cab172d36a8eee190ed9bdafdf61028101a5ff8805438' }),
  Object.freeze({ ...common, ...qt30h, lod: 'mid' as const, byteLength: 24076, sha256: '4dd0ad479cd471fc00758adcab0fe7ad2f027ad2ebeaf08ff28e9ddd27fb6170' }),
  Object.freeze({ ...common, ...qt30h, lod: 'far' as const, byteLength: 16428, sha256: '86ecf46558245b91dde41f3d4ed221a054a5431c27635dd46b4364a72dde7fe0' }),
  Object.freeze({ ...common, ...qt300, lod: 'near' as const, byteLength: 52540, sha256: 'd3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c' }),
  Object.freeze({ ...common, ...qt300, lod: 'mid' as const, byteLength: 34984, sha256: 'ea7f8aea1d4a28c9098bdd51c3cfc08f4b14588a6a2b82010bdff9aa518a0acb' }),
  Object.freeze({ ...common, ...qt300, lod: 'far' as const, byteLength: 25620, sha256: '8bdbf0857682fd38f38e18c7ad7011a3e42d12cf5d1c21ba2e27f72127fe584e' }),
  Object.freeze({ ...common, ...xfxLight, lod: 'near' as const, byteLength: 71212, sha256: '319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e' }),
  Object.freeze({ ...common, ...xfxLight, lod: 'mid' as const, byteLength: 45544, sha256: 'ff326fb09b56ba5b5cd04abbd0b39f5dce36b740f00f92381640877ce4e00f88' }),
  Object.freeze({ ...common, ...xfxLight, lod: 'far' as const, byteLength: 32280, sha256: '511f5db82dc68101dfbaa260c5af926756f63278817f0c997686ef683bdbe4c9' }),
  Object.freeze({ ...common, ...mshcRampReference, lod: 'near' as const, byteLength: 171272, sha256: '52bf4954b6e94289b2f4061c9781b0bf5c6761b3fdb5f115a6be55a03a30108e' }),
  Object.freeze({ ...common, ...mshcRampReference, lod: 'mid' as const, byteLength: 95028, sha256: '675d7c7169a51c9dc70284dfb76a663f7880ade694d57a8f2d84ee9401b9131f' }),
  Object.freeze({ ...common, ...mshcRampReference, lod: 'far' as const, byteLength: 34992, sha256: '5ca7e582a10c8381dcfee76ebea960cd3ce3b2ea6c5656cbdf69aaa42f1c08c3' }),
  // Exact S single-operator stand, excluding extension/adjacent cashier station. Old ambiguous S/W is not authenticated.
  Object.freeze({ ...common, ...webSpeezaS, lod: 'near' as const, byteLength: 218204, sha256: '67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77' }),
  Object.freeze({ ...common, ...webSpeezaS, lod: 'mid' as const, byteLength: 94420, sha256: 'a135730d18721ebb2378ae4ef70586874012247fe8e1a048643ad61a0dc98f87' }),
  Object.freeze({ ...common, ...webSpeezaS, lod: 'far' as const, byteLength: 32116, sha256: '17442c57de4f0b778f32e76d624f5626384803b06eb433a8e8ea14601ec17b9e' }),
  // AS-X404R2W closed body only; manufacturer D401 installed and D550 maximum opening are separate conditions, not modeled body depth.
  Object.freeze({ ...common, ...nocriaX, lod: 'near' as const, byteLength: 100200, sha256: '95d205080952266cd5aad273ad3782d885832f0160400012aea67fed0e5f3a93' }),
  Object.freeze({ ...common, ...nocriaX, lod: 'mid' as const, byteLength: 69196, sha256: 'a87ed28040c428a9a27edf3fe723045e8580e593cb6a8755e5082ff201259aff' }),
  Object.freeze({ ...common, ...nocriaX, lod: 'far' as const, byteLength: 24336, sha256: '646de38ea3e5d62a7d05b66cd817256342b54194f4b2db47e9dfc30a4cdd0122' }),
  // Existing lateral generic listing identified with official order number 61-830-39-2, exact unchanged nominal envelope. Original closed empty display, not optics/load/security verification.
  Object.freeze({ ...common, ...lateralShowcase, lod: 'near' as const, byteLength: 299048, sha256: '4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2' }),
  Object.freeze({ ...common, ...lateralShowcase, lod: 'mid' as const, byteLength: 152396, sha256: '8062290c68a985db8a6f281f1bf184853ca592f5c9eac643546edf434e8478c0' }),
  Object.freeze({ ...common, ...lateralShowcase, lod: 'far' as const, byteLength: 47672, sha256: 'fd29178ca5d6b6cbb49d4363375e89c862f873f4c17e0d0e56bb27d8ae7aaf89' }),
  // MEG-066 drawing 03237: W600 body D600 H300; fixed envelope includes forward 30mm guard and rear 100mm height. Cord excluded.
  Object.freeze({ ...common, ...griddle, lod: 'near' as const, byteLength: 166876, sha256: 'a1a250981dd59090ececa89ea2aa987f872137fcd63764adb894ff3eacb42043' }),
  Object.freeze({ ...common, ...griddle, lod: 'mid' as const, byteLength: 116216, sha256: 'f1775d104a5a1ca67420d2f38801a37aeb634fbf80099e9522654fd25995721f' }),
  Object.freeze({ ...common, ...griddle, lod: 'far' as const, byteLength: 33168, sha256: '837070e2b756eb5f100b6cb0180772341f2310727900cce84eb598f29065dcce' }),
  // Independent three-seat bench original procedural wood texture; no load/capacity certification.
  // Authored v0.1.1 untextured far has identical geometric triangle positions; safe fast-view fallback only.
  Object.freeze({ ...common, ...twinSink, lod: 'near' as const, byteLength: 173480, sha256: '53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a' }),
  Object.freeze({ ...common, ...twinSink, lod: 'mid' as const, byteLength: 102444, sha256: 'fa883fd4b5de4e58b8a09ad01d617167d7015fd71cfaa750510e676f492b5504' }),
  Object.freeze({ ...common, ...twinSink, lod: 'far' as const, byteLength: 28912, sha256: '8d417d22f12210b00eff5849e624067d7cd4b2086eb53f04c0799d62398c8f93' }),
  Object.freeze({ ...common, ...digitalSignage, lod: 'near' as const, byteLength: 104400, sha256: '0ad68a4830ea162c106ef2cf6d74766cc9fabb1ed81d06911146b69b63ca2524' }),
  Object.freeze({ ...common, ...digitalSignage, lod: 'mid' as const, byteLength: 67720, sha256: '3a3bda0ce7153d46d7a0d800835db03fff43c9286ebed7cc626b1ac371883be5' }),
  Object.freeze({ ...common, ...digitalSignage, lod: 'far' as const, byteLength: 30688, sha256: 'f7a9f5f7d7fd1b1464d511c09e5d4556e67eb20b3b62131df3273c8d6459a7b4' }),
  Object.freeze({ ...common, ...shoeMirrorStool, lod: 'near' as const, byteLength: 121396, sha256: '5d3cf7f97c4fee707f6db2981ba562b7fccc98f7b8dd74319b5fdf6e843b90f3' }),
  Object.freeze({ ...common, ...shoeMirrorStool, lod: 'mid' as const, byteLength: 69708, sha256: '4850af14c8838ce04a91017133a9d01e1f11474cac6c029bdc2e339870af43c4' }),
  Object.freeze({ ...common, ...shoeMirrorStool, lod: 'far' as const, byteLength: 28216, sha256: '925b0fddaf20cbac93460d4ce31635085e5fc98a52215ece55806171a9e4ec7d' }),
  Object.freeze({ ...common, ...fittingRoom, lod: 'near' as const, byteLength: 245208, sha256: '4febfd48ddf8061d74c3b5ec81b152dfcdee1185ed086b3efb4dcae2387d1b04' }),
  Object.freeze({ ...common, ...fittingRoom, lod: 'mid' as const, byteLength: 173264, sha256: 'b0b0631c8118de1902759b17edafe9da4756d77d03d89b11a08544b00b745693' }),
  Object.freeze({ ...common, ...fittingRoom, lod: 'far' as const, byteLength: 29260, sha256: '2e5bcb3f5975a2b406ee564a37594d3acbee83304ce3f9916d80a6c364b311dd' }),
  Object.freeze({ ...common, ...garmentRack, lod: 'near' as const, byteLength: 138252, sha256: '848a3eb24633b44eed3e432ae0b89621d77e141fb57de3e04c6b7d1fcd42fde6' }),
  Object.freeze({ ...common, ...garmentRack, lod: 'mid' as const, byteLength: 63188, sha256: 'cfc0fa232614aeb5d6fce335f633095d7844f46205a180cf862414c7099252d6' }),
  Object.freeze({ ...common, ...garmentRack, lod: 'far' as const, byteLength: 18656, sha256: '9a5c956e5533781944755e02d91ed3d8c3f93c7163f3d6760bef2b048cf35643' }),
  Object.freeze({ ...common, ...shoppingBasket, lod: 'near' as const, byteLength: 420472, sha256: '69d3dd38cb40293e44333840386c8137672213f84bc4f802b020a8a5638d8a51' }),
  Object.freeze({ ...common, ...shoppingBasket, lod: 'mid' as const, byteLength: 150516, sha256: '993a7780bd1c9a3a76b3edcf6b8d09ecb63c1ff9701beb9461c92983af329779' }),
  Object.freeze({ ...common, ...shoppingBasket, lod: 'far' as const, byteLength: 31308, sha256: 'b690e866e0b6f4a168d82ac888806381b8e2ed2cfdeabc0a7f6c05dbade11dc2' }),
  Object.freeze({ ...common, ...shoppingCart, lod: 'near' as const, byteLength: 115448, sha256: '38cbd1f19218ce412274eb245c7e993ed629ca6a42bcec6b081e87e143178ebe' }),
  Object.freeze({ ...common, ...shoppingCart, lod: 'mid' as const, byteLength: 70824, sha256: 'a1925aa829c67bb5c6b4e031b5dbb9c0fa3e1d36ccdb0f39ac55a461529a5061' }),
  Object.freeze({ ...common, ...shoppingCart, lod: 'far' as const, byteLength: 20568, sha256: '0c204ded047ee3580e61c40e3050b83e1888ab148864ce38b65117c54b8fabd8' }),
  Object.freeze({ ...common, ...plywoodBench, revision: '0.1.1', lod: 'far' as const, byteLength: 23444, sha256: 'a4f315a26a178b69b2c3da1599ad681c9b772c065991ed6af68eb1e55e5fe87e' }),
  Object.freeze({ ...common, ...plywoodBench, lod: 'near' as const, byteLength: 162232, sha256: '2eafdc5f791ed71ac67e884b9954a4efa012caa645047cfe9ea2b44af509769b' }),
  Object.freeze({ ...common, ...plywoodBench, lod: 'mid' as const, byteLength: 102312, sha256: 'e23a463c15185ca565e3d493f87828da4f8fdf298acb063b99df59d44b22b1ee' }),
  Object.freeze({ ...common, ...plywoodBench, lod: 'far' as const, byteLength: 59256, sha256: '6115b1389ecb82c6f1f4f70f11b79f91c9eb3ae3122b38574bdc8d33d4ca0525' }),
  // YB minimum fixed standing support; no height adjustment/load/ergonomics claims.
  Object.freeze({ ...common, ...standSupportChair, lod: 'near' as const, byteLength: 120360, sha256: '95c226190f44fdcd5688bcd9c54895721e541ba502f48e7aeb8bcaef782f12ce' }),
  Object.freeze({ ...common, ...standSupportChair, lod: 'mid' as const, byteLength: 67960, sha256: 'fea07006e5d39b263fa7097263b9bfba064f5898f6525a5fdbddc7ec6f63eef5' }),
  Object.freeze({ ...common, ...standSupportChair, lod: 'far' as const, byteLength: 21220, sha256: 'add80735202f140325e41ebbeacb1de7afed47c505ccaacee09fbd39455faf04' }),
  // MBRC empty twenty-level cart; no actual tray fit or load/installation claims.
  Object.freeze({ ...common, ...bakeryRackCart, lod: 'near' as const, byteLength: 169060, sha256: '172f9c90985a7f1d0a47efb623d0924839c6d490b67a362187a65c7a3fb2210e' }),
  Object.freeze({ ...common, ...bakeryRackCart, lod: 'mid' as const, byteLength: 113972, sha256: 'ab33e4b53cabad1b5cbb93b5b3ab38e418bd40096b26f234378f6973b26df671' }),
  Object.freeze({ ...common, ...bakeryRackCart, lod: 'far' as const, byteLength: 33560, sha256: 'd3832207770bb0d313fbaee4be17d3dff28fa35ee27cb35f9e98a07be31cc710' }),
  // Sign C body only: optional printed panel absent, no wind/installation claim.
  Object.freeze({ ...common, ...brilliantSign, lod: 'near' as const, byteLength: 51832, sha256: 'b7a991afef01e7bcfe03785c17a97d10bc7865d2b43653465a6df7d4c92ab943' }),
  Object.freeze({ ...common, ...brilliantSign, lod: 'mid' as const, byteLength: 34228, sha256: '517302b40ded08533b4f9f4d21040019f05d312bd1616060efd51766b8928d32' }),
  Object.freeze({ ...common, ...brilliantSign, lod: 'far' as const, byteLength: 32400, sha256: '8abcd6ff2ec778a9fe4f7b676264c589064eebef6130766d2665dc860e471886' }),
  // Guide pole fixed stowed belt exterior; no crowd-control or installation claim.
  Object.freeze({ ...common, ...guidePole, lod: 'near' as const, byteLength: 99548, sha256: 'edccc222d1950119b744c0e75a240b1b8c94e3732c69290bbe259c82089d46a8' }),
  Object.freeze({ ...common, ...guidePole, lod: 'mid' as const, byteLength: 59152, sha256: '01e398e203b2c38b481a0740202b8facfdcd8aa114bc7b4f0851b28fbd588ae2' }),
  Object.freeze({ ...common, ...guidePole, lod: 'far' as const, byteLength: 25656, sha256: 'b060fa5ca674792ac52c7871cd64c422740a4f1cf3c962aa25c78279fa203f39' }),
  // P-24 fixed empty nominal 24 openings; no actual umbrella fit/stability claim.
  Object.freeze({ ...common, ...umbrellaStand, lod: 'near' as const, byteLength: 99528, sha256: '09cdcbba05b5eabc4fde3913f5a368819bb024364c7c9867ae13c3db00b4b94b' }),
  Object.freeze({ ...common, ...umbrellaStand, lod: 'mid' as const, byteLength: 72252, sha256: '5efeb9a83bd00ceb5c68297757c1eda3ab10ea12fb3c214e7560ced212d3a9f6' }),
  Object.freeze({ ...common, ...umbrellaStand, lod: 'far' as const, byteLength: 26368, sha256: '932618eb3c0d6f3add96bfaf0d3ba62a768577505181816d41bb2a869ca1d2e2' }),
  // X-J deployed empty bag exterior; no load, folding or installation claim.
  Object.freeze({ ...common, ...openDustCart, lod: 'near' as const, byteLength: 118988, sha256: 'df986343eb5855207322aa46c5010a4c17907fcea9f3a7109e45cc493b65684a' }),
  Object.freeze({ ...common, ...openDustCart, lod: 'mid' as const, byteLength: 64096, sha256: 'b98476b2db0d5b7cb6d2307d16301ada8e99c70571711724a6f7c39a859a8e31' }),
  Object.freeze({ ...common, ...openDustCart, lod: 'far' as const, byteLength: 35800, sha256: '63eb27c4dee152e1e5fa0e836259d36136c4739deacbb17862dc0721ce93f81c' }),
  // MSD fixed empty receiving exterior; no lift or installation claim.
  Object.freeze({ ...common, ...dishDispenser, lod: 'near' as const, byteLength: 103816, sha256: 'f4693ef2ffbb14d32b0933eabf9795ee8fcfe9295884a8ff0b38ddce02e43d1e' }),
  Object.freeze({ ...common, ...dishDispenser, lod: 'mid' as const, byteLength: 70140, sha256: '30ca437a277a7053e1e436080a96f88526d7c41543563444f50df5e485ecb9b7' }),
  Object.freeze({ ...common, ...dishDispenser, lod: 'far' as const, byteLength: 36976, sha256: '2a06623f5fba76a0e2d64c531577d57a664d1e7efce46e8bc090664a0b6b9c5f' }),
  // MCF fixed closed cabinet exterior; no sterilization or installation claim.
  Object.freeze({ ...common, ...knifeBoardCabinet, lod: 'near' as const, byteLength: 151736, sha256: '33f03465cef485c0a4210be378150dd6ded5018758273cbf64c98ac50681cb10' }),
  Object.freeze({ ...common, ...knifeBoardCabinet, lod: 'mid' as const, byteLength: 82152, sha256: '62549ec28a8eff5888956678b7d23bc7933f29dc5c54169bef83ef620ef9e22c' }),
  Object.freeze({ ...common, ...knifeBoardCabinet, lod: 'far' as const, byteLength: 37824, sha256: 'e58d97905f6dbddf7130b6109007be1f807e7cf74291d1d1042b5f7c3d3e69e5' }),
  // PTE white nominal minimum-height exterior; static three-nozzle appearance only.
  Object.freeze({ ...common, ...teaDispenser, lod: 'near' as const, byteLength: 81404, sha256: '694a5a57c83b35c53bff9d57eaf402bf6a88919b56b25c4b802a96af27c41698' }),
  Object.freeze({ ...common, ...teaDispenser, lod: 'mid' as const, byteLength: 54884, sha256: '9f48bebcc1bf4445d9d1c432f0dbea0e2d52238bbd59d1f71ee2a713701b797c' }),
  Object.freeze({ ...common, ...teaDispenser, lod: 'far' as const, byteLength: 38980, sha256: 'e73249405a8e6380fcc71d341314ab7d9b8eb837d3f530c56a0c5259da98760c' }),
  // YW-20L-ID nominal fixed two-face inlet exterior, no capacity or operation claim.
  Object.freeze({ ...common, ...dualWastebin, lod: 'near' as const, byteLength: 76092, sha256: 'da07462c8d4fda96650035fbbfb5ef79873e5593dc9175ad052534bf9697a4e3' }),
  Object.freeze({ ...common, ...dualWastebin, lod: 'mid' as const, byteLength: 47352, sha256: 'fe9e66c05e2b27af7554f34df5820ec3c957634100d4e0ba566013ec6e9ce7a0' }),
  Object.freeze({ ...common, ...dualWastebin, lod: 'far' as const, byteLength: 26536, sha256: '0d8e5862d597a489fa3d8540ce6d455d61b93e74e84b4615ae0b04252ac8435c' }),
  // Dry handwash/dispenser stand, nominal height including backsplash; not a support surface.
  Object.freeze({ ...common, ...handwashStand, lod: 'near' as const, byteLength: 69696, sha256: 'f597377f21384464bc717acb8b06ffa4144dc506487a451fd807534ac3983e06' }),
  Object.freeze({ ...common, ...handwashStand, lod: 'mid' as const, byteLength: 44760, sha256: '738725843e3c9380c608232c1adf421f14bb330d6ceb93d67b07b8e3838a2c2d' }),
  Object.freeze({ ...common, ...handwashStand, lod: 'far' as const, byteLength: 32608, sha256: 'b62dc2a4c36a45b0432631577230298b55f200bd89c7434b8750e8a99f9a3b52' }),
  // RT-120MNCG-ML nominal fixed stance and handle projection; no support/load claim from envelope.
  Object.freeze({ ...common, ...coldWorktable, lod: 'near' as const, byteLength: 104100, sha256: '807cd04e8f52a852620196042e3b391fbf087951faaf7ab3d270c92e98778921' }),
  Object.freeze({ ...common, ...coldWorktable, lod: 'mid' as const, byteLength: 64000, sha256: '3d23f18622e7009f72cec83a39e015c5f4453c9656f2980bb00c36d5cc9a15fd' }),
  Object.freeze({ ...common, ...coldWorktable, lod: 'far' as const, byteLength: 38708, sha256: '011467993bca09ae551cdb0c14effa5d92c2bbd959d96cb6aa3ee9ad371c1c4e' }),
  // MIC-3A minimum height, closed handle contributes 53mm beyond casing; no operation.
  Object.freeze({ ...common, ...combiOven, lod: 'near' as const, byteLength: 83320, sha256: 'ec07e787f28c4e7f9dd41050153b4842ba96b22aaaf09d62a70b2079fa8dd425' }),
  Object.freeze({ ...common, ...combiOven, lod: 'mid' as const, byteLength: 50708, sha256: '3884978b71df74ffe209c1a0e528831e90952345be18d622170c0e3c909d3ed2' }),
  Object.freeze({ ...common, ...combiOven, lod: 'far' as const, byteLength: 34604, sha256: 'ad349bf77d6d3a2628019e07c5d168eee691c8699eb0f00e96806a0037a31d3a' }),
  // BDS-156 fixed four closed doors and 150mm legs, no operation or support claim.
  Object.freeze({ ...common, ...dishCupboard, lod: 'near' as const, byteLength: 100076, sha256: '6df0d5fb3c4bc67a19019746ca6a9a693c32f61da558054fd4691fcd391fe908' }),
  Object.freeze({ ...common, ...dishCupboard, lod: 'mid' as const, byteLength: 69736, sha256: '4880d77971a3700b8d4e67136a3adb1c5e9d6d7af44724ffa49ffecf09edb2af' }),
  Object.freeze({ ...common, ...dishCupboard, lod: 'far' as const, byteLength: 37660, sha256: '93c4549c8ae6f258c84a95af4eb4b05225569b8af672b8d7894b819c7f9d5f91' }),
  // CR-44 nominal full envelope including handle; deck H100 is NOT an admitted support.
  Object.freeze({ ...common, ...riceCart, lod: 'near' as const, byteLength: 60076, sha256: '070f9e8d39db90f7e852889a9b55656f2b19a7f318d6e170bde2c4a6e2d73a25' }),
  Object.freeze({ ...common, ...riceCart, lod: 'mid' as const, byteLength: 46600, sha256: '2269b0870fba33d716d9f5616bbafa9042a745921899bd477e8dee6d690bb103' }),
  Object.freeze({ ...common, ...riceCart, lod: 'far' as const, byteLength: 35680, sha256: '44ea4f3637f9dfcb482ba0d1ad5171a7ccbfaa6991c685767d3c4877bcb27e76' }),
  // Static dry empty well; no operational or installation claim.
  Object.freeze({ ...common, ...fryer, lod: 'near' as const, byteLength: 98588, sha256: '063b01db317df9155f8f7d536d17ec3b2db833ec8734ca126841121670fe94e2' }),
  Object.freeze({ ...common, ...fryer, lod: 'mid' as const, byteLength: 60144, sha256: '8848c9d7ee9ad525d6dcf412ef251457c2908fa5ff1e03fcd3a4b89255689b76' }),
  Object.freeze({ ...common, ...fryer, lod: 'far' as const, byteLength: 35052, sha256: 'ecbc7905952bb58740b2fc7e893b88e36980f2fa44c9ab13dee11e4f70a50417' }),
  // Digital scale with blank display, fixed minimum-height stance; no measurement/inspection claim.
  Object.freeze({ ...common, ...digitalScale, lod: 'near' as const, byteLength: 64440, sha256: '7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924' }),
  Object.freeze({ ...common, ...digitalScale, lod: 'mid' as const, byteLength: 33668, sha256: 'fea505e6f2a2fa0448095306ef5cac596c2948bbda6f14bc2da59f403e9c91ba' }),
  Object.freeze({ ...common, ...digitalScale, lod: 'far' as const, byteLength: 23544, sha256: '1560ca87c6c7fa6a5ac7787b24330637c6f3452ac1e1ce22fa7e0383c5f163d2' }),
  // Countertop water dispenser exterior only, water/utility operation and installation unverified.
  Object.freeze({ ...common, ...waterDispenser, lod: 'near' as const, byteLength: 103808, sha256: '9fd9e5c311f38768a970e5696de872cb1aa07c303d5b7a01de091b4e93863cea' }),
  Object.freeze({ ...common, ...waterDispenser, lod: 'mid' as const, byteLength: 61500, sha256: '2f946886d7f60c3710539524e4fe298a991b007a470df70cb350131200a364db' }),
  Object.freeze({ ...common, ...waterDispenser, lod: 'far' as const, byteLength: 39020, sha256: 'cae0821714e062f86248d3c2fae386988eea2f65ad9b1e9898367ed4ae730727' }),
  // Model matches the manufacturer's approximate nominal envelope, not a measured product tolerance.
  Object.freeze({ ...common, ...riceCooker, lod: 'near' as const, byteLength: 134064, sha256: '2a0e193831c7c7df638847f1386983534b162c8127aa054777f30f107e9e1066' }),
  Object.freeze({ ...common, ...riceCooker, lod: 'mid' as const, byteLength: 74372, sha256: '0589450ab3bc6df987783cedcb4d6819f1a28435c6855a89d1b3f05b1ea8676b' }),
  Object.freeze({ ...common, ...riceCooker, lod: 'far' as const, byteLength: 26832, sha256: '797c63d57948352b08190f111583ab6a7e3e4f441d33d9db90ad133184bb5e40' }),
  // Closed-door dishwasher at minimum nominal foot setting; exterior only.
  Object.freeze({ ...common, ...dishwasher, lod: 'near' as const, byteLength: 106360, sha256: '0a858b39a2e29f69df2eb4868697a1fd8f1f13d2fd0075dcf180779221399cb6' }),
  Object.freeze({ ...common, ...dishwasher, lod: 'mid' as const, byteLength: 65024, sha256: 'eb619ed96bb24762d2c2ab09df50959680a9913eee6aacc6ace1814d9b4a925e' }),
  Object.freeze({ ...common, ...dishwasher, lod: 'far' as const, byteLength: 28088, sha256: '3232695e4e73d05e955e5802e88d73612b9329461af3d5971ca4bd961ffca48a' }),
  // Closed-door countertop microwave; exterior and nominal cavity only, no operation.
  Object.freeze({ ...common, ...microwave, lod: 'near' as const, byteLength: 146056, sha256: '1a33b90f901a44168655a44099bf201b8e25eeac06d0d477c1a5ac89dafaa49d' }),
  Object.freeze({ ...common, ...microwave, lod: 'mid' as const, byteLength: 66876, sha256: '76213a56aa0b8a8a571925fadd598817331d723d032674c096e8e0ec22a9f171' }),
  Object.freeze({ ...common, ...microwave, lod: 'far' as const, byteLength: 29308, sha256: 'd683e3af5623fa13cb1b480e58edec13b4a80fccecb59db03f4805ccaa09f1c0' }),
  // Legacy ice maker with fixed closed door and minimum-height feet; exterior only.
  Object.freeze({ ...common, ...iceMaker, lod: 'near' as const, byteLength: 166504, sha256: 'eadae06f5b3d6592b6e7d27d93c610e1f715d3e526c77c7cc95c0dcf206a6122' }),
  Object.freeze({ ...common, ...iceMaker, lod: 'mid' as const, byteLength: 99108, sha256: '9172eb519440afdb2da2d3776bbdb039accd22864d597e1bf1d93bcfe2824647' }),
  Object.freeze({ ...common, ...iceMaker, lod: 'far' as const, byteLength: 32932, sha256: '8938f08584079c776a2bb253d7a1910a6c864a5314155f2ae101d4acf26ab15e' }),
  // Only the visible panel; above-ceiling body is a separate archived original.
  Object.freeze({ ...common, ...cassettePanel, lod: 'near' as const, byteLength: 75128, sha256: 'ebffa855b6eccda54f92a8f49195aed5dc9c8135d518704da6c3937bcdf5f663' }),
  Object.freeze({ ...common, ...cassettePanel, lod: 'mid' as const, byteLength: 49064, sha256: '917f0cf1fd7cc88485d499bb904fce941ef4babd98e55dd9928fa367ab811895' }),
  Object.freeze({ ...common, ...cassettePanel, lod: 'far' as const, byteLength: 35524, sha256: '0df6020897b89ad84380e10987acf8a0428ec6ad78eee095882ee182c874babd' }),
  // Household counter chair; external geometry, not load or use certification.
  Object.freeze({ ...common, ...stig, lod: 'near' as const, byteLength: 71160, sha256: '851bf9cbb55fddce05c43d798f744b0d4d9a8f8730d6ea9799c0b778bc384c5c' }),
  Object.freeze({ ...common, ...stig, lod: 'mid' as const, byteLength: 41952, sha256: 'ec1198ecb28132a662481fceb6683b4b4c241e77a4359f10777732d70e4735e0' }),
  Object.freeze({ ...common, ...stig, lod: 'far' as const, byteLength: 15928, sha256: 'a37051aa74259002685b4ee7e2c34f0907256ebd9160f974403e90970a09ed8e' }),
  // Fixed closed-lid tankless exterior. No plumbing, operation or clearance certification.
  Object.freeze({ ...common, ...satisClosed, lod: 'near' as const, byteLength: 58576, sha256: 'a1f02d5aee77971a5946b86f71fc57985a7f671c19022636035783541df1f796' }),
  Object.freeze({ ...common, ...satisClosed, lod: 'mid' as const, byteLength: 24008, sha256: '08ff7c15c7a58df19bd4acad74f8e2b087b80794a294965e2b69027fd268c068' }),
  Object.freeze({ ...common, ...satisClosed, lod: 'far' as const, byteLength: 12480, sha256: 'b1a76c25b0f63965cf074395ae3ce6d21e10a8b700250ea886e8a60b394f360c' }),
  // Vessel-only surface model; no faucet, drain hardware or installation certification.
  Object.freeze({ ...common, ...totoVessel, lod: 'near' as const, byteLength: 52504, sha256: '38b4d1c08461d0a23db5ec37dfe092dcb780e61fbdb3f56529fbaa307295b5c2' }),
  Object.freeze({ ...common, ...totoVessel, lod: 'mid' as const, byteLength: 19736, sha256: 'a0daa9bf7352462f0557c4a1b2f4f97e1ee211d55b17ca12e4a8b7236f5b0ab7' }),
  Object.freeze({ ...common, ...totoVessel, lod: 'far' as const, byteLength: 8352, sha256: 'e1af37f490c8c02141a72c6730be77124c8197e646a46970fca28bc1603edd9f' }),
  // Retail counter with fixed caster contact plane; independent geometry, no load/mobility certification.
  Object.freeze({ ...common, ...mobileCounter, lod: 'near' as const, byteLength: 147636, sha256: '0ac46a5af954c0514caed114ce19b2eb97c172c440cce4e07a5cf5ca188d249e' }),
  Object.freeze({ ...common, ...mobileCounter, lod: 'mid' as const, byteLength: 81352, sha256: '32a553deead200a6b7ab2435fbc3f6c80b66f1028ff19e107f5b48830c828aef' }),
  Object.freeze({ ...common, ...mobileCounter, lod: 'far' as const, byteLength: 26924, sha256: 'a284a1c7aa6f357f0432caf12a2511cd9cce124a0d7110bdb05d7839fa339e76' }),
  // Fixed one-leaf deployed pose; no kinematic or load certification.
  Object.freeze({ ...common, ...nordenOneLeaf, lod: 'near' as const, byteLength: 154192, sha256: '79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52' }),
  Object.freeze({ ...common, ...nordenOneLeaf, lod: 'mid' as const, byteLength: 77384, sha256: '86a16c651b314a9679269869a095a6ba50860c7260f05c35884c813b4cf378d5' }),
  Object.freeze({ ...common, ...nordenOneLeaf, lod: 'far' as const, byteLength: 27904, sha256: '2fe0386abc7b28b687f7f9a6c62d80dadfaaf5a3a4a4a611bbddd92c238db616' }),
  // Current single-plate TIC-A2CPI differs from legacy TIC-2CPI; grounded support required.
  Object.freeze({ ...common, ...ticA2, lod: 'near' as const, byteLength: 66204, sha256: 'd8a3500f38694c2413e0135fec90a5f114af078545bf7577a45e406c77efecc8' }),
  Object.freeze({ ...common, ...ticA2, lod: 'mid' as const, byteLength: 38184, sha256: 'a0945199a82bf5354f76bbdeb37234e5be627f6ece844c4de77bcf0a663d6e7e' }),
  Object.freeze({ ...common, ...ticA2, lod: 'far' as const, byteLength: 13784, sha256: '3de7ee183288729034baffd047d44add15f7ca12c1694423da6589706d81e829' }),
  // Exact 63Y6AM ZA75 six-shelf model; independent bracket details are illustrative.
  Object.freeze({ ...common, ...okamura63, lod: 'near' as const, byteLength: 224940, sha256: '563d2489ec9e37d051de3ab65288babe6159f7a7eea083fe862d4a17b2ba35e8' }),
  Object.freeze({ ...common, ...okamura63, lod: 'mid' as const, byteLength: 129224, sha256: '732e651a4d74e699bc6a0068217f3781ab07a8af006dbb265a657aca544b49ab' }),
  Object.freeze({ ...common, ...okamura63, lod: 'far' as const, byteLength: 31904, sha256: '26fb2af9139b1eafede5a4993304ffb8050ad19454b398702d2ba8325d215da0' }),
  // Separate transparent front panes and exact physical envelope; far is the original compact revision.
  Object.freeze({ ...common, ...rts, lod: 'near' as const, byteLength: 349308, sha256: '3bd7ec16ccb22a82d1ad1f3895ce6d2933549f211ad61bd8daec112424c63e83' }),
  Object.freeze({ ...common, ...rts, lod: 'mid' as const, byteLength: 105240, sha256: 'f8604964522cd4fc7ec2dc3c51d7fff7d45e08c32f94a9adfbe8f54bbc631e28' }),
  Object.freeze({ ...common, ...rts, revision: '0.1.0', lod: 'far' as const, byteLength: 32512, sha256: '44f76c7be8ab1467996f5c30df256b99e52f686f48ab30d002cf29f8db9f7298' }),
  // Raw world positions/normals and materials batch-normalized; actual wall placement is separately validated.
  Object.freeze({ ...common, ...panasonicLX, lod: 'near' as const, byteLength: 23988, sha256: '2b1fc7470cb1eb5178d52398f1a095f295188d4ec99e3670db9c616ae4911a97' }),
  Object.freeze({ ...common, ...panasonicLX, lod: 'mid' as const, byteLength: 12956, sha256: 'e6eb3cff847bd57010ac19356a9acb43e14f5119f820f1bbae0a36e241bc743e' }),
  Object.freeze({ ...common, ...panasonicLX, lod: 'far' as const, byteLength: 6068, sha256: 'cfa7c2afda653ed903ec0c746fde5c78f8b90dfe926351aa19c212b057e6ac32' }),
  // Independent revised printer placement: same registered envelope; retain earlier candidate identity.
  Object.freeze({ ...common, ...teraoka104, revision: '0.1.1', lod: 'near' as const, byteLength: 79624, sha256: '0b71fab462760c3faebbb373432557f3b13aaff05d8527db50c98e62c89ae13e' }),
  Object.freeze({ ...common, ...teraoka104, revision: '0.1.1', lod: 'mid' as const, byteLength: 24444, sha256: 'ef048a465283e618dd74f7cad303469e387d67afa95466cda4bd5218e0bf6612' }),
  Object.freeze({ ...common, ...teraoka104, revision: '0.1.1', lod: 'far' as const, byteLength: 10748, sha256: '1935e24f20f4399c610928cd34ff5dd1413fa42cfc51399aeb71407854bd74a3' }),
  Object.freeze({ ...common, ...teraoka104, lod: 'near' as const, byteLength: 79316, sha256: '3e6808bee65edd118e57166edeaeef2df8e0da90311749598a4da1480a07353c' }),
  Object.freeze({ ...common, ...teraoka104, lod: 'mid' as const, byteLength: 24008, sha256: 'bdfdabe6a09a2528ddd6ebabb4a41d9b4ca0cc3a277edda9cdd54a42c30e7f32' }),
  Object.freeze({ ...common, ...teraoka104, lod: 'far' as const, byteLength: 10696, sha256: '19cd672c686f76798e3023a109cb1051f9cdb8ee281b757ff846e090977f35e2' }),
  // Independently improved shell shading and support silhouette, still exact manufacturer exterior.
  // Preferred near/mid differ in appearance; fast far remains the byte-identical v0.1.2.
  Object.freeze({ ...common, ...sandsbergChair, revision: '0.1.3', lod: 'near' as const, byteLength: 216456, sha256: '3be43f5334949b0d3ea749c12dcce26069e5b6b78aa356df6c0c749c6c406f27' }),
  Object.freeze({ ...common, ...sandsbergChair, revision: '0.1.3', lod: 'mid' as const, byteLength: 65284, sha256: '5d9d7d6ab5e12452d9c00c1ef50bac9a7e3d877dd24ba85cb03b3cd48a514742' }),
  // Transform-normalized variant retains original dimensions and world geometry; legacy bytes are separately identified.
  Object.freeze({ ...common, ...sandsbergChair, revision: '0.1.2', lod: 'near' as const, byteLength: 135432, sha256: '1a09785d1eaf8c6c1d1d38a53676b2009d735677b9b1922fb050bd288fe7b242', derivedFromNearSha256: 'f9c8f76d7a5fa2f428a572e2b0d3f607be81441ce35d5a6db41a66f6c38a30db' }),
  Object.freeze({ ...common, ...sandsbergChair, revision: '0.1.2', lod: 'mid' as const, byteLength: 48764, sha256: '3a91c309e515063e39767a0a050e7038e2326c8235523cf0082d8cb227cc38a1' }),
  Object.freeze({ ...common, ...sandsbergChair, revision: '0.1.2', lod: 'far' as const, byteLength: 26732, sha256: 'a311fbb5bc5435a23c3f3dc87e1a0842b1d302c61c1cf86f5625697d2e764665', derivedFromFarSha256: 'bf789ca7a83375441781f3625d96c74c2a62fdc06e19035e907d3ee9431f0dab' }),
  Object.freeze({ ...common, ...sandsbergChair, lod: 'near' as const, byteLength: 135500, sha256: 'f9c8f76d7a5fa2f428a572e2b0d3f607be81441ce35d5a6db41a66f6c38a30db' }),
  Object.freeze({ ...common, ...sandsbergChair, lod: 'mid' as const, byteLength: 48836, sha256: 'b5d022f5d418154b1ba0749044ec2214e2546ac34e1534bd4399511ea5b90726' }),
  Object.freeze({ ...common, ...sandsbergChair, lod: 'far' as const, byteLength: 26396, sha256: 'bf789ca7a83375441781f3625d96c74c2a62fdc06e19035e907d3ee9431f0dab' }),
  Object.freeze({ ...common, ...sandsberg, lod: 'near' as const, byteLength: 147788, sha256: '1cf0bf4f93e24a33be7ae2eb0ad6fb3a6b01020afe38c7373099c29613d60ea3' }),
  Object.freeze({ ...common, ...sandsberg, lod: 'mid' as const, byteLength: 36432, sha256: 'bde287b6429fac3330da7553fa26c9e88c9fd55b73dccfe58734b53467efa5ae' }),
  Object.freeze({ ...common, ...sandsberg, lod: 'far' as const, byteLength: 14848, sha256: '7cf72586468b62571d3728280c74cf556880704f42864ef2efcbb9daba71870c' }),
  Object.freeze({ ...common, ...refrigerator, lod: 'near' as const, byteLength: 268784, sha256: '705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff' }),
  Object.freeze({ ...common, ...refrigerator, revision: '0.1.1', lod: 'far' as const, byteLength: 25976, sha256: '2c5518f1fd7fdb579bd5c69c69df6852b41cfbc248d5706be8d8937146665f97', derivedFromNearSha256: '705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff' }),
  Object.freeze({ ...common, ...stove, lod: 'near' as const, byteLength: 247904, sha256: 'b20ac86e93711d9b4f05482e83f007770b82209912afe699adfd6037ad17579f' }),
  Object.freeze({ ...common, ...stove, lod: 'mid' as const, byteLength: 77916, sha256: 'ec4772544d0e603cde75489416f6b53a8a07e9f39f40a6e1faf6b19a80861be0' }),
  Object.freeze({ ...common, ...stove, lod: 'far' as const, byteLength: 27844, sha256: 'bf5fdf32b509a2b9a3b7c1325dceb8e8161ad9c052fc4f074a6a491e6473637d' }),
  Object.freeze({ ...common, ...showcase, lod: 'near' as const, byteLength: 293728, sha256: 'b037ca42022340a29cb941a582c0b482fdbf49d8fd679fed89d4f1214079fb9d' }),
  Object.freeze({ ...common, ...showcase, lod: 'mid' as const, byteLength: 84944, sha256: '3740fa8c8fca130fa365f963e8b43ce274836dd6e35dbad4b0c685dcd523d5e6' }),
  Object.freeze({ ...common, ...showcase, lod: 'far' as const, byteLength: 37968, sha256: '9b1dc4afd65f14c62e1b513325bc3f16dc8cb5a33bdcf6a69c610bd0158b07c4' }),
  Object.freeze({ ...common, ...rack, lod: 'near' as const, byteLength: 338364, sha256: 'cd173f5ecf9caad79791ed41acd4003247dc1605e4e1ae4f8fedc3b65194df35' }),
  Object.freeze({ ...common, ...rack, lod: 'mid' as const, byteLength: 120912, sha256: '5ee875ee71f931d16ed3be5027c1f87382cc2a968ec18a47acbe1c62669e92d1' }),
  Object.freeze({ ...common, ...rack, revision: '0.1.1', lod: 'far' as const, byteLength: 32888, sha256: '20e9106abd8c2c670362f46563b473375ce8c8aff1bb89d91cc4488edc921a50', derivedFromFarSha256: '5e0043acb196d7f4f962dafd7f250464fb9005350718947c97a1ebe45a249378' }),
  Object.freeze({ ...common, ...rack, lod: 'far' as const, byteLength: 57020, sha256: '5e0043acb196d7f4f962dafd7f250464fb9005350718947c97a1ebe45a249378' }),
  Object.freeze({ ...common, ...worktableNB, lod: 'near' as const, byteLength: 189684, sha256: '6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7' }),
  Object.freeze({ ...common, ...worktableNB, lod: 'mid' as const, byteLength: 68296, sha256: '3524601a2cef1359fac9497f1000f79cc9af391d7d025580b6b75af3fe4a9c6c' }),
  Object.freeze({ ...common, ...worktableNB, revision: '0.1.1', lod: 'far' as const, byteLength: 28080, sha256: '0c42153aaea2406ccbcc3144e6cde6d64d46462e8af94c386d74c8ba6265adbb', derivedFromFarSha256: 'cca9b6726e5d8eeffc66e6aa4bf0047a467a470b48f26cc03dd0ef9ac1ae630d' }),
  Object.freeze({ ...common, ...worktableNB, lod: 'far' as const, byteLength: 41912, sha256: 'cca9b6726e5d8eeffc66e6aa4bf0047a467a470b48f26cc03dd0ef9ac1ae630d' }),
  Object.freeze({ ...common, ...sinkRN, lod: 'near' as const, byteLength: 125044, sha256: '62f31a7ad8dd5f201adbb4635b3b754bfcc9904a629438454fc63947ceec4740' }),
  Object.freeze({ ...common, ...sinkRN, lod: 'mid' as const, byteLength: 64020, sha256: '4bedfec40ca0f601c005f3d0a4d2685822411ac3fa7d71c81545b25383ff6669' }),
  Object.freeze({ ...common, ...sinkRN, lod: 'far' as const, byteLength: 31884, sha256: 'a45e736d836cd10bf4c791255f7ba396c2573115b5ef59d8552ddbee91fea2b0' }),
]);
/** Only hash sizes that might be known. Until then arbitrary GLBs use legacy free-fit. */
export async function authenticateVerifiedNativeAsset(buffer: ArrayBuffer): Promise<VerifiedNativeAsset | null> {
  const candidates = VERIFIED_NATIVE_ASSETS.filter(asset => asset.byteLength === buffer.byteLength);
  if (!candidates.length) return null;
  if (!globalThis.crypto?.subtle) throw new Error('実寸GLB候補のSHA256照合に対応していない環境です');
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer));
  const sha256 = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  return candidates.find(asset => asset.sha256 === sha256) ?? null;
}

/** Avoid reading arbitrary large files twice in the authored import UI. Actual bytes are still verified. */
export function hasVerifiedNativeAssetByteLength(byteLength:number):boolean {
  return VERIFIED_NATIVE_ASSETS.some(asset=>asset.byteLength===byteLength);
}

/** Exact source registry metadata, not a credential for a supplied file. */
export function verifiedNativeManifestForPreset(presetId: string, lod: VerifiedNativeAsset['lod'] = 'near', revision?: string): VerifiedNativeAsset | null {
  // Preferred revision comes first; an exact historical revision remains addressable.
  return VERIFIED_NATIVE_ASSETS.find(asset=>asset.presetId===presetId&&asset.lod===lod&&(!revision||asset.revision===revision))??null;
}
