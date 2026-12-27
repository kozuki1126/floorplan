"""Square Terminal S145 source-only geometric footprint comparison against actual DELUXE900 raw.
No model placement, support admission, app/GLB change, operation or physical clearance approval.
"""
import sys,pathlib,hashlib,math,json
p,src=map(pathlib.Path,sys.argv[1:]);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p)=='ba9c937743e762f4a531e38557692407b3b2dce7b096b23697e2b4f0f74b7e42'
assert sha(src/'verify.py')=='ffabd56a0a77c2c27ff264329ceed5402186f0409379141b35476f18e4fd6589'
sys.path.insert(0,str(src));from verify import raw,match_expected,role_ray,assert_hits
groups,uv,nmin,tex=raw(p,'near');co,mx=match_expected('near',groups,uv)
lip=co['customer_upper_D175_FL1100'];W,D,H=86.4,142.2,63.5
cx,cy=0.,187.5;corners=[(cx+x,cy+y)for x in(-W/2,W/2)for y in(-D/2,D/2)]
rays={}
for i,x in enumerate([cx-W/2,cx,cx+W/2]):
 for j,y in enumerate([cy-D/2,cy,cy+D/2]):
  v=role_ray(lip,2,x,y);assert_hits(v,[1075,1100]);rays[f'footprint_{i}_{j}']=v
rad=math.hypot(W,D)/2;sweep=[]
for a in range(0,360,15):
 for x,y in [(-W/2,-D/2),(-W/2,D/2),(W/2,-D/2),(W/2,D/2)]:
  c,s=math.cos(math.radians(a)),math.sin(math.radians(a));xx=cx+c*x-s*y;yy=cy+s*x+c*y
  assert -425<=xx<=425 and 100<=yy<=275
  v=role_ray(lip,2,xx,yy);assert_hits(v,[1075,1100]);sweep.append({'aDeg':a,'x':xx,'y':yy,'lipZ':v})
assert len(sweep)==96
r={'terminal':'PASS_STATIC_RAW_HOST_FOOTPRINT_ONLY_NOT_SUPPORT_OR_OPERATIONAL','hostNearGLBSHA':sha(p),'sourceOfficial':'https://squareup.com/jp/ja/hardware/terminal/specs','sourceModel':'Square Terminal generation1 v2 S145 Japanese current','sourceWDH':[W,D,H],'massG':417,'support':None,'host':'DELUXE-900 optionless unadopted','nominalLipWD':[850,175],'authoredCenteredFootprintXY':corners,'planMarginEachMM':[(850-W)/2,(175-D)/2],'centerSweepAABBDiameterMm':2*rad,'centerSweepMarginEachMM':[(850-2*rad)/2,(175-2*rad)/2],'nominalDeviceTopFL':1163.5,'rawTopSurfaceRays':rays,'rawSweepCornerRays':sweep,'otherSourceOnlyHostDepths':{'BL005_customerD200':200-D,'DELUXE_staffDepth375':375-D,'W900_flatD600':600-D,'High600D600':600-D,'QT300_depth280_on_DELUXE175':175-280},'limits':['No device geometry yet; conservative outer footprint, bottom contact pattern/mount not measured.','Square current nominal includes no cable, hand/card/receipt, fixed mount, accessories. S145 version evidence separate from product picture.','A 15deg sample plus closed-form circumscribed radius only proves stationary rectangle sweep on raw plane; no physical rotation mechanism, support, clearance, wire or customer access claim.','DELUXE is unadopted reference and existing café reflow HOLD. Do not add fixture/requirement fulfillment or price totals.']}
print(json.dumps(r,indent=2))
