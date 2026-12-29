"""Independent source-only fixed camera eligibility for future B-light-only trial; no native files written, no Blender."""
import pathlib,json,hashlib,collections,numpy as np
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
v=D/'static-v2.py';assert H(v)=='546e0d933aaf78061900d9bc118dad8ba16a6e646c9fa5bd0d1afd0a8a0e9426'
# Eval only read-only exact geometry prefix; stop before native proposal write.
s=v.read_text();marker='nb=canon(candidate);';assert s.count(marker)==1;g={'__file__':str(v)};exec(compile(s[:s.index(marker)],str(v),'exec'),g)
tr,ids,rows=g['ttt'],g['iii'],g['allRows'];ray=g['ray'];assert len(tr)==59736
hist=P('/tmp/atelier-facility-same-camera-actual/receipt.json');assert H(hist)=='c58c40992785ddc2d2af7b971744f6bb8288ff870edf9f6d0d45ae0828b683a3';r=json.loads(hist.read_bytes());sh=next(x for x in r['cameraProof']if x['id']=='interior-side-and-sales');e=np.array(sh['cameraWorldM']);a=np.array(sh['aimWorldM']);f,rt,u=ray.basis(e,a);sx=18/sh['lens'];sy=sx*9/16
def classify(h):
 if not h:return 'unknown-world'
 o=h['owner']
 if o.startswith('CG_ONLY_ATELIER_GARMENT_')and o.endswith('_cloth'):return 'garment-cloth'
 if o.startswith('CG_ONLY_ATELIER_GARMENT_'):return 'hanger'
 if o.startswith('fixture-fictional-atelier-facility-xfx6-'):return 'XFX-OFF-housing'
 if o=='Shell_Floor':return 'floor'
 if o.startswith('wall-atelier-'):return 'wall'
 if o=='ceiling-atelier-facility-fitout-reference':return 'ceiling'
 return 'other-source'
grid=[];count=collections.Counter()
for j in range(12):
 for i in range(20):
  d=f+(2*(i+.5)/20-1)*sx*rt+(1-2*(j+.5)/12)*sy*u;h=ray.ray(tr,ids,rows,e,d);c=classify(h);count[c]+=1;grid.append({'pixelCell':[i,j],'role':c,'firstHitOwner':h['owner']if h else None,'depthM':h['distanceM']if h else None})
gates={'sourceFloorVisibleAtLeast10':count['floor']>=10,'sourceWallsVisibleAtLeast10':count['wall']>=10,'sourceClothVisibleAtLeast1Coarse':count['garment-cloth']>=1}
out={'terminal':'PASS_XFX6_FIXED_CAMERA_SOURCE_ROLES_ONLY'if all(gates.values())else'HOLD_XFX6_FIXED_CAMERA_SOURCE_ROLES','gates':gates,'sourceNativeProposalSHA':H(D/'candidate-private-native-v2.floorplan.json'),'style':'same historical facility interior-side-and-sales source camera, not old CG1 unknown-wall source','camera':sh,'sourceTrianglesExpectedBeforeRender':59736,'gridShape':[20,12],'gridCounts':dict(count),'grid':grid,'physicalPhotometryAdmission':False,'rendered':False,'wholeVisualAdmission':False}
print(json.dumps(out,indent=2,ensure_ascii=False));raise SystemExit(0 if all(gates.values())else 2)
