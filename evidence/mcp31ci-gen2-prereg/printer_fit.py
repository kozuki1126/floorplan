"""Read-only exact reference host dimensional arithmetic for MCP31CI, separate product.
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
# Preserved host raw; closed nominal dimensions only. A front-loading cover changes envelope, open extent unknown.
device=[132,140,125];compact=[96,113,100];mpop=[308,300,100]
top=900;lipUnder=lip[0][2];assert lipUnder==1075
high=top+device[2];assert high==1025 and lipUnder-high==50
frontD=lip[0][1]-staff[0][1];W=staff[1][0]-staff[0][0];assert (W,frontD)==(850,375)
out=dict(terminal='PASS_SOURCE_MCP31CI_NOMINAL_DIMENSION_REFERENCE_ONLY_NOT_FIT',hostRawNearSHA256=sha(g),hostSourceGeometrySHA256=sha(p),hostRawReceiptSHA256=sha(r),
 printerSourceWDH=device,compactMCP21FamilySourceWDH=compact,priorMPOPSourceWDH=mpop,printerVsCompactDifference=[a-b for a,b in zip(device,compact)],printerVsMPOP=[a-b for a,b in zip(device,mpop)],staffFrontReferenceWD=[W,frontD],printerNominalResidualMm=[W-device[0],frontD-device[1]],printerClosedTopLocalFL=high,upperLipUndersideFL=lipUnder,verticalArithmeticGapMm=lipUnder-high,
 staffS252AndPrinterSideBySideNominalWidthResidualMm=W-319-device[0],staffS252MountCircleAndPrinterNominalWidthResidualMm=W-360-device[0],customerLipDepthMm=175,printerNominalDepthResidualOnLipMm=175-device[1],sourcePriceTaxInclusiveReferenceYen=52030,sourcePriceTaxExclusive=None,actualInstalledEnvelope=None,coverOpenSweep=None,paperEjectionAllowance=None,rearCableAllowance=None,actualSupport=None,actualOperation=None,actualPlacement=None,requirementFulfillment=False,budgetContribution=False,nativeChanged=False,
 note='Reference arithmetic only, source staff front band. Front door opening/paper feed and rear cables not measurable; do not place on lip or top of POS/printer. S252 not yet generated. Old four native gaps/queue HOLD remain.')
print(json.dumps(out,indent=2,ensure_ascii=False))
