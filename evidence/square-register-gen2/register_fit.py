"""Read-only exact reference host dimensional arithmetic for S252/S254.
No assembly, fixture placement, source modification, mount/operation/cable/price admission.
Usage: python -B register_fit.py /tmp/deluxe900-source/geometry.py /tmp/deluxe900-actual-NEW/raw-receipt.json /tmp/deluxe900-actual-NEW/beautygarage-deluxe900-jc682k-900x550x1100-nooptions-reference-UNADOPTED-near.glb
"""
import sys,json,math,hashlib
from pathlib import Path
p,r,g=map(Path,sys.argv[1:]);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p)=='ca1ebcf2cb0b34aeb5af36c5f7ebf3f85aa242d5a2aa6fdcfae77678114ba9ee'
assert sha(r)=='4fe5fe68dedb5d456ce5d3393250d79e31de62ffaf4115071bf81ab430f69cc5'
assert sha(g)=='ba9c937743e762f4a531e38557692407b3b2dce7b096b23697e2b4f0f74b7e42'
rec=json.loads(r.read_text());near=next(x for x in rec['records']if x['lod']=='near')
assert near['actualGLBSHA']==sha(g) and near['rawOrientedTrianglesExactMapped']is True and near['actualTriangleCount']==752 and near['actualBytes']==221104 and near['actualDraws']==3
# Only execute the pinned existing original geometry file, in memory, read-only.
ctx={'__name__':'pinned_source'};exec(compile(p.read_text(),str(p),'exec'),ctx)
a=ctx['build']('near');co={c['name']:c['bbox']for c in a}
staff=co['staff_deck_front'];lip=co['customer_upper_D175_FL1100']
assert staff==[[-425.,-275.,875.],[425.,125.,900.]] and lip==[[-425.,100.,1075.],[425.,275.,1100.]]
R=near['actualRays']
for k,ex in [('staff_top_0_0',[875,900]),('staff_top_0_110',[875,900]),('customer_upper_0_110',[1075,1100]),('customer_upper_0_260',[1075,1100])]:
 assert len(R[k])==2 and all(abs(x-y)<.001 for x,y in zip(R[k],ex))
# WDH source exact nominal envelopes. Source says staff installation/removal circle360; not operation radius.
staffWDH=[319,127,254];custWDH=[174,174,46];terminalWDH=[86.4,142.2,63.5]
top=900;deviceTop=top+staffWDH[2];assert deviceTop>lip[1][2]
# Lip vertical band cross and authored host geometry projection; actual device profile not known, so choose separate conservative front-side interval.
conservativeDepth=lip[0][1]-staff[0][1];width=staff[1][0]-staff[0][0];assert (width,conservativeDepth)==(850,375)
lipDepth=lip[1][1]-lip[0][1];assert lipDepth==175
diam=360;assert conservativeDepth-diam==15
out=dict(terminal='PASS_SOURCE_DIMENSION_ARITHMETIC_ONLY_PLACEMENT_HOLD',hostRawNearSHA256=sha(g),hostSourceGeometrySHA256=sha(p),hostRawReceiptSHA256=sha(r),
 sourceStaffWDH=staffWDH,sourceCustomerSeparatedWDH=custWDH,sourceS145WDH=terminalWDH,sourceStaffScreenDiagonalMm=337,sourceCustomerScreenDiagonalMm=178,
 staffFullBoardWD=[850,525],staffDeckFrontRole=staff,customerUpperRole=lip,staffDeviceNominalTopLocalFL=deviceTop,staffNonLipOverlapReferenceWD=[width,conservativeDepth],staffDeviceNominalResidualMm=[width-staffWDH[0],conservativeDepth-staffWDH[1]],staffMountCircleDiameterMm=diam,staffMountCircleResidualMm=[width-diam,conservativeDepth-diam],staffMountCircleCenteredYMarginEachMm=(conservativeDepth-diam)/2,
 customerLipDepthMm=lipDepth,customerSeparatedResidualMm=lipDepth-custWDH[1],customerSeparatedCenteredMarginEachMm=(lipDepth-custWDH[1])/2,customerSeparatedSweepDiameterMm=math.hypot(*custWDH[:2]),s145LipResidualMm=round(lipDepth-terminalWDH[1],1),bl005OriginalLipDepthReferenceMm=200,bl005CustomerSeparatedResidualMm=200-custWDH[1],
 sourceGen2KitPriceTaxInclusiveYen=99980,sourceS145PriceTaxInclusiveYen=39980,sourcePriceDifferenceTaxInclusiveYen=60000,sourceGen2KitPriceTaxExclusive=None,
 geometryTiltAngle=None,actualInstalledEnvelope=None,actualSupport=None,actualOperation=None,cableClearance=None,dockAttachment=None,actualPlacement=None,requirementFulfillment=False,budgetContribution=False,visualAcceptance=False,sourceNativeOriginalFourGapsUnchanged=True,
 note='Local hypothetical bounds only, no new native project, support or actual role/pose result. Top clearance circle only for mounting/removal. Device visually intersects lip vertical band; exact shape ungenerated. Cable holes lie outside this conservative band. Old queue and route HOLD retained.')
print(json.dumps(out,ensure_ascii=False,indent=2))
