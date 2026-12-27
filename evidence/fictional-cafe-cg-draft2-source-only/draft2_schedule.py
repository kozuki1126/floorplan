"""Source-only exact 2fps draft schedule and 24fps target subset validation."""
import sys,json,hashlib,importlib.util,math
from pathlib import Path
p=Path(sys.argv[1]);assert hashlib.sha256(p.read_bytes()).hexdigest()=="d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c"
spec=importlib.util.spec_from_file_location("path",p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
final=[m.camera(i/24) for i in range(312)];draft=[m.camera(i/2) for i in range(26)]
assert all(draft[i]==final[i*12] for i in range(26))
assert [d["shot"] for d in draft]==["exterior"]*10+["interior"]*16
assert [d["shot"] for d in final]==["exterior"]*120+["interior"]*192
assert all(math.isfinite(x) for a in final for k in ("blenderXYZm","blenderTargetXYZm") for x in a[k])
assert all(len(x)==n for x,n in zip(m.obstruction_samples(),(201,321)))
print(json.dumps({"terminal":"STATIC_2FPS_SAMPLE_OF_24FPS_TARGET_PASS","durationSeconds":13,"cutSeconds":5,"draftFPS":2,"draftFrames":26,"targetFPS":24,"targetFrames":312,"benchmarkIndices":[0,11,25],"draftSchedule":[{"draftFrame":i,"finalFrameIndex":i*12,"ptsSeconds":i/2,"durationSeconds":.5,"camera":a} for i,a in enumerate(draft)],"finalSchedule":[{"finalFrameIndex":i,"ptsSeconds":i/24,"camera":a} for i,a in enumerate(final)],"claim":"schedule only; no rendered frames"},indent=2))
