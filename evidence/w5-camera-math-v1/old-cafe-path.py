"""Original synthetic concept path; units meters and seconds. No actual egress or door motion."""
import math
W,D=9.0,11.5
EYE=1.62
SENSOR=36.0
LENS=26.0
DURATION=13.0
CUT=5.0
H_FOV=math.degrees(2*math.atan(SENSOR/(2*LENS)))
V_FOV=math.degrees(2*math.atan((SENSOR*9/16)/(2*LENS)))
def ease(t):return t*t*(3-2*t)
def lerp(a,b,t):return a+(b-a)*t
def interp(keys,t):
 for (a,x),(b,y) in zip(keys,keys[1:]):
  if a<=t<=b:return lerp(x,y,ease((t-a)/(b-a)))
 raise ValueError(t)
def camera(t):
 assert 0<=t<=DURATION
 if t<CUT:
  u=ease(t/CUT);x=lerp(3.95,5.05,u);y=lerp(18.25,13.9,u)
  aim=(lerp(4.50,5.05,u),11.5,1.45)
  shot='exterior'
 else:
  u=(t-CUT)/(DURATION-CUT);v=ease(u);x=5.0;y=lerp(10.95,5.0,v)
  yaw=math.radians(interp([(0,0),(.33,-18),(.67,18),(1,24)],u))
  pitch=math.radians(interp([(0,-3),(.55,-5),(1,-8)],u))
  aim=(x+3*math.sin(yaw),y-3*math.cos(yaw),EYE+3*math.tan(pitch));shot='interior'
 def world(x,y,z):return (x-W/2,-(y-D/2),z)
 return {'seconds':t,'shot':shot,'planXYZm':(x,y,EYE),'planTargetXYZm':aim,'blenderXYZm':world(x,y,EYE),'blenderTargetXYZm':world(*aim)}
def obstruction_samples():
 # Each continuous shot sampled by <=0.05m displacement; exact cut deliberately excluded.
 rows=[]
 for start,end in [(0,CUT-1e-10),(CUT,DURATION)]:
  n=math.ceil((end-start)*40)
  rows.append([camera(start+(end-start)*i/n) for i in range(n+1)])
 for shot in rows:
  assert max(math.dist(a['blenderXYZm'],b['blenderXYZm']) for a,b in zip(shot,shot[1:]))<=.05
 return rows
