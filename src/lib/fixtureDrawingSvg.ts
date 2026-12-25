import {checkoutCutawayDrawingReference} from './checkoutCutawayDrawingReference';
import type { FloorplanDocument } from '../types';
import {as25cDrawingReference} from './as25cDrawingReference';
import {mgf18kDrawingReference} from './mgf18kDrawingReference';
import {checkoutSmalltopDrawingReference} from './checkoutSmalltopDrawingReference';
import {bs096DrawingReference,type Bs096Drawing} from './bs096DrawingReference';
import {sar350tvcDrawingReference} from './sar350tvcDrawingReference';
import {kzBoardDrawingReference,type KzBoardDrawing} from './kzBoardDrawingReference';
import {treWtNbDrawingReference,type TreWtNbDrawing} from './treWtNbDrawingReference';
import {nkb120DrawingReference} from './nkb120DrawingReference';
import {vtb20DrawingReference} from './vtb20DrawingReference';
import {mpr3DrawingReference} from './mpr3DrawingReference';
import {mrs060DrawingReference} from './mrs060DrawingReference';
import {mihl10DrawingReference} from './mihl10DrawingReference';
import {mbk4DrawingReference} from './mbk4DrawingReference';
import {mrycl06DrawingReference} from './mrycl06DrawingReference';
import {hr120btDrawingReference} from './hr120btDrawingReference';
import {checkoutProoferDrawingReference,type CheckoutProoferDrawing} from './checkoutProoferDrawingReference';
import {bwWidthDrawingReference,type BwWidthDrawing} from './bwWidthVariantDrawingReference';
import {strictRefrigerationDrawingReference,type StrictRefrigerationDrawing} from './strictRefrigerationDrawingReference';
import { qt300Nominal,rftColdFreezerNominal,sarOpenGlassNominal,mgtxNominal,isMgtxNominalReference,qt30hNominal,billyNominal,isBillyKnownFamily,mehxClosedNominal,daikinClosedNominal,ssu1Nominal,bsm126rBgNominal,frbc121ebClosedNominal,fosSingleNominal,vedboWhiteNominal,tre3s120BgNominal,bw126BgNominal,ft90ClosedNominal,h80OpenDrawerNominal,isH80OpenDrawerReference,okamura6hSingleNominal,epdClosedNominal,byfpVisibleNominal,zapA25706Nominal,isKzPresetId,kzDoubleNominal,KZ1200_PRESET_ID,agvG390xNominal,isSsc05msdReference,ssc05msdNominal,hasGroundedSsc05msdReference,isCimbaliM26Reference,cimbaliM26Nominal,hasGroundedCimbaliM26Reference,isKallaxUprightReference,kallaxUprightNominal,isWireWagonReference,wireWagonNominal,isJcmc310ClosedReference,jcmc310ClosedNominal,isBasketStandReference,basketStandNominal,isBkw62kOpenReference,isGk2509s3Reference,gk2509s3Nominal,isJtsb116lhReference,jtsb116lhNominal,isYh650Reference,yh650Nominal,isMih02cReference,mih02cNominal,bkw62kOpenNominal,isMod2Reference,mod2Nominal,hasGroundedMod2Reference,isCl513ClosedReference,cl513ClosedNominal } from './fixturePlacement';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';

/** A separate equipment-envelope concept drawing, not a fabrication drawing or
 * a JIS conformity claim. Nothing here changes placement, supports or GLB bytes. */
const PAPER_W=420,PAPER_H=297;
const DENOMINATORS=[1,2,5,10,20,50,100,200,500,1000,2000,5000] as const;
const PROFILE='a3-equipment-orthographic-preview';
const BS2_PRESET='maruzen-bs2-126n';
const BS2_REVISION='0.1.1';
const BS2_SHA='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a';
const BS2_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf';
const LATERAL_PRESET='storeexpress-lateral-showcase-90-180';
const LATERAL_REVISION='0.1.2';
const LATERAL_SHA='4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2';
const LATERAL_SOURCE='https://www.store-express.com/shop/g/g61-830-39-2/';
const MEG_PRESET='maruzen-meg066';
const MEG_REVISION='0.1.2';
const MEG_SHA='a1a250981dd59090ececa89ea2aa987f872137fcd63764adb894ff3eacb42043';
const MEG_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MEG-066.pdf';
const MIH02C_PRESET='maruzen-mih02c-raised135-static';
const MIH02C_REVISION='0.1.2';
const MIH02C_SHA='7166dbda083841a586909572f54d361f418956ec145a740994d6ed6845987de6';
const MIH02C_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MIH-02C.pdf';
const MIH02C_BODY=Object.freeze({width:300,depth:450,height:120});
const MIH02C_FACTS=Object.freeze({rearLipHeightMm:15,rearLipDepthMm:40,plateMm:[275,300],plateInsetSideMm:12.5,plateFrontOffsetMm:75,rearGapMm:35,bodyBottomFLMm:14,footPitchMm:[266,325],footSideOffsetMm:17,footFrontOffsetMm:60,footRearOffsetMm:65,cordModeled:false,operationVerified:false,topSupport:false});
const MIH02C_MODEL=Object.freeze({approximateRingRadiiMm:[75,97],opaqueBackedGrille:true,controlState:'off',staticKnobAlignedOverallFront:true});
const YH650_PRESET='toto-yh650-white-empty-wall';
const YH650_REVISION='0.1.1';
const YH650_SHA='60291bc8ced5099682df2c59d8643bce40eaa39ad936a1e71aa06756cd53a9af';
const YH650_SOURCE='https://search.toto.jp/tr/YP03244R_202011.pdf#page=2';
const YH650_BODY=Object.freeze({width:325,depth:110,height:97});
const YH650_FACTS=Object.freeze({shelfThicknessMm:15,shelfLocalBottomMm:82,shelfLocalTopMm:97,referenceMountShelfTopFLMm:700,referenceFixingPitchMm:200,referenceMountHeightNotApplied:true,actualFixingVerified:false,topSupport:false});
const YH650_MODEL=Object.freeze({approximateDualEmptyCovers:true,approximateShelfCornerRadiusMm:3,approximateTopBevelMm:1.2,paperModeled:false,mechanismModeled:false,operationModeled:false});
const JTSB116LH_PRESET='mitsubishi-jtsb116lh-wall-reference';
const JTSB116LH_REVISION='0.1.2';
const JTSB116LH_SHA='56b42093ba0d6b11e7034541ea5d844cc773ee3b6e1af76f70ec86bb34402d69';
const JTSB116LH_SOURCE='https://dl.mitsubishielectric.co.jp/dl/ldg/wink/ssl/wink_doc/m_contents/wink/FAN_SN/jt-sb116lh-w_0_sn.pdf';
const JTSB116LH_BODY=Object.freeze({width:300,depth:219,height:755});
const JTSB116LH_FACTS=Object.freeze({rearPlateProjectionMm:2,plateSourceMm:[230,63,1.2],frontLipSourceFLMm:722.5,rearPeakSourceFLMm:755,sourceThroatMmAtDatum:77,throatIsNotHandClearance:true,actualFixingVerified:false,airflowVerified:false,topSupport:false});
const JTSB116LH_MODEL=Object.freeze({approximateSideOpenU:true,approximateMaintenanceRimRadiusMm:111,opaqueStaticNozzleMarks:true,operationModeled:false});
const GK2509S3_PRESET='mitsubishi-gk2509s3-wall-reference';
const GK2509S3_REVISION='0.1.1';
const GK2509S3_SHA='b554d947d8082fc276db5f425e953e708de80c5ec8b9ad56cf27e11556de8e0c';
const GK2509S3_SOURCE='https://dl.mitsubishielectric.co.jp/dl/ldg/wink/ssl/wink_doc/m_contents/wink/FAN_SN/gk-2509s3_1_sn.pdf';
const GK2509S3_BODY=Object.freeze({width:900,depth:190,height:153});
const GK2509S3_FACTS=Object.freeze({rearPlateProjectionMm:25,plateHeightMm:105,plateTopOffsetMm:20,topIntakeSourceWidthMm:870,undersideSourceSpanMm:130,undersideCentralStripMm:80,actualFixingVerified:false,airflowVerified:false,topSupport:false});
const GK2509S3_MODEL=Object.freeze({approximateGrilleDepthMm:130,approximatePlateThicknessMm:3,staticGrilleStations:5,opaqueBackedSlots:true,fanModeled:false});
const CL513_PRESET='yamazaki-cl513000xmb-closed';
const CL513_REVISION='0.1.1';
const CL513_SHA='ae9f095ddcb5f370b7914b3286aa6a4af7e21f8d3ef969623e1246bc7c4fc42d';
const CL513_SOURCE='https://product.yamazaki-sangyo.co.jp/product/4903180604869';
const CL513_FACTS=Object.freeze({jan:'4903180604869',nominalMm:[455,400,1790],singleDoor:true,closedOnly:true,interiorModeled:false,openDoorModeled:false,ventilationVerified:false,actualFixingVerified:false,topSupport:false});
const CL513_MODEL=Object.freeze({approximateStaticHingeCueCount:3,approximateDecorativeLouverCueCount:12,approximatePullMm:[37,78],approximatePlinthFLMm:74,opaqueBackedLouvers:true,actualAirPassages:false});
const MOD2_PRESET='cimbali-mod2-empty-hopper';
const MOD2_REVISION='0.1.1';
const MOD2_SHA='fbb424b1616f3791139e88cbf87082f62210ef5f714ee6fddfbed1ec746eea6c';
const MOD2_SOURCE='https://www.fmi.co.jp/app/wp-content/uploads/2024/01/RRL-117E_MOD-2.pdf';
const MOD2_FACTS=Object.freeze({drawingNo:'RRL-117E',drawingDate:'2021-12-13',nominalMm:[215,405,625],bodyReferenceHeightMm:352,collarHeightMm:73,hopperHeightMm:200,hopperDiameterMm:190,hopperBaseFLMm:425,trayTopFLMm:50,trayWidthMm:160,trayForwardReferenceMm:180,receiverAboveTrayReferenceMm:[125,140],selectedReceiverAboveTrayMm:125,selectedReceiverFLMm:175,footDiameterMm:22,footReferencePitchMm:[140,195],topSupport:false});
const MOD2_MODEL=Object.freeze({emptyHopper:true,closedLid:true,hopperCenterYApproxMm:98.5,trayCenterYApproxMm:-117.5,approximateForkProngs:2,approximateHousingContours:true,controlState:'off',operationModeled:false});
const BKW62K_PRESET='combiwith-bkw62k-open-reference';
const BKW62K_REVISION='0.1.0';
const BKW62K_SHA='40c3da706114fe808dc5be3e11751c490633683aa835e29f258287713c681d47';
const BKW62K_SOURCE='https://www.combiwith.co.jp/biz/toilet/bk_w62k/';
const BKW62K_FACTS=Object.freeze({nominalOpenMm:[286,280,676],nominalClosedSourceMm:[286,98,676],sourceInstalledSeatFLMm:450,actualSeatFLVerified:false,closedPoseModeled:false,wallFixingRequired:true,reinforcementRequired:true,actualMountingVerified:false,topSupport:false,optionalCornerFittingModeled:false});
const BKW62K_MODEL=Object.freeze({approximateLocalSeatZMm:[144,171],approximateBackProjectionMm:[224,44],approximateSeatProjectionMm:[212,213],unsafeToInferInstalledSeatHeight:true,staticOpenUnoccupied:true});
const BASKET_STAND_PRESET='storeexpress-61-778-61-2-black-net-basket-three-tier';
const BASKET_STAND_REVISION='0.1.2';
const BASKET_STAND_SHA='a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96';
const BASKET_STAND_SOURCE='https://www.store-express.com/shop/g/g61-778-61-2/';
const BASKET_STAND_FACTS=Object.freeze({nominalMm:[320,345,900],basketNominalMm:[290,330,200],basketQuantity:3,rimWireDiameterMm:4,stationaryFeet:true,topSupport:false,assemblyVerified:false});
const BASKET_STAND_MODEL=Object.freeze({approximateBasketBottomFLMm:[90,350,610],approximateFrontRimTopFLMm:[178,438,698],approximateRearRimTopFLMm:[290,550,810],schematicWireDrawing:true,wirePitchVerified:false});
const JCMC310_PRESET='jcm-jcmc310-closed';
const JCMC310_REVISION='0.1.2';
const JCMC310_SHA='2cfcdfe81d7f8b571b326c638d2cc7a5905cb5f8b4fa4ce82b4b3e7a3f0def32';
const JCMC310_SOURCE='https://www.jcm3.co.jp/html/upload/save_pdf/jcmc-310_%E6%89%BF%E8%AA%8D%E5%9B%B3_20251021205715.pdf';
const JCMC310_BODY=Object.freeze({width:1100,depth:690,height:716});
const JCMC310_FACTS=Object.freeze({approvalDate:'2018/4',bodyBottomFLMm:75,bodyTopFLMm:791,rearHingeProjectionMm:40,derivedFrontEdgeAllowanceMm:13,internalSourceMm:[960,550,616],lidOpeningAngleSourceOnlyDeg:85,interiorModeled:false,openLidModeled:false,currentOccupiedExtentVerified:false,topSupport:false});
const JCMC310_MODEL=Object.freeze({approximateHingeWidthMm:68,approximateGripWidthMm:260,approximateCasterCentersMm:{x:[-490,490],y:[-280,280]},approximateCasterDiameterMm:50,controllerState:'off'});
const WIRE_WAGON_PRESET='storeexpress-61-753-26-4-black-wire-maxdepth';
const WIRE_WAGON_REVISION='0.1.2';
const WIRE_WAGON_SHA='6423cdeac8f3e9f251833de62343d54bf95705a9e86577e94421b6fdc07634f6';
const WIRE_WAGON_SOURCE='https://www.store-express.com/shop/g/g61-753-26-4/';
const WIRE_WAGON_FACTS=Object.freeze({nominalMm:[600,450,860],sourceBasketMaxDepthMm:710,sourceAdjustablePositions:5,wireDiameterMm:2.5,outerFrameDiameterMm:8,casterDiameterMm:50,sourceCasterCount:4,sourceCastersWithBrakes:2,sourceCastersWithoutBrakes:2,actualAdjustmentVerified:false,topSupport:false});
const WIRE_WAGON_MODEL=Object.freeze({approximateLowestShelfTopFLMm:150,illustrativeRailFLMm:[150,310,470,630,790],staticShelfCount:1,approximateCasterCentersMm:{x:[-273,273],y:[-215,215]},schematicWireDrawing:true,wirePitchVerified:false});
const KALLAX_PRESET='ikea-kallax-20351884-white-upright';
const KALLAX_REVISION='0.1.0';
const KALLAX_SHA='60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b';
const KALLAX_SOURCE='https://www.ikea.com/jp/ja/p/kallax-shelving-unit-white-20351884/';
const KALLAX_FACTS=Object.freeze({articleNumber:'203.518.84',nominalMm:[765,390,1465],wallAnchoringRequired:true,actualAnchoringStatus:'unverified',uprightOnly:true,optionalAccessoriesModeled:false,topSupport:false,assemblySourceUrl:'https://www.ikea.com/jp/ja/assembly_instructions/kallax-shelving-unit-white__AA-2703471-1-2.pdf'});
const KALLAX_MODEL=Object.freeze({approximateOpenBayCount:8,approximateOpenBayMm:[335,334.75],approximateOuterPanelMm:40,approximateDividerMm:15,approximateShelfTopFLMm:[41,390.75,740.5,1090.25],backPanel:false,wallFixingModeled:false});
const CIMBALI_M26_PRESET='cimbali-m26dt2cptts-handle600';
const CIMBALI_M26_REVISION='0.1.2';
const CIMBALI_M26_SHA='e3951d04a35c65b464307e0a2420a4f4b40f4263fdd95371024453b9540152c1';
const CIMBALI_M26_SOURCE='https://www.fmi.co.jp/app/wp-content/uploads/2025/12/RRL-161C_M26-DT_2CPT_TS.pdf';
const CIMBALI_M26_BODY=Object.freeze({width:604,depth:547,height:558});
const CIMBALI_M26_SCOPE='2025 distributor drawing static fixed portafilter reference; current installed occupied extent unverified';
const CIMBALI_M26_FACTS=Object.freeze({drawingNo:'RRL-161C',drawingDate:'2025-02-07',frontFixedProjectionMm:53,bodyTopFLMm:548,railTopFLMm:558,dripTrayFLMm:190,groupOutletFLMm:311,cupClearanceMm:121,feetPitchMm:[340,315],footDiameterMm:50,footReferenceHeightMm:65,upperCaseDepthMm:495,lowerBaseDepthMm:528,currentOccupiedExtentVerified:false,topSupport:false});
const CIMBALI_M26_MODEL=Object.freeze({staticGroups:2,approximateGroupCentersXmm:[-95,95],approximateHandleWidthMm:34,approximateCupTableMm:[512,318],controlState:'off'});
const SSC05MSD_PRESET='maruzen-ssc05msd-fixed740625715';
const SSC05MSD_REVISION='0.1.2';
const SSC05MSD_SHA='1b5316504349744ac011ae1166ae0f4bbfad5e471cfb02181106115fd7d2be3a';
const SSC05MSD_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/SSC-05MSD.pdf';
const SSC05MSD_BODY=Object.freeze({width:680,depth:560,height:685});
const SSC05MSD_SCOPE='2020.12 manufacturer drawing closed fixed-component reference; current installed occupied extent unverified';
const SSC05MSD_FACTS=Object.freeze({drawingNo:'09635',drawingDate:'2020.12',leftFixedProjectionMm:60,frontFixedProjectionMm:65,topFixedProjectionMm:30,interiorMm:[375,390,398],rackPositions:5,rackPitchMm:68,suppliedGrids:3,doorGlassLayers:2,feetPitchMm:[550,365],bodyBottomMm:90,maintenanceReferenceMm:{rear:300,left:500},maintenanceChecked:false,currentOccupiedExtentVerified:false,flexibleUtilitiesModeled:false,topSupport:false});
const SSC05MSD_MODEL=Object.freeze({approximateGlassWindowMm:[272.6,344.6],approximateWindowCornerRadiusMm:19.8,approximateHandleWidthMm:60,approximateGridTopFLMm:[235,371,507],approximateVisibleGridTopFLMm:[371,507],approximateCapDiametersMm:[38,16],approximateFootDiameterMm:50,controlState:'off'});

const AGV_PRESET='sdrs-agvg390x-handle4745';
const AGV_REVISION='0.1.2';
const AGV_SHA='908dcfc0187ffbc695918d0c13ef68b3f09372751763903cc83d7e47c9e152f0';
const AGV_SOURCE='https://www.sdrs.inc/product/showcase/sprati0000000al4-att/AGV-G390X.pdf';
const AGV_BODY=Object.freeze({width:423,depth:460,height:1378});
const AGV_FACTS=Object.freeze({drawingNo:'RQF-ED-0074-01',drawingDate:'2020-04-23',handleProjectionMm:14.5,closedDepthMm:474.5,interiorMm:[380,418.5,825],fourShelfEffectiveMm:[317,367],bottomEffectiveMm:[316,367],frontOpeningMm:[349,785],lowerUnitHeightMm:510,casterPitchMm:[350,342],doorOpenDepthReferenceMm:851.5,maximumOpeningAngleReferenceDeg:160,glassSides:3,opaqueRearMirrorSource:true,topSupport:false});
const AGV_MODEL=Object.freeze({approximateShelfTopFLMm:[680,840,1000,1160],approximateFrontGlassMm:[348.6,784.6],approximateSideGlassMm:[395.1,824.6],approximatePaneThicknessMm:8,approximateUpperTopCapFLMm:1346,approximateHandleMm:[16,160],approximateHandleCenterFromLeftMm:17.5,approximateStationaryCasterHeightMm:46,mirrorOpticalCertified:false,lightState:'off'});

const KZ1200_SHA='a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc', KZ1650_SHA='efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0';
const KZ_DOUBLE_FACTS=Object.freeze({standardStageDepthMm:400,stageCount:2,netSourcePitchMm:50,uprightSourceSectionMm:[26,80],innerSourceWidthMm:874,extraShelvesExcluded:true,linkingExcluded:true,topSupport:false});
const ZAP_A25706_PRESET='zap-a25706-single-mesh-925515';
const ZAP_A25706_REVISION='0.1.1';
const ZAP_A25706_SHA='e23fa36f72e24900f01be4223f6b75a8216c646823bd915cdcb3d04e6ee6a5f5';
const ZAP_A25706_SOURCE='https://zap-ss.com/uploads/Products/tenpoJuki/gondorajuki/steelGondoraJuki-oneMesh_price.pdf#page=1';
const ZAP_A25706_FACTS=Object.freeze({catalogueNominalWidthMm:900,catalogueNominalDepthMm:450,standaloneWidthMm:925,standaloneDepthMm:515,baseStageHeightMm:110,includedBaseOnly:true,upperShelvesExcluded:true,hooksExcluded:true,topSupport:false});
const ZAP_A25706_MODEL=Object.freeze({approximateStageMm:[875,450],approximatePriceRailMm:[900,20,25],approximatePostMm:[25,45],independentOpenMeshBayCount:[35,42],independentOpenMeshBayTotal:1470,schematicDrawingMeshCells:[7,7],approximateMeshProjectionMm:[874.4,1056.6]});

const BYFP_PRESET='daikin-byfp56d-visible8';
const BYFP_REVISION='0.1.2';
const BYFP_SHA='f49ff1566f864eea730b41c1ca46e6082ca05aec039b8b89e106b22f9721c309';
const BYFP_SOURCE='https://ec.daikinaircon.com/ecatalog/CP22187XXX/images/CP22187XXX036.pdf#page=1';
const BYFP_FACTS=Object.freeze({visibleLipMm:8,wholeAssemblyReferenceMm:46,concealedBodyReferenceMm:575,ceilingOpeningReferenceMm:[585,595],concealedAssemblyModeled:false,visibleOnly:true,source2020:'https://ec.daikinaircon.com/ecatalog/CP20015-2X/images/CP20015-2X038.pdf#page=1',topSupport:false});
const BYFP_MODEL=Object.freeze({approximateIntakeMm:[370,370],approximateOutletMm:[360,57],approximateVisibleGrilleVisualCells:[24,24],schematicGridLinesPerAxis:4,roomFacingUnderside:true});

const EPD_PRESET='chiyoda-epd0945c-m-closed';
const EPD_REVISION='0.1.3';
const EPD_SHA='509d1e182513c7f24b07123ff8f889b22a2404a9b4341431ed0a2b5dee135df3';
const EPD_SOURCE='https://showcase.distem.co.jp/product/CHIYODAORIGINAL/ESP-UP/EsplendorCT.html';
const EPD_FACTS=Object.freeze({displayInnerHeightMm:272,storageShelfCount:1,glassSlidingPushLock:true,castersSource:true,ledStandSource:true,laminateArticle:'AICA TJY2052K',feltArticle:'217 beige',topSupport:false});
const EPD_MODEL=Object.freeze({approximateDisplayPlatformFLMm:622,approximateRoofInnerFLMm:894,approximateWaistTopFLMm:616,approximatePaneThicknessMm:6,approximatePaneCount:6,approximateStageMm:[888,423.8],approximateLightBarLengthMm:846,approximateCasterCentersFromLeftMm:[64,836],approximateCasterCentersFromFrontMm:[60,390],lightState:'off'});

const OKAMURA6H_PRESET='okamura-6h75lg-za75-single1240';
const OKAMURA6H_REVISION='0.1.1';
const OKAMURA6H_SHA='83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f';
const OKAMURA6H_SOURCE='https://gmd.okamura.jp/iportal/CatalogPageGroupDetail.do?catalogID=27936770000&method=initial_screen&pageGroupID=348&volumeID=OKM05';
const OKAMURA6H_FACTS=Object.freeze({catalogueNominalWidthMm:1200,standaloneWidthMm:1240,linkedWidthMm:1200,linkedConfigurationExcluded:true,shelfLevels:5,postFamilyMm:40,usableInnerFamilyMm:[1160,370],pitchFamilyMm:25,manufacturerGradeReferenceKg:200,loadCertified:false,topSupport:false});
const OKAMURA6H_MODEL=Object.freeze({approximateShelfTopFLMm:[105,605,1105,1605,2074],approximateTopDeckMm:[1160,450],approximateShelfFasciaHeightMm:38,approximateShelfBoardThicknessMm:18,postCentersFromLeftMm:[20,1220],postCentersFromFrontMm:[20,430]});

const H80_PRESET='ikea-metod-h80-5-open-drawers';
const H80_REVISION='0.1.1';
const H80_SHA='8535ecbf0b333b1c9fa3008d052609be37cd9b92f911788613e42c489a1286ae';
const H80_SOURCE='https://www.ikea.com/jp/ja/rooms/kitchen/kitchen-storage-80-pub3515a770/';
const H80_ANCHOR_SOURCE='https://www.ikea.com/jp/ja/files/pdf/b2/f6/b2f63933/hfb07_metod_installation_guide_202601.pdf#page=3';
const H80_FACTS=Object.freeze({frameMm:{width:800,depth:405,height:2000,thickness:18},legHeightMm:80,legAdjustmentHeightMm:[80,90],railInclusiveDepthReferenceMm:415,railOmitted:true,wallAnchoringRequired:true,shelfFixedCount:1,shelfAdjustableCount:2,adjustableShelfMm:[763,390,18],drawerMediumCount:2,drawerHighCount:1,drawerMediumMm:[764,337,144],drawerHighMm:[764,337,212],mediumFrontMm:[755,14,140],highFrontMm:[755,14,214],footCount:4,topSupport:false});
const H80_MODEL=Object.freeze({approximateShelfTopFLMm:[1120,1465,1810],approximateDrawerBottomFLMm:[99,470,770],approximateBackPanelThicknessMm:3,approximateFeetCenterXFromLeftMm:[50,750],approximateFeetFromFrontMm:[46.5,358.5],approximateFeetDiameterMm:30});

const FT90_PRESET='hoshizaki-ft90snj-handle626';
const FT90_REVISION='0.1.4';
const FT90_SHA='107821b886109f496619fd40720851f5d4dec44b72da9f0c525abe0bebd314ff';
const FT90_SOURCE='https://www.hoshizaki.co.jp/p/f-refrigerator/table/ft-90sn/';
const FT90_BODY=Object.freeze({width:900,depth:600,height:800});
const FT90_FACTS=Object.freeze({drawingNo:'D38297',drawingDate:'2024-09-18',drawingMirror:'https://www.epoch88.com/wp-content/item_spec/FT-90SNJ.pdf',closedHandleExtensionMm:26,topThicknessMm:40,bodyWidthWithoutTopMm:898,footCount:5,closedDoorFaceMm:[570,623],heightAdjustmentMm:[790,830],openReferenceDepthMm:1143,standardLeftMachinery:true,topSupport:false});
const FT90_MODEL=Object.freeze({approximateMachineryWidthMm:295,approximateDoorFaceFromLeftMm:310,approximateHandleCenterFromLeftMm:745,approximateHandleWidthMm:186,approximateHandleHeightMm:26,approximateFootCentersFromLeftMm:[48,320,341,839],approximateFootCentersFromFrontMm:[142,407,565],staticFootHeightMm:100});

const BW126_PRESET='maruzen-bw126-bg950';
const BW126_REVISION='0.1.1';
const BW126_SHA='f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c';
const BW126_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-126.pdf';
const BW126_BODY=Object.freeze({width:1200,depth:600,height:800});
const BW126_FACTS=Object.freeze({standardWorktopHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,derivedStaticHeightMm:950,nominalDeckDepthMm:540,topFoldHeightMm:40,radiusMm:5,legDiameterMm:38,legPitchMm:[1134,495],lowerShelfHeightMm:200,topSupport:false});
const BW126_MODEL=Object.freeze({flatDeckMm:{width:1200,depth:530},flatDeckFromRearMm:65,approximateLowerShelfMm:{width:1172,depth:533,thickness:30},approximateLegAdjusterHeightMm:37});

const TRE3S_PRESET='tanico-tre3s120-bg1000';
const TRE3S_REVISION='0.1.2';
const TRE3S_SHA='993c71d8c6bed64ce7e8deffafdf09d7a09c505095d48e6716cc93177596c905';
const TRE3S_SOURCE='https://www.tanico.co.jp/catalog/PDF/sougou/91-92.pdf?20251001=#page=2';
const TRE3S_BODY=Object.freeze({width:1200,depth:600,height:850});
const TRE3S_FACTS=Object.freeze({standardWorktopHeightMm:850,backguardHeightMm:150,backguardDepthMm:60,derivedStaticHeightMm:1000,bowlCount:3,bowlDepthMm:280,lowerRemovableSlatCount:2,lowerRemovableSlatWidthMm:250,topSheetThicknessMm:[1,1.2],manufacturerPhotoOtherWidth:'TRE-3S-150',exactBowlPlanDimensionsUnverified:true,topSupport:false});
const TRE3S_MODEL=Object.freeze({approximateBowlOpeningMm:{width:346,depth:440},approximateBowlCentersFromLeftMm:[220,600,980],approximateBowlOpeningFromRearMm:110,approximateDrainCenterFromRearMm:285,bowlBottomMm:570,approximateFeetFromLeftMm:[37,1163],approximateFeetFromFrontMm:[34,566],approximateSlatTopMm:190,approximateSlatDepthMm:484});

const VEDBO_PRESET='ikea-vedbo-10417456-white';
const VEDBO_REVISION='0.1.1';
const VEDBO_SHA='6b92a0dd95dab497c407939d0e8f1be61073c2ba028edf07f706c11f790f85c3';
const VEDBO_SOURCE='https://www.ikea.com/cz/cs/files/pdf/14/a2/14a2b8af/dining_bg_23jul_cz_no-prices.pdf#page=47';
const VEDBO_FACTS=Object.freeze({article:'104.174.56',color:'white',tableOnly:true,explicitSeats:0,chairsIncluded:false,capacityCertified:false,topSupport:false});
const VEDBO_MODEL=Object.freeze({roundedTopProjectionRadiusApproxMm:117,topThicknessApproxMm:29,legBottomCentersFromCenterMm:[[690,371],[-690,371],[690,-371],[-690,-371]],legJointCentersFromCenterMm:[[645,323],[-645,323],[645,-323],[-645,-323]],legBottomMaxDiameterApproxMm:48,legJointDiameterApproxMm:58,componentDimensionsNotManufacturerCertified:true});

const FOS_PRESET='rakudana-fos-900-470-1500-single-2shelf';
const FOS_REVISION='0.1.2';
const FOS_SHA='4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb';
const FOS_SOURCE='https://rakudana.com/products/h1500-w900-d330mm';
const FOS_FACTS=Object.freeze({singleSided:true,upperShelfCount:2,baseStageMm:{width:880,depth:410},upperShelfMm:{width:875,depth:360},backPanelCount:5,backPanelPartsHeightsMm:[300,300,300,300,200],dimensionImageUrl:'https://shop.r10s.jp/eyelove/cabinet/zb/8181_lp_n02.jpg',shelfHeightsAdjustable:true,topSupport:false,structuralCapacityCertified:false});
const FOS_MODEL=Object.freeze({illustrativeStageTopMm:[100,650,1200],upperPlateThicknessApproxMm:18,basePlateThicknessApproxMm:28,postWidthApproxMm:25,postDepthApproxMm:60.4,backSeamFromBaseMm:[400,700,1000,1300],adjustableLevelsNotManufacturerFixed:true});

const FRBC_PRESET='fujimak-frbc121eb-closed';
const FRBC_REVISION='0.1.2';
const FRBC_SHA='b723530521a9b74f2c204b285855e0a9c88d17744d0bb0bc2249bddf8ccbf086'; // re-check final accepted archive
const FRBC_SOURCE='https://www.fujimak.co.jp/products/02/000344.html';
const FRBC_FACTS=Object.freeze({manufacturerStageCount:12,stageCountNotModeled:true,handleless:true,separateMaintenanceAndLoadingDoors:true,manufacturerLeftOpeningStatement:true,doorOpeningModeled:false,topSupport:false,componentDimensionsNotManufacturerMeasured:true});
const FRBC_MODEL=Object.freeze({maintenanceDoorFromLeftMm:[15,272],loadingDoorFromLeftMm:[288,825],doorHeightFromBaseMm:[649,1707],blankDisplayFromLeftMm:[66,223],blankDisplayFromBaseMm:[1315,1452],lowerFourGrilleRowBaseHeightMm:[[185,224],[297,336],[409,448],[521,560]],frontCapDepthMm:46,feetCentersFromLeftMm:[95,745],feetCentersFromFrontMm:[115,765]});

const BSM126R_PRESET='maruzen-bsm1-126r-bg950';
const BSM126R_REVISION='0.1.1';
const BSM126R_SHA='09dca71c091c269da3217d28fe14afa338110e7a462620805046aa90db3d41d8';
const BSM126R_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BSM1-126R.pdf';
const BSM126R_BODY=Object.freeze({width:1200,depth:600,height:800});
const BSM126R_FACTS=Object.freeze({drawingNo:'07347',drawingDate:'2018.9',worktopHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,derivedStaticHeightMm:950,physicalFrontBowl:'left',physicalFrontDrainboard:'right',bowlOpeningMm:{width:560,depth:460,height:250},drainboardMm:{width:560,depth:460},drainCenterFromLeftRearMm:[320,245],feetPitchMm:[1134,485],legDiameterMm:38,shelfTopMm:200,apronBottomMm:525,topSupport:false,plumbingNotModeled:true});
const BSM126R_MODEL=Object.freeze({bowlOpeningFromLeftRearMm:{x:40,y:100,width:560,depth:460},drainboardFromLeftRearMm:{x:600,y:100,width:560,depth:460},shelfWidthApproxMm:1096,shelfDepthApproxMm:447,feetCentersFromFrontMm:[30,515],feetCentersFromLeftMm:[33,1167],drainCenterOnly:true});

const SSU1_PRESET='toshibatec-ssu1-156-20deg';
const SSU1_REVISION='0.1.1';
const SSU1_SHA='8e89993c07402757b6cea2ec8a94320f40fa9e1fda8964ab3e5e2962b4879f78';
const SSU1_SOURCE='https://www.toshibatec.co.jp/product/pos-store/pos/ss-u1.html';
const SSU1_FACTS=Object.freeze({displayDiagonalIn:15.6,fixedTiltDeg:20,baseFootprintMm:{width:150,depth:200},baseAreaMm2:30000,otherTiltHeightMm:673.9,separateCashierTypeHeightMm:562.5,conservativeFullSupportFootprintMm:{width:237,depth:200},catalogUrl:'https://www.toshibatec.co.jp/product/pdf/No3397-SS-U1.pdf',supportAndOperationNotCertified:true});
const SSU1_MODEL=Object.freeze({portraitAspectHeuristic:'9:16',inactiveScreenProjectionMm:{width:194.26112,depth:118.11772},screenHeightFromBaseMm:[300.64431,625.17005],screenFrontPositiveZMm:[-64.29246,53.82526],screenPlaneTiltDeg:20,baseWidthMm:150,baseDepthMm:200});
const DAIKIN_PRESET='daikin-f40ztep-w-indoor-closed';
const DAIKIN_REVISION='0.1.0';
const DAIKIN_SHA='c3fcb86cfe246d4f523f3bf2cb2777535962f33e36b6d6246ffbbfa017d4fe3a';
const DAIKIN_SOURCE='https://ec.daikinaircon.com/ecatalog/CR22223XXX/images/CR22223XXX112.pdf';
const DAIKIN_FACTS=Object.freeze({catalogueDate:'2022-10',indoorModel:'F40ZTEP-W',pairedSystemModel:'S40ZTEP-W',closedBodyDepthMm:233,mountPlateInclusiveDepthMm:235,mountPlateDifferenceMm:2,frontPanelOpenIncludingMountPlateDepthMm:414,mountPlateModeled:false,openingModeled:false,dynamicDimensionsAreNotClearanceCertification:true,topSupport:false});
const DAIKIN_MODEL=Object.freeze({topGrilleApproxMm:{width:710,depth:136,fromRear:3.5},upperFrontRailApproxMm:{width:758,fromRear:184.5},closedFlapApproxMm:{frontViewLeft:38,width:647,baseHeight:25,topHeight:55},inactiveIndicatorApproxMm:{frontViewLeft:699,width:36,baseHeight:43,topHeight:51},sideProfileNativeFrontPositiveZAndHeightMm:[[68,281],[89,278],[104,270],[113,257],[116.5,240],[116.5,92],[114,65],[110,52],[103,38],[88,20],[70,8],[47,1]]});

