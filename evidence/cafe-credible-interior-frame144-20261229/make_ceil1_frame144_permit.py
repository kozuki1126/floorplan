"""Explicit operator-only permit after actual new restored route gate."""
import ast,hashlib,json,sys
from pathlib import Path
D=Path(__file__).resolve().parent;driver=D/"render_ceil1_frame144_private_v1.py";gate=D/"revalidate_ceil1_restored_route.py"
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(driver)=="b11512fc79bdd9528efef02cc72bd8b6d7594d3adba8d2156bba86bd701c6616" and H(gate)=="a5edcaa683579f44681f3fcf0e439d691d632a926038d759ed4eeaff6e019095"
src,out=map(Path,sys.argv[1:]);assert src.resolve()==src and out.resolve()==out and not out.exists()
r=json.loads(src.read_bytes());assert r["terminal"]=="CEIL1_RESTORED_CINEMATIC264_STATIC_PASS_ONLY" and r["driverSha256"]==H(gate) and r["actualTriangleCount"]==191286 and r["lineMeshCount"]==3 and r["frame24"]["frames"]==264 and r["frame24"]["nearFrustumProbes"]==1320 and not r["frame24"]["issues"]and r["continuous40"]["nearFrustumProbes"]==2215 and r["continuous40"]["segments"]==440 and r["continuous40"]["issueCount"]==0 and len(r["actualFiniteTargetRays"])==60 and len(r["actualProjectedBounds"])==18 and not r["framingIssues"]and r["maxABWitnessDeltaM"]<=1e-5 and all(r[k]is False for k in ("rendererAdmission","packageAdmission","videoAdmission","qualityAdmission"))
const={n.targets[0].id:ast.literal_eval(n.value)for n in ast.parse(driver.read_text()).body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)and n.targets[0].id in {"PROFILE","BINARY","HIST","GATE"}}
permit={"schema":"ceil1-credible-interior-one-private-frame-permit-v1","action":"render-one-private-CPU-frame144","source":r["source"],"routeReceiptSha256":H(src),"routeDriverSha256":const["GATE"],"privateDerivativeSha256":r["privateDerivativeSha256"],"directedImportReceiptSha256":r["directedImportReceiptSha256"],"rendererDriverSha256":H(driver),"historicalLightingReceiptSha256":const["HIST"],"binarySha256":const["BINARY"],"frameIndex":144,"settings":const["PROFILE"]}
with out.open("x")as f:json.dump(permit,f,sort_keys=True,indent=2)
print(H(out))
