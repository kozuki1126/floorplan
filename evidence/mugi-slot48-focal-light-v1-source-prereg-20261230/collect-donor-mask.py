"""Future independent guard-mask reduction from genuine first-hit world positions.
No rays/render here. Input from independently verified collector only; raw
hit-position+validity arrays must be persisted and hash-bound before B."""
import json,sys,hashlib
from pathlib import Path
import numpy as np
rule=json.loads(Path(sys.argv[1]).read_text())
hit=np.load(sys.argv[2],allow_pickle=False)
assert set(hit.files)=={"xyzM","hit"} and hit["xyzM"].shape==(720,1280,3) and hit["hit"].shape==(720,1280)
xyz=hit["xyzM"];valid=hit["hit"];assert valid.dtype==bool and np.isfinite(xyz[valid]).all()
ok=valid&(xyz[:,:,2]>=-.02)&(xyz[:,:,2]<=2.8);mask=np.zeros((720,1280),np.uint8)
counts=[]
for i,(x,y) in enumerate(rule["donorCentersBlenderXYM"],1):
 v=ok&(((xyz[:,:,0]-x)**2+(xyz[:,:,1]-y)**2)<=1.5**2)
 assert not (v&(mask!=0)).any();mask[v]=i;counts.append(int(v.sum()))
assert min(counts)>=rule["minimumPixelsPerDonor"],"donor coverage HOLD; no B, no camera/ROI reselection"
out=Path(sys.argv[3]);out.write_bytes(mask.tobytes())
print(json.dumps({"hitArraySha256":hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest(),"maskSha256":hashlib.sha256(out.read_bytes()).hexdigest(),"pixels":counts,"scope":"first-hit position reduction only, not independent proof of rays"}))