const MEHX_PRESET='maruzen-mehx-t126-closed632';
const MEHX_REVISION='0.1.2'; // revalidate final accepted archive
const MEHX_SHA='643e79169062ec28d53c2a5ce1cf5a32a200b4e8ca148e8352edd88c6ca881fd';
const MEHX_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MEHX-T126.pdf';
const MEHX_BODY=Object.freeze({width:1200,depth:600,height:800});
const MEHX_FACTS=Object.freeze({drawingNo:'05713',drawingDate:'2025.5',closedHandleProjectionMm:32,derivedClosedReferenceMm:{width:1200,depth:632,height:800},effectiveInteriorMm:{width:745,depth:520,height:460},adjustableShelfStages:3,footPitchMm:[760,420],footLeftInsetMm:65,footRearNominalInsetMm:57,adjustmentRangeMm:[0,30],doorOpenProjectionReferencesMm:[411,392],doorOpenNotModeled:true,topUseManufacturerDescriptionOnly:true,topSupport:false});
const MEHX_MODEL=Object.freeze({topRearOffsetMm:16,paneApproxMm:{width:230,height:380,thickness:5},paneCentersFromFrontViewLeftMm:[242.5,655],doorLeftRightEdgesMm:[[26,443],[447,865]],closedPullCentersFromFrontViewLeftMm:[395,492],pullTipWidthMm:14,shelfPlanesFromBaseMm:[315,455,595],footCentersFromFrontViewLeftMm:[65,825],footCentersDepthFromClosedFrontMm:[155,575],topSupport:false});

const BILLY_PRESET='ikea-billy-80-202';
const BILLY_REVISION='0.1.1';
const BILLY_SHA='67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0';
const BILLY_SOURCE='https://www.ikea.com/jp/ja/p/billy-bookcase-white-00522047/';
const BILLY_FACTS=Object.freeze({articleNumber:'005.220.47',fixedShelfCount:1,adjustableShelfCount:4,compatibleShelfArticle:'905.252.73',compatibleShelfUrl:'https://www.ikea.com/jp/ja/p/billy-shelf-white-90525273/',compatibleShelfReferenceMm:{width:760,depth:260,thickness:20},compatibleShelfIsNotIncludedPartMeasurement:true,wallAnchoringRequired:true,actualAnchoringStatus:'unverified'});
const BILLY_MODEL=Object.freeze({shelfTopReferenceMm:[420,740,1060,1380,1700],fixedMiddleReferenceMm:1060,bayCount:6,shelfPositionsAreAuthored:true,decorativePinCuesNotHoles:true,anchorHardwareRepresented:false});
const QT30H_PRESET='toshibatec-qt30h-12-black-18deg';
const QT30H_REVISION='0.1.2';
const QT30H_SHA='08d90b02fab010d5ee1cab172d36a8eee190ed9bdafdf61028101a5ff8805438';
const QT30H_SOURCE='https://www.toshibatec.co.jp/product/pos-store/pos/qt30/';
const QT30H_FACTS=Object.freeze({catalogUrl:'https://www.toshibatec.co.jp/product/pdf/No3061-QT-30.pdf',displayDiagonalInches:12.1,fixedPublishedTiltDeg:18,manufacturerTiltRangeDeg:[18,24],noSwivel:true,magneticReaderExcluded:true,optionalPeripheralsExcluded:true});
const QT30H_MODEL=Object.freeze({activeApertureAspect:'4:3 approximation',activeApertureWidthMm:245.872,activeApertureSlantHeightMm:184.404,activeAperturePlanDepthMm:175.37862583089148,activeApertureRearOffsetMm:3,screenHousingThicknessApproxMm:11,padCenterXFromLeftMm:[49.5,245.5],padCenterDepthFromFrontMm:[56.5,210.5],padDiameterApproxMm:16,topSupport:false});
const MGTX_PRESET='maruzen-mgtx126f-backguard1000';
const MGTX_REVISION='0.1.3';
const MGTX_SHA='c8457ad295b7bf758901f4acbe185087263f213f5bfe805042f41b8a6ee72e15';
const MGTX_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MGTX-126F.pdf';
const MGTX_SCOPE='nominal-body-with-fixed-backguard-front-projection-unverified';
const MGTX_BODY=Object.freeze({width:1200,depth:600,height:800});
const MGTX_FACTS=Object.freeze({sourceDrawingNumber:'09812',sourceDrawingDate:'2024-08',workHeightMm:800,backguardHeightMm:200,backguardDepthMm:20,mainBodyBottomFromBaseMm:615,shelfTopFromBaseMm:200,shelfEffectiveHeightMm:400,legDiameterMm:38,legPitchMm:[1102,465],legOffsetFromFrontMm:78,legOffsetFromRearMm:57,frontProjectionStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'});
const MGTX_MODEL=Object.freeze({largeVisualRingDiameterMm:165,smallVisualRingDiameterMm:80,largeCentersFromLeftRearMm:[[250,380],[750,380]],smallCentersFromLeftRearMm:[[500,145],[1000,145]],topSupport:false,nominalDisplayOnly:true});
const SAR_PRESET='panasonic-sar-es120fu-open-glass';
const SAR_REVISION='0.1.2';
const SAR_SHA='f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2';
const SAR_SOURCE='https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-ES120FU';
const SAR_FACTS=Object.freeze({drawingMirrorUrl:'https://www.epoch88.com/wp-content/item_spec/SAR-ES120FU.pdf',drawingNumber:'SAR-ES120FU-00',drawingDate:'2022-02-22',tubMm:{width:1160,depth:860,height:255},lowerCabinetMm:{width:1000,depth:700,heightIncludingCasters:308},innerLoadSpaceMm:{width:1090,depth:697,heightToLoadLine:257},casterPitchMm:[892,506],casterOffsetFromFrontMm:188,evaporatorPlateCounts:{currentProduct:2,earlierDocumentation:4},evaporatorSupportCounts:{currentProduct:1,earlierDocumentation:2},internalMechanismsNotModeled:true});
const SAR_MODEL=Object.freeze({trayFloorFromBaseMm:484,glassThicknessApproxMm:5,glassHeightMm:267,lowerGlassEdgeFromBaseMm:563,glassFrontRearWidthMm:1120,glassSideDepthMm:827,casterRadiusApproxMm:22,openTop:true,topSupport:false});
const RFT_PRESET='hoshizaki-rft120mtcj-handle476';
const RFT_REVISION='0.1.2';
const RFT_SHA='9cd6fb6c2dc371d2f7962545bca5420422e2d7986acc7c774d9d6dcc94eaf48b';
const RFT_SOURCE='https://www.hoshizaki.co.jp/p/f-refrigerator/table/rft-120mtc/';
const RFT_BODY=Object.freeze({width:1200,depth:450,height:800});
const RFT_FACTS=Object.freeze({drawingNo:'D38340 Rev1',drawingDate:'2024-10-16',drawingEndpoint:'https://www.hoshizaki.co.jp/dimensions/pdf/dimensions.php',drawingModel:'RFT-120MTCJ',closedHandleExtensionMm:26,deckMm:{width:1200,depth:450,top:800,rearOffset:13},topThicknessMm:40,feetPitchMm:[820,274],doorWidthMm:420,doorHeightMm:623,openDepthMm:843,frontSwingMm:393,sideCalloutMm:148,heightAdjustmentMm:[790,830],dynamicDimensionsAreNotClearanceCertification:true});
const RFT_MODEL=Object.freeze({doorLeftOriginsMm:[312,760],handleCentersFromLeftMm:[522,970],handleApproxWidthMm:153,handleApproxHeightMm:28,feetCenterXFromLeftMm:[319,1139],feetCenterDepthFromFrontMm:[139,413]});
const QT_PRESET='toshibatec-qt300-15-white-max419';
const QT_REVISION='0.1.1';
const QT_SHA='d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c';
const QT_SOURCE='https://www.toshibatec.co.jp/product/pos-store/pos/qt300/';
const QT_FACTS=Object.freeze({catalogUrl:'https://www.toshibatec.co.jp/product/pdf/No3060-QT-300.pdf',displayDiagonalIn:15,nominalHeightRangeMm:[403,419],fixedHighPoseHeightMm:419,baseNominalWidthMm:265,baseNominalDepthMm:271,receiptPaperWidthMm:58,includesOptionalDevices:false});
const QT_MODEL=Object.freeze({baseBoundsFromEnvelopeFrontMm:[9,280],baseMaxHeightMm:130,screenProjectionApproxMm:{width:359,depth:118},screenHousingTiltFromVerticalDeg:20,screenHousingSlantHeightMm:275,activeFaceApproxMm:[304.8,228.6],printerOpeningApproxMm:68});
const POS_LANE_PRESET='teraoka-webspeeza-sl-s';
const POS_LANE_REVISION='0.1.2';
const POS_LANE_SHA='67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77';
const POS_LANE_SOURCE='https://www.teraokaseiko.com/jp/products/PRD00328/';
const POS_LANE_FACTS=Object.freeze({counterTopFromBaseMm:630,towerEnvelopeMm:{width:480,depth:170,height:750},includesAdjacentEquipment:false,includesExtension:false,optionalAdjacentEquipmentMm:{width:660,depth:560,height:1416},optionalExtensionMm:300});
const POS_LANE_MODEL=Object.freeze({counterSurfaceMm:{width:1686,depth:436,topFromBase:630},counterBlackPerimeterMm:{width:1700,depth:450,topFromBase:626},monitorMm:{width:480,height:272,bottomFromBase:1108,topFromBase:1380,frontLowerFromEnvelopeFront:140,frontUpperFromEnvelopeFront:190},towerBaseMm:{width:276,depth:160,baseFromCounter:0},feetCenterPitchMm:{width:1590,depth:362}});
const NOCRIA_PRESET='fujitsu-as-x404r2';
const NOCRIA_REVISION='0.1.2';
const NOCRIA_SHA='95d205080952266cd5aad273ad3782d885832f0160400012aea67fed0e5f3a93';
const NOCRIA_SOURCE='https://www.generalww.com/jp/products/aircon/2024/lineup/nocria-x/asx404r2.html';
const NOCRIA_DIMENSION_SOURCE='https://www.generalww.com/shared/jp/img-fcjp-aircon-2024-nocria-x-dimension-inner-40-56-r-01.jpg';
const NOCRIA_NOMINAL_DETAILS=Object.freeze({staticBodyDepthMm:396,installedProjectionMm:401,additionalNominalWallOffsetMm:5,maximumOpenProjectionMm:550,sideFanMovementCalloutsMm:[30,40],dimensionSourceUrl:NOCRIA_DIMENSION_SOURCE,dynamicDimensionsAreNotClearanceCertification:true});
const NOCRIA_MODEL_REFERENCE=Object.freeze({podWidthMm:49,centerEnclosureWidthMm:700,frontPanelWidthMm:688,frontPanelHeightMm:205,frontPanelTopFromBodyTopMm:17,frontFasciaTopDepthFromRearMm:368,lowerVaneWidthMm:676,topGrilleMm:{width:590,depth:241,fromRear:47},rightGrilleMm:{depth:224,height:210,centerFromFront:176,centerFromBodyTop:142},rearWallOffsetModeled:false});
const MEG_BODY=Object.freeze({width:600,depth:600,height:300});
const MEG_NOMINAL_DETAILS=Object.freeze({sourceDrawingNumber:'03237',sourceDrawingDate:'2012-12',frontGuardExtensionMm:30,backGuardRiseMm:100,plateOuterMm:{width:550,depth:470,thickness:20},plateEffectiveMm:{width:540,depth:460},footPitchMm:{width:496,depth:497},undersideMm:60,powerCordIncluded:false});
// Fixed independently authored v0.1.2 near reference, not a wiring/part drawing.
const MEG_MODEL_REFERENCE=Object.freeze({plateBoundsFromRearLeftMm:{x:25,y:25,width:550,depth:470},plateTopFromBaseMm:300,backGuardCenterFromRearMm:22.5,sideGuardFrontHeightMm:330,sideGuardRearHeightMm:400,greaseRecessMm:{width:100,depth:68,x:250,y:501},footCentersFromLeftMm:[52,548],footCentersFromFrontMm:[81.5,578.5],padDiameterMm:32,shaftDiameterMm:24,controlCentersFromLeftMm:[129,471],controlGuardCenterlineFrontFromBodyMm:26});
const LATERAL_NOMINAL_DETAILS=Object.freeze({interiorMm:{width:904,depth:369,height:1422},shelfMm:{width:898,depth:348,thickness:5,count:4},glassThicknessMm:{side:3,doorAndTop:5},backPanelMm:5,bottomPanelMm:12});
// Original independently authored near v0.1.2, not a manufacturer part/assembly drawing.
const LATERAL_MODEL_REFERENCE=Object.freeze({doorWidthMm:462,doorHeightMm:1418,doorCenterXFromLeftMm:[256,698],doorCenterDepthFromRearMm:[406.5,396.5],shelfCentersFromFloorMm:[637.4,921.8,1206.2,1490.6],legCentersFromLeftMm:[12.5,941.5],legCentersFromFrontMm:[12.5,406.5],legSectionMm:25,footPadDiameterMm:22,interiorBottomFromFloorMm:353});
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const n=(x:number)=>String(Number(x.toFixed(6)));
const mm=(x:number)=>Number((x*1000).toFixed(6));
const short=(s:string,len:number)=>Array.from(s).length<=len?s:Array.from(s).slice(0,len-1).join('')+'…';
interface Dims { width:number;depth:number;height:number; }
interface View { name:'front'|'top'|'right'; x:number;y:number;w:number;h:number; }
function rect(role:string,x:number,y:number,w:number,h:number,extra=''){
  return `<rect data-role="${role}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${extra}/>`;
}
function line(role:string,x1:number,y1:number,x2:number,y2:number,extra=''){
  return `<line data-role="${role}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${extra}/>`;
}
function text(x:number,y:number,value:string,extra=''){
  return `<text x="${n(x)}" y="${n(y)}"${extra}>${esc(value)}</text>`;
}

/** Independent paper-size mm layout. Largest candidate scale that fits both rows
 * and columns with explicit dimension/caption lanes. Dimensions refer to the
 * registered local envelope, never the rotated floorplan footprint. */
export function resolveEquipmentDrawingScale(d:Dims):number{
  if(![d.width,d.depth,d.height].every(v=>Number.isFinite(v)&&v>0))throw new Error('登録W/D/H寸法を確認してください');
  const result=DENOMINATORS.find(den=>(d.width+d.depth)/den<=300&&(d.depth+d.height)/den<=142);
  if(!result)throw new Error('A3の候補尺度に収まりません');
  return result;
}

function dimensionHorizontal(axis:'width'|'depth',view:View,value:number){
  const x1=view.x,x2=view.x+view.w,y=view.y+view.h+10;
  return `<g data-role="equipment-dimension" data-axis="${axis}" data-value-mm="${n(value)}" stroke="#222" stroke-width=".25" fill="none">${line('equipment-dimension-line',x1,y,x2,y)}${line('equipment-dimension-witness',x1,view.y+view.h+1,x1,y+2)}${line('equipment-dimension-witness',x2,view.y+view.h+1,x2,y+2)}${line('equipment-dimension-tick',x1-1,y+1,x1+1,y-1)}${line('equipment-dimension-tick',x2-1,y+1,x2+1,y-1)}${text((x1+x2)/2,y+5,`${axis==='width'?'W':'D'} ${n(value)}`, ' data-role="equipment-dimension-label" text-anchor="middle" font-size="3.6" stroke="none" fill="#222"')}</g>`;
}
function dimensionVertical(view:View,value:number){
  const y1=view.y,y2=view.y+view.h,x=view.x-12,cy=(y1+y2)/2;
  return `<g data-role="equipment-dimension" data-axis="height" data-value-mm="${n(value)}" stroke="#222" stroke-width=".25" fill="none">${line('equipment-dimension-line',x,y1,x,y2)}${line('equipment-dimension-witness',x-2,y1,view.x-1,y1)}${line('equipment-dimension-witness',x-2,y2,view.x-1,y2)}${line('equipment-dimension-tick',x-1,y1+1,x+1,y1-1)}${line('equipment-dimension-tick',x-1,y2+1,x+1,y2-1)}${text(x-4,cy,`H ${n(value)}`,` data-role="equipment-dimension-label" text-anchor="middle" font-size="3.6" stroke="none" fill="#222" transform="rotate(-90 ${n(x-4)} ${n(cy)})"`)}</g>`;
}

/** Verified original v0.1.1 drawing reference, independently measured from the
 * registered near GLB. These simplified features do not represent hidden-line,
 * installation, plumbing, or manufacturer-certified part geometry. */
function bs2Reference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const featureRect=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
  let features:string[]=[];
  if(view.name==='top'){
    // Model source uses glTF +Y up / +Z operator front. Upper view front is
    // the lower edge of this sheet layout. Model mouth centers ±287.5mm.
    for(const [i,c] of [312.5,887.5].entries())features.push(featureRect('equipment-reference-bowl',c-272.5,70,545,460,` data-bowl-index="${i+1}" data-reference-width-mm="545" data-reference-depth-mm="460" rx="${n(5/den)}"`));
  }else{
    const across=view.name==='front'?1200:600;
    // Source v0.1.1 static fascia y716→800, lower shelf y200 reference;
    // legs have nominal 38 mm diameter, model center offsets ±550/±242.5.
    features.push(featureRect('equipment-reference-fascia',0,0,across,84));
    const centers=view.name==='front'?[50,1150]:[57.5,542.5];
    for(const c of centers)features.push(featureRect('equipment-reference-leg',c-19,40,38,736));
    features.push(featureRect('equipment-reference-shelf',view.name==='front'?56:61,600,view.name==='front'?1088:478,10));
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-bs2-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${features.join('')}</g>`;
}

/** Closed static lateral showcase, local original front +Z. Thin glass/panel
 * features are center reference paths rather than doubled thickness lines at
 * 1:20. Actual material thicknesses are catalog facts printed separately.
 * Approximate door, shelf center heights and feet are explicitly model derived. */
function lateralReference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
  const l=(role:string,x1:number,y1:number,x2:number,y2:number,extra='')=>line(role,X(x1),Y(y1),X(x2),Y(y2),extra);
  const features:string[]=[];
  if(view.name==='top'){
    // Front is at the lower edge of top view, so the original +Z maps to +paper-Y.
    features.push(r('equipment-reference-lateral-top-glass',25,25,904,369));
    features.push(l('equipment-reference-lateral-door-track',25,406.5,487,406.5,' data-door-index="1"'));
    features.push(l('equipment-reference-lateral-door-track',467,396.5,929,396.5,' data-door-index="2"'));
    features.push(l('equipment-reference-lateral-back',25,22.5,929,22.5,' stroke="#30393e"'));
  }else{
    const isFront=view.name==='front',sideCenters=isFront?LATERAL_MODEL_REFERENCE.legCentersFromLeftMm:LATERAL_MODEL_REFERENCE.legCentersFromFrontMm;
    if(isFront){
      // Two independent closed glass panes; dimensions here are model-derived.
      LATERAL_MODEL_REFERENCE.doorCenterXFromLeftMm.forEach((c,i)=>features.push(r('equipment-reference-lateral-door',c-231,27,462,1418,` data-door-index="${i+1}" data-model-width-mm="462" data-model-height-mm="1418"`)));
    }else{
      // Right elevation: original front is at the left edge. One side-glass
      // outline and a single black rear centerline, not thickness dimensions.
      features.push(r('equipment-reference-lateral-side-glass',25,25,369,1422));
      features.push(l('equipment-reference-lateral-back',396.5,25,396.5,1447,' stroke="#30393e"'));
      features.push(l('equipment-reference-lateral-door-track',12.5,27,12.5,1445,' data-door-index="1"'));
      features.push(l('equipment-reference-lateral-door-track',22.5,27,22.5,1445,' data-door-index="2"'));
    }
    LATERAL_MODEL_REFERENCE.shelfCentersFromFloorMm.forEach((z,i)=>{
      const yy=1800-z;
      features.push(l('equipment-reference-lateral-shelf',isFront?28:35.5,yy,isFront?926:383.5,yy,` data-shelf-index="${i+1}" data-model-center-from-floor-mm="${n(z)}"`));
    });
    // Deck and lower exposed frame; projected front/right legs overlap two
    // by two. Four axes/feet are preserved in the metadata, no door travel.
    features.push(l('equipment-reference-lateral-deck',25,1447,isFront?929:394,1447));
    for(const c of sideCenters){
      features.push(l('equipment-reference-lateral-leg',c,1447,c,1788,' stroke="#30393e"'));
      features.push(l('equipment-reference-lateral-foot',c-11,1794,c+11,1794,' stroke="#30393e"'));
    }
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-lateral-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${features.join('')}</g>`;
}

/** MEG-066 local projections, original GLB +Z front. The dotted nominal body
 * range is distinct from the solid registered protruding occupied envelope and
 * dashed independently validated static-model reference paths. No operational,
 * manufacturing, load or installation dimensions are inferred. */
function megReference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
  const l=(role:string,x1:number,y1:number,x2:number,y2:number,extra='')=>line(role,X(x1),Y(y1),X(x2),Y(y2),extra);
  const body=view.name==='top'?[0,0,600,600] as const:view.name==='front'?[0,100,600,300] as const:[30,100,600,300] as const;
  // A single dotted nominal body extent, NOT a manufactured outline.
  const nominal=r('equipment-meg-nominal-body',body[0],body[1],body[2],body[3],' fill="none" stroke="#8a5a20" stroke-width=".25" stroke-dasharray=".5 1" data-role-scope="official-body-envelope"');
  const features:string[]=[];
  if(view.name==='top'){
    features.push(r('equipment-reference-meg-plate',25,25,550,470,' data-model-width-mm="550" data-model-depth-mm="470"'));
    features.push(l('equipment-reference-meg-backguard',25,22.5,575,22.5));
    for(const x of [27.5,572.5])features.push(l('equipment-reference-meg-sideguard',x,25,x,495));
    features.push(r('equipment-reference-meg-grease',250,501,100,68));
    // Centerline-only U-guard reference. Tube radius is not claimed as a line width.
    for(const c of MEG_MODEL_REFERENCE.controlCentersFromLeftMm){
      features.push(l('equipment-reference-meg-frontguard',c-54,600,c-54,626));
      features.push(l('equipment-reference-meg-frontguard',c-54,626,c+54,626));
      features.push(l('equipment-reference-meg-frontguard',c+54,626,c+54,600));
    }
  }else{
    const front=view.name==='front';
    features.push(r('equipment-reference-meg-plate',front?25:135,100,front?550:470,20,' data-model-thickness-mm="20"'));
    if(front){
      features.push(r('equipment-reference-meg-backguard',25,0,550,100));
      for(const c of MEG_MODEL_REFERENCE.controlCentersFromLeftMm)features.push(r('equipment-reference-meg-control',c-61.5,236,123,78));
    }else{
      // Right elevation front is left, matching the other fixture drawings.
      features.push(l('equipment-reference-meg-backguard',607.5,0,607.5,100));
      features.push(l('equipment-reference-meg-sideguard',135,70,605,0));
      features.push(l('equipment-reference-meg-frontguard',4,300,30,300));
    }
    // Each elevation projects two pairs of static contacts. Source near GLB
    // independently verifies the four contact locations and 496×497 pitch;
    // pad/shaft outlines are modeled approximations.
    for(const c of front?MEG_MODEL_REFERENCE.footCentersFromLeftMm:MEG_MODEL_REFERENCE.footCentersFromFrontMm){
      features.push(r('equipment-reference-meg-foot-shaft',c-12,340,24,40));
      features.push(r('equipment-reference-meg-foot-pad',c-16,380,32,20));
    }
  }
  return `${nominal}<g data-role="equipment-reference-lines" data-reference-source="independent-meg-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${features.join('')}</g>`;
}

/** Static closed indoor unit; all dashed paths independently approximated from
 * the authenticated original near mesh, never wall anchors or moving parts.
 * +Z front maps to the lower edge of top and left edge of right elevation. */
function nocriaReference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
  const l=(role:string,x1:number,y1:number,x2:number,y2:number)=>line(role,X(x1),Y(y1),X(x2),Y(y2));
  const features:string[]=[];
  if(view.name==='top'){
    for(const x of [49,749])features.push(l('equipment-reference-nocria-pod-seam',x,0,x,396));
    features.push(r('equipment-reference-nocria-upper-grille',104,47,590,241));
    features.push(l('equipment-reference-nocria-fascia',55,368,743,368));
  }else if(view.name==='front'){
    for(const x of [49,749])features.push(l('equipment-reference-nocria-pod-seam',x,0,x,293));
    features.push(r('equipment-reference-nocria-front-panel',55,17,688,205));
    features.push(r('equipment-reference-nocria-vane',61,227,676,46));
    features.push(l('equipment-reference-nocria-fascia',62,225,736,225));
  }else{
    // Native right side cap static outer grille opening. Sixteen sampled
    // segments, not the louver pitch or a dynamic side fan trajectory.
    const points=Array.from({length:16},(_,i)=>{const t=2*Math.PI*i/16;return [176+112*Math.cos(t),142+105*Math.sin(t)] as const;});
    points.forEach((a,i)=>{const b=points[(i+1)%points.length]!;features.push(l('equipment-reference-nocria-side-grille',a[0],a[1],b[0],b[1]));});
    // Side silhouette uses the native pod profile, sampled by source angle.
    const pod=Array.from({length:16},(_,i)=>{const t=2*Math.PI*i/16,c=Math.cos(t),q=Math.sin(t);const y=198*Math.sign(c)*Math.abs(c)**(c>=0?.48:.68),z=146.5+146.5*Math.sign(q)*Math.abs(q)**(c>=0?.38:.72);return [198+y,293-z] as const;});
    pod.forEach((a,i)=>{const b=pod[(i+1)%pod.length]!;features.push(l('equipment-reference-nocria-pod-profile',a[0],a[1],b[0],b[1]));});
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-nocria-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${features.join('')}</g>`;
}

/** Static stand and upper tower only; manufacturer nominal envelope and
 * independently approximated cabinet/monitor details are distinct. */
function checkoutLaneReference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
  const l=(role:string,x1:number,y1:number,x2:number,y2:number)=>line(role,X(x1),Y(y1),X(x2),Y(y2));
  const a:string[]=[];
  if(view.name==='top'){
    a.push(r('equipment-reference-checkout-worktop',7,7,1686,436));
    a.push(r('equipment-reference-checkout-tower',610,140,480,170));
    a.push(r('equipment-reference-checkout-monitor',610,220,480,90));
  }else{
    const front=view.name==='front',w=front?1700:450;
    a.push(l('equipment-reference-checkout-counter-level',0,750,w,750));
    a.push(l('equipment-reference-checkout-counter-level',0,754,w,754));
    a.push(r('equipment-reference-checkout-cabinet',front?24:14,774,front?1652:428,520));
    for(const c of front?[55,1645]:[44,406])a.push(r('equipment-reference-checkout-foot',c-(front?27:26),1328,front?54:52,52));
    if(front){
      a.push(r('equipment-reference-checkout-monitor',610,0,480,272));
      a.push(r('equipment-reference-checkout-stem',766.5,517.5,167,215));
      a.push(r('equipment-reference-checkout-base',712,722,276,28));
      a.push(r('equipment-reference-checkout-scanner',747,252.5,206,355));
    }else{
      // Original front edge at paper left: sloped closed monitor case, 40mm depth.
      const points=[[140,272],[190,0],[230,0],[180,272],[140,272]];
      for(let i=1;i<points.length;i++){const p=points[i-1]!,q=points[i]!;a.push(l('equipment-reference-checkout-monitor-side',p[0]!,p[1]!,q[0]!,q[1]!));}
      a.push(r('equipment-reference-checkout-base',145,722,160,28));
      a.push(r('equipment-reference-checkout-stem',195,517.5,110,215));
    }
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-checkout-lane-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Fixed-high static QT-300 model reference, not exact manufactured part shape. */
function qt300Reference(v:View,den:number):string{
  const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
  const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
  const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
  const a:string[]=[];
  if(v.name==='top'){
    a.push(r('equipment-reference-qt-base',47,0,265,271),r('equipment-reference-qt-screen-projection',0,162,359,118));
  }else if(v.name==='front'){
    a.push(r('equipment-reference-qt-base',47,289,265,120),r('equipment-reference-qt-screen',0,0,359,258.4),r('equipment-reference-qt-inactive-screen',27.1,21.8,304.8,214.8),r('equipment-reference-qt-printer',145.5,318.5,68,14));
    for(const c of [77.5,281.5])a.push(r('equipment-reference-qt-foot',c-16,407,32,12));
  }else{
    const body:[[number,number],[number,number],...Array<[number,number]>]=[[9,403],[9,374],[12,344],[19,323],[26,307],[56,297],[105,290],[185,289],[240,299],[265,312],[279,353],[280,394],[273,406],[16,409],[9,403]];
    for(let i=1;i<body.length;i++){const p=body[i-1]!,q=body[i]!;a.push(l('equipment-reference-qt-body-profile',p[0],p[1],q[0],q[1]));}
    const screen=[[0,258.4],[94.1,0],[117.1,12.7],[25.8,263.6],[0,258.4]];
    for(let i=1;i<screen.length;i++){const p=screen[i-1]!,q=screen[i]!;a.push(l('equipment-reference-qt-screen-side',p[0]!,p[1]!,q[0]!,q[1]!));}
    for(const c of [50,235])a.push(r('equipment-reference-qt-foot',c-17.5,407,35,12));
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-qt300-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Independent fixed closed reference; nominal body D450 separately dotted. */
function rftReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 const nominal=' fill="none" stroke="#8a5a20" stroke-width=".25" stroke-dasharray=".5 1" data-role-scope="official-body-envelope"';
 if(v.name==='top'){
   a.push(r('equipment-rft-nominal-body',0,0,1200,450,nominal));
   for(const c of RFT_MODEL.handleCentersFromLeftMm)a.push(l('equipment-reference-rft-pull',c-76.5,472,c+76.5,472));
 }else if(v.name==='front'){
   a.push(l('equipment-reference-rft-deck',0,40,1200,40));
   for(const x of RFT_MODEL.doorLeftOriginsMm)a.push(r('equipment-reference-rft-door',x,40,420,623));
   for(const c of RFT_MODEL.handleCentersFromLeftMm)a.push(r('equipment-reference-rft-handle',c-76.5,79,153,28));
   for(const c of RFT_MODEL.feetCenterXFromLeftMm)a.push(r('equipment-reference-rft-foot',c-20,700,40,100));
 }else{
   a.push(r('equipment-rft-nominal-body',26,0,450,800,nominal),l('equipment-reference-rft-deck',26,40,476,40),r('equipment-reference-rft-handle',0,79,26,28));
   for(const c of RFT_MODEL.feetCenterDepthFromFrontMm)a.push(r('equipment-reference-rft-foot',c-20,700,40,100));
 }
 return `<g data-role="equipment-reference-lines" data-reference-source="independent-rft-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Independent empty open top reference. Four glass sides without lid;
 * caster reference centers are not visible top outlines or a load claim. */
function sarReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
   a.push(r('equipment-reference-sar-tray',40,86.5,1090,697));
   for(const y of [19,851])a.push(l('equipment-reference-sar-glass',25,y,1145,y));
   for(const x of [22.5,1147.5])a.push(l('equipment-reference-sar-glass',x,21.5,x,848.5));
   for(const x of [139,1031])for(const y of [176,682]){
     a.push(l('equipment-reference-sar-caster-center',x-12,y,x+12,y),l('equipment-reference-sar-caster-center',x,y-12,x,y+12));
   }
 }else{
   const front=v.name==='front',w=front?1170:870;
   a.push(r('equipment-reference-sar-glass',front?25:21.5,0,front?1120:827,267));
   a.push(r('equipment-reference-sar-tub',5,267,w-10,255));
   a.push(r('equipment-reference-sar-base',85,522,w-170,268));
   for(const c of front?[139,1031]:[188,694])a.push(r('equipment-reference-sar-caster',c-(front?16:22),775,front?32:44,55));
   if(front)for(const c of [22,1148])a.push(r('equipment-reference-sar-bracket',c-15,67,30,200));
 }
 return `<g data-role="equipment-reference-lines" data-reference-source="independent-sar-open-glass-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Static external decorative reference; no gas function or front projection estimate. */
function mgtxReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number,extra='')=>line(role,X(x),Y(y),X(x2),Y(y2),extra);
 const a:string[]=[];
 if(v.name==='top'){
   a.push(r('equipment-reference-mgtx-backguard',0,0,1200,20));
   // 16-chord external visual ring silhouettes, no functional components.
   for(const [centers,rad] of [[MGTX_MODEL.largeCentersFromLeftRearMm,82.5],[MGTX_MODEL.smallCentersFromLeftRearMm,40]] as const)
    for(const c of centers){
      // Carry the existing 1.5/1mm dash phase around each exact reference
      // chord so short strokes do not each restart and appear solid.
      let phase=0;
      for(let i=0;i<16;i++){
        const ang=i*Math.PI/8,b=(i+1)*Math.PI/8,x=c[0]!+rad*Math.cos(ang),y=c[1]!+rad*Math.sin(ang),u=c[0]!+rad*Math.cos(b),z=c[1]!+rad*Math.sin(b);
        const offset=Number(n(phase%2.5))%2.5;
        a.push(l('equipment-reference-mgtx-visual-ring',x,y,u,z,` stroke-dashoffset="${n(offset)}"`));
        phase+=Math.hypot(Number(n(X(u)))-Number(n(X(x))),Number(n(Y(z)))-Number(n(Y(y))));
      }
    }
 }else{
   const front=v.name==='front',w=front?1200:600;
   a.push(r('equipment-reference-mgtx-backguard',front?0:580,0,front?1200:20,200),r('equipment-reference-mgtx-body',0,200,w,185));
   for(const c of front?[49,1151]:[78,543])a.push(r('equipment-reference-mgtx-leg',c-19,385,38,615));
   a.push(l('equipment-reference-mgtx-shelf',front?49:78,800,front?1151:543,800));
 }
 return `<g data-role="equipment-reference-lines" data-reference-source="independent-mgtx-near-v0.1.3" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Fixed 18° static black QT-30H independent display-only reference. */
function qt30hReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
   a.push(r('equipment-reference-qt30h-inactive-screen',24.564,41.810687,245.872,175.378626));
 }else if(v.name==='front'){
   a.push(l('equipment-reference-qt30h-display-edge',0,86.10372,295,86.10372));
   a.push(r('equipment-reference-qt30h-inactive-screen',24.564,14.385116,245.872,56.98397));
   a.push(r('equipment-reference-qt30h-housing',18.5,92.9,258,45.1));
   for(const c of [49.5,245.5])a.push(r('equipment-reference-qt30h-pad',c-8,138,16,4));
 }else{
   a.push(l('equipment-reference-qt30h-sloped-display',0,86.10372,265,0));
   a.push(l('equipment-reference-qt30h-sloped-display',3.5,95.9665,261.5,12.1372));
   const body=[[14.5,92.9],[253.5,15.24],[238.5,138],[31.5,138],[14.5,92.9]];
   for(let i=1;i<body.length;i++){const p=body[i-1]!,q=body[i]!;a.push(l('equipment-reference-qt30h-housing-side',p[0]!,p[1]!,q[0]!,q[1]!));}
   for(const c of [56.5,210.5])a.push(r('equipment-reference-qt30h-pad',c-8,138,16,4));
 }
 return `<g data-role="equipment-reference-lines" data-reference-source="independent-qt30h-fixed18-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

/** Independent static empty bookcase; shelf heights & panel details authored.
 * No anchor hardware or hole positions. Right side is covered, no inner shelves. */
function billyReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
   a.push(l('equipment-reference-billy-back',20,8,780,8));
 }else if(v.name==='front'){
   a.push(l('equipment-reference-billy-side',20,20,20,1920),l('equipment-reference-billy-side',780,20,780,1920));
   a.push(l('equipment-reference-billy-cap',20,20,780,20),r('equipment-reference-billy-bottom',20,1920,760,20),r('equipment-reference-billy-plinth',20,1940,760,80));
   for(const h of BILLY_MODEL.shelfTopReferenceMm)a.push(r(h===BILLY_MODEL.fixedMiddleReferenceMm?'equipment-reference-billy-fixed-shelf':'equipment-reference-billy-adjustable-shelf',20,2020-h,760,20));
 }else{
   a.push(l('equipment-reference-billy-back',272,20,272,1920));
 }
 return `<g data-role="equipment-reference-lines" data-reference-source="independent-billy-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${a.join('')}</g>`;
}

function mehxReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-mehx-nominal-body',0,0,1200,600,nominal));
  for(const c of MEHX_MODEL.closedPullCentersFromFrontViewLeftMm)a.push(l('equipment-reference-mehx-pull',c-7,632,c+7,632));
 }else if(v.name==='front'){
  a.push(l('equipment-reference-mehx-top-seam',0,40,1200,40));
  for(const [lo,hi] of MEHX_MODEL.doorLeftRightEdgesMm)a.push(r('equipment-reference-mehx-door',lo!,47,hi!-lo!,555));
  for(const c of MEHX_MODEL.paneCentersFromFrontViewLeftMm){
   a.push(r('equipment-reference-mehx-glass',c-115,140,230,380));
   for(const h of MEHX_MODEL.shelfPlanesFromBaseMm)a.push(l('equipment-reference-mehx-shelf',c-115,800-h,c+115,800-h));
  }
  for(const c of MEHX_MODEL.closedPullCentersFromFrontViewLeftMm)a.push(r('equipment-reference-mehx-pull',c-7,170,14,290));
  a.push(r('equipment-reference-mehx-control',940,101.5,196,97));
  for(const c of MEHX_MODEL.footCentersFromFrontViewLeftMm)a.push(r('equipment-reference-mehx-foot',c-24,700,48,100));
 }else{
  a.push(r('equipment-mehx-nominal-body',32,0,600,800,nominal),l('equipment-reference-mehx-top-seam',32,40,632,40));
  a.push(l('equipment-reference-mehx-pull',0,190,0,440));
  for(const c of MEHX_MODEL.footCentersDepthFromClosedFrontMm)a.push(r('equipment-reference-mehx-foot',c-24,700,48,100));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mehx-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function daikinReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
   a.push(r('equipment-reference-daikin-upper-grille',30,3.5,710,136),l('equipment-reference-daikin-front-rail',6,184.5,764,184.5));
 }else if(v.name==='front'){
   a.push(r('equipment-reference-daikin-closed-flap',38,230,647,30),r('equipment-reference-daikin-inactive-indicator',699,234,36,8));
 }else{
   // Segment chain through source near body midsection; no opening arc or mounting hardware.
   const points=DAIKIN_MODEL.sideProfileNativeFrontPositiveZAndHeightMm;
   for(let i=1;i<points.length;i++){const p=points[i-1]!,q=points[i]!;a.push(l('equipment-reference-daikin-static-profile',116.5-p[0]!,285-p[1]!,116.5-q[0]!,285-q[1]!));}
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-daikin-closed-near-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

/** Independent fixed20° portrait display, blank inactive and static only. */
function ssu1Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-ssu1-base',43.5,0,150,200),r('equipment-reference-ssu1-screen',21.36944,35.70754,194.26112,118.11772));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-ssu1-screen',21.36944,32.32995,194.26112,324.52574),r('equipment-reference-ssu1-base',43.5,397.5,150,260));
  a.push(r('equipment-reference-ssu1-printer-fascia',48.5,538.5,140,106),r('equipment-reference-ssu1-scanner-fascia',48.5,418.5,140,116));
 }else{
  a.push(l('equipment-reference-ssu1-fixed-screen-side',46.17474,356.85569,164.29246,32.32995),r('equipment-reference-ssu1-base',0,397.5,200,260));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-ssu1-fixed20-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function bsm126rReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-reference-bsm126r-backguard',0,0,1200,60),r('equipment-reference-bsm126r-bowl',40,100,560,460),r('equipment-reference-bsm126r-drainboard',600,100,560,460));
  a.push(l('equipment-reference-bsm126r-drain-center',300,245,340,245),l('equipment-reference-bsm126r-drain-center',320,225,320,265));
 }else if(v.name==='front'){
  a.push(r('equipment-bsm126r-nominal-body',0,150,1200,800,nominal),r('equipment-reference-bsm126r-backguard',0,0,1200,150));
  a.push(l('equipment-reference-bsm126r-worktop',0,190,1200,190),r('equipment-reference-bsm126r-apron',12,190,1176,235));
  for(const c of BSM126R_MODEL.feetCentersFromLeftMm)a.push(r('equipment-reference-bsm126r-leg',c-19,425,38,525));
  a.push(l('equipment-reference-bsm126r-shelf',52,750,1148,750));
 }else{
  a.push(r('equipment-bsm126r-nominal-body',0,150,600,800,nominal),r('equipment-reference-bsm126r-backguard',540,0,60,150));
  a.push(l('equipment-reference-bsm126r-worktop',0,190,600,190),r('equipment-reference-bsm126r-apron',20,190,560,235));
  for(const c of BSM126R_MODEL.feetCentersFromFrontMm)a.push(r('equipment-reference-bsm126r-leg',c-19,425,38,525));
  a.push(l('equipment-reference-bsm126r-shelf',49,750,496,750));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-bsm126r-bg950-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function frbcReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  // The opaque top only shows the independently authored cap boundary.
  a.push(l('equipment-reference-frbc-cap',7,834,833,834));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-frbc-maintenance-door',15,243,257,1058),r('equipment-reference-frbc-loading-door',288,243,537,1058));
  a.push(r('equipment-reference-frbc-inactive-display',66,498,157,137));
  for(const [lo,hi] of FRBC_MODEL.lowerFourGrilleRowBaseHeightMm)a.push(r('equipment-reference-frbc-decorative-grille',15,1950-hi!,810,hi!-lo!));
  for(const c of FRBC_MODEL.feetCentersFromLeftMm)a.push(r('equipment-reference-frbc-foot',c-30,1830,60,120));
 }else{
  a.push(l('equipment-reference-frbc-side-front-seam',46,0,46,1830));
  for(const c of FRBC_MODEL.feetCentersFromFrontMm)a.push(r('equipment-reference-frbc-foot',c-30,1830,60,120));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-frbc-closed-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function fosReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-fos-base',10,60,880,410),r('equipment-reference-fos-upper-shelf',12.5,60,875,360));
  for(const x of [0,875])a.push(r('equipment-reference-fos-post',x,0,25,60.4));
  a.push(l('equipment-reference-fos-back',25,60.2,875,60.2));
 }else if(v.name==='front'){
  for(const x of [0,875])a.push(r('equipment-reference-fos-post',x,0,25,1485));
  a.push(r('equipment-reference-fos-base',10,1400,880,28));
  for(const h of [650,1200])a.push(r('equipment-reference-fos-upper-shelf',12.5,1500-h,875,18));
  for(const h of FOS_MODEL.backSeamFromBaseMm)a.push(l('equipment-reference-fos-back',25,1500-h,875,1500-h));
 }else{
  a.push(r('equipment-reference-fos-post',409.6,0,60.4,1485),r('equipment-reference-fos-base',0,1400,410,28));
  for(const h of [650,1200])a.push(r('equipment-reference-fos-upper-shelf',50,1500-h,360,18));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-fos-single-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function vedboReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-vedbo-rounded-top',0,0,1600,950,` rx="${n(117/den)}"`));
 }else{
  const front=v.name==='front',w=front?1600:950;
  const joints=front?[155,1445]:[152,798],feet=front?[110,1490]:[104,846];
  a.push(l('equipment-reference-vedbo-tabletop',0,29,w,29));
  a.push(l('equipment-reference-vedbo-apron',front?177:173,99,front?1423:777,99));
  joints.forEach((c,i)=>{
   const f=feet[i]!;
   a.push(l('equipment-reference-vedbo-splayed-leg',c-29,28,f-24,746),l('equipment-reference-vedbo-splayed-leg',c+29,28,f+24,746),l('equipment-reference-vedbo-splayed-leg',f-24,746,f-22,750),l('equipment-reference-vedbo-splayed-leg',f+24,746,f+22,750));
  });
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-vedbo-white-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function tre3sReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-reference-tre3s-backguard',0,0,1200,60));
  for(const c of TRE3S_MODEL.approximateBowlCentersFromLeftMm){
   a.push(r('equipment-reference-tre3s-bowl',c-173,110,346,440),l('equipment-reference-tre3s-drain-center',c-20,285,c+20,285),l('equipment-reference-tre3s-drain-center',c,265,c,305));
  }
 }else if(v.name==='front'){
  a.push(r('equipment-tre3s-nominal-body',0,150,1200,850,nominal),r('equipment-reference-tre3s-backguard',0,0,1200,150));
  a.push(r('equipment-reference-tre3s-apron',12,151.2,1176,303.8));
  for(const c of TRE3S_MODEL.approximateFeetFromLeftMm)a.push(r('equipment-reference-tre3s-leg',c-19,455,38,545));
  for(const x of [225,725])a.push(r('equipment-reference-tre3s-slat',x,810,250,10));
 }else{
  a.push(r('equipment-tre3s-nominal-body',0,150,600,850,nominal),r('equipment-reference-tre3s-backguard',540,0,60,150));
  a.push(r('equipment-reference-tre3s-apron',20,151.2,560,303.8));
  for(const c of TRE3S_MODEL.approximateFeetFromFrontMm)a.push(r('equipment-reference-tre3s-leg',c-19,455,38,545));
  a.push(r('equipment-reference-tre3s-slat',58,810,484,10));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-tre3s-bg1000-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function bw126Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-reference-bw126-backguard',0,0,1200,60),r('equipment-reference-bw126-flat-deck',0,65,1200,530));
 }else if(v.name==='front'){
  a.push(r('equipment-bw126-nominal-body',0,150,1200,800,nominal),r('equipment-reference-bw126-backguard',0,0,1200,150),r('equipment-reference-bw126-fold',0,150,1200,40));
  for(const c of [33,1167])a.push(r('equipment-reference-bw126-leg',c-19,190,38,723),r('equipment-reference-bw126-adjuster',c-14,913,28,37));
  a.push(r('equipment-reference-bw126-shelf',14,750,1172,30));
 }else{
  a.push(r('equipment-bw126-nominal-body',0,150,600,800,nominal),r('equipment-reference-bw126-backguard',540,0,60,150),r('equipment-reference-bw126-fold',0,150,600,40));
  for(const c of [30,525])a.push(r('equipment-reference-bw126-leg',c-19,190,38,723),r('equipment-reference-bw126-adjuster',c-14,913,28,37));
  a.push(r('equipment-reference-bw126-shelf',11,750,533,30));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-bw126-bg950-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

/** Closed only, dashed independent static shape cues. No open motion envelope,
 * no hidden functional parts, no safety or installation dimensions. */
function checkoutCutawayReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den,a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect('equipment-reference-cutaway-'+role,X(x),Y(y),w/den,h/den,e);
 if(v.name==='top'){
  // Local staff front down on standalone projection. Split and cap D80 are independent estimated model details.
  a.push(r('high-top',0,0,610,600,approx),r('rear-cap',610.1,0,589.9,80,approx),r('low-top',610.1,21.1,567.8,578.9,approx));
 }else if(v.name==='front'){
  // Staff-facing left high/right low; upper cap behind low top in projection. Source FL and thickness, estimated widths.
  a.push(r('high-top',0,0,610,30,approx+' data-reference-kind="source-height-thickness-estimated-width"'),r('rear-cap',610.1,0,589.9,30,approx),r('low-top',610.1,150,567.8,30,approx+' data-reference-kind="source-fl750-thickness30"'));
  a.push(r('closed-drawer',23,32,566,130,approx),r('closed-drawer',611,182,566,130,approx),r('plinth',3,830,1194,70,approx));
  a.push(r('shelf',22,350,568,20,approx),r('shelf',22,590,568,20,approx),r('shelf',610,590,568,20,approx));
  a.push(r('partition',590,30,20,800,approx));
 }else{
  // Right side: projected internal low top drawn as estimated interior reference, not a visibility/hidden-line claim.
  a.push(r('rear-cap',520,0,80,30,approx),r('low-top',0,150,578.9,30,approx),r('plinth',21,830,558,70,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-cutaway-v0.1.0-source-and-estimated-reference" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}
function nkb120ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den,a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const counter='equipment-reference-nkb120-counter',tray='equipment-reference-nkb120-tray',door='equipment-reference-nkb120-sliding-door',frame='equipment-reference-nkb120-open-back-frame',wheel='equipment-reference-nkb120-caster';
 if(v.name==='top'){
  // Front is down on standalone top view; position estimated, D320 source.
  a.push(r(counter,0,0,1200,600),r(tray,40,60,1120,320,approx+' data-reference-kind="stacked-two-d320-boxes"'));
  for(const x of [4,1144])a.push(r(frame,x,10,52,49,approx));
  a.push(r(door,51,564.5,562,18,approx),r(door,587,541.5,562,18,approx));
 }else if(v.name==='front'){
  a.push(r(counter,0,900,1200,30,approx+' data-reference-kind="top-fl600-source-thickness-estimated"'));
  for(const x of [4,1144])a.push(r(frame,x,0,52,899.5,approx));
  a.push(r(frame,56.5,6,1087,42,approx));
  for(const z of [1000,1400])a.push(r(tray,40,1500-z-30,1120,45,approx+' data-reference-kind="example-tray-floor-fl-estimated"'));
  a.push(r(door,51,971,562,358,approx),r(door,587,971,562,358,approx));
  for(const x of [100,1100])a.push(r(wheel,x-19,1430,38,70,approx+' data-reference-kind="estimated-caster-dia70-front-projection"'));
 }else{
  a.push(r(counter,0,900,600,30,approx+' data-reference-kind="top-fl600-source-thickness-estimated"'),r(frame,541,0,49,899.5,approx));
  for(const z of [1000,1400])a.push(r(tray,220,1500-z-30,320,45,approx+' data-reference-kind="source-d320-estimated-fl"'));
  a.push(r(door,17.5,971,18,358,approx),r(door,40.5,971,18,358,approx));
  for(const x of [90,510])a.push(r(wheel,x-35,1430,70,70,approx+' data-reference-kind="estimated-caster-dia70-side-projection"'));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-nkb120-v0.1.1-source-and-estimated-reference" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}
function vtb20ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den,a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const body='equipment-reference-vtb20-body',outlet='equipment-reference-vtb20-outlet',rear='equipment-reference-vtb20-rear-estimate',button='equipment-reference-vtb20-button',display='equipment-reference-vtb20-display',foot='equipment-reference-vtb20-foot',currency='equipment-reference-vtb20-currency';
 if(v.name==='top'){
  a.push(r(body,0,10,600,300),r(outlet,32,310,330,50,approx+' data-reference-kind="front-source-bracket-schematic-housing"'),r(rear,283,0,34,10,approx+' data-reference-kind="rear-projection-estimated"'));
 }else if(v.name==='front'){
  a.push(r(body,0,0,600,1570),r(display,365,86,182,54,approx+' data-reference-kind="OFF"'),r(currency,420,198,119,57,approx),r(currency,356,202,36,36,approx),r(outlet,32,815,330,195,approx));
  for(const x of [49,205])a.push(r(outlet,x,860,139,115,approx+' data-reference-kind="static-empty-blind-recess"'));
  for(const x of [35,565])a.push(r(foot,x-16,1570,32,30,approx+' data-reference-kind="foot-position-estimated"'));
  const key=(x:number,z:number)=>a.push(r(button,x+300-26,1600-z-21,52,42,approx+' data-reference-kind="fixed-static-key-schematic"'));
  for(let row=0;row<2;row++)for(let col=0;col<4;col++)key(-227+60*col,1320+51*row);
  for(let row=0;row<7;row++)for(let col=0;col<8;col++)key(-227+60*col,940+55*row);
 }else{
  a.push(r(body,50,0,300,1570),r(outlet,0,815,50,195,approx+' data-reference-kind="front-source-bracket-schematic-housing"'),r(rear,350,390,10,40,approx+' data-reference-kind="rear-projection-estimated"'));
  for(const x of [75,325])a.push(r(foot,x-16,1570,32,30,approx+' data-reference-kind="foot-position-estimated"'));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-vtb20-v0.1.1-estimated-envelope" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}
function mpr3ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const cage='equipment-reference-mpr3-cage',rod='equipment-reference-mpr3-rod',deck='equipment-reference-mpr3-deck',grate='equipment-reference-mpr3-grate',bar='equipment-reference-mpr3-closed-bar',wheel='equipment-reference-mpr3-wheel',fork='equipment-reference-mpr3-fork';
 if(v.name==='top'){
  a.push(r(deck,32.5,15,792,626,approx+' data-reference-kind="schematic-open-grate-not-support"'),
   l(cage,16,15.5,841,15.5),l(cage,16,15.5,16,640.5),l(cage,841,15.5,841,640.5),
   l(bar,33.5,640,823.5,640,approx+' data-reference-kind="overhead-static-reference"'));
  for(let i=1;i<5;i++)a.push(l(grate,32.5+792*i/5,15,32.5+792*i/5,641,approx));
  for(let i=1;i<4;i++)a.push(l(grate,32.5,15+626*i/4,824.5,15+626*i/4,approx));
 }else if(v.name==='front'){
  a.push(r(deck,3.5,1488,850,22),l(cage,16,0,16,1488,approx),l(cage,841,0,841,1488,approx),l(cage,16,12.5,841,12.5,approx),l(bar,33.5,444.2,823.5,444.2,approx+' data-reference-kind="closed-static-source-fl"'));
  for(const x of [128.5,278.5,428.5,578.5,728.5])a.push(l(rod,x,25.5,x,1488,approx));
  for(const z of [717,1212])a.push(l(cage,16,1700-z,841,1700-z,approx));
  for(const x of [78.5,778.5])a.push(r(wheel,x-75,1550,150,150,' rx="'+n(75/den)+'"'+approx+' data-reference-kind="static-wheel-diameter-not-sweep"'),r(fork,x-20,1510,40,115,approx));
 }else{
  a.push(r(deck,3,1488,650,22),l(cage,15.5,0,15.5,1488,approx),l(cage,115.5,12.5,115.5,1488,approx),l(cage,640.5,12.5,640.5,1488,approx),l(cage,115.5,12.5,640.5,12.5,approx),r(bar,10,438.2,12,12,approx+' data-reference-kind="closed-static-source-fl"'));
  for(const x of [203,353,503])a.push(l(rod,x,25.5,x,1488,approx));
  for(const z of [577,942,1307])a.push(l(cage,115.5,1700-z,640.5,1700-z,approx));
  for(const x of [70,586])a.push(r(wheel,x-15,1550,30,150,approx+' data-reference-kind="static-wheel-projection-not-sweep"'),r(fork,x-27,1510,54,115,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mpr3-cage-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mrs060ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const body='equipment-reference-mrs060-body',rear='equipment-reference-mrs060-rear',front='equipment-reference-mrs060-front',door='equipment-reference-mrs060-door',glass='equipment-reference-mrs060-glass',shelf='equipment-reference-mrs060-shelf',feet='equipment-reference-mrs060-foot',cap='equipment-reference-mrs060-cap',handle='equipment-reference-mrs060-handle';
 if(v.name==='top'){
  a.push(r(body,1,50,600,600),r(rear,0,0,602,50,approx+' data-reference-kind="projection-envelope-only"'),r(front,0,650,602,93.5,approx+' data-reference-kind="projection-envelope-only"'),l(door,1,697.5,601,697.5));
 }else if(v.name==='front'){
  a.push(r(cap,0,0,602,39,approx),r(door,8,39,586,1126,approx),r(glass,37,66,528,1072,approx+' data-reference-kind="single-visual-proxy"'),r(body,1,1165,600,325,approx),r(handle,14,220,18,360,approx));
  for(const z of [450,605,760,890,1020,1150])a.push(l(shelf,56,1500-z,546,1500-z,approx+' data-reference-kind="shelf-fl-estimated-width-source"'));
  for(const x of [31,571])a.push(r(feet,x-13,1490,26,10,approx));
 }else{
  a.push(r(body,93.5,39,600,1451,approx),r(front,0,0,93.5,1500,approx+' data-reference-kind="projection-envelope-only"'),r(rear,693.5,0,50,1500,approx+' data-reference-kind="projection-envelope-only"'),r(door,46,39,47.5,1126,approx),r(cap,46,0,647.5,39,approx));
  for(const x of [139.5,647.5])a.push(r(feet,x-13,1490,26,10,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mrs060-closed-six-shelf-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mihl10ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const body='equipment-reference-mihl10-body',plate='equipment-reference-mihl10-plate',guard='equipment-reference-mihl10-guard',cap='equipment-reference-mihl10-cap',feet='equipment-reference-mihl10-foot',proj='equipment-reference-mihl10-projection',control='equipment-reference-mihl10-control';
 if(v.name==='top'){
  a.push(r(body,0,0,600,750),r(proj,0,750,600,15,approx+' data-reference-kind="estimated-projection-envelope-only"'),r(guard,0,0,600,60,approx),r(plate,50,115,500,500));
  for(const rad of [177,222])for(let i=0;i<24;i++){const u=i*Math.PI/12,w=(i+1)*Math.PI/12;a.push(l('equipment-reference-mihl10-ring',300+rad*Math.cos(u),365+rad*Math.sin(u),300+rad*Math.cos(w),365+rad*Math.sin(w),approx+' data-reference-kind="estimated-inactive-marking"'));}
 }else if(v.name==='front'){
  a.push(r(body,0,875,600,300),r(guard,0,125,600,750),r(cap,82.5,0,435,125,approx),r(control,188,920,224,85,approx),r(control,92,1061,416,90,approx));
  for(const x of [57,543])a.push(r(feet,x-20,1175,40,150,approx));
 }else{
  a.push(r(body,15,875,750,300),r(proj,0,875,15,300,approx+' data-reference-kind="estimated-projection-envelope-only"'),r(guard,705,125,60,750,approx),r(cap,705,0,60,125,approx));
  for(const x of [113,706])a.push(r(feet,x-20,1175,40,150,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mihl10-static-off-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mbk4ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const top='equipment-reference-mbk4-top',rail='equipment-reference-mbk4-rail',open='equipment-reference-mbk4-right-open-bay',hidden='equipment-reference-mbk4-hidden-divider',feet='equipment-reference-mbk4-foot';
 if(v.name==='top'){
  a.push(r(top,0,0,770,645),l(hidden,467,0,467,645,approx+' data-reference-kind="occluded-under-top"'));
 }else if(v.name==='front'){
  a.push(r(top,0,0,770,40),r(open,467,40,253,660,approx),r('equipment-reference-mbk4-left-open-bay',50,40,367,660,approx));
  for(const x of [50.2,388.8])for(let i=0;i<7;i++)a.push(r(rail,x,650-i*88,28,1.2,approx+' data-reference-kind="rail-projection-estimated"'));
  for(const x of [60,710])a.push(r(feet,x-12,725,24,125,approx));
 }else{
  a.push(r(top,0,0,645,40),r('equipment-reference-mbk4-side-closed-panel',0,40,645,685,approx));
  for(const x of [60,585])a.push(r(feet,x-12,725,24,125,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mbk4-stand-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mrycl06ReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const body='equipment-mrycl06-nominal-body',lid='equipment-reference-mrycl06-closed-shutter',lift='equipment-reference-mrycl06-lift',ex='equipment-reference-mrycl06-exhaust',bg='equipment-reference-mrycl06-bg',side='equipment-reference-mrycl06-side-shelf',feet='equipment-reference-mrycl06-foot';
 if(v.name==='top'){
  a.push(r(body,0,0,600,700));
  for(const x of [225,375])for(const y of [195,345,495]){
   // Each closed cover is represented by a 12-chord outline; never imply an aperture.
   for(let i=0;i<12;i++){const t=i*Math.PI/6,u=(i+1)*Math.PI/6;a.push(l(lid,x+66*Math.cos(t),y+66*Math.sin(t),x+66*Math.cos(u),y+66*Math.sin(u),approx+' data-reference-kind="closed-cover-estimated"'));}
  }
 }else if(v.name==='front'){
  a.push(r(body,0,390,600,800),l(bg,0,240,600,240),l(ex,75,45,525,45),l(side,0,340,600,340));
  a.push(l(lift,35,340,35,160,approx),l(lift,565,340,565,0,approx));
  for(const x of [100,500])a.push(r(feet,x-16,1040,32,150,approx));
 }else{
  a.push(r(body,0,390,700,800),l(bg,0,240,700,240),l(ex,0,45,700,45,approx),l(side,0,340,700,340,approx));
  for(const [x,y] of [[205,0],[355,160],[505,160]])a.push(l(lift,x,340,x,y,approx));
  for(const x of [95,662])a.push(r(feet,x-16,1040,32,150,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mrycl06-fixed-lift-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function hr120btReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const body='equipment-hr120bt-nominal-body',door='equipment-reference-hr120bt-door',grip='equipment-reference-hr120bt-grip',head='equipment-reference-hr120bt-head',feet='equipment-reference-hr120bt-foot';
 if(v.name==='top'){
  a.push(r(body,0,0,1200,650),r(grip,0,650,1200,33,approx+' data-reference-kind="projection-envelope-only"'));
 }else if(v.name==='front'){
  // Four distinct source rectangles. Grip shape/position and head control detail are illustrative.
  for(const x of [25,612])for(const y of [340,1066])a.push(r(door,x,y,563,706));
  a.push(r(head,0,0,1200,323,approx));
  for(const x of [524,676])for(const fl of [807,1192])a.push(r(grip,x-7,1910-fl,14,302,approx));
  for(const x of [60,1140])a.push(r(feet,x-18,1820,36,90,approx));
 }else{
  a.push(r(body,33,0,650,1910,approx),r(grip,0,0,33,1910,approx+' data-reference-kind="projection-envelope-only"'));
  for(const fl of [807,1192])a.push(r(grip,0,1910-fl,33,302,approx));
  for(const x of [143,623])a.push(r(feet,x-18,1820,36,90,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-hr120bt-four-door-closed-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function treWtNbReferenceLines(v:View,den:number,d:TreWtNbDrawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const top='equipment-reference-tre-nb-top',panel='equipment-reference-tre-nb-panel',hidden='equipment-reference-tre-nb-hidden-panel',legs='equipment-reference-tre-nb-leg',rail='equipment-reference-tre-nb-rail';
 // Hidden underside lines are explicitly tagged and approximate. No physical surface/support inferred.
 if(v.name==='top'){
  let cursor=100;for(const p of d.slatNominals){a.push(r(hidden,cursor+.6,60,p-1.2,480,approx+' data-reference-visibility="occluded-under-worktop"'));cursor+=p;}
 }else if(v.name==='front'){
  a.push(r(top,0,0,d.width,1.2),l(top,0,40,d.width,40,approx));
  let cursor=100;for(const p of d.slatNominals){a.push(r(panel,cursor+.6,675,p-1.2,1.2,approx));cursor+=p;}
  for(const x of [33,d.width-33])a.push(r(legs,x-19,40,38,810,approx));
  a.push(l(rail,33,700,d.width-33,700,approx));
 }else{
  a.push(r(top,0,0,600,1.2),l(top,0,40,600,40,approx));
  a.push(r(panel,60,675,480,1.2,approx));
  for(const x of [52.5,547.5])a.push(r(legs,x-19,40,38,810,approx));
  a.push(l(rail,52.5,700,547.5,700,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-tre-wt-nb-static-panels-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function kzBoardReferenceLines(v:View,den:number,d:KzBoardDrawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const stage='equipment-reference-kz-board-stage',panel='equipment-reference-kz-board-panel',post='equipment-reference-kz-board-post';
 // Front view projects both black stages into one silhouette; top/side retain count.
 if(v.name==='top'){
  const ys=d.stageCount===2?[0,476]:[78];
  for(const y of ys)a.push(r(stage,26.3,y,d.insideWidth-.6,400,approx));
  for(const x of [0,d.width-26])a.push(r(post,x,d.stageCount===2?398:0,26,80));
  a.push(r(panel,31.2,d.stageCount===2?434:36,d.insideWidth-10.4,8,approx));
 }else if(v.name==='front'){
  for(const x of [0,d.width-26])a.push(r(post,x,0,26,1090,approx));
  a.push(r(panel,31.2,22,d.insideWidth-10.4,1053,approx),r(stage,26.3,1090,d.insideWidth-.6,18,approx));
 }else{
  for(const x of d.stageCount===2?[0,476]:[0])a.push(r(stage,x,1090,400,18,approx));
  a.push(r(post,398,0,80,1090,approx),r(panel,434,22,8,1053,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-kz-solid-board-floor-stage-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function sar350tvcReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const shelf='equipment-reference-sar350-shelf',deck='equipment-reference-sar350-deck',glass='equipment-reference-sar350-glass',frame='equipment-reference-sar350-frame',shade='equipment-reference-sar350-shade',wheel='equipment-reference-sar350-wheel';
 if(v.name==='top'){
  // Canopy above, internal references only; shelf W840 and position are modeled estimates, source D300 / projection305.
  a.push(r(deck,22.5,144.5,845,395,approx),r(shelf,25,144.5,840,300,approx),l(shelf,25,449.5,865,449.5,approx));
  a.push(l(glass,22.5,154.2,22.5,589.8,approx),l(glass,867.5,154.2,867.5,589.8,approx));
  a.push(l(shade,20,528,870,528,approx));
 }else if(v.name==='front'){
  a.push(r(frame,0,0,890,100,approx),r(frame,0,1000,890,455,approx));
  for(const fl of [710,920,1130])a.push(r(shelf,25,1500-fl,840,25,approx));
  a.push(l(deck,22.5,1015,867.5,1015),l(deck,0,1000,890,1000));
  a.push(l(shade,20,128,870,128,approx));
  // Castor center marks and estimated wheel section, not installation clearance.
  for(const x of [70,820])a.push(r(wheel,x-9,1460,18,40,approx));
 }else{
  a.push(r(frame,0,0,600,150,approx),r(frame,456,150,144,865,approx));
  a.push(r(glass,10.2,150.4,435.6,849.3,approx));
  for(const fl of [710,920,1130]){
   a.push(r(shelf,155.5,1500-fl,300,5,approx),r(shelf,150.5,1500-fl,5,25,approx));
  }
  a.push(r(deck,60.5,1015,395,9.8,approx),l(deck,0,1000,60.5,1000));
  for(const x of [153,491])a.push(r(wheel,x-20,1460,40,40,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-sar350tvc-open-empty-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function bs096BgReferenceLines(v:View,den:number,d:Bs096Drawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const bg='equipment-reference-bs096-bg',bowl='equipment-reference-bs096-bowl',drain='equipment-reference-bs096-drain',deck='equipment-reference-bs096-deck',legs='equipment-reference-bs096-leg',shelf='equipment-reference-bs096-shelf';
 if(v.name==='top'){
  a.push(r(bg,0,0,900,60));
  for(const [i,x] of (d.bowlCount===1?[40]:[40,465]).entries())a.push(r(bowl,x,100,d.bowlWidth,460,` data-bowl-index="${i+1}" data-reference-width-mm="${d.bowlWidth}" data-reference-depth-mm="460" rx="${n(12/den)}"`));
  // Source Ø186 reference outline, 16 linear chord approximation; not physical drain throat or pipe spec.
  for(const x of d.drainCenters)for(let i=0;i<16;i++){
   const ang=i*2*Math.PI/16,next=(i+1)*2*Math.PI/16;
   a.push(l(drain,x+93*Math.cos(ang),245+93*Math.sin(ang),x+93*Math.cos(next),245+93*Math.sin(next),approx));
  }
 }else if(v.name==='front'){
  a.push(r('equipment-bs096-nominal-body',0,150,900,800,approx),l(deck,0,150,900,150),r(bg,0,0,900,150));
  for(const x of d.bowlCount===1?[40]:[40,465])a.push(r(bowl,x,150,d.bowlWidth,250,approx));
  for(const x of [33,867])a.push(r(legs,x-19,425,38,525,approx));
  a.push(l(shelf,52,750,848,750,approx));
 }else{
  a.push(r('equipment-bs096-nominal-body',0,150,600,800,approx),l(deck,0,150,540,150),r(bg,540,0,60,150));
  a.push(r(bowl,40,150,460,250,approx));
  for(const x of [30,515])a.push(r(legs,x-19,425,38,525,approx));
  a.push(l(shelf,49,750,496,750,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-bs096-bg950-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function checkoutSmalltopReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const top='equipment-reference-smalltop-planes',storage='equipment-reference-smalltop-storage',details='equipment-reference-smalltop-approx';
 // Top front = lower side; right view front = left. Model front is staff side.
 // FL90..738 and drawer face sizes/placement inferred, not maker machining dimensions.
 if(v.name==='top'){
  a.push(r(top,0,0,1200,200,approx),r(details,22,21,1156,579,approx));
 }else if(v.name==='front'){
  a.push(r(top,0,0,1200,30,approx),r(top,22,200,1156,30,approx),r(storage,22,362,1156,648,approx));
  a.push(r(details,23.5,231.5,575,108.5,approx),r(details,601.5,231.5,575,108.5,approx),r(details,883,280,12,12,approx),l(details,3,1030,1197,1030,approx));
 }else{
  a.push(r(top,400,0,200,30),r(top,0,200,579,30,approx),r(storage,0,362,579,648,approx),l(details,20,1030,579,1030,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-smalltop-open-closed-drawer-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mgf18kReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x:number,y:number,x2:number,y2:number,e='')=>line(role,X(x),Y(y),X(x2),Y(y2),e);
 const o='equipment-reference-mgf18k-outline',t='equipment-reference-mgf18k-tank',c='equipment-reference-mgf18k-chimney',aRole='equipment-reference-mgf18k-approx';
 if(v.name==='top'){
  // Source W390×D440 opening; lower D/position and heat-pipe shape are visual estimates.
  a.push(r(t,20,80,390,440),r(aRole,30,90,370,420,approx),l(c,0,59,430,59,approx));
  for(const x of [44.5,172.5,300.5])a.push(r(aRole,x,106,85,290,approx));
 }else if(v.name==='front'){
  a.push(r('equipment-mgf18k-nominal-body',0,215,430,800,approx),l(c,0,65,430,65));
  a.push(r(aRole,16.5,470,397,140,approx),l(o,0,865,430,865,approx),r(aRole,42,740,346,243,approx));
  for(const x of [3,407])a.push(r(aRole,x,865,20,150,approx));
 }else{
  a.push(r('equipment-mgf18k-nominal-body',0,215,600,800,approx));
  a.push(l(c,541,65,600,65),l(c,541,65,541,215,approx),l(c,541,27,580,0,approx),l(c,580,0,600,22,approx),l(c,541,27,541,65,approx));
  a.push(l(o,40,865,587,865,approx));
  for(const x of [30,577])a.push(r(aRole,x,865,20,150,approx));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mgf18k-empty-closed-controls-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function as25cReferenceLines(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[];
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const o='equipment-reference-as25c-outline',b='equipment-reference-as25c-bowl',g='equipment-reference-as25c-guard';
 if(v.name==='front'){
  a.push(r(b,43,335,480,6),r(b,60,341,446,270),l(b,60,611,108,635),l(b,108,635,458,635),l(b,458,635,506,611));
  a.push(l(g,49,327,146,232),l(g,146,232,420,232),l(g,420,232,517,327),l(g,49,327,517,327));
  a.push(l(o,128,230,128,131),l(o,128,131,164,0),l(o,164,0,402,0),l(o,402,0,438,131),l(o,438,131,438,230),r(o,182,33,202,74),r(o,106,664,354,347));
  a.push(r(o,0,1036,90,19),r(o,476,1036,90,19));
 }else if(v.name==='right'){
  a.push(r(b,0,335,480,6),r(b,17,341,446,270),l(b,17,611,65,635),l(b,65,635,415,635),l(b,415,635,463,611));
  a.push(l(g,6,327,103,232),l(g,103,232,377,232),l(g,377,232,474,327),l(g,6,327,474,327));
  a.push(l(o,293.5,230,278.5,131),l(o,278.5,131,350.5,0),l(o,350.5,0,793.5,0),l(o,793.5,0,847,153),l(o,847,153,847,230),r(o,487,230,332,434));
  a.push(l(o,129.5,664,814.5,664),l(o,814.5,664,814.5,1011),l(o,814.5,1011,65.5,1011),l(o,65.5,1011,129.5,664));
  a.push(r(o,164.5,1036,90,19),r(o,715.5,1036,90,19));
 }else{
  // Top view front toward bottom. Only exposed front arc; avoid drawing through head.
  for(let i=0;i<12;i++){
   const a0=Math.PI*i/12,a1=Math.PI*(i+1)/12;
   a.push(l(b,283+240*Math.cos(a0),607+240*Math.sin(a0),283+240*Math.cos(a1),607+240*Math.sin(a1)));
   a.push(l(g,283+234*Math.cos(a0),607+234*Math.sin(a0),283+234*Math.cos(a1),607+234*Math.sin(a1)));
  }
  a.push(r(o,128,0,310,553));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-as25c-closed-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function checkoutProoferReferenceLines(v:View,den:number,d:CheckoutProoferDrawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[],approx=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(role:string,x:number,y:number,w:number,h:number,e='')=>rect(role,X(x),Y(y),w/den,h/den,e);
 const l=(role:string,x1:number,y1:number,x2:number,y2:number,e='')=>line(role,X(x1),Y(y1),X(x2),Y(y2),e);
 if(d.type==='checkout'){
  // Catalog H900 / reference H910 conflict: no spatial H900 body line, since the
  // location of the +10 difference is not source-confirmed. Show H910 envelope only.
  if(v.name==='front'){
   a.push(l('equipment-reference-checkout-flat-top-thickness',0,30,1200,30));
   a.push(r('equipment-reference-checkout-flat-open-approx-placement',22.5,163,1155,647,approx));
   // Closed drawer count 2 is sourced; exterior extent and seam are schematic.
   for(const x of [22.5,601.5])a.push(r('equipment-reference-checkout-flat-approx-drawer-front',x,32,576,131,approx));
  }else if(v.name==='right')a.push(l('equipment-reference-checkout-flat-top-thickness',0,30,600,30));
 }else{
  // MBKH p1 source case D645, front projection 35. Rails are interior and not
  // drawn through the closed panel. Leg center pitch takes precedence over the
  // inconsistent 55+663+55=773 source chain; 53.5 offsets explicit.
  if(v.name==='top')a.push(r('equipment-checkout-proofer-nominal-body',0,0,770,645,approx));
  if(v.name==='right')a.push(r('equipment-checkout-proofer-nominal-body',35,0,645,1000,approx));
  if(v.name==='front'||v.name==='right'){
   const x0=v.name==='front'?0:35,x1=v.name==='front'?770:680;
   a.push(l('equipment-reference-mbkh-source-top-datum',x0,45,x1,45),l('equipment-reference-mbkh-source-door-band-datum',x0,835,x1,835),l('equipment-reference-mbkh-source-foot-height',x0,875,x1,875));
   for(const x of v.name==='front'?[53.5,716.5]:[129,625])a.push(l('equipment-reference-mbkh-source-foot-center',x,875,x,1000));
  }
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-checkout-proofer-static" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1">'+a.join('')+'</g>';
}

function bwWidthReferenceLines(v:View,den:number,d:BwWidthDrawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x1:number,y1:number,x2:number,y2:number,extra='')=>line(role,X(x1),Y(y1),X(x2),Y(y2),extra);
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-reference-bw-width-backguard',0,0,d.width,60),r('equipment-reference-bw-width-flat-deck',0,65,d.width,530,nominal));
 }else{
  const span=v.name==='front'?d.width:d.depth,feet=v.name==='front'?[33,d.width-33]:[30,525];
  a.push(r('equipment-bw-width-nominal-body',0,150,span,800,nominal),r('equipment-reference-bw-width-backguard',v.name==='front'?0:540,0,v.name==='front'?span:60,150),r('equipment-reference-bw-width-fold',0,150,span,40));
  // Source leg diameter and pitch; vertical endpoints are schematic only,
  // so neither feet/adjusters nor leg length is depicted as exact geometry.
  for(const c of feet)for(const x of [c-19,c+19])a.push(l('equipment-reference-bw-width-leg-width-datum',x,190,x,950));
  a.push(l('equipment-reference-bw-width-shelf-height-datum',0,750,span,750));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-width-specific-bw-static" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1">'+a.join('')+'</g>';
}

function refrigerationReferenceLines(v:View,den:number,d:StrictRefrigerationDrawing):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const nominalDotted=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const r=(x:number,y:number,w:number,h:number)=>rect('equipment-refrigeration-nominal-body',X(x),Y(y),w/den,h/den,nominalDotted);
 // Top has local front at bottom; right side local front at left.
 // Conservatively mark the nominal body, not an invented protruding component.
 const a=v.name==='top'?[r(0,0,d.width,d.bodyDepth)]:v.name==='right'?[r(d.projection,0,d.bodyDepth,d.height)]:[];
 const ln=(role:string,x1:number,y1:number,x2:number,y2:number,extra='')=>line(role,X(x1),Y(y1),X(x2),Y(y2),extra);
 if(v.name==='front'){
  if(d.model==='HRF-120BT3'){
   // D39099, source elevations FL138..844 / FL864..1570.
   // Door width 563; left/right 25 and middle gap 24.
   for(const x of [25,612])for(const topFL of [844,1570])
    a.push(rect('equipment-reference-hrf120-source-door',X(x),Y(d.height-topFL),563/den,706/den));
   a.push(ln('equipment-reference-hrf120-source-panel-base',0,d.height-1587,d.width,d.height-1587));
   a.push(ln('equipment-reference-refrigeration-source-foot-height',0,d.height-90,d.width,d.height-90));
  }else if(d.model==='RT-150MNCJ'){
   // D38330: exact closed door envelope and source height/foot center datums.
   for(const x of [312,910])a.push(rect('equipment-reference-rt150-source-door',X(x),Y(d.height-752),570/den,623/den));
   a.push(ln('equipment-reference-rt150-source-worktop',0,40,d.width,40));
   a.push(ln('equipment-reference-refrigeration-source-foot-height',0,d.height-100,d.width,d.height-100));
   for(const x of [319,1439])a.push(ln('equipment-reference-rt150-source-foot-center',x,d.height-100,x,d.height));
  }else{
   // D27314: known horizontal width positions and height datums.
   // Vertical line endpoints are schematic: do not certify glass opening height.
   a.push(ln('equipment-reference-rts90-source-worktop',0,40,d.width,40));
   a.push(ln('equipment-reference-refrigeration-source-foot-height',0,d.height-100,d.width,d.height-100));
   for(const x of [220,849])a.push(ln('equipment-reference-rts90-source-width-datum',x,40,x,d.height-100));
   // Two sliding panes are source-confirmed, their seam coordinate is not.
   a.push(ln('equipment-reference-rts90-approximate-glass-seam',220+629/2,40,220+629/2,d.height-100,' stroke="#8a5a20" stroke-dasharray=".5 1"'));
  }
 }
 if(v.name==='right'&&d.model==='RT-150MNCJ'){
  for(const x of [142,565])a.push(ln('equipment-reference-rt150-source-foot-center',x,d.height-100,x,d.height));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-refrigeration-envelope" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1">'+a.join('')+'</g>';
}

function ft90Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-ft90-nominal-body',0,0,900,600,nominal),l('equipment-reference-ft90-handle',652,622,838,622));
 }else if(v.name==='front'){
  a.push(l('equipment-reference-ft90-worktop',0,40,900,40),r('equipment-reference-ft90-left-machinery',1,44,295,655),r('equipment-reference-ft90-filter',21,402,255,272),r('equipment-reference-ft90-display',26,95,245,68),r('equipment-reference-ft90-door',310,46,570,623),r('equipment-reference-ft90-handle',652,77,186,26));
  for(const c of [48,320,341,839])a.push(r('equipment-reference-ft90-foot',c-16,700,32,100));
 }else{
  a.push(r('equipment-ft90-nominal-body',26,0,600,800,nominal),l('equipment-reference-ft90-worktop',26,40,626,40),r('equipment-reference-ft90-handle',0,77,26,26));
  for(const c of [142,407,565])a.push(r('equipment-reference-ft90-foot',c-16,700,32,100));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-ft90-handle626-near-v0.1.4" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function h80Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const a:string[]=[];
 if(v.name==='front'){
  a.push(r('equipment-reference-h80-side-panel',0,0,18,2000),r('equipment-reference-h80-side-panel',782,0,18,2000),r('equipment-reference-h80-frame-plate',18,0,764,18),r('equipment-reference-h80-frame-plate',18,1982,764,18));
  for(const [i,z] of H80_MODEL.approximateShelfTopFLMm.entries()){const w=i===0?764:763;a.push(r('equipment-reference-h80-shelf',(800-w)/2,2080-z,w,18));}
  for(const [i,z] of H80_MODEL.approximateDrawerBottomFLMm.entries()){const h=i===0?214:140;a.push(r('equipment-reference-h80-drawer-front',22.5,2080-z-h,755,h));}
  for(const c of [50,750])a.push(r('equipment-reference-h80-foot',c-15,2000,30,80));
 }else if(v.name==='right'){
  a.push(r('equipment-reference-h80-frame-side',0,0,405,2000));
  for(const c of [46.5,358.5])a.push(r('equipment-reference-h80-foot',c-15,2000,30,80));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-metod-h80-5-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function okamura6hReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-6h-top-deck',40,0,1160,450));
  for(const x of [0,1200])for(const y of [0,410])a.push(r('equipment-reference-6h-post',x,y,40,40));
 }else if(v.name==='front'){
  for(const x of [0,1200])a.push(r('equipment-reference-6h-post',x,0,40,2100));
  for(const z of OKAMURA6H_MODEL.approximateShelfTopFLMm)a.push(r('equipment-reference-6h-shelf',40,2100-z,1160,38));
 }else{
  for(const x of [0,410])a.push(r('equipment-reference-6h-post',x,0,40,2100));
  for(const z of OKAMURA6H_MODEL.approximateShelfTopFLMm)a.push(r('equipment-reference-6h-shelf',0,2100-z,450,38));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-okamura-6h75lg-single1240-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function epdReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-epd-stage',6,20.2,888,423.8));
  a.push(l('equipment-reference-epd-glass-pane',0,447,900,447),l('equipment-reference-epd-glass-pane',3,6,3,444),l('equipment-reference-epd-glass-pane',897,6,897,444),l('equipment-reference-epd-rear-pane',6,9,457,9),l('equipment-reference-epd-rear-pane',443,16,894,16));
  a.push(l('equipment-reference-epd-off-light-bar',27,404,873,404));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-epd-waist',0,284,900,576),r('equipment-reference-epd-glass-pane',0,6.2,900,277.8),l('equipment-reference-epd-stage',6,278,894,278),l('equipment-reference-epd-glass-roof',0,6,900,6));
  a.push(r('equipment-reference-epd-off-light-bar',27,33,846,12));
  for(const c of [31,869])a.push(r('equipment-reference-epd-off-light-stand',c-4,41,8,236.8));
  for(const c of [64,836])a.push(r('equipment-reference-epd-caster',c-9,862,18,38));
 }else{
  a.push(r('equipment-reference-epd-waist',0,284,450,576),r('equipment-reference-epd-glass-pane',6,6.2,438,277.8),l('equipment-reference-epd-stage',6,278,429.8,278),l('equipment-reference-epd-glass-roof',0,6,450,6));
  a.push(r('equipment-reference-epd-off-light-bar',40,33,12,12),r('equipment-reference-epd-off-light-stand',42,41,8,236.8));
  for(const c of [60,390])a.push(r('equipment-reference-epd-caster',c-19,862,38,38));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-epd0945c-m-closed-near-v0.1.3" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function byfpReference(v:View,den:number):string{
 if(v.name!=='top')return '';
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[r('equipment-reference-byfp-intake',125,125,370,370),r('equipment-reference-byfp-outlet',130,28,360,57),r('equipment-reference-byfp-outlet',130,535,360,57),r('equipment-reference-byfp-outlet',28,130,57,360),r('equipment-reference-byfp-outlet',535,130,57,360)];
 for(const q of [199,273,347,421])a.push(l('equipment-reference-byfp-grille',q,125,q,495),l('equipment-reference-byfp-grille',125,q,495,q));
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-byfp56d-visible8-near-v0.1.2" data-view-orientation="room-facing-underside" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function kzDoubleReference(v:View,den:number,H:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[];
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 if(v.name==='top'){
  for(const y of [0,476])a.push(r('equipment-reference-kz-stage',26.2,y,873.6,400));
  for(const x of [0,900])a.push(r('equipment-reference-kz-post',x,398,26,80));
  a.push(l('equipment-reference-kz-net',26,438,900,438));
 }else if(v.name==='front'){
  for(const x of [0,900])a.push(r('equipment-reference-kz-post',x,0,26,H-110));
  a.push(r('equipment-reference-kz-stage',26.2,H-110,873.6,18));
  for(let x=38;x<=888;x+=100)a.push(l('equipment-reference-kz-net',x,25,x,H-125));
  for(let y=25;y<=H-125;y+=100)a.push(l('equipment-reference-kz-net',26,y,900,y));
 }else{
  for(const x of [0,476])a.push(r('equipment-reference-kz-stage',x,H-110,400,18));
  a.push(r('equipment-reference-kz-post',398,0,80,H-110),l('equipment-reference-kz-net',438,25,438,H-125));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-kz-double-net-empty-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1">'+a.join('')+'</g>';
}

function zapA25706Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-zap-base',25,45,875,450),r('equipment-reference-zap-price-rail',12.5,495,900,20),r('equipment-reference-zap-post',0,0,25,45),r('equipment-reference-zap-post',900,0,25,45),l('equipment-reference-zap-mesh',25.3,22.95,899.7,22.95));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-zap-post',0,0,25,1200),r('equipment-reference-zap-post',900,0,25,1200),r('equipment-reference-zap-base',25,1090,875,18),r('equipment-reference-zap-price-rail',12.5,1090,900,25),r('equipment-reference-zap-mesh',25.3,15.2,874.4,1056.6),r('equipment-reference-zap-frame-rail',25,0,875,15),r('equipment-reference-zap-frame-rail',25,1072,875,16));
  for(let i=1;i<7;i++){const x=25.3+874.4*i/7,y=15.2+1056.6*i/7;a.push(l('equipment-reference-zap-grid',x,15.2,x,1071.8),l('equipment-reference-zap-grid',25.3,y,899.7,y));}
 }else{
  a.push(r('equipment-reference-zap-post',470,0,45,1200),r('equipment-reference-zap-base',20,1090,450,18),r('equipment-reference-zap-price-rail',0,1090,20,25),r('equipment-reference-zap-base-beam',42.5,1108,427.5,76));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-zap-a25706-single-mesh-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function agvReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-agv-nominal-body',0,0,423,460,nominal),l('equipment-reference-agv-handle',9.5,470.375,25.5,470.375));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-agv-lower-unit',0,868,423,464),r('equipment-reference-agv-top-cap',0,0,423,32),r('equipment-reference-agv-glass-front',37.2,59.2,348.6,784.6),r('equipment-reference-agv-handle',9.5,494,16,160));
  for(const z of AGV_MODEL.approximateShelfTopFLMm)a.push(l('equipment-reference-agv-shelf',53,1378-z,370,1378-z));
  for(const c of [36.5,386.5])a.push(r('equipment-reference-agv-caster',c-9,1332,18,46));
 }else{
  a.push(r('equipment-agv-nominal-body',14.5,0,460,1378,nominal),r('equipment-reference-agv-lower-unit',14.5,868,460,464),r('equipment-reference-agv-top-cap',14.5,0,460,32),r('equipment-reference-agv-glass-side',44.7,32.2,395.1,824.6),r('equipment-reference-agv-opaque-rear',449.2,32.2,25.3,835.8),r('equipment-reference-agv-handle',0,494,14.5,160));
  for(const z of AGV_MODEL.approximateShelfTopFLMm)a.push(l('equipment-reference-agv-shelf',53.25,1378-z,420.25,1378-z));
  for(const c of [92.5,434.5])a.push(r('equipment-reference-agv-caster',c-18,1332,36,46));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-agvg390x-handle4745-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function ssc05msdReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-ssc-nominal-body',60,0,680,560,nominal),r('equipment-reference-ssc-handle',254,604.5,60,20.5),r('equipment-reference-ssc-valve',0,452.5,59.8,25));
  a.push(r('equipment-reference-ssc-top-cap',166,21,38,38,` rx="${n(19/den)}"`),r('equipment-reference-ssc-top-cap',102,19.5,16,16,` rx="${n(8/den)}"`));
 }else if(v.name==='front'){
  a.push(r('equipment-ssc-nominal-body',60,30,680,685,nominal),r('equipment-reference-ssc-body',60,30,680,595),r('equipment-reference-ssc-front-glass',365.2,125.2,272.6,344.6,` rx="${n(19.8/den)}"`),r('equipment-reference-ssc-control',107.2,86.2,87.6,306.6),r('equipment-reference-ssc-handle',254,232,60,179));
  a.push(r('equipment-reference-ssc-valve',0,561,59.8,32),r('equipment-reference-ssc-top-cap',166,0,38,30),r('equipment-reference-ssc-top-cap',102,10,16,20));
  for(const z of [371,507])a.push(l('equipment-reference-ssc-grid',365.2,715-z,637.8,715-z));
  for(const c of [125,675])a.push(r('equipment-reference-ssc-foot',c-25,625,50,90));
 }else{
  a.push(r('equipment-ssc-nominal-body',65,30,560,685,nominal),r('equipment-reference-ssc-body',65,30,560,595),r('equipment-reference-ssc-handle',0,232,20.5,179));
  a.push(r('equipment-reference-ssc-top-cap',566,0,38,30),r('equipment-reference-ssc-top-cap',589.5,10,16,20));
  for(const c of [175,540])a.push(r('equipment-reference-ssc-foot',c-25,625,50,90));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-ssc05msd-fixed740625715-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function cimbaliM26Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-cimbali-nominal-body',0,0,604,547,nominal),r('equipment-reference-cimbali-cup-table',46,76,512,318));
  for(const x of [207,397])a.push(r('equipment-reference-cimbali-handle',x-17,520.2,34,79.8));
  for(const x of [52,307])a.push(r('equipment-reference-cimbali-rail',x,74,245,4));
 }else if(v.name==='front'){
  a.push(r('equipment-reference-cimbali-body',0,10,604,483),r('equipment-reference-cimbali-fascia',3,28,598,110),l('equipment-reference-cimbali-tray',27,368,577,368),l('equipment-reference-cimbali-rail',52,0,552,0));
  for(const x of [207,397])a.push(r('equipment-reference-cimbali-group',x-56,138,112,109),r('equipment-reference-cimbali-handle',x-17,201,34,34));
  for(const x of [132,472])a.push(r('equipment-reference-cimbali-foot',x-25,493,50,65));
 }else{
  a.push(r('equipment-cimbali-nominal-body',53,0,547,558,nominal),l('equipment-reference-cimbali-body',105,10,600,10),l('equipment-reference-cimbali-body',105,10,105,138),l('equipment-reference-cimbali-body',105,138,280,138),l('equipment-reference-cimbali-body',280,138,280,368),l('equipment-reference-cimbali-tray',73,368,279,368),l('equipment-reference-cimbali-body',73,368,73,493),r('equipment-reference-cimbali-group',124,138,120,109),r('equipment-reference-cimbali-handle',0,201,79.8,34));
  for(const x of [180,495])a.push(r('equipment-reference-cimbali-foot',x-25,493,50,65));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-cimbali-m26dt2cptts-handle600-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function kallaxReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const a:string[]=[];
 // The through-open bays are visible in the front elevation only. No top
 // partition, back panel, hidden line or anchor hardware is fabricated.
 if(v.name==='front')for(const x of [40,390])for(const z of [41,390.75,740.5,1090.25])a.push(rect('equipment-reference-kallax-open-bay',X(x),Y(1465-z-334.75),335/den,334.75/den));
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-kallax-upright-near-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function wireWagonReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-wirewagon-shelf-projection',10.5,10,579,430));
  for(const x of [90,174,258,342,426,510])a.push(l('equipment-reference-wirewagon-schematic-wire',x,10,x,440));
  for(const y of [96,182,268,354])a.push(l('equipment-reference-wirewagon-schematic-wire',10.5,y,589.5,y));
 }else{
  const front=v.name==='front',w=front?600:450,xs=front?[90,174,258,342,426,510]:[96,182,268,354];
  for(const x of xs)a.push(l('equipment-reference-wirewagon-schematic-wire',x,5,x,710));
  a.push(l('equipment-reference-wirewagon-single-shelf',4,710,w-4,710));
  for(const z of [310,470,630,790])a.push(l('equipment-reference-wirewagon-rail-cue',4,860-z,w-4,860-z));
  for(const x of (front?[27,573]:[10,440]))a.push(r('equipment-reference-wirewagon-caster',x-(front?25:8),810,front?50:16,50,front?` rx="${n(25/den)}"`:''));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-wirewagon-static-lowest-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function jcmc310Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-jcmc-nominal-body',2,40,1100,690,nominal),l('equipment-reference-jcmc-lid',0,40,1104,40));
  for(const x of [117,987])a.push(r('equipment-reference-jcmc-hinge',x-34,0,68,39.8));
 }else if(v.name==='front'){
  a.push(r('equipment-jcmc-nominal-body',2,61,1100,716,nominal),l('equipment-reference-jcmc-lid',0,60.8,1104,60.8),r('equipment-reference-jcmc-grip',422,12,260,23),r('equipment-reference-jcmc-latch',622,50,46,40),r('equipment-reference-jcmc-control',917,644,140,48));
  for(const c of [62,1042])a.push(r('equipment-reference-jcmc-caster',c-25,802,50,50,` rx="${n(25/den)}"`),r('equipment-reference-jcmc-fork',c-13,777,26,29.8));
 }else{
  a.push(r('equipment-jcmc-nominal-body',13,61,690,716,nominal),l('equipment-reference-jcmc-lid',0,60.8,703,60.8),r('equipment-reference-jcmc-hinge',703.2,3,39.8,91),r('equipment-reference-jcmc-vent-reference',91.5,527,488,180));
  for(const c of [91.5,651.5])a.push(r('equipment-reference-jcmc-caster',c-9,802,18,50),r('equipment-reference-jcmc-fork',c-11,777,22,29.8));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-jcmc310-closed-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function basketStandReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-basketstand-projection',15,7.5,290,330));
  for(const x of [73,131,189,247])a.push(l('equipment-reference-basketstand-schematic-wire',x,7.5,x,337.5));
  for(const y of [90,172.5,255])a.push(l('equipment-reference-basketstand-schematic-wire',15,y,305,y));
  for(const x of [0,308])for(const y of [0,328])a.push(r('equipment-reference-basketstand-foot',x,y,12,17));
 }else if(v.name==='front'){
  for(const x of [6,314])a.push(l('equipment-reference-basketstand-upright',x,0,x,900));
  for(const base of [90,350,610]){
   a.push(r('equipment-reference-basketstand-basket-outline',15,900-base-200,290,200),l('equipment-reference-basketstand-front-lip',15,900-base-88,305,900-base-88));
   for(const x of [87.5,160,232.5])a.push(l('equipment-reference-basketstand-schematic-wire',x,900-base-200,x,900-base));
  }
 }else{
  a.push(l('equipment-reference-basketstand-upright',8.5,55,8.5,900),l('equipment-reference-basketstand-upright',336.5,0,336.5,900),l('equipment-reference-basketstand-frame-slope',8.5,55,336.5,0));
  for(const base of [90,350,610]){
   const b=900-base,f=b-88,z=b-200;
   a.push(l('equipment-reference-basketstand-side-basket',7.5,b,337.5,b),l('equipment-reference-basketstand-side-basket',7.5,b,7.5,f),l('equipment-reference-basketstand-side-basket',337.5,b,337.5,z),l('equipment-reference-basketstand-side-basket',7.5,f,337.5,z));
   for(const t of [.25,.5,.75])a.push(l('equipment-reference-basketstand-schematic-wire',7.5+330*t,b,7.5+330*t,b-(88+112*t)));
   for(const t of [1/3,2/3])a.push(l('equipment-reference-basketstand-schematic-wire',7.5,b-88*t,337.5,b-200*t));
  }
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-basketstand-three-tier-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function bkw62kReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-bkw62k-back',31,0,224,44),r('equipment-reference-bkw62k-seat',37,32,212,213),r('equipment-reference-bkw62k-front-cover',105,255,76,21));
  const path:[number,number][]=[[-123,82],[-123,-35]];
  for(let i=1;i<=8;i++){const t=Math.PI-Math.PI*i/8;path.push([123*Math.cos(t),-35-93*Math.sin(t)]);}
  path.push([123,82]);for(let i=1;i<path.length;i++){const p=path[i-1]!,q=path[i]!;a.push(l('equipment-reference-bkw62k-guard',143+p[0],140-p[1],143+q[0],140-q[1]));}
 }else if(v.name==='front'){
  a.push(r('equipment-reference-bkw62k-back',31,0,224,676,` rx="${n(45/den)}"`),r('equipment-reference-bkw62k-cushion',49,39,188,347,` rx="${n(43/den)}"`),r('equipment-reference-bkw62k-seat',37,505,212,57,` rx="${n(20/den)}"`),r('equipment-reference-bkw62k-guard',8,406,270,30,` rx="${n(10/den)}"`),r('equipment-reference-bkw62k-front-cover',105,401,76,128,` rx="${n(15/den)}"`));
  for(const x of [0,263])a.push(r('equipment-reference-bkw62k-pivot-cue',x,400,23,42,` rx="${n(10/den)}"`));
 }else{
  a.push(r('equipment-reference-bkw62k-back',236,0,44,676,` rx="${n(20/den)}"`),r('equipment-reference-bkw62k-cushion',228,39,14,347),r('equipment-reference-bkw62k-seat',35,505,213,57,` rx="${n(20/den)}"`),l('equipment-reference-bkw62k-guard',12,421,222,421),r('equipment-reference-bkw62k-front-cover',4,401,21,128,` rx="${n(9/den)}"`),r('equipment-reference-bkw62k-pivot-cue',201,400,42,42,` rx="${n(21/den)}"`));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-bkw62k-open-near-v0.1.0" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mod2Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-mod2-hopper',12.5,9,190,190,` rx="${n(95/den)}"`),r('equipment-reference-mod2-tray',27.5,240,160,160,` rx="${n(80/den)}"`),r('equipment-reference-mod2-bezel',52.5,190.5,110,81));
 }else{
  const front=v.name==='front',c=front?107.5:301;
  a.push(r('equipment-reference-mod2-lid',c-95,0,190,20,` rx="${n(8/den)}"`),l('equipment-reference-mod2-hopper',c-95,20,c+95,20),l('equipment-reference-mod2-hopper',c-95,20,c-78,200),l('equipment-reference-mod2-hopper',c+95,20,c+78,200),l('equipment-reference-mod2-hopper',c-78,200,c+78,200),r('equipment-reference-mod2-collar',c-82,200,164,73),r('equipment-reference-mod2-body',c-(front?99:100),273,front?198:200,302));
  if(front){
   a.push(l('equipment-reference-mod2-tray',27.5,575,187.5,575));
   for(const x of [69.5,145.5])a.push(r('equipment-reference-mod2-fork',x-8,450,16,8));
   for(const x of [37.5,177.5])a.push(r('equipment-reference-mod2-foot',x-11,615,22,10));
  }else{
   a.push(l('equipment-reference-mod2-tray',5,575,165,575),r('equipment-reference-mod2-fork',133.5,450,55,8),r('equipment-reference-mod2-bezel',133.5,275,81,75));
   for(const x of [150,345])a.push(r('equipment-reference-mod2-foot',x-11,615,22,10));
  }
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mod2-empty-hopper-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function mih02cReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 const circle=(role:string,x:number,y:number,rr:number)=>r(role,x-rr,y-rr,2*rr,2*rr,` rx="${n(rr/den)}"`);
 if(v.name==='top'){
  a.push(r('equipment-reference-mih02c-plate',12.5,75,275,300),r('equipment-reference-mih02c-lip',0,0,300,40),r('equipment-reference-mih02c-grille',12.5,2,275,36));
  for(const rr of [75,97])a.push(circle('equipment-reference-mih02c-ring',150,225,rr));
  for(const x of [50,100,150,200,250])a.push(l('equipment-reference-mih02c-rib',x,2,x,38));
 }else if(v.name==='front'){
  a.push(r('equipment-mih02c-nominal-body',0,15,300,120,nominal),r('equipment-reference-mih02c-body',.5,34,299,87),r('equipment-reference-mih02c-apron',0,15,300,19),circle('equipment-reference-mih02c-knob',222,78,13),circle('equipment-reference-mih02c-collar',222,78,18));
  for(const x of [17,283])a.push(r('equipment-reference-mih02c-foot',x-13,121,26,14));
 }else{
  a.push(r('equipment-mih02c-nominal-body',0,15,450,120,nominal),r('equipment-reference-mih02c-lip',410,0,40,15),r('equipment-reference-mih02c-body',20,34,385,87),r('equipment-reference-mih02c-knob',0,65,16.8,26));
  for(const x of [60,385])a.push(r('equipment-reference-mih02c-foot',x-13,121,26,14));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-mih02c-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function yh650Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='top'){
  a.push(r('equipment-reference-yh650-shelf',0,0,325,110,` rx="${n(3/den)}"`));
 }else if(v.name==='front'){
  a.push(l('equipment-reference-yh650-shelf-bottom',0,15,325,15));
  for(const x of [4.5,19.5,147.5,177.5,305.5,320.5])a.push(l('equipment-reference-yh650-support',x,15,x,97));
  for(const x of [19.5,177.5])a.push(l('equipment-reference-yh650-cover',x,89,x+128,89));
 }else{
  a.push(l('equipment-reference-yh650-shelf-bottom',0,15,110,15));
  const profile=[[49,76],[35,73],[19,66],[4,54],[-12,41],[-27,27],[-40,15],[-51,8]];
  for(let i=0;i<profile.length-1;i++){const p=profile[i]!,q=profile[i+1]!;a.push(l('equipment-reference-yh650-side-cover',p[0]!+55,97-p[1]!,q[0]!+55,97-q[1]!));}
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-yh650-empty-wall-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}
 
function jtsb116lhReference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[],nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-jtsb116lh-nominal-body',0,2,300,219,nominal));
  for(const y of [171,94])a.push(l('equipment-reference-jtsb116lh-lip',2,y,298,y));
 }else if(v.name==='front'){
  a.push(l('equipment-reference-jtsb116lh-upper-join',0,297,300,297),l('equipment-reference-jtsb116lh-lip',2,32.5,298,32.5),r('equipment-reference-jtsb116lh-rim',39,464,222,222,` rx="${n(111/den)}"`));
 }else{
  a.push(r('equipment-jtsb116lh-nominal-body',0,0,219,755,nominal));
  const profile=[[-110.5,458],[-110.5,714.5],[-107,720],[-101,722.5],[-60.5,722.5],[-61,708],[-51,540],[-47,518],[-43,510],[25,510],[42,515],[46,532],[46,680],[22,708],[16.5,722.5],[16.5,729],[30,742],[52,751],[60,755],[103,755],[108.5,750],[108.5,458]];
  for(let i=0;i<profile.length;i++){const p=profile[i]!,q=profile[(i+1)%profile.length]!;a.push(l('equipment-reference-jtsb116lh-side-profile',p[0]!+110.5,755-p[1]!,q[0]!+110.5,755-q[1]!));}
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-jtsb116lh-wall-near-v0.1.2" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function gk2509s3Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 const nominal=' stroke="#8a5a20" stroke-dasharray=".5 1"';
 if(v.name==='top'){
  a.push(r('equipment-gk2509s3-nominal-body',0,25,900,190,nominal),r('equipment-reference-gk2509s3-plate',15,0,870,3),r('equipment-reference-gk2509s3-intake',15,42.5,870,130));
  for(const x of [189,363,537,711])a.push(l('equipment-reference-gk2509s3-station-rib',x,42.5,x,172.5));
 }else if(v.name==='front'){
  for(const x of [15,885])a.push(l('equipment-reference-gk2509s3-end-cover',x,0,x,153));
 }else{
  a.push(r('equipment-gk2509s3-nominal-body',0,0,190,153,nominal));
  const profile=[[-107.5,145],[-103.5,151],[-97.5,153],[80,153],[82.5,150],[82.5,20],[80,6],[52.5,0],[-77.5,0],[-98,4],[-107.5,20]];
  for(let i=0;i<profile.length;i++){const p=profile[i]!,q=profile[(i+1)%profile.length]!;a.push(l('equipment-reference-gk2509s3-side-profile',p[0]!+107.5,153-p[1]!,q[0]!+107.5,153-q[1]!));}
  a.push(r('equipment-reference-gk2509s3-plate',212,20,3,105));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-gk2509s3-wall-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

function cl513Reference(v:View,den:number):string{
 const X=(x:number)=>v.x+x/den,Y=(y:number)=>v.y+y/den;
 const r=(role:string,x:number,y:number,w:number,h:number)=>rect(role,X(x),Y(y),w/den,h/den);
 const l=(role:string,x:number,y:number,x2:number,y2:number)=>line(role,X(x),Y(y),X(x2),Y(y2));
 const a:string[]=[];
 if(v.name==='front'){
  a.push(r('equipment-reference-cl513-closed-door',22.5,32,410,1681),r('equipment-reference-cl513-recessed-pull',45.5,844,37,78),l('equipment-reference-cl513-plinth',0,1716,455,1716));
  for(const base of [170,1614])for(const c of [152.5,302.5])for(const j of [0,1,2])a.push(l('equipment-reference-cl513-decorative-louver',c-41,1790-(base+j*20+2.5),c+41,1790-(base+j*20+2.5)));
  for(const z of [220,900,1640])a.push(r('equipment-reference-cl513-static-hinge',427.5,1790-z-26,10,52));
 }else if(v.name==='right'){
  for(const z of [220,900,1640])a.push(r('equipment-reference-cl513-static-hinge',0,1790-z-26,7,52));
 }
 return '<g data-role="equipment-reference-lines" data-reference-source="independent-cl513-closed-near-v0.1.1" fill="none" stroke="#36434e" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">'+a.join('')+'</g>';
}

export function buildEquipmentDrawingSvg(doc:FloorplanDocument,fixtureId:string):string{
  const matches=doc.fixtures.filter(f=>f.id===fixtureId);
  if(matches.length!==1)throw new Error('対象機器を一意に特定できません');
  const f=matches[0]!,level=doc.levels.find(l=>l.id===f.levelId);
  if(!level)throw new Error('対象機器の登録階がありません');
  if(![f.width,f.depth,f.height].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0)||f.height===undefined)throw new Error('登録W/D/H寸法を確認してください');
  const d={width:mm(f.width),depth:mm(f.depth),height:mm(f.height)};
  const den=resolveEquipmentDrawingScale(d);
  const isLateral=f.assetPresetId===LATERAL_PRESET,isMeg=f.assetPresetId===MEG_PRESET,isNocria=f.assetPresetId===NOCRIA_PRESET,isPosLane=f.assetPresetId===POS_LANE_PRESET,isQt=f.assetPresetId===QT_PRESET,isRft=f.assetPresetId===RFT_PRESET,isSar=f.assetPresetId===SAR_PRESET,isMgtx=f.assetPresetId===MGTX_PRESET,mgtxSuspect=isMgtxNominalReference(f),isQt30h=f.assetPresetId===QT30H_PRESET,isBilly=f.assetPresetId===BILLY_PRESET,billyFamily=isBillyKnownFamily(f),isMehx=f.assetPresetId===MEHX_PRESET,isDaikin=f.assetPresetId===DAIKIN_PRESET,isSsu1=f.assetPresetId===SSU1_PRESET,isBsm126r=f.assetPresetId===BSM126R_PRESET,isFrbc=f.assetPresetId===FRBC_PRESET,isFos=f.assetPresetId===FOS_PRESET,isVedbo=f.assetPresetId===VEDBO_PRESET,isTre3s=f.assetPresetId===TRE3S_PRESET,isBw126=f.assetPresetId===BW126_PRESET,isFt90=f.assetPresetId===FT90_PRESET,isH80=f.assetPresetId===H80_PRESET,h80Family=isH80OpenDrawerReference(f),isOkamura6h=f.assetPresetId===OKAMURA6H_PRESET,isEpd=f.assetPresetId===EPD_PRESET,isByfp=f.assetPresetId===BYFP_PRESET,isZapA25706=f.assetPresetId===ZAP_A25706_PRESET,isKz=isKzPresetId(f.assetPresetId),isAgv=f.assetPresetId===AGV_PRESET,isSsc=f.assetPresetId===SSC05MSD_PRESET,sscSuspect=isSsc05msdReference(f),isCimbali=f.assetPresetId===CIMBALI_M26_PRESET,cimbaliSuspect=isCimbaliM26Reference(f),isKallax=f.assetPresetId===KALLAX_PRESET,kallaxFamily=isKallaxUprightReference(f),isWireWagon=f.assetPresetId===WIRE_WAGON_PRESET,wagonSuspect=isWireWagonReference(f),isJcmc=f.assetPresetId===JCMC310_PRESET,jcmcSuspect=isJcmc310ClosedReference(f),isBasketStand=f.assetPresetId===BASKET_STAND_PRESET,basketSuspect=isBasketStandReference(f),isBkw=f.assetPresetId===BKW62K_PRESET,bkwFamily=isBkw62kOpenReference(f),isMod2=f.assetPresetId===MOD2_PRESET,mod2Suspect=isMod2Reference(f),isCl513=f.assetPresetId===CL513_PRESET,cl513Suspect=isCl513ClosedReference(f),isGk=f.assetPresetId===GK2509S3_PRESET,gkSuspect=isGk2509s3Reference(f),isJt=f.assetPresetId===JTSB116LH_PRESET,jtSuspect=isJtsb116lhReference(f),isYh=f.assetPresetId===YH650_PRESET,yhSuspect=isYh650Reference(f),isMih=f.assetPresetId===MIH02C_PRESET,mihSuspect=isMih02cReference(f);
  const cutawayRef=checkoutCutawayDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const cutaway=cutawayRef?.valid?cutawayRef.details:null;
  const nkb120Ref=nkb120DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const vtb20Ref=vtb20DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mpr3Ref=mpr3DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mrs060Ref=mrs060DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mihl10Ref=mihl10DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mbk4Ref=mbk4DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const nkb120=nkb120Ref?.valid?nkb120Ref.details:null;
  const vtb20=vtb20Ref?.valid?vtb20Ref.details:null;
  const mpr3=mpr3Ref?.valid?mpr3Ref.details:null;
  const mrs060=mrs060Ref?.valid?mrs060Ref.details:null;
  const mihl10=mihl10Ref?.valid?mihl10Ref.details:null;
  const mbk4=mbk4Ref?.valid?mbk4Ref.details:null;
  const mrycl06Ref=mrycl06DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mrycl06=mrycl06Ref?.valid?mrycl06Ref.details:null;
  const hr120btRef=hr120btDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const hr120bt=hr120btRef?.valid?hr120btRef.details:null;
  const treNbRef=treWtNbDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const treNb=treNbRef?.valid?treNbRef.details:null;
  const kzBoardRef=kzBoardDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const kzBoard=kzBoardRef?.valid?kzBoardRef.details:null;
  const sar350Ref=sar350tvcDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const sar350=sar350Ref?.valid?sar350Ref.details:null;
  const bs096Ref=bs096DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const bs096=bs096Ref?.valid?bs096Ref.details:null;
  const smalltopRef=checkoutSmalltopDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const smalltop=smalltopRef?.valid?smalltopRef.details:null;
  const mgf18kRef=mgf18kDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const mgf18k=mgf18kRef?.valid?mgf18kRef.details:null;
  const as25cRef=as25cDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const as25c=as25cRef?.valid?as25cRef.details:null;
  const checkoutProoferRef=checkoutProoferDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const checkoutProofer=checkoutProoferRef?.valid?checkoutProoferRef.details:null;
  const bwWidthRef=bwWidthDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const bwWidth=bwWidthRef?.valid?bwWidthRef.details:null;
  const refrigRef=strictRefrigerationDrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
  const refrigManifest=refrigRef?.valid?verifiedNativeManifestForPreset(refrigRef.details.id,'near',refrigRef.details.revision):null;
  const refrig=refrigRef?.valid&&refrigManifest?.sha256===refrigRef.details.sha&&refrigManifest.dimensionsMm.width===refrigRef.details.width&&refrigManifest.dimensionsMm.depth===refrigRef.details.depth&&refrigManifest.dimensionsMm.height===refrigRef.details.height?refrigRef.details:null;
  const manifest=(cutawayRef||nkb120Ref||vtb20Ref||mpr3Ref||mrs060Ref||mihl10Ref||mbk4Ref||mrycl06Ref||hr120btRef||treNbRef||kzBoardRef||sar350Ref||bs096Ref||smalltopRef||mgf18kRef||as25cRef||checkoutProoferRef||refrigRef||bwWidthRef)?null:f.assetPresetId===BS2_PRESET?verifiedNativeManifestForPreset(BS2_PRESET,'near',BS2_REVISION):isLateral?verifiedNativeManifestForPreset(LATERAL_PRESET,'near',LATERAL_REVISION):isMeg?verifiedNativeManifestForPreset(MEG_PRESET,'near',MEG_REVISION):isNocria?verifiedNativeManifestForPreset(NOCRIA_PRESET,'near',NOCRIA_REVISION):isPosLane?verifiedNativeManifestForPreset(POS_LANE_PRESET,'near',POS_LANE_REVISION):isQt?verifiedNativeManifestForPreset(QT_PRESET,'near',QT_REVISION):isRft?verifiedNativeManifestForPreset(RFT_PRESET,'near',RFT_REVISION):isSar?verifiedNativeManifestForPreset(SAR_PRESET,'near',SAR_REVISION):isMgtx?verifiedNativeManifestForPreset(MGTX_PRESET,'near',MGTX_REVISION):isQt30h?verifiedNativeManifestForPreset(QT30H_PRESET,'near',QT30H_REVISION):isMih?verifiedNativeManifestForPreset(MIH02C_PRESET,'near',MIH02C_REVISION):isYh?verifiedNativeManifestForPreset(YH650_PRESET,'near',YH650_REVISION):isJt?verifiedNativeManifestForPreset(JTSB116LH_PRESET,'near',JTSB116LH_REVISION):isGk?verifiedNativeManifestForPreset(GK2509S3_PRESET,'near',GK2509S3_REVISION):isCl513?verifiedNativeManifestForPreset(CL513_PRESET,'near',CL513_REVISION):isMod2?verifiedNativeManifestForPreset(MOD2_PRESET,'near',MOD2_REVISION):isBkw?verifiedNativeManifestForPreset(BKW62K_PRESET,'near',BKW62K_REVISION):isBasketStand?verifiedNativeManifestForPreset(BASKET_STAND_PRESET,'near',BASKET_STAND_REVISION):isJcmc?verifiedNativeManifestForPreset(JCMC310_PRESET,'near',JCMC310_REVISION):isWireWagon?verifiedNativeManifestForPreset(WIRE_WAGON_PRESET,'near',WIRE_WAGON_REVISION):isKallax?verifiedNativeManifestForPreset(KALLAX_PRESET,'near',KALLAX_REVISION):isCimbali?verifiedNativeManifestForPreset(CIMBALI_M26_PRESET,'near',CIMBALI_M26_REVISION):isSsc?verifiedNativeManifestForPreset(SSC05MSD_PRESET,'near',SSC05MSD_REVISION):isAgv?verifiedNativeManifestForPreset(AGV_PRESET,'near',AGV_REVISION):isKz?verifiedNativeManifestForPreset(f.assetPresetId!,'near','0.1.0'):isZapA25706?verifiedNativeManifestForPreset(ZAP_A25706_PRESET,'near',ZAP_A25706_REVISION):isByfp?verifiedNativeManifestForPreset(BYFP_PRESET,'near',BYFP_REVISION):isEpd?verifiedNativeManifestForPreset(EPD_PRESET,'near',EPD_REVISION):isOkamura6h?verifiedNativeManifestForPreset(OKAMURA6H_PRESET,'near',OKAMURA6H_REVISION):isH80?verifiedNativeManifestForPreset(H80_PRESET,'near',H80_REVISION):isFt90?verifiedNativeManifestForPreset(FT90_PRESET,'near',FT90_REVISION):isBw126?verifiedNativeManifestForPreset(BW126_PRESET,'near',BW126_REVISION):isTre3s?verifiedNativeManifestForPreset(TRE3S_PRESET,'near',TRE3S_REVISION):isVedbo?verifiedNativeManifestForPreset(VEDBO_PRESET,'near',VEDBO_REVISION):isFos?verifiedNativeManifestForPreset(FOS_PRESET,'near',FOS_REVISION):isFrbc?verifiedNativeManifestForPreset(FRBC_PRESET,'near',FRBC_REVISION):isBsm126r?verifiedNativeManifestForPreset(BSM126R_PRESET,'near',BSM126R_REVISION):isSsu1?verifiedNativeManifestForPreset(SSU1_PRESET,'near',SSU1_REVISION):isDaikin?verifiedNativeManifestForPreset(DAIKIN_PRESET,'near',DAIKIN_REVISION):isMehx?verifiedNativeManifestForPreset(MEHX_PRESET,'near',MEHX_REVISION):isBilly?verifiedNativeManifestForPreset(BILLY_PRESET,'near',BILLY_REVISION):null;
  const knownEnvelope=cutawayRef?(cutaway?{width:cutaway.width,depth:cutaway.depth,height:cutaway.height}:null):nkb120Ref?(nkb120?{width:nkb120.width,depth:nkb120.depth,height:nkb120.height}:null):vtb20Ref?(vtb20?{width:vtb20.width,depth:vtb20.depth,height:vtb20.height}:null):mpr3Ref?(mpr3?{width:mpr3.width,depth:mpr3.depth,height:mpr3.height}:null):mrs060Ref?(mrs060?{width:mrs060.width,depth:mrs060.depth,height:mrs060.height}:null):mihl10Ref?(mihl10?{width:mihl10.width,depth:mihl10.depth,height:mihl10.height}:null):mbk4Ref?(mbk4?{width:mbk4.width,depth:mbk4.depth,height:mbk4.height}:null):mrycl06Ref?(mrycl06?{width:mrycl06.width,depth:mrycl06.depth,height:mrycl06.height}:null):hr120btRef?(hr120bt?{width:hr120bt.width,depth:hr120bt.depth,height:hr120bt.height}:null):treNbRef?(treNb?{width:treNb.width,depth:treNb.depth,height:treNb.height}:null):kzBoardRef?(kzBoard?{width:kzBoard.width,depth:kzBoard.depth,height:kzBoard.height}:null):sar350Ref?(sar350?{width:sar350.width,depth:sar350.depth,height:sar350.height}:null):bs096Ref?(bs096?{width:bs096.width,depth:bs096.depth,height:bs096.height}:null):smalltopRef?(smalltop?{width:smalltop.width,depth:smalltop.depth,height:smalltop.height}:null):mgf18kRef?(mgf18k?{width:mgf18k.width,depth:mgf18k.depth,height:mgf18k.height}:null):as25cRef?(as25c?{width:as25c.width,depth:as25c.depth,height:as25c.height}:null):checkoutProoferRef?(checkoutProofer?{width:checkoutProofer.width,depth:checkoutProofer.depth,height:checkoutProofer.height}:null):bwWidthRef?(bwWidth?{width:bwWidth.width,depth:bwWidth.depth,height:bwWidth.height}:null):refrigRef?(refrig?{width:refrig.width,depth:refrig.depth,height:refrig.height}:null):(!isKz||(f.kind==='shelf'&&f.shapeKey==='gondola-double-net-empty-static'&&f.manufacturer==='ストア・エキスプレス'&&f.model===(f.assetPresetId===KZ1200_PRESET_ID?'61-651-3-1':'61-651-3-4')))&&(!isYh||(f.kind==='custom'&&f.shapeKey==='paper-holder-dual-empty-wall-static'&&f.manufacturer==='TOTO'&&f.model==='YH650#NW1'))&&(!isJt||(f.kind==='custom'&&f.shapeKey==='hand-dryer-wall-open-static'&&f.manufacturer==='三菱電機'&&f.model==='JT-SB116LH-W'))&&(!isMih||(f.kind==='custom'&&f.shapeKey==='induction-single-raised-rear-static'&&f.manufacturer==='マルゼン'&&f.model==='MIH-02C'))&&(!isGk||(f.kind==='aircon'&&f.shapeKey==='air-curtain-wall-horizontal-static'&&f.manufacturer==='三菱電機'&&f.model==='GK-2509S3'))&&(!isCl513||(f.shapeKey==='cleaning-locker-single-door-closed'&&f.manufacturer==='山崎産業'&&f.model==='CL513-000X-MB'))&&(!isMod2||(f.shapeKey==='coffee-grinder-empty-hopper-static'&&f.manufacturer==='ラ・チンバリ'&&f.model==='MOD-2 (MAGNUM ON DEMAND)'))&&(!isBkw||(f.shapeKey==='baby-seat-wall-open-reference'&&f.manufacturer==='コンビウィズ'&&f.model==='BK-W62K'))&&(!isBasketStand||(f.shapeKey==='basket-stand-three-tier-open'&&f.manufacturer==='ストア・エキスプレス'&&f.model==='61-778-61-2'))&&(!isJcmc||(f.shapeKey==='chest-freezer-lid-closed'&&f.manufacturer==='JCM'&&f.model==='JCMC-310'))&&(!isWireWagon||(f.shapeKey==='wire-wagon-single-lowest-reference'&&f.manufacturer==='ストア・エキスプレス'&&f.model==='61-753-26-4'))&&(!isKallax||(f.shapeKey==='shelf-cube-eight-open-upright'&&f.manufacturer==='IKEA'&&f.model==='KALLAX 203.518.84'))&&(!isCimbali||(f.shapeKey==='espresso-two-group-static'&&f.manufacturer==='ラ・チンバリ'&&f.model==='M26-DT/2CPT(TS)'))&&(!isSsc||(f.shapeKey==='combi-oven-static-glass-closed'&&f.manufacturer==='マルゼン'&&f.model==='SSC-05MSD'))&&(!isAgv||(f.shapeKey==='showcase-three-glass-mirror-closed'&&f.manufacturer==='ＳＤＲＳ'&&f.model==='AGV-G390X'))&&(!isZapA25706||(f.shapeKey==='gondola-single-mesh-base'&&f.manufacturer==='ZAP'&&f.model==='A25706 片面メッシュ スタート'))&&(!isByfp||(f.shapeKey==='ceiling-cassette-compact-panel-visible'&&f.manufacturer==='ダイキン工業'&&f.model==='BYFP56D フレッシュホワイト'))&&(!isEpd||(f.shapeKey==='frameless-glass-counter-closed'&&f.manufacturer==='チヨダディステム'&&f.model==='EPD0945C-M'))&&(!isOkamura6h||(f.shapeKey==='rack-five-level-open-medium'&&f.manufacturer==='オカムラ'&&f.model==='6H75LG ZA75'))&&(!isH80||(f.shapeKey==='cabinet-open-three-drawers'&&f.manufacturer==='IKEA'&&f.model==='METOD H80-5 open storage combination'))&&(!isFt90||(f.shapeKey==='coldtable-single-left-unit-closed'&&f.manufacturer==='ホシザキ'&&f.model==='FT-90SNJ'))&&(!isBw126||(f.shapeKey==='worktable-backguard-shelf-open'&&f.manufacturer==='マルゼン'&&f.model==='BW-126'))&&(!isTre3s||(f.shapeKey==='sink-triple-backguard-open'&&f.manufacturer==='タニコー'&&f.model==='TRE-3S-120'))&&(!isVedbo||(f.shapeKey==='dining-table-rounded-splayed'&&f.manufacturer==='IKEA'&&f.model==='VEDBO 104.174.56 white'))&&(!isFos||(f.shapeKey==='gondola-single-two-shelves'&&f.manufacturer==='楽棚'&&f.model==='FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成'))&&(!isFrbc||(f.shapeKey==='blast-chiller-handleless-split-closed'&&f.manufacturer==='フジマック'&&f.model==='FRBC121EB'))&&(!isBsm126r||(f.shapeKey==='sink-drainboard-right-backguard'&&f.manufacturer==='マルゼン'&&f.model==='BSM1-126R'))&&(!isSsu1||(f.shapeKey==='pos-portrait-156-fixed20'&&f.manufacturer==='東芝テック'&&f.model==='WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ'))&&(!isDaikin||(f.shapeKey==='aircon-wall-closed-rounded'&&f.manufacturer==='ダイキン工業'&&f.model==='F40ZTEP-W'))&&(!isMehx||(f.shapeKey==='hot-storage-glass-double-closed'&&f.manufacturer==='マルゼン'&&f.model==='MEHX-T126'))&&(!isBilly||(String(f.shapeKey)==='bookcase-six-bay-anchoring-reference'&&f.model==='BILLY 005.220.47 / white'&&f.manufacturer==='IKEA'))&&manifest?.sha256===(isKz?(f.assetPresetId===KZ1200_PRESET_ID?KZ1200_SHA:KZ1650_SHA):isYh?YH650_SHA:isJt?JTSB116LH_SHA:isMih?MIH02C_SHA:isGk?GK2509S3_SHA:isCl513?CL513_SHA:isMod2?MOD2_SHA:isBkw?BKW62K_SHA:isBasketStand?BASKET_STAND_SHA:isJcmc?JCMC310_SHA:isWireWagon?WIRE_WAGON_SHA:isKallax?KALLAX_SHA:isCimbali?CIMBALI_M26_SHA:isSsc?SSC05MSD_SHA:isAgv?AGV_SHA:isZapA25706?ZAP_A25706_SHA:isByfp?BYFP_SHA:isEpd?EPD_SHA:isOkamura6h?OKAMURA6H_SHA:isH80?H80_SHA:isFt90?FT90_SHA:isBw126?BW126_SHA:isTre3s?TRE3S_SHA:isVedbo?VEDBO_SHA:isFos?FOS_SHA:isFrbc?FRBC_SHA:isBsm126r?BSM126R_SHA:isSsu1?SSU1_SHA:isDaikin?DAIKIN_SHA:isMehx?MEHX_SHA:isBilly?BILLY_SHA:isQt30h?QT30H_SHA:isMgtx?MGTX_SHA:isSar?SAR_SHA:isRft?RFT_SHA:isQt?QT_SHA:isPosLane?POS_LANE_SHA:isNocria?NOCRIA_SHA:isMeg?MEG_SHA:isLateral?LATERAL_SHA:BS2_SHA)?manifest.dimensionsMm:null;
  const knownNominal=cutaway?{width:cutaway.width,depth:cutaway.depth,height:cutaway.height}:nkb120?{width:nkb120.nominalWidth,depth:nkb120.nominalDepth,height:nkb120.height}:vtb20?{width:vtb20.nominalWidth,depth:vtb20.nominalDepth,height:vtb20.height}:mpr3?{width:mpr3.nominalWidth,depth:mpr3.nominalDepth,height:mpr3.height}:mrs060?{width:mrs060.nominalWidth,depth:mrs060.nominalDepth,height:mrs060.height}:mihl10?{width:mihl10.width,depth:mihl10.nominalDepth,height:mihl10.nominalHeight}:mbk4?{width:mbk4.width,depth:mbk4.depth,height:mbk4.height}:mrycl06?{width:mrycl06.width,depth:mrycl06.depth,height:mrycl06.nominalHeight}:hr120bt?{width:hr120bt.width,depth:hr120bt.nominalDepth,height:hr120bt.height}:treNb?{width:treNb.width,depth:treNb.depth,height:treNb.height}:kzBoard?{width:kzBoard.width,depth:kzBoard.depth,height:kzBoard.height}:sar350?{width:sar350.width,depth:sar350.depth,height:sar350.height}:bs096?{width:bs096.width,depth:bs096.depth,height:bs096.nominalHeight}:smalltop?{width:smalltop.width,depth:smalltop.depth,height:smalltop.height}:mgf18k?{width:mgf18k.width,depth:mgf18k.depth,height:mgf18k.nominalHeight}:as25c?{width:as25c.width,depth:as25c.depth,height:as25c.height}:checkoutProofer?{width:checkoutProofer.width,depth:checkoutProofer.nominalDepth,height:checkoutProofer.nominalHeight}:bwWidth?{width:bwWidth.width,depth:bwWidth.depth,height:bwWidth.worktop}:refrig?{width:refrig.width,depth:refrig.bodyDepth,height:refrig.height}:knownEnvelope?(isYh?YH650_BODY:isJt?JTSB116LH_BODY:isMih?MIH02C_BODY:isGk?GK2509S3_BODY:isJcmc?JCMC310_BODY:isCimbali?CIMBALI_M26_BODY:isSsc?SSC05MSD_BODY:isAgv?AGV_BODY:isFt90?FT90_BODY:isBw126?BW126_BODY:isTre3s?TRE3S_BODY:isBsm126r?BSM126R_BODY:isMehx?MEHX_BODY:isMgtx?MGTX_BODY:isRft?RFT_BODY:isMeg?MEG_BODY:knownEnvelope):null;
  const matched=!!knownEnvelope&&(['width','depth','height'] as const).every(k=>Math.abs(d[k]-knownEnvelope[k])<=.00001);
  // Custom assigned geometry is not the authenticated built-in reference.
  const customAssigned=!!doc.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId;
  const floorReference=f.placementMode===undefined||f.placementMode==='floor';
  const bs2=matched&&!isLateral&&!isMeg&&!isNocria&&!isPosLane&&!isQt&&!isRft&&!isSar&&!isMgtx&&!isQt30h&&!isBilly&&!isMehx&&!isDaikin&&!isSsu1&&!isBsm126r&&!isFrbc&&!isFos&&!isVedbo&&!isTre3s&&!isBw126&&!isFt90&&!isH80&&!isOkamura6h&&!isEpd&&!isByfp&&!isZapA25706&&!isKz&&!isAgv&&!isSsc&&!isCimbali&&!isKallax&&!isWireWagon&&!isJcmc&&!isBasketStand&&!isBkw&&!isMod2&&!isCl513&&!isGk&&!isMih&&!isJt&&!isYh&&!customAssigned&&f.shapeKey==='sink-double-no-backguard'&&floorReference;
  // Exact new, closed, independently validated lateral shape only. In particular
  // the old shelf-glass slot cannot acquire certified-looking geometry by ID alone.
  const lateral=matched&&isLateral&&!customAssigned&&f.shapeKey==='lateral-glass-showcase-closed'&&f.kind==='shelf'&&floorReference&&f.phase!=='demolish'&&!f.supportFixtureId&&!f.hostWallId;
  const meg=matched&&isMeg&&!customAssigned&&f.shapeKey==='electric-griddle-countertop'&&f.kind==='custom'&&f.placementMode==='surface'&&f.phase!=='demolish'&&!f.hostWallId;
  const nocria=matched&&isNocria&&!customAssigned&&f.shapeKey==='aircon-wall-dual-side-pods'&&f.kind==='aircon'&&f.placementMode==='wall'&&f.phase!=='demolish'&&!f.supportFixtureId;
  const posLane=matched&&isPosLane&&!customAssigned&&f.kind==='register'&&String(f.shapeKey)==='pos-checkout-lane-tower'&&floorReference&&f.phase!=='demolish'&&!f.supportFixtureId&&!f.hostWallId;
  const qt=matched&&isQt&&!customAssigned&&qt300Nominal(f);
  const rft=matched&&isRft&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&rftColdFreezerNominal(f);
  const sar=matched&&isSar&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&sarOpenGlassNominal(f);
  const mgtx=matched&&isMgtx&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&mgtxNominal(f);
  const qt30h=matched&&isQt30h&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&qt30hNominal(f);
  const billy=matched&&isBilly&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&billyNominal(f);
  const mehx=matched&&isMehx&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&mehxClosedNominal(f);
  const daikin=matched&&isDaikin&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&daikinClosedNominal(f);
  const ssu1=matched&&isSsu1&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&ssu1Nominal(f);
  const bsm126r=matched&&isBsm126r&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&bsm126rBgNominal(f);
  const frbc=matched&&isFrbc&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&frbc121ebClosedNominal(f);
  const fos=matched&&isFos&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&fosSingleNominal(f);
  const vedbo=matched&&isVedbo&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&vedboWhiteNominal(f);
  const tre3s=matched&&isTre3s&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&tre3s120BgNominal(f);
  const bw126=matched&&isBw126&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&bw126BgNominal(f);
  const ft90=matched&&isFt90&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&ft90ClosedNominal(f);
  const h80=matched&&isH80&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&h80OpenDrawerNominal(f);
  const okamura6h=matched&&isOkamura6h&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&okamura6hSingleNominal(f);
  const epd=matched&&isEpd&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&epdClosedNominal(f);
  const byfp=matched&&isByfp&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&byfpVisibleNominal(f);
  const kz=matched&&isKz&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&kzDoubleNominal(f);
  const zapA25706=matched&&isZapA25706&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&zapA25706Nominal(f);
  const agv=matched&&isAgv&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&agvG390xNominal(f);
  const ssc=matched&&isSsc&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&ssc05msdNominal(f)&&hasGroundedSsc05msdReference(f,doc.fixtures);
  const cimbali=matched&&isCimbali&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&cimbaliM26Nominal(f)&&hasGroundedCimbaliM26Reference(f,doc.fixtures);
  const kallax=matched&&isKallax&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&kallaxUprightNominal(f);
  const wagon=matched&&isWireWagon&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&wireWagonNominal(f);
  const jcmc=matched&&isJcmc&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&jcmc310ClosedNominal(f);
  const basketStand=matched&&isBasketStand&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&basketStandNominal(f);
  const bkw=matched&&isBkw&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&bkw62kOpenNominal(f);
  const mod2=matched&&isMod2&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&mod2Nominal(f)&&hasGroundedMod2Reference(f,doc.fixtures);
  const mih=matched&&isMih&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&mih02cNominal(f);
  const yh=matched&&isYh&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&yh650Nominal(f);
  const jt=matched&&isJt&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&jtsb116lhNominal(f);
  const gk=matched&&isGk&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&gk2509s3Nominal(f);
  const cl513=matched&&isCl513&&!customAssigned&&(!f.fixtureTypeId||doc.fixtureTypes.some(t=>t.id===f.fixtureTypeId&&!t.assetModelId))&&cl513ClosedNominal(f);
  const reference=!!cutaway||!!nkb120||!!vtb20||!!mpr3||!!mrs060||!!mihl10||!!mbk4||!!mrycl06||!!hr120bt||!!treNb||!!kzBoard||!!sar350||!!bs096||!!smalltop||!!mgf18k||!!as25c||!!checkoutProofer||!!bwWidth||!!refrig||bs2||lateral||meg||nocria||posLane||qt||rft||sar||mgtx||qt30h||billy||mehx||daikin||ssu1||bsm126r||frbc||fos||vedbo||tre3s||bw126||ft90||h80||okamura6h||epd||byfp||zapA25706||kz||agv||ssc||cimbali||kallax||wagon||jcmc||basketStand||bkw||mod2||cl513||gk||mih||jt||yh;
  const status=cutawayRef?(cutaway?'fixed-envelope-match':'registered-envelope-only'):nkb120Ref?(nkb120?'fixed-envelope-match':'registered-envelope-only'):vtb20Ref?(vtb20?'fixed-envelope-match':'registered-envelope-only'):mpr3Ref?(mpr3?'fixed-envelope-match':'registered-envelope-only'):mrs060Ref?(mrs060?'fixed-envelope-match':'registered-envelope-only'):mihl10Ref?(mihl10?'fixed-envelope-match':'registered-envelope-only'):mbk4Ref?(mbk4?'fixed-envelope-match':'registered-envelope-only'):mrycl06Ref?(mrycl06?'fixed-envelope-match':'registered-envelope-only'):hr120btRef?(hr120bt?'fixed-envelope-match':'registered-envelope-only'):treNbRef?(treNb?'fixed-envelope-match':'registered-envelope-only'):kzBoardRef?(kzBoard?'fixed-envelope-match':'registered-envelope-only'):sar350Ref?(sar350?'fixed-envelope-match':'registered-envelope-only'):bs096Ref?(bs096?'fixed-envelope-match':'registered-envelope-only'):smalltopRef?(smalltop?'fixed-envelope-match':'registered-envelope-only'):mgf18kRef?(mgf18k?'fixed-envelope-match':'registered-envelope-only'):as25cRef?(as25c?'fixed-envelope-match':'registered-envelope-only'):checkoutProoferRef?(checkoutProofer?'fixed-envelope-match':'registered-envelope-only'):bwWidthRef?(bwWidth?'fixed-envelope-match':'registered-envelope-only'):refrigRef?(refrig?'fixed-envelope-match':'registered-envelope-only'):mgtxSuspect?(mgtx?'nominal-display-match-projection-unverified':'nominal-display-reference-unavailable-projection-unverified'):knownNominal?((isMeg||isRft||isMehx||isBsm126r||isTre3s||isBw126||isFt90||isAgv||isSsc||isCimbali||isJcmc||isGk||isMih||isJt||isYh)?(matched?((meg||rft||mehx||bsm126r||tre3s||bw126||ft90||agv||ssc||cimbali||jcmc||gk||mih||jt||yh)?'fixed-envelope-match':'fixed-envelope-reference-unavailable'):'fixed-envelope-mismatch'):(matched?(!reference?'custom-geometry-envelope-only':'nominal-match'):'nominal-mismatch')):'registered-envelope-only';
  const W=d.width/den,D=d.depth/den,H=d.height/den;
  const top:View={name:'top',x:42,y:50,w:W,h:D};
  const front:View={name:'front',x:42,y:50+D+33,w:W,h:H};
  const right:View={name:'right',x:42+W+52,y:front.y,w:D,h:H};
  const dimsTxt=`${(sscSuspect||cimbaliSuspect)?'登録図面固定参考':mgtxSuspect?'登録公称参考':'登録'} W${n(d.width)} × D${n(d.depth)} × H${n(d.height)} mm`;
  const nominalTxt=knownNominal?`${!!mihl10||!!mgf18k||!!checkoutProofer||!!bwWidth||!!refrig||isMeg||isNocria||isRft||isMgtx||isMehx||isBsm126r||isTre3s||isBw126||isFt90||isAgv||isSsc||isCimbali||isJcmc||isGk||isMih||isJt||isYh?'公称本体':'公称'} W${knownNominal.width} × D${knownNominal.depth} × H${knownNominal.height} mm`:'公称寸法: 未確認';
  const statusTxt=cutawayRef?(cutaway?'公称・登録参考1200×600×900 / 段差150':'61-830-2-1 専用固定参考条件外・要確認'):nkb120Ref?(nkb120?'公称・登録参考1200×600×1500 / 背面開放2段':'NKB-120 専用参考条件外・要確認'):vtb20Ref?(vtb20?'推定登録600×360×1600 / 公称600×300×1600':'VT-B20 専用推定参考条件外・要確認'):mpr3Ref?(mpr3?'公式図固定参考857×656×1700 / 呼称850×650×1700':'MPR-3 C型専用固定参考条件外・要確認'):mrs060Ref?(mrs060?'閉時固定参考外形一致 / 公称600（前602）×650 / 背50・前93.5':'MRS-060FWSR2-15専用閉時参考条件外・要確認'):mihl10Ref?(mihl10?'登録推定参考外形一致 / 公称本体D750 H450・資料総H1325':'MIHL-10専用原寸参考条件外・要確認'):mbk4Ref?(mbk4?'固定参考外形一致 / 単体架台・左7段×2 / 支持・接合・施工未認証':'MBK-4専用固定参考条件外・要確認'):mrycl06Ref?(mrycl06?'固定参考外形一致 / 公称H800・BG950・排気1145・固定1190 / 運転・施工未認証':'MRY-CL06専用固定参考条件外・要確認'):hr120btRef?(hr120bt?'閉時参考外形一致 / 公称D650・取手込D683 / 冷却・施工未認証':'HR-120BT専用閉時参考条件外・要確認'):treNbRef?(treNb?'固定参考外形一致 / 天板t1.2・BGなし / 支持・施工未認証':'TRE-WT-90/150NB専用固定参考条件外・要確認'):kzBoardRef?(kzBoard?'固定参考外形一致 / 無孔板・標準床板 / 連結・施工未認証':'KZボード専用固定参考条件外・要確認'):sar350Ref?(sar350?'固定参考外形一致 / 正面開放・空棚3・冷却・施工未認証':'SAR-350TVC専用固定参考条件外・要確認'):bs096Ref?(bs096?'固定参考外形一致 / 公称H800・BG150・総高950 / 給排水・施工未認証':'BS1/2-096専用固定参考条件外・要確認'):smalltopRef?(smalltop?'固定参考外形一致 / スタッフH900・客H1100 / 支持・施工未認証':'61-830-18-1専用固定参考条件外・要確認'):mgf18kRef?(mgf18k?'固定参考外形一致 / 公称H800・BG950・煙突1015 / 施工未認証':'MGF-18K専用固定参考条件外・要確認'):as25cRef?(as25c?'閉時公称外形一致・開H1315資料のみ・施工未認証':'AS25C専用閉時原寸参照条件外・要確認'):checkoutProoferRef?(checkoutProofer?'固定参考外形一致 / 公称差を区別 / 施工未認証':'専用機器原寸参照条件外・要確認'):bwWidthRef?(bwWidth?'幅別SKUのBG込原寸一致 / 公称天板高を区別 / 上面支持未認証':'作業台原寸参照条件外・要確認'):refrigRef?(refrig?'閉時参考占有外形一致 / 公称本体を区別 / 施工未認証':'冷蔵機器原寸参照条件外・要確認') :isYh&&knownEnvelope?(status==='fixed-envelope-match'?'壁付空参考325×110×97mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'参考包絡と寸法不一致・要確認':'参考包絡一致 / 形状要確認・参考線なし'):isJt&&knownEnvelope?(status==='fixed-envelope-match'?'壁付固定参考300×221×755mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'参考包絡と寸法不一致・要確認':'参考包絡一致 / 形状要確認・参考線なし'):isMih&&knownEnvelope?(status==='fixed-envelope-match'?'後部突出参考300×450×135mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'参考包絡と寸法不一致・要確認':'参考包絡一致 / 形状要確認・参考線なし'):isGk&&knownEnvelope?(status==='fixed-envelope-match'?'水平壁付参考900×215×153mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'参考包絡と寸法不一致・要確認':'参考包絡一致 / 形状要確認・参考線なし'):isJcmc&&knownEnvelope?(status==='fixed-envelope-match'?'閉時参考1104×743×852mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'閉時参考と寸法不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isCimbali&&knownEnvelope?(status==='fixed-envelope-match'?'図面固定参考604×600×558mm一致 / 幾何支持確認':status==='fixed-envelope-mismatch'?'図面固定参考と寸法不一致・要確認':'参考包絡一致 / 支持・形状要確認・参考線なし'):isSsc&&knownEnvelope?(status==='fixed-envelope-match'?'図面固定参考740×625×715mm一致 / 幾何支持確認':status==='fixed-envelope-mismatch'?'図面固定参考と寸法不一致・要確認':'参考包絡一致 / 支持・形状要確認・参考線なし'):isAgv&&knownEnvelope?(status==='fixed-envelope-match'?'閉時参考423×474.5×1378mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'閉時D474.5mm参考と不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isFt90&&knownEnvelope?(status==='fixed-envelope-match'?'閉時参考900×626×800mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'閉時D626mm参考と不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isBw126&&knownEnvelope?(status==='fixed-envelope-match'?'背板含む参考1200×600×950mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'全高950mm参考と不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isTre3s&&knownEnvelope?(status==='fixed-envelope-match'?'背板含む参考1200×600×1000mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'全高1000mm参考と不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isBsm126r&&knownEnvelope?(status==='fixed-envelope-match'?'背板含む参考1200×600×950mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'全高950mm参考と不一致・要確認':'参考包絡一致 / 未確認形状・参考線なし'):isMehx&&knownEnvelope?(status==='fixed-envelope-match'?'閉時参考1200×632×800mm一致 / 独自外観':status==='fixed-envelope-mismatch'?'閉時参考1200×632×800mmと不一致・要確認':'閉時参考一致 / 未確認形状・参考線なし'):mgtxSuspect?(mgtx?'公称表示参考 / 実前面突出・全占有未確認':'公称参考・形状要確認 / 実全占有未確認'):isRft&&knownEnvelope?(status==='fixed-envelope-match'?'閉固定包絡1200×476×800mm一致 / 独自参考':status==='fixed-envelope-mismatch'?'閉固定包絡1200×476×800mmと不一致・要確認':'閉固定包絡一致 / 未確認形状・参考線なし'):status==='fixed-envelope-match'?'固定突出包絡600×630×400mm一致 / 独自モデル参考':status==='fixed-envelope-mismatch'?'固定突出包絡 W600×D630×H400mm と不一致・要確認 / 参考線なし':status==='fixed-envelope-reference-unavailable'?'固定突出包絡600×630×400mm一致 / 未確認形状・参考線なし':status==='nominal-mismatch'?'公称不一致・要確認 / 参考線なし':status==='custom-geometry-envelope-only'?(isLateral||isNocria||isPosLane||isQt||isSar||isQt30h||isBilly?'公称寸法一致 / 旧・未確認形状 / 参考線なし':'登録寸法一致 / カスタム形状・参考線なし'):reference?'登録寸法と公称一致 / 独自モデル参考線':'登録包絡のみ / 外観参考未生成';
  const stableIdentity=`floorplan:${doc.project.id}:level:${f.levelId}:fixture:${f.id}:profile:${PROFILE}`;
  const metadata={drawingProfile:PROFILE,conformityClaim:'not-certified',stableIdentity,projectId:doc.project.id,levelId:f.levelId,fixtureId:f.id,revision:doc.updatedAt,registeredDimensionsMm:d,manufacturerNominalDimensionsMm:knownNominal,nominalSourceUrl:cutaway?cutaway.source:nkb120?nkb120.source:vtb20?vtb20.source:mpr3?mpr3.source:mrs060?mrs060.source:mihl10?mihl10.source:mbk4?mbk4.source:mrycl06?mrycl06.source:hr120bt?hr120bt.source:treNb?treNb.source:kzBoard?kzBoard.source:sar350?sar350.source:bs096?bs096.source:smalltop?smalltop.source:mgf18k?mgf18k.source:as25c?as25c.source:checkoutProofer?checkoutProofer.source:bwWidth?bwWidth.source:refrig?refrig.source:knownNominal?(isYh?YH650_SOURCE:isJt?JTSB116LH_SOURCE:isMih?MIH02C_SOURCE:isGk?GK2509S3_SOURCE:isCl513?CL513_SOURCE:isMod2?MOD2_SOURCE:isBkw?BKW62K_SOURCE:isBasketStand?BASKET_STAND_SOURCE:isJcmc?JCMC310_SOURCE:isWireWagon?WIRE_WAGON_SOURCE:isKallax?KALLAX_SOURCE:isCimbali?CIMBALI_M26_SOURCE:isSsc?SSC05MSD_SOURCE:isAgv?AGV_SOURCE:isKz?('https://www.store-express.com/shop/g/g'+(f.assetPresetId===KZ1200_PRESET_ID?'61-651-3-1':'61-651-3-4')+'/'):isZapA25706?ZAP_A25706_SOURCE:isByfp?BYFP_SOURCE:isEpd?EPD_SOURCE:isOkamura6h?OKAMURA6H_SOURCE:isH80?H80_SOURCE:isFt90?FT90_SOURCE:isBw126?BW126_SOURCE:isTre3s?TRE3S_SOURCE:isVedbo?VEDBO_SOURCE:isFos?FOS_SOURCE:isFrbc?FRBC_SOURCE:isBsm126r?BSM126R_SOURCE:isSsu1?SSU1_SOURCE:isDaikin?DAIKIN_SOURCE:isMehx?MEHX_SOURCE:isBilly?BILLY_SOURCE:isQt30h?QT30H_SOURCE:isMgtx?MGTX_SOURCE:isSar?SAR_SOURCE:isRft?RFT_SOURCE:isQt?QT_SOURCE:isPosLane?POS_LANE_SOURCE:isNocria?NOCRIA_SOURCE:isMeg?MEG_SOURCE:isLateral?LATERAL_SOURCE:BS2_SOURCE):null,status,scaleDenominator:den,projection:'orthographic-front-top-right-layout',frontDirection:'local front (not floorplan orientation)',   ...(cutawayRef?{checkoutCutawayReference:{valid:!!cutaway,support:'unverified',operation:'not-modeled',load:'unverified',installation:'unverified',...(cutaway?{nominalMm:[1200,600,900],highTopFlMm:900,lowTopFlMm:750,stepMm:150,topThicknessMm:30,storageEachWidthMm:568,storageDepthMm:579,storageHeightsMm:[648,498],drawerCount:2,shelfPositionsEstimateMm:[310,550,310],privacyCapDepthEstimateMm:80}: {})}}:{}),...(nkb120Ref?{nkb120Reference:{valid:!!nkb120,actualOccupiedEnvelope:'unverified',support:'excluded-reference-only',load:'unverified',doorOperation:'unverified',mobility:'unverified',stability:'unverified',installation:'unverified',finish:'photo-approximation',manufacturerPrice:'quote-required',...(nkb120?{nominalMm:[1200,600,1500],counterFlMm:600,upperRear:'open',trayCount:2,trayDepthMm:320,trayDepthSourceMm:30,adjustmentPitchMm:25,trayWidthEstimateMm:1120,trayFloorFlEstimateMm:[1000,1400],manufacturerLoadKgPerTier:30,slidingDoorCount:2,doorPose:'closed-static',casterCountEstimate:4,casterDiaEstimateMm:70}:{})}}:{}),...(vtb20Ref?{vtb20Reference:{valid:!!vtb20,actualOccupiedEnvelope:'unverified',support:'excluded-reference-only',operation:'unverified',payment:'unverified',electrical:'unverified',doorSweep:'unverified',stability:'unverified',installation:'unverified',manufacturerPrice:'unverified',...(vtb20?{nominalMm:[600,300,1600],frontOnlyReferenceMm:[600,350,1600],estimatedEnvelopeMm:[600,360,1600],frontProjectionBracketMm:50,rearProjectionEstimateMm:10,nominalDeltaMm:[0,60,0],bodyHeightMm:1570,feetHeightBracketMm:30,buttonCount:64,outputPockets:2,state:'closed-empty-OFF-static',doorOpenSourceDeg:110,doorFrontMaxSourceMm:569,doorSideMaxSourceMm:250,optionalStabilizer:'excluded',optionalCashless:'excluded'}:{})},...(vtb20?{dimensionScope:'estimated-closed-reference-not-manufacturer-maximum',actualOccupiedEnvelopeStatus:'unverified'}:{})}:{}),...(mpr3Ref?{mpr3Reference:{valid:!!mpr3,support:'unverified',load:'unverified',operation:'unverified',stability:'unverified',wheelSweep:'unverified',transportRoute:'unverified',installation:'unverified',actualOccupiedEnvelope:'unverified',...(mpr3?{nominalMm:[850,650,1700],fixedEnvelopeMm:[857,656,1700],nominalDeltaMm:[7,6,0],retailerAlternateMm:[859,654.5,1700],retailerAlternateStatus:'source-disagreement-unverified',innerMm:[790,595,1449],deckFlMm:212,closedBarFlMm:1255.8,wheelDiameterMm:150,wheelCount:4,brakeCount:2,state:'deployed-static-empty-closed-bar',manufacturerPrice:'unverified'}:{})},...(mpr3?{dimensionScope:'manufacturer-drawn-fixed-reference-not-swept',fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:{nominalDeltaMm:[7,6,0],retailerAlternateMm:[859,654.5,1700],retailerAlternateStatus:'source-disagreement-unverified'},actualOccupiedEnvelopeStatus:'unverified'}:{})}:{}),...(mrs060Ref?{mrs060Reference:{valid:!!mrs060,support:'unverified',installation:'unverified',freezing:'unverified',electrical:'unverified',load:'unverified',operation:'unverified',actualOccupiedEnvelope:'unverified',...(mrs060?{nominalFrontWidthMm:602,carcassDepthMm:600,rearProjectionMm:50,frontProjectionMm:93.5,shelfCount:6,shelfWidthMm:490,shelfDepthMm:400,shelfPitchMm:[155,155,130,130,130],shelfReferenceFlMm:[450,605,760,890,1020,1150],shelfFlStatus:'estimated',footPitchWidthMm:540,footPitchDepthMm:508,glassSource:'triple',glassModel:'single-visual-proxy',openAngleDeg:110,openDepthMm:1262,openSideProjectionMm:227,adjustedHeightMm:1510,openAdjustedStatus:'source-only',state:'closed-static-empty'}:{})},...(mrs060?{dimensionScope:'closed-fixed-reference',actualOccupiedEnvelopeStatus:'unverified'}:{})}:{}),...(mihl10Ref?{mihl10Reference:{valid:!!mihl10,support:'unverified',installation:'unverified',thermal:'unverified',electrical:'unverified',load:'unverified',actualOccupiedEnvelope:'unverified',...(mihl10?{manufacturerTotalHeightMm:1325,frontProjectionEstimateMm:15,frontProjectionStatus:'estimated',backguardHeightMm:750,capHeightMm:125,plateWidthMm:500,plateDepthMm:500,ringCount:2,ringRadiiStatus:'estimated',legPitchWidthMm:486,legPitchDepthMm:593,legClearanceMm:150,state:'static-off',cookwareIncluded:false,cableIncluded:false}:{})},...(mihl10?{dimensionScope:'estimated-front-projection-reference',actualFrontProjectionStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'}:{})}:{}),...(mbk4Ref?{mbk4Reference:{valid:!!mbk4,support:'unverified',load:'unverified',installation:'unverified',connection:'unverified',...(mbk4?{rightBayWidthMm:253,railPairs:7,railPitchMm:88,railFirstReferenceFlMm:200,railFirstFlStatus:'estimated',legHeightMm:125,bodyHeightMm:685,topHeightMm:40,topSheetThicknessMm:1.2,ovenIncluded:false,traysIncluded:false,assemblyCatalogHeightMm:1410,assemblyStandaloneSumMm:1460,assemblyDifferenceMm:50,assemblyStatus:'unverified'}:{})}}:{}),...(mrycl06Ref?{mrycl06Reference:{valid:!!mrycl06,support:'unverified',operation:'unverified',load:'unverified',installation:'unverified',completeOccupancy:'unverified',...(mrycl06?{nominalHeightMm:800,fixedHeightMm:1190,bgReferenceHeightMm:950,exhaustReferenceHeightMm:1145,sideShelfReferenceHeightMm:850,raisedLiftCount:1,lowerLiftCount:5,lowerLiftEstimateMm:1030,lowerLiftStatus:'estimated',shutterCount:6,shutterState:'closed-static',modeledBaskets:0,tankSourceMm:[340,475,220],tankStatus:'source-only',footPitchMm:{width:400,depth:567}}:{})}}:{}),...(hr120btRef?{hr120btReference:{valid:!!hr120bt,support:'unverified',cooling:'unverified',load:'unverified',installation:'unverified',completeOccupancy:'unverified',...(hr120bt?{nominalDepthMm:650,fixedDepthMm:683,handleProjectionMm:33,doorCount:4,doorDimensionsMm:{width:563,height:706},doorState:'closed-static',openDepthMm:1191,openSideProjectionMm:58,openStatus:'source-only',footCount:4,footPitchMm:{width:1080,depth:480},footReferenceHMm:90,heightAdjustmentSourceMm:[1910,1940],heightAdjustmentStatus:'source-only',display:'off-static'}:{})}}:{}),...(treNbRef?{treWtNbReference:{valid:!!treNb,support:'unverified',load:'unverified',installation:'unverified',removability:'not-modeled',hygiene:'unverified',...(treNb?{sku:treNb.model,topThicknessMm:1.2,noBackguard:true,slatCount:treNb.slatNominals.length,slatNominalWidthsMm:treNb.slatNominals,cleanSpaceMm:150,cleanSpaceStatus:'series-source-only',shelfFLMm:175,shelfFLStatus:'estimated-model-reference',estimatedLegDiameterMm:38,estimatedLegPitchMm:{width:treNb.estimatedLegPitchWidth,depth:495},estimatedPanelDepthMm:480,topProjection:'slat-panels-occluded-reference-only',planSymbol:'top-surface-only'}:{})}}:{}),...(kzBoardRef?{kzBoardReference:{valid:!!kzBoard,support:'unverified',connection:'unverified',load:'unverified',installation:'unverified',...(kzBoard?{sku:kzBoard.model,widthClassMm:kzBoard.widthClass,insideWidthMm:kzBoard.insideWidth,insideDepthPerSideMm:423,stageCount:kzBoard.stageCount,stageDepthMm:400,stageHeightMm:110,stageHeightStatus:kzBoard.stageHeightSource?'source':'estimated-model-reference',panel:'solid-opaque',postSectionMm:{width:26,depth:80},slitCenterMm:kzBoard.slitCenter,slitPitchMm:25,slitState:'static-surface-marks',upperShelves:0,standalone:true}:{})}}:{}),...(sar350Ref?{sar350tvcReference:{valid:!!sar350,support:'unverified',cooling:'unverified',temperature:'unverified',load:'unverified',connection:'unverified',installation:'unverified',...(sar350?{insideDimensionsMm:{width:845,depth:300,height:898},shelfCount:3,shelfReferenceFLMm:[710,920,1130],shelfProjectionMm:305,shelfFrontThicknessMm:25,shelfAdjustmentPitchMm:15,shelfAdjustmentStations:43,shelfAdjustmentSpanMm:645,shelfAdjustmentStatus:'source-only',bottomDeckDepthMm:395,bottomDeckFLMm:485,frontLipFLMm:500,shadeWidthMm:850,shadeState:'stowed-static',sideGlass:'illustrative-both-sides',frontState:'open-empty-static',casterPitchMm:{width:750,depth:338},adjusterPitchMm:804,sidePanelRemoval:'unverified',ledState:'off-static'}:{})}}:{}),...(bs096Ref?{bs096Reference:{valid:!!bs096,support:'unverified',plumbing:'unverified',hygiene:'unverified',installation:'unverified',...(bs096?{sku:bs096.model,deckHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,fixedHeightMm:950,bowlCount:bs096.bowlCount,bowlDimensionsMm:{width:bs096.bowlWidth,depth:460,height:250},drainCount:bs096.bowlCount,drainDiameterMm:186,...(bs096.bowlCount===2?{centerPartitionMm:30}:{}),legPitchMm:{width:834,depth:485},shelfFLMm:200,drainState:'static-open-reference',connection:'not-modeled',faucet:'not-modeled'}:{})}}:{}),...(smalltopRef?{checkoutSmalltopReference:{valid:!!smalltop,topSupport:'unverified',installation:'unverified',posPlacement:'not-admitted',operation:'not-modeled',...(smalltop?{staffTopHeightMm:900,customerTopHeightMm:1100,customerTopDepthMm:200,topThicknessMm:30,customerTopUndersideMm:1070,clearHeightMm:170,storageOpeningMm:{width:1156,depth:579,height:648},drawerCount:2,drawerState:'closed-static',rightLock:'static',adjustableShelves:0,lowerPartitions:0,bagShelf:'not-mounted',geometry:'source-dimensions-and-approximate-details'}:{})}}:{}),...(mgf18kRef?{mgf18kReference:{valid:!!mgf18k,topSupport:'unverified',installation:'unverified',gasHeatOilSafety:'unverified',completeOccupancy:'unverified',...(mgf18k?{nominalHeightMm:800,backguardHeightMm:150,backguardTopMm:950,chimneyAdditionalMm:65,fixedHeightMm:1015,tankOpeningMm:{width:390,depth:440},tankBottomWidthMm:370,tankDepthMm:120,legPitchMm:{x:404,y:547},controlCoverOpenFrontMm:125,controlCoverOpenStatus:'source-only',oilBoard:'unmounted-dimensions-unconfirmed',tankState:'empty-static',controlState:'closed-static',heatPipeVisual:'approximate-nonfunctional',operation:'not-modeled'}:{})},...(mgf18k?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:{worktopHeight:800,backguardHeight:150,backguardTop:950,chimneyAdditional:65,tankOpeningWidth:390,tankOpeningDepth:440,tankBottomWidth:370,tankDepth:120,legPitchX:404,legPitchY:547,controlCoverOpenFront:125},actualFrontProjectionStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'}:{})}:{}),...(as25cRef?{as25cReference:{valid:!!as25c,topSupport:'unverified',installation:'unverified',guardSafety:'unverified',...(as25c?{closedDimensionsMm:{width:566,depth:847,height:1055},guardOpenHeightMm:1315,guardOpenStatus:'source-only',bowlOuterDiameterMm:480,bowlBodyDiameterMm:446,bowlHeightMm:300,bowlCapacityL:45,componentGeometry:'approximate',operation:'not-modeled'}:{})}}:{}),...(checkoutProoferRef?{checkoutProoferReference:{valid:!!checkoutProofer,topSupport:'unverified',installation:'unverified',...(checkoutProofer?(checkoutProofer.type==='checkout'?{type:'checkout',nominalHeightMm:900,registeredHeightMm:910,heightDifferenceMm:10,heightDifferenceLocation:'unverified',openWidthMm:1155,openDepthMm:577,openHeightMm:647,topThicknessMm:30}:{type:'proofer',nominalDepthMm:645,closedDepthMm:680,handleProjectionMm:35,legPitchWMm:663,legPitchDMm:496,legHeightMm:125,legSourceSideOffsetMm:55,legModeledSideOffsetMm:53.5,legDimensionConflictMm:3,railCount:10,railPitchMm:65,combinationHeightReferenceMm:1560,combinationInstallation:'unverified'}):{})},...(checkoutProofer?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope}:{} )}:{}),...(bwWidthRef?{bwWidthVariantReference:{valid:!!bwWidth,topSupport:'unverified',installation:'unverified',...(bwWidth?{model:bwWidth.model,worktopHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,referenceHeightMm:950,nominalDeckDepthMm:540,modelFlatDeckDepthMm:530,legDiameterMm:38,legPitchXMm:bwWidth.legPitchX,legPitchYMm:495}:{})},...(bwWidth?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope}:{} )}:{}),...(refrigRef?{strictRefrigerationReference:{valid:!!refrig,topSupport:'unverified',installation:'unverified',...(refrig?{model:refrig.model,nominalDepthMm:refrig.bodyDepth,frontReferenceProjectionMm:refrig.projection,closedReferenceDepthMm:refrig.depth,projectionComponent:'approximate'}:{})},...(refrig?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope}:{} )}:{}),...(isLateral&&knownNominal?{manufacturerNominalDetailsMm:LATERAL_NOMINAL_DETAILS}:{}),...(isMeg&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:MEG_NOMINAL_DETAILS}:{}),...(isNocria&&knownEnvelope?{manufacturerNominalDetailsMm:NOCRIA_NOMINAL_DETAILS}:{}),...(isPosLane&&knownEnvelope?{manufacturerNominalDetailsMm:POS_LANE_FACTS}:{}),...(isQt&&knownEnvelope?{manufacturerNominalDetailsMm:QT_FACTS}:{}),...(isRft&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:RFT_FACTS}:{}),...(isSar&&knownEnvelope?{manufacturerNominalDetailsMm:SAR_FACTS}:{}),...(mgtxSuspect?{dimensionScope:MGTX_SCOPE,actualFrontProjectionStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isMgtx&&knownEnvelope?{registeredNominalDisplayEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:MGTX_FACTS}:{}),...(isQt30h&&knownEnvelope?{manufacturerNominalDetailsMm:QT30H_FACTS}:{}),...(isYh&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:YH650_FACTS,yh650Source:true,topSupport:false}:{}),...(yhSuspect?{yh650ReferenceScope:true,actualFixingStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isJt&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:JTSB116LH_FACTS,jtsb116lhSource:true,topSupport:false}:{}),...(jtSuspect?{jtsb116lhReferenceScope:true,actualFixingStatus:'unverified',actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isMih&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:MIH02C_FACTS,mih02cFixedSource:true,topSupport:false}:{}),...(mihSuspect?{mih02cReferenceScope:true,actualOccupiedEnvelopeStatus:'unverified',operationStatus:'unverified'}:{}),...(isGk&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:GK2509S3_FACTS,gk2509s3Source:true,topSupport:false}:{}),...(gkSuspect?{gk2509s3ReferenceScope:true,actualFixingStatus:'unverified'}:{}),...(isCl513&&knownEnvelope?{manufacturerNominalDetailsMm:CL513_FACTS,cl513ClosedSource:true,topSupport:false}:{}),...(cl513Suspect?{cl513ClosedReferenceScope:true,actualFixingStatus:'unverified'}:{}),...(isMod2&&knownEnvelope?{manufacturerNominalDetailsMm:MOD2_FACTS,mod2EmptyHopperSource:true,topSupport:false}:{}),...(mod2Suspect?{mod2StaticReferenceScope:true,actualOperationStatus:'unverified'}:{}),...(isBkw&&knownEnvelope?{manufacturerNominalDetailsMm:BKW62K_FACTS,bkw62kOpenSource:true,topSupport:false}:{}),...(bkwFamily?{wallAnchoringRequired:true,actualAnchoringStatus:'unverified',anchoringSourceUrl:BKW62K_SOURCE,bkw62kWallFixingRequired:true,bkw62kReinforcementRequired:true,bkw62kActualSeatFLVerified:false}:{}),...(isBasketStand&&knownEnvelope?{manufacturerNominalDetailsMm:BASKET_STAND_FACTS,basketStandSource:true,topSupport:false}:{}),...(basketSuspect?{basketStandReferenceScope:true}:{}),...(jcmcSuspect?{jcmcClosedReferenceScope:true,actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isJcmc&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:JCMC310_FACTS,jcmcClosedSource:true,topSupport:false}:{}),...(isWireWagon&&knownEnvelope?{manufacturerNominalDetailsMm:WIRE_WAGON_FACTS,wireWagonSource:true,topSupport:false}:{}),...(wagonSuspect?{wireWagonReferenceScope:true,actualAdjustmentStatus:'unverified'}:{}),...(isKallax&&knownEnvelope?{manufacturerNominalDetailsMm:KALLAX_FACTS,topSupport:false}:{}),...(kallaxFamily?{wallAnchoringRequired:true,actualAnchoringStatus:'unverified',anchoringSourceUrl:KALLAX_SOURCE,kallaxWallAnchoringRequired:true,kallaxActualAnchoringStatus:'unverified',kallaxAnchoringSourceUrl:KALLAX_SOURCE}:{}),...(cimbaliSuspect?{cimbaliReferenceScope:true,dimensionScope:CIMBALI_M26_SCOPE,actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isCimbali&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:CIMBALI_M26_FACTS,cimbaliFixedReferenceSource:true,topSupport:false}:{}),...(sscSuspect?{sscReferenceScope:true,dimensionScope:SSC05MSD_SCOPE,actualOccupiedEnvelopeStatus:'unverified'}:{}),...(isSsc&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:SSC05MSD_FACTS,sscFixedReferenceSource:true,topSupport:false}:{}),...(isAgv&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:AGV_FACTS,agvClosedSource:true,topSupport:false}:{}),...(isKz&&knownEnvelope?{manufacturerNominalDetailsMm:KZ_DOUBLE_FACTS,kzDoubleSource:true,topSupport:false}:{}),...(isZapA25706&&knownEnvelope?{manufacturerNominalDetailsMm:ZAP_A25706_FACTS,zapA25706SingleSource:true,topSupport:false}:{}),...(isByfp&&knownEnvelope?{manufacturerNominalDetailsMm:BYFP_FACTS,byfpVisibleSource:true,topSupport:false,topViewOrientation:'room-facing-underside'}:{}),...(isEpd&&knownEnvelope?{manufacturerNominalDetailsMm:EPD_FACTS,epdClosedSource:true,topSupport:false}:{}),...(isOkamura6h&&knownEnvelope?{manufacturerNominalDetailsMm:OKAMURA6H_FACTS,okamura6hSingleSource:true,topSupport:false}:{}),...(isH80&&knownEnvelope?{manufacturerNominalDetailsMm:H80_FACTS,topSupport:false}:{}),...(h80Family?{wallAnchoringRequired:true,actualAnchoringStatus:'unverified',anchoringSourceUrl:H80_ANCHOR_SOURCE,h80WallAnchoringRequired:true,h80ActualAnchoringStatus:'unverified',h80AnchoringSourceUrl:H80_ANCHOR_SOURCE,h80RailIncluded:false}:{}),...(isFt90&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:FT90_FACTS,ft90ClosedReference:true,topSupport:false}:{}),...(isBw126&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:BW126_FACTS,bw126BackguardReference:true,topSupport:false}:{}),...(isTre3s&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:TRE3S_FACTS,tre3sBackguardReference:true,topSupport:false}:{}),...(isVedbo&&knownEnvelope?{manufacturerNominalDetailsMm:VEDBO_FACTS,vedboTableOnlySource:true,topSupport:false}:{}),...(isFos&&knownEnvelope?{manufacturerNominalDetailsMm:FOS_FACTS,fosSingleShelfSource:true,topSupport:false}:{}),...(isFrbc&&knownEnvelope?{manufacturerNominalDetailsMm:FRBC_FACTS,frbcClosedExteriorSource:true,topSupport:false}:{}),...(isBsm126r&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:BSM126R_FACTS,bsm126rBackguardReference:true,topSupport:false}:{}),...(isSsu1&&knownEnvelope?{manufacturerNominalDetailsMm:SSU1_FACTS}:{}),...(isDaikin&&knownEnvelope?{manufacturerNominalDetailsMm:DAIKIN_FACTS,daikinClosedBodySource:true}:{}),...(isMehx&&knownEnvelope?{fixedReferenceEnvelopeDimensionsMm:knownEnvelope,manufacturerNominalDetailsMm:MEHX_FACTS,closedHandleReference:true,topSupport:false}:{}),...(isBilly&&knownEnvelope?{manufacturerNominalDetailsMm:BILLY_FACTS}:{}),...(billyFamily?{wallAnchoringRequired:true,actualAnchoringStatus:'unverified',anchoringSourceUrl:BILLY_SOURCE}:{}),reference:cutaway?{presetId:cutaway.id,revision:cutaway.revision,nearSha256:cutaway.sha,sourceUrl:cutaway.source,kind:'catalogue-envelope; staff high and low top, closed drawers and estimated details'}:nkb120?{presetId:nkb120.id,revision:nkb120.revision,nearSha256:nkb120.sha,sourceUrl:nkb120.source,kind:'catalogue-envelope, closed empty sliding-door unit, upper back open, approximate details'}:vtb20?{presetId:vtb20.id,revision:vtb20.revision,nearSha256:vtb20.sha,sourceUrl:vtb20.source,kind:'closed empty OFF static estimated envelope, not actual manufacturer maximum'}:mpr3?{presetId:mpr3.id,revision:mpr3.revision,nearSha256:mpr3.sha,sourceUrl:mpr3.source,kind:'static deployed empty cage closed retaining bar, wheel sweep and operation and load unverified'}:mrs060?{presetId:mrs060.id,revision:mrs060.revision,nearSha256:mrs060.sha,sourceUrl:mrs060.source,kind:'closed static single visual glass proxy, empty six shelves, source-only open and adjusted height; unverified installation'}:mihl10?{presetId:mihl10.id,revision:mihl10.revision,nearSha256:mihl10.sha,sourceUrl:mihl10.source,kind:'static OFF; estimated front projection; no operation or installation admission'}:mbk4?{presetId:mbk4.id,revision:mbk4.revision,nearSha256:mbk4.sha,sourceUrl:mbk4.source,kind:'standalone empty stand; seven rail pairs and right open bay; no support or assembly admission'}:mrycl06?{presetId:mrycl06.id,revision:mrycl06.revision,nearSha256:mrycl06.sha,sourceUrl:mrycl06.source,kind:'static closed shutters; one high and five estimated low lifts; operating/install envelope not admitted'}:hr120bt?{presetId:hr120bt.id,revision:hr120bt.revision,nearSha256:hr120bt.sha,sourceUrl:hr120bt.source,kind:'independent static four closed doors, handle projection reference only; opening and installation unverified'}:treNb?{presetId:treNb.id,revision:treNb.revision,nearSha256:treNb.sha,sourceUrl:treNb.source,kind:'independent static no-backguard worktop and removable panel appearances; hidden plan reference, support and installation unverified'}:kzBoard?{presetId:kzBoard.id,revision:kzBoard.revision,nearSha256:kzBoard.sha,sourceUrl:kzBoard.source,kind:'independent standalone solid board and standard floor stages only; connection, load and installation unverified'}:sar350?{presetId:sar350.id,revision:sar350.revision,nearSha256:sar350.sha,sourceUrl:sar350.source,kind:'independent static empty three shelves open front, side glass both sides; cooling and installation unverified'}:bs096?{presetId:bs096.id,revision:bs096.revision,nearSha256:bs096.sha,sourceUrl:bs096.source,kind:'independent static open basin BG950; no support, plumbing or installation admission'}:smalltop?{presetId:smalltop.id,revision:smalltop.revision,nearSha256:smalltop.sha,sourceUrl:smalltop.source,kind:'independent static two top heights and open lower storage; no support or POS placement admission'}:mgf18k?{presetId:mgf18k.id,revision:mgf18k.revision,nearSha256:mgf18k.sha,sourceUrl:mgf18k.source,kind:'independent empty tank closed controls fixed reference; accessory envelope and gas/heat/oil/installation unverified'}:as25c?{presetId:as25c.id,revision:as25c.revision,nearSha256:as25c.sha,sourceUrl:as25c.source,kind:'independent static closed empty reference; guard-open height source-only; operation, safety, installation unverified'}:checkoutProofer?{presetId:checkoutProofer.id,revision:checkoutProofer.revision,nearSha256:checkoutProofer.sha,sourceUrl:checkoutProofer.source,kind:checkoutProofer.type==='checkout'?'static open storage; H900 catalog versus H910 drawing reference, physical +10 location unverified; open bay FL and drawer exterior approximate':'static closed proofer; D645 +35; source leg chain conflicts by3 mm, pitch prioritized; 10 rails internal not depicted; combination reference H1560 unverified installation',modelReferenceMm:checkoutProofer.type==='checkout'?{openW:1155,openD:577,openH:647,openBottomFLApprox:100,topThickness:30,closedDrawerCount:2,closedDrawerExternalApprox:true,rightLockPhotoReference:true}:{bodyD:645,closedD:680,frontProjection:35,legPitch:[663,496],legHeight:125,legSideOffsetSource:55,legSideOffsetModeled:53.5,legSourceConflictMm:3,railCount:10,railPitch:65,combinationReferenceH:1560,combinationVerified:false}}:bwWidth?{presetId:bwWidth.id,revision:bwWidth.revision,nearSha256:bwWidth.sha,sourceUrl:bwWidth.source,kind:'independent width-specific static backguard worktable; nominal deck D540 and modeled witness D530; leg width datum endpoints schematic, shelf height reference only, no support/load/assembly/installation',modelReferenceMm:{worktopHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,flatDeckDepthMm:530,legDiameterMm:38,legPitchMm:[bwWidth.legPitchX,495],legDatumEndpoints:'schematic',shelfHeightReferenceMm:200}}:refrig?{presetId:refrig.id,revision:refrig.revision,nearSha256:refrig.sha,sourceUrl:refrig.source,kind:'independent static closed reference envelope; nominal body distinct from approximate front projection; operation, fixing, support and installation unverified',modelReferenceMm:{bodyDepthMm:refrig.bodyDepth,frontReferenceProjectionMm:refrig.projection,closedReferenceDepthMm:refrig.depth,...(refrig.model==='HRF-120BT3'?{frontSourceDoorWidthMm:563,frontSourceDoorHeightMm:706,frontSourceDoorLeftsMm:[25,612],frontSourceDoorBottomFLsMm:[138,864],frontSourceTopPanelBottomFLMm:1587,frontSourceFootHeightMm:90}:refrig.model==='RT-150MNCJ'?{frontSourceDoorWidthMm:570,frontSourceDoorHeightMm:623,frontSourceDoorLeftsMm:[312,910],frontSourceDoorBottomFLMm:129,frontSourceWorktopThicknessMm:40,frontSourceFootHeightMm:100,frontSourceLegPitchMm:[1120,423],openingReferenceDepthMm:1143,openingReferenceLateralRightMm:205}:{frontSourceBayWidthsMm:[220,629,51],frontSourceWorktopThicknessMm:40,frontSourceFootHeightMm:100,approximateGlassSeamXMm:534.5,frontWidthDatumVerticalEndpoints:'schematic-not-opening-height'})}}:bs2?{presetId:BS2_PRESET,revision:BS2_REVISION,nearSha256:BS2_SHA,sourceUrl:BS2_SOURCE,kind:'simplified independently verified model reference lines, not hidden lines',bowlOpeningMm:[545,460],bowlCenterXFromEnvelopeLeftMm:[312.5,887.5],bowlDepthMm:250}:lateral?{presetId:LATERAL_PRESET,revision:LATERAL_REVISION,nearSha256:LATERAL_SHA,sourceUrl:LATERAL_SOURCE,kind:'simplified independently verified model reference lines, not hidden lines; model shelf heights/door dimensions/legs are not manufacturer fixed',modelReferenceMm:LATERAL_MODEL_REFERENCE}:meg?{presetId:MEG_PRESET,revision:MEG_REVISION,nearSha256:MEG_SHA,sourceUrl:MEG_SOURCE,kind:'simplified independently verified static model reference lines, not operation/installation/wiring; nominal body dotted separately',modelReferenceMm:MEG_MODEL_REFERENCE}:nocria?{presetId:NOCRIA_PRESET,revision:NOCRIA_REVISION,nearSha256:NOCRIA_SHA,sourceUrl:NOCRIA_SOURCE,kind:'simplified independently verified static closed model, no wall anchors, motion or installation clearance',modelReferenceMm:NOCRIA_MODEL_REFERENCE}:posLane?{presetId:POS_LANE_PRESET,revision:POS_LANE_REVISION,nearSha256:POS_LANE_SHA,sourceUrl:POS_LANE_SOURCE,kind:'simplified independently verified static stand reference; screen inactive, no optional equipment or operation',modelReferenceMm:POS_LANE_MODEL}:qt?{presetId:QT_PRESET,revision:QT_REVISION,nearSha256:QT_SHA,sourceUrl:QT_SOURCE,kind:'simplified independently authored static high pose, no payment or printer operation',modelReferenceMm:QT_MODEL}:rft?{presetId:RFT_PRESET,revision:RFT_REVISION,nearSha256:RFT_SHA,sourceUrl:RFT_SOURCE,kind:'independent closed static model; support deck excludes handle, no operation or structural claim',modelReferenceMm:RFT_MODEL}:sar?{presetId:SAR_PRESET,revision:SAR_REVISION,nearSha256:SAR_SHA,sourceUrl:SAR_SOURCE,kind:'simplified independently authored empty open-top model, glass/caster approximation, no top support or refrigeration mechanism',modelReferenceMm:SAR_MODEL}:mgtx?{presetId:MGTX_PRESET,revision:MGTX_REVISION,nearSha256:MGTX_SHA,sourceUrl:MGTX_SOURCE,kind:'independent static nominal visual display, actual front controls projection and full occupancy unverified; no gas or installation',modelReferenceMm:MGTX_MODEL}:qt30h?{presetId:QT30H_PRESET,revision:QT30H_REVISION,nearSha256:QT30H_SHA,sourceUrl:QT30H_SOURCE,kind:'independent fixed18-degree static display aperture approximation, no motion, function or accessories',modelReferenceMm:QT30H_MODEL}:yh?{presetId:YH650_PRESET,revision:YH650_REVISION,nearSha256:YH650_SHA,sourceUrl:YH650_SOURCE,kind:'independent static empty dual paper-holder wall reference; no paper, mechanism, fit, cutting, shelf load, fixing or installation certification',modelReferenceMm:YH650_MODEL}:jt?{presetId:JTSB116LH_PRESET,revision:JTSB116LH_REVISION,nearSha256:JTSB116LH_SHA,sourceUrl:JTSB116LH_SOURCE,kind:'independent static OFF side-open wall hand dryer, body D219 plus rear2 fixed projection; no hand clearance, airflow, water, electricity, fixing or installation certification',modelReferenceMm:JTSB116LH_MODEL}:mih?{presetId:MIH02C_PRESET,revision:MIH02C_REVISION,nearSha256:MIH02C_SHA,sourceUrl:MIH02C_SOURCE,kind:'independent static OFF induction exterior, catalog H120 plus rear15 fixed H135, no operation, heat, electrical, actual support/load/installation certification',modelReferenceMm:MIH02C_MODEL}:gk?{presetId:GK2509S3_PRESET,revision:GK2509S3_REVISION,nearSha256:GK2509S3_SHA,sourceUrl:GK2509S3_SOURCE,kind:'independent static horizontal wall air curtain, body D190 and rear reference25, opaque-backed shallow slots; no fan, airflow, electrical, mounting or installation certification',modelReferenceMm:GK2509S3_MODEL}:cl513?{presetId:CL513_PRESET,revision:CL513_REVISION,nearSha256:CL513_SHA,sourceUrl:CL513_SOURCE,kind:'independent opaque single closed door, shallow pull and static decorative opaque-backed louvers; no hidden interior, open pose, airflow, lock, anti-tip, load or installation certification',modelReferenceMm:CL513_MODEL}:mod2?{presetId:MOD2_PRESET,revision:MOD2_REVISION,nearSha256:MOD2_SHA,sourceUrl:MOD2_SOURCE,kind:'independent static empty hopper and closed lid, whole grounded geometry; receiver pose source reference; mechanism, operation, load or installation unverified',modelReferenceMm:MOD2_MODEL}:bkw?{presetId:BKW62K_PRESET,revision:BKW62K_REVISION,nearSha256:BKW62K_SHA,sourceUrl:BKW62K_SOURCE,kind:'independent static unoccupied open visual reference; source seat FL450 is not installed height; child fit, restraint, safety, accessibility, reinforcement and installation unverified',modelReferenceMm:BKW62K_MODEL}:basketStand?{presetId:BASKET_STAND_PRESET,revision:BASKET_STAND_REVISION,nearSha256:BASKET_STAND_SHA,sourceUrl:BASKET_STAND_SOURCE,kind:'independent static stationary three open baskets, schematic wire depiction, illustrative elevation/sloped rims, no load, assembly or installation certification',modelReferenceMm:BASKET_STAND_MODEL}:jcmc?{presetId:JCMC310_PRESET,revision:JCMC310_REVISION,nearSha256:JCMC310_SHA,sourceUrl:JCMC310_SOURCE,kind:'independent opaque static closed lid; source lower body and closed whole dimensions; no interior/open motion, operation, load or installation certification',modelReferenceMm:JCMC310_MODEL}:wagon?{presetId:WIRE_WAGON_PRESET,revision:WIRE_WAGON_REVISION,nearSha256:WIRE_WAGON_SHA,sourceUrl:WIRE_WAGON_SOURCE,kind:'independent static empty single lowest-depth shelf pose; schematic wire drawing not pitch/count; operation, stability, load, adjustment and installation unverified',modelReferenceMm:WIRE_WAGON_MODEL}:kallax?{presetId:KALLAX_PRESET,revision:KALLAX_REVISION,nearSha256:KALLAX_SHA,sourceUrl:KALLAX_SOURCE,kind:'independent upright eight through-open bays; mandatory wall fixing; load/assembly/installation unverified',modelReferenceMm:KALLAX_MODEL}:cimbali?{presetId:CIMBALI_M26_PRESET,revision:CIMBALI_M26_REVISION,nearSha256:CIMBALI_M26_SHA,sourceUrl:CIMBALI_M26_SOURCE,kind:'2025 manufacturer drawing static fixed portafilter reference; no installed extent, operation, heat, utilities, load or installation certification',modelReferenceMm:CIMBALI_M26_MODEL}:ssc?{presetId:SSC05MSD_PRESET,revision:SSC05MSD_REVISION,nearSha256:SSC05MSD_SHA,sourceUrl:SSC05MSD_SOURCE,kind:'2020.12 drawing closed fixed-only reference with exact grounded authored geometry; no current installed extent, utility, operation, heat, load or installation certification',modelReferenceMm:SSC05MSD_MODEL}:agv?{presetId:AGV_PRESET,revision:AGV_REVISION,nearSha256:AGV_SHA,sourceUrl:AGV_SOURCE,kind:'independent three-glass closed reference and opaque rear mirror cue, exact body460 + handle14.5; component positions illustrative, no optics, cooling, operation, support or installation certification',modelReferenceMm:AGV_MODEL}:kz?{presetId:f.assetPresetId!,revision:'0.1.0',nearSha256:f.assetPresetId===KZ1200_PRESET_ID?KZ1200_SHA:KZ1650_SHA,sourceUrl:'https://www.store-express.com/shop/g/g'+(f.assetPresetId===KZ1200_PRESET_ID?'61-651-3-1':'61-651-3-4')+'/',kind:'independent static KZ double net empty body and floor stages, no extra shelf or support certification',modelReferenceMm:KZ_DOUBLE_FACTS}:zapA25706?{presetId:ZAP_A25706_PRESET,revision:ZAP_A25706_REVISION,nearSha256:ZAP_A25706_SHA,sourceUrl:ZAP_A25706_SOURCE,kind:'independent static single starter with included base only, model 35x42 open bays and schematic 7x7 elevation grid; nominal catalogue versus standalone envelope; no shelves/hooks/support/load/install certification',modelReferenceMm:ZAP_A25706_MODEL}:byfp?{presetId:BYFP_PRESET,revision:BYFP_REVISION,nearSha256:BYFP_SHA,sourceUrl:BYFP_SOURCE,kind:'independent visible-only room-facing underside and static decorative grille, hidden unit, exact openings, airflow and installation unverified',modelReferenceMm:BYFP_MODEL}:epd?{presetId:EPD_PRESET,revision:EPD_REVISION,nearSha256:EPD_SHA,sourceUrl:EPD_SOURCE,kind:'independent closed empty showcase, inner height272 source, stage/panes/waist approximate, static OFF, no support or operation',modelReferenceMm:EPD_MODEL}:okamura6h?{presetId:OKAMURA6H_PRESET,revision:OKAMURA6H_REVISION,nearSha256:OKAMURA6H_SHA,sourceUrl:OKAMURA6H_SOURCE,kind:'independent static single unit W1240, nominal/linked W1200 separate; 5 shelf positions illustrative, no load, fixing, support or installation certification',modelReferenceMm:OKAMURA6H_MODEL}:h80?{presetId:H80_PRESET,revision:H80_REVISION,nearSha256:H80_SHA,sourceUrl:H80_SOURCE,kind:'independent static empty open storage and closed drawer fronts, wall fixing required, actual rail/anchoring/load/assembly unverified',modelReferenceMm:H80_MODEL}:ft90?{presetId:FT90_PRESET,revision:FT90_REVISION,nearSha256:FT90_SHA,sourceUrl:FT90_SOURCE,kind:'independently modeled static closed left-machinery freezer; nominal body D600 plus handle26; open depth1143 source only, no upper support, load or installation',modelReferenceMm:FT90_MODEL}:bw126?{presetId:BW126_PRESET,revision:BW126_REVISION,nearSha256:BW126_SHA,sourceUrl:BW126_SOURCE,kind:'independently modeled static worktable; nominal deck D540, modeled flat D530 excludes R5 transitions; no upper support, loading or installation',modelReferenceMm:BW126_MODEL}:tre3s?{presetId:TRE3S_PRESET,revision:TRE3S_REVISION,nearSha256:TRE3S_SHA,sourceUrl:TRE3S_SOURCE,kind:'independently modeled three open dry bowls, source depth280, bowl W/D/center approximate; nominal worktop and fixed backguard envelope distinct; no plumbing or support',modelReferenceMm:TRE3S_MODEL}:vedbo?{presetId:VEDBO_PRESET,revision:VEDBO_REVISION,nearSha256:VEDBO_SHA,sourceUrl:VEDBO_SOURCE,kind:'independent rounded tabletop and splayed-leg visual approximation, table only and zero included chairs, no support/load/stability/assembly certification',modelReferenceMm:VEDBO_MODEL}:fos?{presetId:FOS_PRESET,revision:FOS_REVISION,nearSha256:FOS_SHA,sourceUrl:FOS_SOURCE,kind:'empty independent single-sided base plus two shelves, adjustable heights illustrated, no verified load, support, anchoring or assembly',modelReferenceMm:FOS_MODEL}:frbc?{presetId:FRBC_PRESET,revision:FRBC_REVISION,nearSha256:FRBC_SHA,sourceUrl:FRBC_SOURCE,kind:'independent closed static exterior, component dimensions authored approximate; no inner trays, opening, cooling, upper support or installation',modelReferenceMm:FRBC_MODEL}:bsm126r?{presetId:BSM126R_PRESET,revision:BSM126R_REVISION,nearSha256:BSM126R_SHA,sourceUrl:BSM126R_SOURCE,kind:'independent static dry sink, physical front-left bowl/right board; nominal worktop and derived backguard envelope distinct; no plumbing or support/installation',modelReferenceMm:BSM126R_MODEL}:ssu1?{presetId:SSU1_PRESET,revision:SSU1_REVISION,nearSha256:SSU1_SHA,sourceUrl:SSU1_SOURCE,kind:'independent static fixed20 portrait display, base footprint separate from conservative full-support footprint, no operation or installation certification',modelReferenceMm:SSU1_MODEL}:daikin?{presetId:DAIKIN_PRESET,revision:DAIKIN_REVISION,nearSha256:DAIKIN_SHA,sourceUrl:DAIKIN_SOURCE,kind:'independent static closed indoor body, no mounting plate, open panel, operation, installation or support certification',modelReferenceMm:DAIKIN_MODEL}:mehx?{presetId:MEHX_PRESET,revision:MEHX_REVISION,nearSha256:MEHX_SHA,sourceUrl:MEHX_SOURCE,kind:'independently authored static closed reference, nominal body plus documented handle projection; no operation, top support, installation or open-door clearance certification',modelReferenceMm:MEHX_MODEL}:billy?{presetId:BILLY_PRESET,revision:BILLY_REVISION,nearSha256:BILLY_SHA,sourceUrl:BILLY_SOURCE,kind:'independent static empty reference, wall anchoring required by maker, actual anchoring and structural installation unverified',modelReferenceMm:BILLY_MODEL}:null,name:f.name,manufacturer:f.manufacturer??null,model:f.model??null};
  const viewTitles={top:isByfp&&knownEnvelope?'下面（室内側）':'上面（正面側＝下）',front:smalltop||cutaway?'正面（スタッフ側）':'正面',right:'右側面（正面側＝左）'};
  const views=[top,front,right].map(v=>`<g data-role="equipment-view" data-view="${v.name}" data-envelope-width-mm="${n(v.w*den)}" data-envelope-height-mm="${n(v.h*den)}">${text(Math.min(v.x,350),v.y-5,viewTitles[v.name],' data-role="equipment-view-title" font-size="4" font-weight="bold"')}${cutaway?checkoutCutawayReferenceLines(v,den):nkb120?nkb120ReferenceLines(v,den):vtb20?vtb20ReferenceLines(v,den):mpr3?mpr3ReferenceLines(v,den):mrs060?mrs060ReferenceLines(v,den):mihl10?mihl10ReferenceLines(v,den):mbk4?mbk4ReferenceLines(v,den):mrycl06?mrycl06ReferenceLines(v,den):hr120bt?hr120btReferenceLines(v,den):treNb?treWtNbReferenceLines(v,den,treNb):kzBoard?kzBoardReferenceLines(v,den,kzBoard):sar350?sar350tvcReferenceLines(v,den):bs096?bs096BgReferenceLines(v,den,bs096):smalltop?checkoutSmalltopReferenceLines(v,den):mgf18k?mgf18kReferenceLines(v,den):as25c?as25cReferenceLines(v,den):checkoutProofer?checkoutProoferReferenceLines(v,den,checkoutProofer):bwWidth?bwWidthReferenceLines(v,den,bwWidth):refrig?refrigerationReferenceLines(v,den,refrig):bs2?bs2Reference(v,den):lateral?lateralReference(v,den):meg?megReference(v,den):nocria?nocriaReference(v,den):posLane?checkoutLaneReference(v,den):qt?qt300Reference(v,den):rft?rftReference(v,den):sar?sarReference(v,den):mgtx?mgtxReference(v,den):qt30h?qt30hReference(v,den):billy?billyReference(v,den):mehx?mehxReference(v,den):daikin?daikinReference(v,den):ssu1?ssu1Reference(v,den):bsm126r?bsm126rReference(v,den):frbc?frbcReference(v,den):fos?fosReference(v,den):vedbo?vedboReference(v,den):tre3s?tre3sReference(v,den):bw126?bw126Reference(v,den):ft90?ft90Reference(v,den):h80?h80Reference(v,den):okamura6h?okamura6hReference(v,den):epd?epdReference(v,den):byfp?byfpReference(v,den):kz?kzDoubleReference(v,den,f.assetPresetId===KZ1200_PRESET_ID?1200:1650):zapA25706?zapA25706Reference(v,den):agv?agvReference(v,den):ssc?ssc05msdReference(v,den):cimbali?cimbaliM26Reference(v,den):kallax?kallaxReference(v,den):wagon?wireWagonReference(v,den):jcmc?jcmc310Reference(v,den):basketStand?basketStandReference(v,den):bkw?bkw62kReference(v,den):mod2?mod2Reference(v,den):cl513?cl513Reference(v,den):gk?gk2509s3Reference(v,den):mih?mih02cReference(v,den):jt?jtsb116lhReference(v,den):yh?yh650Reference(v,den):''}${rect('equipment-registered-envelope',v.x,v.y,v.w,v.h,' fill="none" stroke="#222" stroke-width=".45"')}</g>`).join('');
  const barMm=den*20,barX=366,barY=23;
  // Exact showcase fits the separate upper-right fact panel at its 1:20 scale.
  const nominalDetails=cutaway? `<g data-role="equipment-cutaway-facts">${text(210,53,'ストア・エキスプレス 61-830-2-1',' font-size="4" font-weight="bold"')}${text(210,61,'公称・登録参考 W1200 × D600 × H900',' font-size="3.5"')}${text(210,68,'スタッフ左FL900／右FL750、段差150',' font-size="3.5"')}${text(210,75,'天板t30、収納各W568/D579 H648/498',' font-size="3.5"')}${text(210,82,'閉引出2右錠、棚3枚t20/60ピッチ',' font-size="3.5"')}${text(210,89,'棚FL310/550・310、後小天板奥行80推定',' font-size="3.4"')}${text(210,96,'支持・荷重・操作・固定・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:nkb120? `<g data-role="equipment-nkb120-facts">${text(210,53,'愛知ディスプレイ製作所 NKB-120',' font-size="4" font-weight="bold"')}${text(210,61,'公称・登録参考 W1200 × D600 × H1500',' font-size="3.5"')}${text(210,68,'台FL600、背面開放、箱棚D320×2',' font-size="3.5"')}${text(210,75,'箱深さ30、調整25ピッチ／資料値',' font-size="3.5"')}${text(210,82,'棚FL1000/1400・幅1120・φ70×4は推定',' font-size="3.5"')}${text(210,89,'閉引違扉2、1段30kgメーカー値のみ',' font-size="3.5"')}${text(210,96,'支持・荷重・走行・仕上色・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:vtb20? `<g data-role="equipment-vtb20-facts">${text(210,53,'グローリー VT-B20 固定64口座',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W600 × D300 × H1600（突起除）',' font-size="3.5"')}${text(210,68,'前(50)込みD350資料参考／後10推定',' font-size="3.5"')}${text(210,75,'登録推定 W600 × D360 × H1600',' font-size="3.5"')}${text(210,82,'閉・空・OFF、二受け口・別売安定脚なし',' font-size="3.5"')}${text(210,89,'開110°・前最大569／側最大250は資料のみ',' font-size="3.5"')}${text(210,96,'実機最外・操作・決済・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mpr3? `<g data-role="equipment-mpr3-facts">${text(210,53,'マキテック MPR-3 C型',' font-size="4" font-weight="bold"')}${text(210,61,'呼称 W850 × D650 × H1700',' font-size="3.5"')}${text(210,68,'図面最外 W857 × D656 × H1700（差+7/+6/0）',' font-size="3.5"')}${text(210,75,'格子FL212 / 閉バーFL1255.8 / 内790×595×1449',' font-size="3.5"')}${text(210,82,'φ150 四輪自在 / 2輪ストッパ（静止参考）',' font-size="3.5"')}${text(210,89,'販売店別記859×654.5は未確認',' font-size="3.5"')}${text(210,96,'移動・旋回・荷重・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mrs060? `<g data-role="equipment-mrs060-facts">${text(210,53,'フクシマガリレイ MRS-060FWSR2-15',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W600（前幅602）× D650 × H1500',' font-size="3.5"')}${text(210,68,'閉時 D743.5 = 本体600 + 背50 + 前93.5',' font-size="3.5"')}${text(210,75,'6棚 W490×D400 / 155・155・130×3',' font-size="3.5"')}${text(210,82,'棚FL推定 / 三層ガラス資料・単層視覚参考',' font-size="3.5"')}${text(210,89,'開扉110° D1262・側227 / H1510資料のみ',' font-size="3.5"')}${text(210,96,'冷凍・開閉・電気・断熱・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mihl10? `<g data-role="equipment-mihl10-facts">${text(210,53,'マルゼン MIHL-10',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W600 × D750 × H450 mm',' font-size="3.5"')}${text(210,68,'背板750 + 上部125 / 資料総H1325',' font-size="3.5"')}${text(210,75,'登録D765 / 前出15推定',' font-size="3.5"')}${text(210,82,'500角プレート / 2輪半径推定',' font-size="3.5"')}${text(210,89,'脚芯486×593 / 脚150 / OFF・鍋なし',' font-size="3.5"')}${text(210,96,'加熱・保温・電気・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mbk4? `<g data-role="equipment-mbk4-facts">${text(210,53,'マルゼン MBK-4 / 02710',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W770 × D645 × H850 mm',' font-size="3.5"')}${text(210,68,'右開口W253 / 左7段×2レール・ピッチ88',' font-size="3.5"')}${text(210,75,'脚125 / 本体685 / 天板40・板t1.2',' font-size="3.5"')}${text(210,82,'上段なし・トレーなし / 下部隠れ線',' font-size="3.5"')}${text(210,89,'組合せH1410 vs 単体和1460 / 差50保留',' font-size="3.5"')}${text(210,96,'支持・載置・荷重・接合・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mrycl06? `<g data-role="equipment-mrycl06-facts">${text(210,53,'マルゼン MRY-CL06 / 06797',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W600 × D700 × H800 mm',' font-size="3.5"')}${text(210,68,'BG950 / 排気1145 / リフト固定1190',' font-size="3.5"')}${text(210,75,'1上5下静止推定・6閉蓋・籠なし',' font-size="3.5"')}${text(210,82,'側棚FL850 / 4脚芯400×567',' font-size="3.5"')}${text(210,89,'槽340×475×220は資料のみ',' font-size="3.5"')}${text(210,96,'運転・熱・配管・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:hr120bt? `<g data-role="equipment-hr120bt-facts">${text(210,53,'ホシザキ HR-120BT / D39032',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W1200 × D650 × H1910 mm',' font-size="3.5"')}${text(210,68,'取手前出33 / 固定閉時D683 mm',' font-size="3.5"')}${text(210,75,'閉4扉 W563 × H706 mm',' font-size="3.5"')}${text(210,82,'開扉D1191・左右突出58 資料のみ',' font-size="3.5"')}${text(210,89,'4脚芯1080×480 / 脚FL90基準',' font-size="3.5"')}${text(210,96,'開扉・調節・冷却・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:treNb? `<g data-role="equipment-tre-nb-facts">${text(210,53,'タニコー '+treNb.model+' / 2025カタログ',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W'+treNb.width+' × D600 × H850 mm',' font-size="3.5"')}${text(210,68,'天板t1.2 / BGなし',' font-size="3.5"')}${text(210,75,'下棚 '+treNb.slatNominals.length+'枚（公称幅 '+treNb.slatNominals.join('+')+' mm）',' font-size="3.5"')}${text(210,82,'清掃下部150 mm（シリーズ資料値）',' font-size="3.5"')}${text(210,89,'棚FL175・脚寸法は独自推定',' font-size="3.5"')}${text(210,96,'上面茶破線＝天板下の隠れ参考',' font-size="3.3" fill="#8a5a20"')}${text(210,103,'支持・取外し・荷重・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:kzBoard? `<g data-role="equipment-kz-board-facts">${text(210,53,'ストア・エキスプレス '+kzBoard.model,' font-size="4" font-weight="bold"')}${text(210,61,'外形 W'+kzBoard.width+' × D'+kzBoard.depth+' × H1200 mm',' font-size="3.5"')}${text(210,68,'W'+kzBoard.widthClass+'級 / 内W'+kzBoard.insideWidth+' / 内D423（片側）',' font-size="3.5"')}${text(210,75,'標準床板D400 × '+kzBoard.stageCount+' / FL110'+(kzBoard.stageHeightSource?'資料値':'独自推定'),' font-size="3.5"')}${text(210,82,'無孔板・支柱26×80・スリット芯'+kzBoard.slitCenter,' font-size="3.5"')}${text(210,89,'上段棚なし・スリット静止意匠・単体',' font-size="3.5"')}${text(210,96,'連結・荷重・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:sar350? `<g data-role="equipment-sar350-facts">${text(210,53,'パナソニック SAR-350TVC / 2019.3.6',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W890 × D600 × H1500 mm',' font-size="3.5"')}${text(210,68,'内W845・棚D300・H898 / 正面開放',' font-size="3.5"')}${text(210,75,'棚3：FL710/920/1130（固定参考）',' font-size="3.5"')}${text(210,82,'底D395/FL485・棚投影305・前縁25',' font-size="3.5"')}${text(210,89,'調整15×43＝645資料値・シェード850',' font-size="3.5"')}${text(210,96,'左右透明面・空棚・LED OFF・連結未認証',' font-size="3.3" fill="#8a5a20"')}${text(210,103,'冷却・荷重・支持・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:bs096? `<g data-role="equipment-bs096-facts">${text(210,53,'マルゼン '+bs096.model+' / '+bs096.drawing,' font-size="4" font-weight="bold"')}${text(210,61,'公称 W900 × D600 × H800 mm',' font-size="3.5"')}${text(210,68,'BG150 × D60 / 固定総高950 mm',' font-size="3.5"')}${text(210,75,'槽 '+bs096.bowlCount+' × ('+bs096.bowlWidth+' × 460 × 深さ250) mm',' font-size="3.5"')}${text(210,82,'排水口 '+bs096.bowlCount+' × φ186'+(bs096.bowlCount===2?' / 中央30':'')+' / 脚芯834×485 mm',' font-size="3.5"')}${text(210,89,'棚FL200 / 空槽・水栓／配管未装着',' font-size="3.5"')}${text(210,96,'支持・給排水・衛生・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:smalltop? `<g data-role="equipment-smalltop-facts">${text(210,53,'ストア・エキスプレス 61-830-18-1',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W1200 × D600 × H1100 mm',' font-size="3.5"')}${text(210,68,'スタッフ天板H900 / 客小天板H1100',' font-size="3.5"')}${text(210,75,'小天板D200 / 天板T30 / 下空170 mm',' font-size="3.5"')}${text(210,82,'下部開口 W1156 × D579 × H648 mm',' font-size="3.5"')}${text(210,89,'閉引出2・右鍵 / 可動棚0 / POS別',' font-size="3.5"')}${text(210,96,'詳細形状推定・支持・開閉・施工未認証',' font-size="3.3" fill="#8a5a20"')}</g>`:mgf18k? `<g data-role="equipment-mgf18k-facts">${text(210,53,'マルゼン MGF-18K / 06803 2016.1',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W430 × D600 × H800 mm',' font-size="3.5"')}${text(210,68,'BG150 → H950＋煙突65 → H1015 mm',' font-size="3.5"')}${text(210,75,'槽口390×440／槽底W370／深さ120 mm',' font-size="3.5"')}${text(210,82,'脚芯404×547／開操作カバー前出125資料のみ',' font-size="3.4"')}${text(210,89,'空槽・閉カバー・油切板未装着（寸法未確認）',' font-size="3.4"')}${text(210,96,'部品輪郭は推定、支持・ガス・熱・施工未認証',' font-size="3.4" fill="#8a4a00"')}</g>`:as25c? `<g data-role="equipment-as25c-facts">${text(210,53,'愛工舎 AS25C / P-88093F',' font-size="4" font-weight="bold"')}${text(210,61,'公称／閉モデル W566 × D847 × H1055 mm',' font-size="3.5"')}${text(210,68,'ガード開 H1315 mm（資料値のみ・図示しない）',' font-size="3.5" fill="#8a4a00"')}${text(210,75,'ボウル外周φ480／本体φ446／H300 mm',' font-size="3.5"')}${text(210,82,'45L・空ボウル／閉ガード／停止 静止参考',' font-size="3.4"')}${text(210,89,'部品位置・形状は推定、支持・安全・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:checkoutProofer? `<g data-role="equipment-checkout-proofer-facts">${text(210,53,(checkoutProofer.type==='checkout'?'ストア・エキスプレス ':'マルゼン ')+checkoutProofer.model,' font-size="4" font-weight="bold"')}${text(210,61,checkoutProofer.type==='checkout'?'公称H900／参考外形H910・差10の部位未確認':'公称D645＋取手35＝閉時登録参考D680',' font-size="3.5"')}${text(210,68,checkoutProofer.type==='checkout'?'開口1155×577×647／天板30（資料値）':'脚芯663×496／脚高125（資料値）',' font-size="3.5"')}${text(210,75,checkoutProofer.type==='checkout'?'開口FL位置・引出外形（2個／右鍵）は模式':'左右55の図示とW770は3mm差・芯優先53.5',' font-size="3.4"')}${text(210,82,checkoutProofer.type==='checkout'?'H差の位置・調整範囲は未確認':'10段65ピッチ（閉扉内は描かない）',' font-size="3.4"')}${text(210,89,checkoutProofer.type==='checkout'?'茶点線：開口配置と引出外形の独自近似':'組合せH1560は資料値・接合形態は仮説',' font-size="3.4"')}${text(210,96,'上面支持・荷重・固定・施工未認証',' font-size="3.4"')}</g>`:bwWidth? `<g data-role="equipment-bw-width-nominal-facts">${text(210,53,'マルゼン '+bwWidth.model+'（'+bwWidth.drawing+'）',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W'+bwWidth.width+' × D600 × H800 / BG150 → H950 mm',' font-size="3.5"')}${text(210,68,'公称天面D540／平坦面D530（独自幾何参考）',' font-size="3.5"')}${text(210,75,'脚φ38・芯'+bwWidth.legPitchX+'×495／棚高200（資料値）',' font-size="3.5"')}${text(210,82,'脚縦線端部は模式／棚高さ基準のみ',' font-size="3.4"')}${text(210,89,'上面支持・荷重・組立・施工未認証',' font-size="3.5"')}</g>`:refrig? `<g data-role="equipment-refrigeration-nominal-facts">${text(210,53,'ホシザキ '+refrig.model+'（'+refrig.drawing+'）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W'+refrig.width+' × D'+refrig.bodyDepth+' × H'+refrig.height+' mm',' font-size="3.6"')}${text(210,68,'前方参考突起+'+refrig.projection+' / 閉時登録参考D'+refrig.depth+' mm',' font-size="3.6"')}${text(210,75,'突起部位は独自近似・機構未確認',' font-size="3.5"')}${text(210,82,'上面支持・荷重・固定・施工未認証',' font-size="3.5"')}${text(210,89,refrig.model==='HRF-120BT3'?'正面資料：4扉 W563×H706・脚高90':refrig.model==='RT-150MNCJ'?'2閉扉 W570×H623・脚芯1120×423':'正面資料：区切りW220 / 629 / 51・脚高100',' font-size="3.5"')}${text(210,96,refrig.model==='HRF-120BT3'?'破線：扉・パネル・脚高基準（脚形状未描画）':refrig.model==='RT-150MNCJ'?'脚中心線・脚高基準のみ／開扉D1143は資料値':'縦線は幅位置のみ／茶点線は引戸境界模式',' font-size="3.4"')}</g>`:yh? `<g data-role="equipment-yh650-nominal-facts">${text(210,53,'TOTO YH650#NW1（空参考）',' font-size="4" font-weight="bold"')}${text(210,61,'本体W325×D110×H97／棚厚15',' font-size="3.5"')}${text(210,68,'棚局所高さ82〜97（設置FLではない）',' font-size="3.4"')}${text(210,75,'棚上面FL700／取付ピッチ200 資料値',' font-size="3.4"')}${text(210,82,'紙・機構なし／高さ自動適用なし',' font-size="3.4"')}${text(210,89,'固定・紙適合・荷重・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:jt? `<g data-role="equipment-jtsb116lh-nominal-facts">${text(210,53,'三菱電機 JT-SB116LH-W（静止参考）',' font-size="4" font-weight="bold"')}${text(210,61,'本体W300×D219×H755／後2参考',' font-size="3.5"')}${text(210,68,'背板230×63×1.2は資料値',' font-size="3.4"')}${text(210,75,'前縁722.5／後755は資料値',' font-size="3.4"')}${text(210,82,'指定断面77は手の通過を保証しない',' font-size="3.4"')}${text(210,89,'固定・気流・水・安全・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:mih? `<g data-role="equipment-mih02c-nominal-facts">${text(232,53,'マルゼン MIH-02C（静止OFF）',' font-size="4" font-weight="bold"')}${text(232,61,'公称W300×D450×H120／後縁＋15',' font-size="3.5"')}${text(232,68,'固定参考H135・プレート275×300',' font-size="3.4"')}${text(232,75,'脚ピッチ266×325／胴下端FL14',' font-size="3.4"')}${text(232,82,'リング・グリル・ノブは独自近似',' font-size="3.4"')}${text(232,89,'配線・熱・荷重・作動・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:gk? `<g data-role="equipment-gk2509s3-nominal-facts">${text(232,53,'三菱電機 GK-2509S3（静止参考）',' font-size="4" font-weight="bold"')}${text(232,61,'本体W900×D190×H153／後25参考',' font-size="3.5"')}${text(232,68,'背面板H105／吸込幅870は資料値',' font-size="3.4"')}${text(232,75,'下面幅130／中央80は資料値',' font-size="3.4"')}${text(232,82,'グリル・側面・板は独自近似',' font-size="3.4"')}${text(232,89,'気流・運転・電気・取付未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:cl513? `<g data-role="equipment-cl513-nominal-facts">${text(210,53,'山崎産業 CL513-000X-MB アイボリー',' font-size="4" font-weight="bold"')}${text(210,61,'公称W455×D400×H1790（製品外形）',' font-size="3.5"')}${text(210,68,'片扉閉時／内部・用具・開扉未モデル',' font-size="3.4"')}${text(210,75,'取手凹部・蝶番3・ルーバー12は参考',' font-size="3.4"')}${text(210,82,'装飾ルーバー・通風経路なし',' font-size="3.4"')}${text(210,89,'上面支持なし・転倒防止・固定未確認',' font-size="3.3"')}${text(210,96,'施錠・荷重・組立・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:mod2? `<g data-role="equipment-mod2-nominal-facts">${text(210,53,'ラ・チンバリ MOD-2（2021-12-13）',' font-size="4" font-weight="bold"')}${text(210,61,'公称215×405×625 / 本体352＋襟73＋200',' font-size="3.4"')}${text(210,68,'空ホッパーφ190 H200 / FL425～625',' font-size="3.5"')}${text(210,75,'トレーW160 FL50 / 受け125～140資料',' font-size="3.3"')}${text(210,82,'固定受け125＝FL175 / 脚φ22・140×195',' font-size="3.3"')}${text(210,89,'上面支持なし・作動・刃・豆は未モデル',' font-size="3.3"')}${text(210,96,'電気・荷重・衛生・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:bkw? `<g data-role="equipment-bkw62k-nominal-facts">${text(210,53,'コンビウィズ BK-W62K（開時・静止）',' font-size="4" font-weight="bold"')}${text(210,61,'公称開286×280×676 / 閉D98資料のみ',' font-size="3.4"')}${text(210,68,'メーカー座面参考FL450（取付未確認）',' font-size="3.4"')}${text(210,75,'モデル局所座面144～171は独自参考',' font-size="3.4"')}${text(210,82,'ガード外観模式・拘束／適合未認証',' font-size="3.4"')}${text(210,89,'安全・耐荷重・アクセシビリティ未認証',' font-size="3.3"')}${text(210,96,'メーカー指定：壁固定・補強必須・未確認',' font-size="3.3" fill="#8a4a00"')}</g>`:basketStand? `<g data-role="equipment-basketstand-nominal-facts">${text(210,53,'ストア・エキスプレス 61-778-61-2 黒',' font-size="4" font-weight="bold"')}${text(210,61,'公称外形320×345×900 / カゴ3個',' font-size="3.6"')}${text(210,68,'各カゴ290×330×200 / リム線φ4（資料）',' font-size="3.4"')}${text(210,75,'底高90/350/610・傾斜リムは独自参考',' font-size="3.4"')}${text(210,82,'上面3個の重なり投影 / 網目は模式',' font-size="3.3"')}${text(210,89,'固定静止・キャスターなし・上面支持なし',' font-size="3.3"')}${text(210,96,'荷重・安定性・組立・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:jcmc? `<g data-role="equipment-jcmc-nominal-facts">${text(210,53,'JCM JCMC-310（2018/4 承認図）',' font-size="4" font-weight="bold"')}${text(210,61,'閉時1104×743×852 / 下部1100×690×716',' font-size="3.3"')}${text(210,68,'下部FL75～791 / 後ヒンジ突出40',' font-size="3.5"')}${text(210,75,'庫内960×550×616・開蓋85°（資料のみ）',' font-size="3.3"')}${text(210,82,'内部・開蓋・開閉余地は未モデル',' font-size="3.4"')}${text(210,89,'固定静止・現占有未確認 / 上面支持なし',' font-size="3.3"')}${text(210,96,'冷却・電気・荷重・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:wagon? `<g data-role="equipment-wirewagon-nominal-facts">${text(210,53,'ストア・エキスプレス 61-753-26-4',' font-size="4" font-weight="bold"')}${text(210,61,'公称W600×D450×H860 mm',' font-size="3.6"')}${text(210,68,'最大カゴ深さ710 / 5段調整（資料）',' font-size="3.5"')}${text(210,75,'最深棚FL150は独自参考 / 棚1枚のみ',' font-size="3.4"')}${text(210,82,'線材φ2.5・枠φ8・キャスターφ50（資料）',' font-size="3.3"')}${text(210,89,'線の本数・ピッチ・調整位置は模式',' font-size="3.3"')}${text(210,96,'走行・制動・荷重・組立・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:kallax? `<g data-role="equipment-kallax-nominal-facts">${text(210,53,'IKEA KALLAX 203.518.84 白・縦置き',' font-size="4" font-weight="bold"')}${text(210,61,'公称765×390×1465（寸法欄）',' font-size="3.6"')}${text(210,68,'2列×4段・背板なし / 開口参考',' font-size="3.5"')}${text(210,75,'開口335×334.75・板厚40/15は独自参考',' font-size="3.3"')}${text(210,82,'横置き・別売脚・収納部品なし',' font-size="3.4"')}${text(210,89,'荷重・組立・上面支持／施工未認証',' font-size="3.3"')}${text(210,96,'メーカー指定：壁固定必須・未確認',' font-size="3.5" fill="#8a4a00"')}</g>`:cimbali?  `<g data-role="equipment-cimbali-nominal-facts">${text(210,53,'ラ・チンバリ M26-DT/2CPT(TS)（2025）',' font-size="4" font-weight="bold"')}${text(210,61,'公称604×547×558 / 固定参考604×600×558',' font-size="3.4"')}${text(210,68,'本体上端548・レール558 / トレー190',' font-size="3.5"')}${text(210,75,'抽出口311・カップ高さ121（機器底基準）',' font-size="3.3"')}${text(210,82,'脚φ50・ピッチ340×315（資料）',' font-size="3.4"')}${text(210,89,'固定ハンドル姿勢・現占有未確認',' font-size="3.3"')}${text(210,96,'熱・蒸気・電気・荷重・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:ssc? `<g data-role="equipment-ssc-nominal-facts">${text(210,53,'マルゼン SSC-05MSD（09635 / 2020.12）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体680×560×685 / 固定参考740×625×715',' font-size="3.4"')}${text(210,68,'左60・前65・上30（旧図面参考）',' font-size="3.5"')}${text(210,75,'庫内375×390×398 / 5段68・網3枚・二重ガラス',' font-size="3.3"')}${text(210,82,'保守後300・左500（資料のみ・未検証）',' font-size="3.4"')}${text(210,89,'柔軟ホース・配線・開扉・現占有未確認',' font-size="3.3"')}${text(210,96,'加熱・蒸気・電気・耐荷重／施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:agv? `<g data-role="equipment-agv-nominal-facts">${text(210,53,'ＳＤＲＳ AGV-G390X（RQF-ED-0074-01）',' font-size="4" font-weight="bold"')}${text(210,61,'本体D460＋取手14.5＝閉時D474.5 mm',' font-size="3.6"')}${text(210,68,'内寸380×418.5×825・棚317×367×4',' font-size="3.5"')}${text(210,75,'開口349×785 / 下ユニットH510（資料）',' font-size="3.4"')}${text(210,82,'開扉D851.5・最大160°（資料のみ）',' font-size="3.3"')}${text(210,89,'三面ガラス・不透明背面 / 棚位置は独自参考',' font-size="3.3"')}${text(210,96,'停止・冷却／光学／支持／施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>` :kz? `<g data-role="equipment-kz-double-facts">${text(210,53,'KZ両面ネット本体（空参考）',' font-size="4" font-weight="bold"')}${text(210,61,'W926 × D876 × H'+(f.assetPresetId===KZ1200_PRESET_ID?'1200':'1650'),' font-size="3.5"')}${text(210,68,'床板D400×2／網目50mm資料',' font-size="3.4"')}${text(210,75,'上段棚・連結別売未モデル',' font-size="3.4"')}${text(210,82,'荷重・固定・組立・施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:zapA25706? `<g data-role="equipment-zap-nominal-facts">${text(210,53,'ZAP A25706 片面メッシュ・スタート',' font-size="4" font-weight="bold"')}${text(210,61,'単体 W925 × D515 × H1200 mm',' font-size="3.6"')}${text(210,68,'呼称 W900 × D450（資料値）',' font-size="3.5"')}${text(210,75,'付属基台FL110 / 上棚・フック別売未モデル',' font-size="3.4"')}${text(210,82,'網目35×42は独自モデル / 図は模式7×7',' font-size="3.3"')}${text(210,89,'基台・支柱・網線の部品寸法は独自参考',' font-size="3.3"')}${text(210,96,'上面・基台支持／荷重／固定／施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:byfp? `<g data-role="equipment-byfp-nominal-facts">${text(210,53,'ダイキン BYFP56D（2020/2022資料）',' font-size="4" font-weight="bold"')}${text(210,61,'室内露出 620×620×8 mm（資料値）',' font-size="3.6"')}${text(210,68,'全組立46 / 隠蔽本体575（資料のみ）',' font-size="3.5"')}${text(210,75,'天井開口585–595（資料のみ・未モデル）',' font-size="3.4"')}${text(210,82,'下面格子・吹出口位置／寸法は独自参考',' font-size="3.3"')}${text(210,89,'隠蔽本体・フィルター・風量・可動未確認',' font-size="3.3"')}${text(210,96,'天井下端・施工固定は別図／未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:epd? `<g data-role="equipment-epd-nominal-facts">${text(210,53,'チヨダディステム EPD0945C-M',' font-size="4" font-weight="bold"')}${text(210,61,'公称 W900 × D450 × H900 mm',' font-size="3.6"')}${text(210,68,'展示内高272（資料値）・内幅奥行未確認',' font-size="3.5"')}${text(210,75,'引戸・腰収納棚1・LEDスタンド（資料）',' font-size="3.4"')}${text(210,82,'ガラス厚・盤面・腰部・脚位置は独自参考',' font-size="3.3"')}${text(210,89,'閉時・無商品・照明停止（静止モデル）',' font-size="3.3"')}${text(210,96,'上面／収納内載置・荷重／施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:okamura6h? `<g data-role="equipment-6h-nominal-facts">${text(210,53,'オカムラ 6H75LG ZA75（カタログp693）',' font-size="4" font-weight="bold"')}${text(210,61,'単体 W1240 × D450 × H2100 mm',' font-size="3.6"')}${text(210,68,'呼称・連結W1200（資料値、連結未モデル）',' font-size="3.5"')}${text(210,75,'支柱40 / 有効1160×370（系列資料）',' font-size="3.5"')}${text(210,82,'5段 / 棚高さ・板厚・金具は独自参考',' font-size="3.4"')}${text(210,89,'200kg級は資料値のみ・荷重未認証',' font-size="3.3"')}${text(210,96,'上面・個別棚支持／固定／施工未認証',' font-size="3.3" fill="#8a4a00"')}</g>`:h80? `<g data-role="equipment-h80-nominal-facts">${text(210,53,'IKEA METOD H80-5（メーカー構成表）',' font-size="4" font-weight="bold"')}${text(210,61,'本体800×405×2000 / 脚80 / 合計H2080',' font-size="3.6"')}${text(210,68,'レール込みD415資料のみ・実固定未確認',' font-size="3.5"')}${text(210,75,'固定棚1＋棚板763×390×18を2枚',' font-size="3.5"')}${text(210,82,'引出し中2（764×337×144）・大1（高212）',' font-size="3.4"')}${text(210,89,'棚・引出し位置は独自参考 / 可動未確認',' font-size="3.3"')}${text(210,96,'メーカー指定：壁固定必須・未確認',' font-size="3.5" fill="#8a4a00"')}</g>`:ft90? `<g data-role="equipment-ft90-nominal-facts">${text(210,53,'ホシザキ FT-90SNJ（D38297 / 2024.9.18）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W900 × D600 × H800 mm',' font-size="3.6"')}${text(210,68,'取手+26 / 閉時参考D626 mm',' font-size="3.6"')}${text(210,75,'左機械室・右閉扉570×623・脚5（資料値）',' font-size="3.4"')}${text(210,82,'開時D1143 / 高さ調節790–830（資料のみ）',' font-size="3.3"')}${text(210,89,'部品位置・排気格子・脚形状は独自参考',' font-size="3.3"')}${text(210,96,'短点線：公称本体 / 破線：静止参考',' font-size="3.3" fill="#8a5a20"')}</g>`:bw126? `<g data-role="equipment-bw126-nominal-facts">${text(210,53,'マルゼン BW-126（承認図08244 / 2019.2）',' font-size="4" font-weight="bold"')}${text(210,61,'公称天板 W1200 × D600 × H800 mm',' font-size="3.6"')}${text(210,68,'背板H150×D60 / 参考全高950 mm',' font-size="3.6"')}${text(210,75,'天面D540（公称） / 平坦D530（モデル）',' font-size="3.5"')}${text(210,82,'R5・折返し40・脚φ38 / ピッチ1134×495',' font-size="3.4"')}${text(210,89,'下棚FL200（資料値）・棚外形は独自参考',' font-size="3.3"')}${text(210,96,'短点線：公称本体 / 破線：静止参考',' font-size="3.3" fill="#8a5a20"')}</g>`:tre3s? `<g data-role="equipment-tre3s-nominal-facts">${text(210,53,'タニコー TRE430シリーズ（天板・背板区別）',' font-size="4" font-weight="bold"')}${text(210,61,'公称天板 W1200 × D600 × H850 mm',' font-size="3.6"')}${text(210,68,'背板H150×D60 / 参考全高1000 mm',' font-size="3.6"')}${text(210,75,'3槽・深さ280 / 下段スノコW250×2（資料値）',' font-size="3.4"')}${text(210,82,'槽幅・奥行・位置・脚間隔は独自参考',' font-size="3.4"')}${text(210,89,'同シリーズ幅1500写真参考・個別図面未照合',' font-size="3.3"')}${text(210,96,'短点線：公称本体 / 破線：静止参考',' font-size="3.3" fill="#8a5a20"')}</g>`:vedbo? `<g data-role="equipment-vedbo-nominal-facts">${text(210,53,'IKEA VEDBO 104.174.56 白（テーブル単体）',' font-size="4" font-weight="bold"')}${text(210,61,'W1600 × D950 × H750 mm',' font-size="3.6"')}${text(210,68,'椅子付属なし・明示座席0（定員推定なし）',' font-size="3.4"')}${text(210,75,'丸角・天板厚・脚位置は独自外観参考',' font-size="3.4"')}${text(210,82,'メーカー個別部品寸法として未認証',' font-size="3.3"')}${text(210,89,'耐荷重・安定性・組立・天板支持未検証',' font-size="3.3" fill="#8a4a00"')}</g>`:fos? `<g data-role="equipment-fos-nominal-facts">${text(210,53,'楽棚 FOS片面・基本タイプ（棚板2枚）',' font-size="4" font-weight="bold"')}${text(210,61,'W900 × D470 × H1500 mm',' font-size="3.6"')}${text(210,68,'台板 W880×D410 / 上棚2枚 各875×360',' font-size="3.4"')}${text(210,75,'棚高100/650/1200 mmは独自参考姿勢',' font-size="3.4"')}${text(210,82,'可動棚のメーカー固定高さではない',' font-size="3.3"')}${text(210,89,'背板5枚・棚厚/支柱詳細は外観参考',' font-size="3.3"')}${text(210,96,'耐荷重・固定・組立・棚支持未検証',' font-size="3.3" fill="#8a4a00"')}</g>`:frbc? `<g data-role="equipment-frbc-nominal-facts">${text(210,53,'メーカー公称（閉外形・部品寸法は未照合）',' font-size="4" font-weight="bold"')}${text(210,61,'W840 × D880 × H1950 mm',' font-size="3.6"')}${text(210,68,'12段（資料値）・ハンドルレス・保守扉／収納扉',' font-size="3.4"')}${text(210,75,'内部棚・開扉・可動軌跡は図示対象外',' font-size="3.4"')}${text(210,82,'扉・表示器・脚・グリルは独自外観参考',' font-size="3.3"')}${text(210,89,'閉・停止・上面支持なし',' font-size="3.3" fill="#475762"')}</g>`:bsm126r? `<g data-role="equipment-bsm126r-nominal-facts">${text(210,53,'メーカー承認図 07347（天板・背板区別）',' font-size="4" font-weight="bold"')}${text(210,61,'公称天板 W1200 × D600 × H800 mm',' font-size="3.6"')}${text(210,68,'背板H150×D60 / 参考全高950 mm',' font-size="3.6"')}${text(210,75,'メーカー正面：左槽560×460×深250 / 右水切',' font-size="3.4"')}${text(210,82,'水切560×460 / 脚ピッチ1134×485 mm',' font-size="3.4"')}${text(210,89,'棚FL200 / エプロン下端FL525（資料値）',' font-size="3.3"')}${text(210,96,'短点線：公称本体 / 破線：静止参考',' font-size="3.3" fill="#8a5a20"')}</g>`:ssu1? `<g data-role="equipment-ssu1-nominal-facts">${text(210,53,'メーカー公称 15.6型・固定20°参考',' font-size="4" font-weight="bold"')}${text(210,61,'W237 × D200 × H657.5 mm',' font-size="3.6"')}${text(210,68,'台座 W150 × D200 / 全幅237を支持判定に使用',' font-size="3.4"')}${text(210,75,'別姿勢H673.9 / 別仕様H562.5は資料値',' font-size="3.4"')}${text(210,82,'縦画面9:16・投影形状は独自参考',' font-size="3.3"')}${text(210,89,'停止・画面OFF / 付属機器・配線なし',' font-size="3.3" fill="#475762"')}</g>`:daikin? `<g data-role="equipment-daikin-nominal-facts">${text(210,53,'メーカー Eシリーズ（2022.10・室内機）',' font-size="4" font-weight="bold"')}${text(210,61,'閉本体 W770 × D233 × H285 mm',' font-size="3.6"')}${text(210,68,'据付板込みD235 mm（本体との差2）',' font-size="3.4"')}${text(210,75,'前面パネル開時D414 mm（据付板込み）',' font-size="3.4"')}${text(210,82,'上記据付・開時寸法は資料値、図示対象外',' font-size="3.3"')}${text(210,89,'取付板・配管・室外機・可動軌跡なし',' font-size="3.3"')}${text(210,96,'上面グリル・閉フラップは独自外観参考',' font-size="3.3" fill="#475762"')}</g>`:mehx? `<g data-role="equipment-mehx-nominal-facts">${text(210,53,'メーカー承認図 05713（本体・閉取手を区別）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W1200 × D600 × H800 mm',' font-size="3.6"')}${text(210,68,'閉時参考 W1200 × D632 × H800 mm',' font-size="3.6"')}${text(210,75,'閉取手+32 / 天板D600（上面支持なし）',' font-size="3.4"')}${text(210,82,'庫内有効745×520×460・棚3段（資料値）',' font-size="3.4"')}${text(210,89,'開扉411/392・調整0–30 mmは図示対象外',' font-size="3.3"')}${text(210,96,'短点線：公称本体 / 破線：静止外観参考',' font-size="3.3" fill="#8a5a20"')}</g>`:lateral?`<g data-role="equipment-lateral-nominal-facts">${text(210,53,'メーカー公称（外形と内部寸法は別）',' font-size="4" font-weight="bold"')}${text(210,61,'内寸 W904 × D369 × H1422 mm',' font-size="3.6"')}${text(210,68,'ガラス棚 4枚 各898 × 348 × 5 mm',' font-size="3.6"')}${text(210,75,'側ガラス 3 / 扉・天板ガラス 5 mm',' font-size="3.6"')}${text(210,82,'背板 5 / 底板 12 mm',' font-size="3.6"')}${text(210,89,'扉寸法・棚高さ・脚位置は独自モデル参考',' font-size="3.3" fill="#475762"')}</g>`:meg?`<g data-role="equipment-meg-nominal-facts">${text(210,53,'メーカー承認図 03237（本体・突出を別記）',' font-size="4" font-weight="bold"')}${text(210,61,'本体 W600 × D600 × H300 mm',' font-size="3.6"')}${text(210,68,'固定突出包絡 W600 × D630 × H400 mm',' font-size="3.6"')}${text(210,75,'前保護棒 +30 / 背ガード +100 mm（コードなし）',' font-size="3.4"')}${text(210,82,'鉄板 外形550 × 470 × 20 / 有効540 × 460 mm',' font-size="3.4"')}${text(210,89,'脚ピッチ496 × 497 / 下部60 mm',' font-size="3.4"')}${text(210,96,'短点線：公称本体範囲 / 破線：静的モデル参考',' font-size="3.3" fill="#8a5a20"')}</g>`:nocria?`<g data-role="equipment-nocria-nominal-facts">${text(210,53,'メーカー寸法（静止本体と動作条件を区別）',' font-size="4" font-weight="bold"')}${text(210,61,'閉本体 W798 × D396 × H293 mm',' font-size="3.6"')}${text(210,68,'据付時 D401 mm（本体との差5mm）',' font-size="3.6"')}${text(210,75,'最大開き D550 mm / 左右ファン動作30・40mm',' font-size="3.4"')}${text(210,82,'動作寸法は資料記載値のみ・取付余白ではない',' font-size="3.4"')}${text(210,89,'壁固定・配管・室外機・可動軌跡は図示なし',' font-size="3.3" fill="#475762"')}${text(210,96,'中央パネル・左右ポッド・グリルは独自モデル参考',' font-size="3.3" fill="#475762"')}</g>`:posLane?`<g data-role="equipment-checkout-nominal-facts">${text(210,53,'メーカー公称（単体レーンチェックアウト）',' font-size="4" font-weight="bold"')}${text(210,61,'単体 W1700 × D450 × H1380 mm',' font-size="3.6"')}${text(210,68,'作業天板高さ630 / 上部750 mm',' font-size="3.6"')}${text(210,75,'上部 W480 × D170 mm',' font-size="3.6"')}${text(210,82,'隣接機器660×560×1416・延長300は対象外',' font-size="3.4"')}${text(210,89,'モニタ・キャビネット等は独自モデル参考',' font-size="3.3" fill="#475762"')}</g>`:qt?`<g data-role="equipment-qt-nominal-facts">${text(210,53,'メーカー公称（15型・高さ範囲と固定姿勢）',' font-size="4" font-weight="bold"')}${text(210,61,'W359 × D280 × H403–419 mm',' font-size="3.6"')}${text(210,68,'本図は最大高419 mmの静止参考',' font-size="3.6"')}${text(210,75,'台座 W265 × D271 / レシート用紙58 mm',' font-size="3.4"')}${text(210,82,'画面・筐体・排紙口は独自モデル参考',' font-size="3.4"')}${text(210,89,'追加表示器・キーボード・配線なし',' font-size="3.3" fill="#475762"')}</g>`:rft?`<g data-role="equipment-rft-nominal-facts">${text(210,53,'メーカー寸法 D38340 Rev1（本体・取手区別）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W1200 × D450 × H800 mm',' font-size="3.6"')}${text(210,68,'閉時包絡 W1200 × D476 × H800 mm',' font-size="3.6"')}${text(210,75,'取手+26 / 天板 W1200×D450・後方13 mm',' font-size="3.4"')}${text(210,82,'天板厚40 / 脚ピッチ820×274 mm',' font-size="3.4"')}${text(210,89,'扉開 D843・高さ790–830は資料値のみ',' font-size="3.3" fill="#475762"')}${text(210,96,'短点線：公称本体 / 破線：静止参考',' font-size="3.3" fill="#8a5a20"')}</g>`:sar?`<g data-role="equipment-sar-nominal-facts">${text(210,53,'メーカー寸法（上面開放・内槽）',' font-size="4" font-weight="bold"')}${text(210,61,'外形 W1170 × D870 × H830 mm',' font-size="3.6"')}${text(210,68,'内槽 W1090 × D697 × H257 mm（荷重線まで）',' font-size="3.4"')}${text(210,75,'キャスターピッチ892×506 / 前端188 mm',' font-size="3.4"')}${text(210,82,'槽底高さ484 / ガラス厚5 mmは独自参考',' font-size="3.4"')}${text(210,89,'蒸発板/支持 現行2/1・旧資料4/2（内部未実装）',' font-size="3.3" fill="#475762"')}${text(210,96,'空・停止・上面開放・支持面なし',' font-size="3.3" fill="#475762"')}</g>`:mgtx?`<g data-role="equipment-mgtx-nominal-facts">${text(210,53,'メーカー公称 09812（本体・背板を区別）',' font-size="4" font-weight="bold"')}${text(210,61,'公称本体 W1200 × D600 × H800 mm',' font-size="3.6"')}${text(210,68,'固定背板 H200・厚20 / 登録全高1000 mm',' font-size="3.4"')}${text(210,75,'実前面つまみ突出・実全占有未確認',' font-size="3.4" fill="#8a4a00"')}${text(210,82,'棚高さ200 / 有効高さ400 mm',' font-size="3.4"')}${text(210,89,'脚径38 / ピッチ1102×465 mm',' font-size="3.4"')}${text(210,96,'外観リングのみ・上部支持面なし',' font-size="3.3" fill="#475762"')}</g>`:qt30h?`<g data-role="equipment-qt30h-nominal-facts">${text(210,53,'メーカー公称（平置12.1型・表示18°時）',' font-size="4" font-weight="bold"')}${text(210,61,'W295 × D265 × H142 mm（磁気リーダ除く）',' font-size="3.4"')}${text(210,68,'チルト範囲18–24° / 本図は18°固定・旋回なし',' font-size="3.4"')}${text(210,75,'画面4:3・投影245.872×175.379 mmは独自参考',' font-size="3.4"')}${text(210,82,'付属機器・配線・可動機構は図示なし',' font-size="3.4"')}${text(210,89,'停止・画面OFF / 載置支持は別図',' font-size="3.3" fill="#475762"')}</g>`:billy?`<g data-role="equipment-billy-nominal-facts">${text(210,53,'メーカー公称 005.220.47（白）',' font-size="4" font-weight="bold"')}${text(210,61,'W800 × D280 × H2020 mm',' font-size="3.6"')}${text(210,68,'固定棚1・可動棚4 / 6区画（静止参考）',' font-size="3.4"')}${text(210,75,'別売互換棚760×260×20（付属部品寸法ではない）',' font-size="3.4"')}${text(210,82,'棚位置420/740/1060/1380/1700 mmは独自参考',' font-size="3.3"')}${text(210,89,'転倒防止：壁固定必須（メーカー指定）',' font-size="3.5" fill="#8a4a00"')}${text(210,96,'実固定・固定具・壁材・耐荷重・施工未確認',' font-size="3.3" fill="#8a4a00"')}</g>`:billyFamily?`<g data-role="equipment-billy-anchoring-warning">${text(210,53,'BILLY: 壁固定必須（メーカー指定）',' font-size="4" font-weight="bold" fill="#8a4a00"')}${text(210,61,'実固定・固定具・壁材・耐荷重・施工未確認',' font-size="3.3" fill="#8a4a00"')}</g>`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAPER_W}mm" height="${PAPER_H}mm" viewBox="0 0 ${PAPER_W} ${PAPER_H}" font-family="sans-serif" data-drawing-profile="${PROFILE}" data-fixture-id="${esc(f.id)}" data-level-id="${esc(f.levelId)}" data-scale-denominator="${den}" data-conformity="not-certified" data-reference-status="${status}"><title>${esc(f.name)} 単体機器外形図（試作）</title><metadata>${esc(JSON.stringify(metadata))}</metadata><rect width="420" height="297" fill="#fff"/>${rect('equipment-paper-border',10,10,400,277,' fill="none" stroke="#222" stroke-width=".35"')}${text(20,19,'単体機器外形図（試作）',' font-size="6" font-weight="bold"')}${text(20,27,`機器 ${short([f.manufacturer,f.model].filter(Boolean).join(' ')||f.name,42)} / ID ${short(f.id,30)}`,' font-size="3.8"')}${text(20,34,`${dimsTxt}　|　${nominalTxt}`,' font-size="3.6"')}${text(210,41,statusTxt,` data-role="equipment-status" font-size="3.6" fill="${status==='nominal-mismatch'||status==='fixed-envelope-mismatch'?'#8a4a00':'#475762'}"`)}<g data-role="equipment-scale-bar" data-length-mm="${barMm}">${text(barX,20,`1:${den} / A3 100%`,' font-size="3.2"')}${rect('equipment-scale-segment',barX,barY,10,2,' fill="#222" stroke="#222" stroke-width=".2"')}${rect('equipment-scale-segment',barX+10,barY,10,2,' fill="#fff" stroke="#222" stroke-width=".2"')}${text(barX,29,'0',' font-size="3.2"')}${text(barX+20,29,`${barMm}mm`,' text-anchor="end" font-size="3.2"')}</g>${nominalDetails}${views}${dimensionHorizontal('width',front,d.width)}${dimensionVertical(front,d.height)}${dimensionHorizontal('depth',right,d.depth)}<g data-role="equipment-legend">${line('equipment-envelope-legend',20,245,34,245,' stroke="#222" stroke-width=".45"')}${text(38,246,mgtxSuspect?'実線：公称表示参考（実全占有未確認）':'実線：登録包絡（現物輪郭・加工図ではない）',' font-size="3.4"')}${line('equipment-reference-legend',180,245,194,245,` stroke="${reference?'#36434e':'#64727b'}" stroke-width=".25" stroke-dasharray="1.5 1"`)}${text(198,246,'破線：独自モデル外観参考（隠れ線ではない）',' font-size="3.4"')}</g>${cutaway?text(20,254,'61-830-2-1 スタッフ側高低段差150、閉引出・空の静止参考。POS載置・支持・荷重・操作・施工未認証。',' font-size="3.2"'):nkb120?text(20,254,'NKB-120 公称原寸・背面開放・閉引違扉参考。棚高さ/色等は推定、支持・荷重・安定・施工未認証。',' font-size="3.2"'):vtb20?text(20,254,'VT-B20 閉空OFF・後10推定を含む登録外形。決済・開閉・支持・電気・安定・施工未認証。',' font-size="3.2"'):mpr3?text(20,254,'MPR-3 C型 展開空・閉黄バー。図面最外参考、車輪旋回占有・移動・荷重・支持・施工未認証。',' font-size="3.2"'):mrs060?text(20,254,'MRS-060FWSR2-15 閉扉・空。背50/前93.5・開扉/調整高は資料のみ、冷凍・施工未認証。',' font-size="3.2"'):mihl10?text(20,254,'MIHL-10 前出15mm推定・静止OFF。設置包絡・加熱・保温・電気・支持・施工未認証。',' font-size="3.2"'):mbk4?text(20,254,'MBK-4 単体架台。7段×2レール・右開口253・上段なし。組合せ高さ差50保留・載置支持施工未認証。',' font-size="3.2"'):mrycl06?text(20,254,'MRY-CL06 固定1190mm参考。6閉蓋・籠なし・低リフト推定。開閉・運転・熱・配管・支持・施工未認証。',' font-size="3.2"'):hr120bt?text(20,254,'HR-120BT 閉4扉静止参考。取手包絡と公称分離・開扉D1191資料値のみ。冷却・支持・施工未認証。',' font-size="3.2"'):treNb?text(20,254,treNb.model+' 静止参考。茶破線は隠れた下棚／推定詳細。支持・取外し・荷重・施工未認証。',' font-size="3.2"'):kzBoard?text(20,254,kzBoard.model+' 無孔板・標準床板のみ静止参考。連結／棚取付・荷重・支持・施工未認証。',' font-size="3.2"'):sar350?text(20,254,'SAR-350TVC 空棚・正面開放・左右透明面・巻上シェード。冷却・取付・荷重・支持・施工未認証。',' font-size="3.2"'):bs096?text(20,254,bs096.model+' 空槽固定参考・排水口形状は外観のみ。水栓／配管未装着・荷重・支持・給排水・施工未認証。',' font-size="3.2"'):smalltop?text(20,254,'61-830-18-1 静止参考。スタッフ側正面・閉引出2・下部開放。POS・荷重・開閉・施工未認証。',' font-size="3.2"'):mgf18k?text(20,254,'MGF-18K 空槽・閉カバー固定参考。油切板／配管未装着・開状態未図示。ガス・熱・油・支持・施工未認証。',' font-size="3.2"'):as25c?text(20,254,'AS25C 閉・空・停止。開H1315資料のみ。固定・ガード安全・混練・荷重・電気・衛生・施工未認証。',' font-size="3.2"'):bs2?text(20,254,'BS2参考: 2槽口 各545×460mm、槽深250mm / 公称出典: 2018.8承認図 No07276（配管・加工・施工寸法なし）',' font-size="3.2"'):lateral?text(20,254,'閉扉2枚・棚4段・黒背・四脚のモデル参考。製造元資料 61-830-39-2（錠・耐荷重・組立・施工未認証）',' font-size="3.2"'):meg?text(20,254,'MEG-066 非作動・電源コードなし。加熱・電気・排油・耐荷重・加工・設置未認証、取付支持は別図。',' font-size="3.2"'):nocria?text(20,254,'AS-X404R2W 閉・停止状態。気流・電気・配管・可動・取付強度・施工未認証。壁支持/FLは台帳参照。',' font-size="3.2"'):posLane?text(20,254,'WebSpeezaSL-S 静止・画面OFF。精算・配線・可動・耐荷重・組立・施工未認証、オプションなし。',' font-size="3.2"'):qt?text(20,254,'QT-300 静止・画面OFF。決済・印字・電気・耐荷重・施工未認証。載置支持/FLは台帳参照。',' font-size="3.2"'):rft?text(20,254,'RFT-120MTCJ 閉・停止。取手は支持面外。冷却・開閉・電気・耐荷重・加工・施工未認証。',' font-size="3.2"'):sar?text(20,254,'SAR-ES120FU 空・停止。上面開放、支持面なし。冷却・ガラス安全・荷重・衛生・施工未認証。',' font-size="3.2"'):mgtxSuspect?text(20,254,'MGTX-126F 公称参考。実突出未確認。燃焼・ガス・加熱・耐荷重・施工未認証。',' font-size="3.2"'):qt30h?text(20,254,'QT-30H 18°固定・画面OFF。決済・可動・電気・耐荷重・施工未認証。載置支持/FLは台帳参照。',' font-size="3.2"'):yhSuspect?text(20,254,'YH650#NW1 壁付空参考。紙適合・切断・固定・荷重・施工未認証。',' font-size="3.2" fill="#8a4a00"'):jtSuspect?text(20,254,'JT-SB116LH-W 壁付停止参考。手の適合・固定・気流・水・電気・施工未認証。',' font-size="3.2" fill="#8a4a00"'):mihSuspect?text(20,254,'MIH-02C 公称H120＋後端15固定参考。配線・熱・電気・荷重・作動・施工未認証。',' font-size="3.2" fill="#8a4a00"'):gkSuspect?text(20,254,'GK-2509S3 水平壁付静止参考。固定・気流・電気・施工未認証。実配置FLは台帳参照。',' font-size="3.2" fill="#8a4a00"'):cl513Suspect?text(20,254,'CL513-000X-MB 閉時静止。内部・開扉・通風・転倒防止・固定・荷重・施工未認証。',' font-size="3.2"'):mod2Suspect?text(20,254,'MOD-2 空ホッパー静止・受け参考。刃・作動・電気・荷重・衛生・施工未認証。',' font-size="3.2"'):bkwFamily?text(20,254,'BK-W62K 壁固定・補強必須・未確認。座面FL450は資料のみ。安全・適合・施工未認証。',' font-size="3.2" fill="#8a4a00"'):basketSuspect?text(20,254,'3段ネットカゴ 段位置・傾斜・網目は独自参考。荷重・安定性・組立・上面支持・施工未認証。',' font-size="3.2"'):jcmcSuspect?text(20,254,'JCMC-310 閉蓋静止・内部／開蓋なし。現占有・冷却・電気・荷重・施工未認証。',' font-size="3.2"'):wagonSuspect?text(20,254,'ワイヤーワゴン 最深棚は独自参考。調整・走行・制動・荷重・組立・上面支持・施工未認証。',' font-size="3.2"'):kallaxFamily?text(20,254,'KALLAX メーカー指定：壁固定必須。実固定・固定具・耐荷重・組立・施工未認証。',' font-size="3.2" fill="#8a4a00"'):cimbaliSuspect?text(20,254,'M26-DT/2CPT(TS) 固定姿勢参考・現占有未確認。熱・蒸気・電気・配管・荷重・施工未認証。',' font-size="3.2"'):sscSuspect?text(20,254,'SSC-05MSD 図面固定参考・現占有未確認。柔軟配管・開扉・加熱・電気・荷重・施工未認証。',' font-size="3.2"'):agv?text(20,254,'AGV-G390X 閉時静止。冷却・光学・電気・扉開放・荷重・施工未認証。支持面なし。',' font-size="3.2"'):zapA25706?text(20,254,'A25706 単体・付属基台のみ。上棚・フック・荷重・網目寸法・固定・組立・施工未認証。',' font-size="3.2"'):byfp?text(20,254,'BYFP56D 室内側露出面のみ。隠蔽機器・風量・電気・固定・施工未認証。下面は模式図。',' font-size="3.2"'):epd?text(20,254,'EPD0945C-M 閉時・消灯。扉・鍵・照明・キャスター・耐荷重・衛生・施工未認証。支持面なし。',' font-size="3.2"'):okamura6h?text(20,254,'6H75LG 単体静止。連結・棚位置・耐荷重・固定・設置・施工未認証。支持面なし。',' font-size="3.2"'):h80Family?text(20,254,'METOD H80-5 メーカー指定：壁固定必須。レール・固定具・耐荷重・組立・施工未認証。',' font-size="3.2" fill="#8a4a00"'):checkoutProofer?text(20,254,'静止参考。上面支持・荷重・開閉／調整・機能・組合せ・施工未認証。',' font-size="3.2"'):bwWidth?text(20,254,'静止形状。平坦面は幾何参考、上面支持・荷重・組立・衛生・施工未認証。',' font-size="3.2"'):refrig?text(20,254,'閉状態静止。冷却・開閉・配管・上面支持・荷重・固定・施工未認証。',' font-size="3.2"'):ft90?text(20,254,'FT-90SNJ 閉時静止。開扉・冷却・配線配管・上面支持・荷重・施工未認証。',' font-size="3.2"'):bw126?text(20,254,'BW-126 上面支持未認証。平坦面は独自幾何参考。耐荷重・組立・衛生・施工未認証。',' font-size="3.2"'):tre3s?text(20,254,'TRE-3S-120 静止・乾燥。槽中心・排水は模式、配管・水栓・衛生・荷重・施工未認証。',' font-size="3.2"'):vedbo?text(20,254,'VEDBO 白・空テーブル。椅子なし。個別部品寸法・荷重・安定性・組立・天板支持・施工未認証。',' font-size="3.2"'):fos?text(20,254,'FOS 片面空棚。高さは参考姿勢、荷重・組立・固定・棚支持・施工未認証。',' font-size="3.2"'):frbc?text(20,254,'FRBC121EB 閉・停止。内部棚未モデル、冷却・開閉・電気・荷重・衛生・施工未認証。',' font-size="3.2"'):bsm126r?text(20,254,'BSM1-126R 静止・乾燥。排水中心は模式、配管・水栓・荷重・衛生・施工未認証。上面支持なし。',' font-size="3.2"'):ssu1?text(20,254,'SS-U1 固定20°・停止。印字・読取・決済・電気・荷重・施工未認証、載置支持/FLは別図。',' font-size="3.2"'):daikin?text(20,254,'F40ZTEP-W 閉・停止。壁支持/FLは別図、実固定・配管・電気・冷媒・作動・施工未認証。',' font-size="3.2"'):mehx?text(20,254,'MEHX-T126 閉・停止。上面支持なし。加熱・蒸気・給排水・電気・荷重・施工未認証。',' font-size="3.2"'):billyFamily?text(20,254,'BILLY メーカーは壁固定必須を指定。実固定・固定具・壁材・耐荷重・耐震・施工未認証。',' font-size="3.2" fill="#8a4a00"'):text(20,254,'部品寸法・材質・公差・接続・外観は未確認。建築内取付位置・FLは平面図／什器台帳参照。',' font-size="3.2"')}${text(20,262,`対象階 ${short(level.name,20)} / 取付座標・回転は別図 / 単位 mm / ${den===1?'実寸尺度':'縮尺 '+den+'分の1'}`,' font-size="3.4"')}${rect('equipment-title-block',10,269,400,18,' fill="none" stroke="#222" stroke-width=".35"')}${text(20,277,'機器単体の概念正投影・JIS B 0001 / Z 8315-2 参照候補・規格適合未認証',' font-size="3.2"')}${text(20,283,'加工・施工・申請用途不可。図示参考線は製造元承認図ではない。完全識別情報はSVG metadata。',' font-size="3.2"')}${text(400,277,`1:${den} / mm`,' text-anchor="end" font-size="3.2"')}</svg>`;
}
