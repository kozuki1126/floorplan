"""SITE1-B2-FRAME1 static camera composition gate, no Blender/render."""
import sys,json,hashlib,itertools,math,importlib.util
from pathlib import Path
def require(ok,why):
 if not ok:raise ValueError(why)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
glb,b2,validator,actual_receipt,actual_image=map(Path,sys.argv[1:])
require(sha(glb)=="b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a","exact source")
require(git(b2)=="d4c05f11601774256ea9bcdc90c938a21db92c47" and git(validator)=="d3deae2d8abc43a86926d4063e6d9a1fb2eabeed","exact sidecar")
require(sha(actual_receipt)=="307d31b86701a81942b4866ac26ecf3119a5f279552b7f6bc47d9468b00f2af9" and sha(actual_image)=="11b0aea16b8c96f7425ffbde01269aacb19a6ad6f2720ee64b0cd7d715744410","prior B actual source")
r=json.loads(actual_receipt.read_text());d=json.loads(b2.read_text())
require(r["terminal"]=="PASS_ACTUAL_TECHNICAL_NOT_VISUAL_REVIEW" and r["fullSceneBvh"]["meshTriangles"]==187050 and r["fixedExteriorPrimaryRayVisibility"]["forbiddenSourceOcclusion"]==0,"actual B technical")
spec=importlib.util.spec_from_file_location("site1b2",validator);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
b=v.glb_bounds(glb.read_bytes());reqz=19000;eye=1620;lens=40;sensor=36;aspect=16/9
def project(x,y,z):
 depth=reqz-z
 require(50<depth<1000000,"frustum depth")
 return [.5+x/depth*lens/sensor,.5+(y-eye)/depth*lens/(sensor/aspect)]
p=[project(x,y,z) for _,_,lo,hi in b for x,y,z in itertools.product(*zip(lo,hi))]
lo,hi=list(map(min,zip(*p))),list(map(max,zip(*p)));m=min(lo[0],lo[1],1-hi[0],1-hi[1])
require(m>=.09,"floorplan full source conservative margin 9%")
def clearance(q,a):return math.sqrt(sum(max(l-x,0,x-h)**2 for x,l,h in zip(q,*a)))
eyeP=(0,eye,reqz)
bounds=[[a,b] for _,_,a,b in b]+[box for row in d["roles"] for box in row["boundsMm"]]
dist=min(clearance(eyeP,a) for a in bounds)
require(dist>350,"camera nearest AABB conservative sufficient near-frustum length")
print(json.dumps({"terminal":"PASS_STATIC_COMPOSITION_NOT_RENDERED","sourceGLBSHA":sha(glb),"actualBImageSHA":sha(actual_image),"priorVisualDisposition":"HOLD overall", "camera":{"glTFMm":[0,eye,reqz],"targetGlTFMm":[0,eye,5750],"BlenderMeters":[0,-19,1.62],"BlenderTargetMeters":[0,-5.75,1.62],"sensorMm":36,"lensMm":40,"sensorFit":"HORIZONTAL","clipM":[.05,1000],"resolution":[960,540],"eyeHeightM":1.62,"horizontalFovDeg":math.degrees(2*math.atan(36/(2*lens))),"verticalFovDeg":math.degrees(2*math.atan((36/aspect)/(2*lens)))}, "projection":{"meshBearingNodes":len(b),"conservativeProjectedCornerCount":len(p),"boundsNormalizedBottomOrigin":[lo,hi],"minimumMarginFraction":m,"screenBoundsTopOriginPixels":[lo[0]*960,(1-hi[1])*540,hi[0]*960,(1-lo[1])*540],"cameraConservativeMinAabbClearanceMm":dist},"scope":"single exterior CG still, new camera-only B relative to fixed actual SITE1-B2, not a W1 walkthrough or real route; no source change; actual Blender BVH + render pending"},indent=2))
