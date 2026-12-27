"""Post-authority MUGI three independent synthetic shots, original source geometry; no real walk/accessibility."""
import math
W,D,EYE,LENS,SENSOR=9.6,12.8,1.62,26.,36.
H_FOV=math.degrees(2*math.atan(SENSOR/(2*LENS)));V_FOV=math.degrees(2*math.atan(SENSOR*9/16/(2*LENS)))
DURATION=16.;CUTS=(5.,11.);CUT=CUTS[0]
SHOTS=[{'name':'storefront-establishing','start':0.,'end':5.,'holdStart':.7,'holdEnd':.8,'a':[4.8,22.,EYE],'b':[4.8,21.1,EYE],'target':[4.8,12.8,1.50]}, {'name':'customer-sales-aisle','start':5.,'end':11.,'holdStart':.6,'holdEnd':.8,'a':[4.85,12.05,EYE],'b':[4.85,8.80,EYE],'target':[4.85,7.60,1.45]}, {'name':'production-viewing-window-context','start':11.,'end':16.,'holdStart':.8,'holdEnd':1.0,'a':[2.35,8.15,EYE],'b':[2.35,7.85,EYE],'target':[2.60,5.30,1.65]}]
STILLS=[2.5,8.0,13.5]
def camera(t,which=None):
 assert 0<=t<=DURATION
 s=SHOTS[which]if which is not None else next((s for s in SHOTS if s['start']<=t<s['end']),SHOTS[-1])
 start=s['start']+s['holdStart'];end=s['end']-s['holdEnd'];u=max(0,min(1,(t-start)/(end-start)));q=u*u*(3-2*u);pos=[s['a'][i]+(s['b'][i]-s['a'][i])*q for i in range(3)];target=s['target'];bl=lambda a:[a[0]-W/2,-(a[1]-D/2),a[2]]
 return {'seconds':t,'shot':s['name'],'planXYZm':pos,'planTargetXYZm':target,'blenderXYZm':bl(pos),'blenderTargetXYZm':bl(target)}
def obstruction_samples():
 for i,s in enumerate(SHOTS):
  n=math.ceil((s['end']-s['start'])*40);yield [camera(s['start']+(s['end']-s['start'])*j/n,i)for j in range(n+1)]
