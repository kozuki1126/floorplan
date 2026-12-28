"""Operator-only permit creation; execute only after audited actual gate and slot grant."""
import ast,hashlib,json,sys
from pathlib import Path
D=Path(__file__).resolve().parent
driver=D/"render_private_directed_frame120_v2_collision.py"
gate=D/"revalidate_restored_collision_v1.py"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(driver)=="8523194254c05370c9d186cd695c341f3d73cbba39cb8bc21729b0dd92fbf507" and sha(gate)=="c5e98dba1e8ae6e1ad96d1406370db9daf961cee7eb62372efb1c97f270904e8"
pins=next(ast.literal_eval(n.value)for n in ast.parse(driver.read_text()).body if isinstance(n,ast.Assign)and isinstance(n.targets[0],ast.Name)and n.targets[0].id=="PIN")
receipt,out=map(Path,sys.argv[1:]);assert receipt.resolve()==receipt and out.resolve()==out and not out.exists()
r=json.loads(receipt.read_bytes());assert r["terminal"]=="RESTORED_DIRECTED_STATIC_COLLISION_PASS_ONLY" and r["source"]==pins and r["meshTriangles"]==187018 and r["frame24"]["frames"]==312 and r["frame24"]["nearFrustumProbes"]==1560 and not r["frame24"]["issues"] and r["continuous40"]["nearFrustumProbes"]==2610 and r["continuous40"]["issueCount"]==0 and r["maxABWitnessDeltaM"]<=1e-5
permit={"schema":"floorplan-private-directed-one-frame-permit-v1","action":"one-private-cpu-frame-diagnostic-no-admission","driverSha256":sha(driver),"pins":pins,"frameIndex":120,"settings":{"width":1280,"height":720,"samples":32,"threads":1,"device":"CPU"},"restoredStaticCollisionReceiptSha256":sha(receipt),"restoredStaticGateDriverSha256":sha(gate)}
with out.open("x")as f:json.dump(permit,f,sort_keys=True,indent=2)
print(sha(out))
