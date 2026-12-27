"""Explicit fictional D+SITE1-B2 reference path, no renderer or collision claim."""
import hashlib,importlib.util,math
from pathlib import Path
W1_SHA='d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c'
DURATION=13.0;CUT=5.0;SENSOR=36.0;EYE=1.62;NEAR=.05
def bind_original(path):
 p=Path(path);assert hashlib.sha256(p.read_bytes()).hexdigest()==W1_SHA,'exact original W1 recipe'
 s=importlib.util.spec_from_file_location('frozen_w1_path',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def lens_fov(lens):
 return (math.degrees(2*math.atan(SENSOR/(2*lens))),math.degrees(2*math.atan(SENSOR*9/16/(2*lens))))
def camera(original,t):
 assert math.isfinite(t)and 0<=t<=DURATION
 if t>=CUT:
  # Exact old interior recipe, no waypoint/aim/easing changes. Add optical metadata only.
  return {**original.camera(t),'lensMm':26.0,'sensorMm':SENSOR,'horizontalFovDeg':lens_fov(26)[0],'verticalFovDeg':lens_fov(26)[1],'nearClipM':NEAR}
 u=t/CUT;u=u*u*(3-2*u)
 y=25.75-u # slow centered dolly 1.0 m to exact FRAME1 exterior pose at 5s left-limit
 return {'seconds':t,'shot':'exterior-site-frame40','planXYZm':(4.5,y,EYE),'planTargetXYZm':(4.5,11.5,EYE),'blenderXYZm':(0,-(y-5.75),EYE),'blenderTargetXYZm':(0,-5.75,EYE),'lensMm':40.0,'sensorMm':SENSOR,'horizontalFovDeg':lens_fov(40)[0],'verticalFovDeg':lens_fov(40)[1],'nearClipM':NEAR}
def obstruction_samples(original):
 shots=[]
 for start,end,n in [(0,CUT-1e-10,200),(CUT,DURATION,320)]:
  rows=[camera(original,start+(end-start)*i/n)for i in range(n+1)]
  assert max(math.dist(a['blenderXYZm'],b['blenderXYZm'])for a,b in zip(rows,rows[1:]))<=.05
  shots.append(rows)
 return shots
