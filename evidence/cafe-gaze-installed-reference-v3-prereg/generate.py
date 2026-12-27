"""Frozen V3 GAZE installed-only math candidate. No renderer, explicit creative bounds before evaluation."""
import json,copy,hashlib,math,pathlib,sys
sys.path.insert(0,'/tmp/W5-camera-math-v1')
import walkthrough_camera_math_v1 as cm
P=pathlib.Path('/tmp/W5b-recovered-inputs')
def H(b):return hashlib.sha256(b).hexdigest()
native=(P/'cafe.floorplan.json').read_bytes();canon=(P/'cafe-canonical-source.json').read_bytes();oldraw=(P/'cafe-walkthrough-plan-v1.json').read_bytes()
assert [H(x)for x in (native,canon,oldraw)]==['e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7','540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098','5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5']
# Creative editorial guard, not medical or comfort certification.
VELOCITY_LIMIT=60.0;ACCELERATION_LIMIT=180.0
# Frozen before evaluation: remove uninstalled order planning target, retain seat3 table,
# pickup table, display. Same original route, V2 timing, source anchors from V1.
n=json.loads(native);s=json.loads(oldraw);fs={f['id']:f for f in n['fixtures']};zs={z['id']:z for z in n['zones']}
def mm(v):return round(v*1000,1)
def fx(i,kind):
 f=fs[i];assert f['rotation']==0 and f['levelId']=='level_ground'and f['placementMode']=='floor'
 return [mm(f['x']+f['width']/2),mm(f['y']+f['depth']/2 if kind=='top'else f['y']+f['depth']),mm(f['height']if kind=='top'else f['height']*.75)]
seat='fixture-fictional-cafe-morning-light-seat3-t';order='zone-fictional-cafe-morning-light-order';pickup='fixture-fictional-cafe-morning-light-pickup-table-reference';display='fixture-fictional-cafe-morning-light-display';z=zs[order]
features=[
 {'id':seat,'kind':'fixture','anchorMmFL':fx(seat,'top'),'holdLocalSeconds':[0,2.1],'basis':'native unrotated tabletop center/top FL750, no optical centroid claim'},
 {'id':pickup,'kind':'fixture','anchorMmFL':fx(pickup,'top'),'holdLocalSeconds':[4.8,6.0],'basis':'native worktable center/top FL850'},
 {'id':display,'kind':'fixture','anchorMmFL':fx(display,'aisle-envelope'),'holdLocalSeconds':[7.4,8.0],'basis':'native max-Y envelope, X center,75%H; no actual front orientation claim'}]
candidate=copy.deepcopy(s);candidate['id']='cafe-morning-light-gaze-installed-reference-v3';candidate['title']='朝灯珈琲 13秒 配置済什器視線参考V3'
keys=[]
for f in features:
 for t in f['holdLocalSeconds']:
  x,y,fl=f['anchorMmFL'];keys.append({'timeSeconds':t,'xMm':x,'yMm':y,'flMm':fl})
candidate['shots'][1]['aim']={'kind':'target','track':{'interpolation':'smoothstep','keys':keys}}
restored=copy.deepcopy(candidate);restored['id']=s['id'];restored['title']=s['title'];restored['shots'][1]['aim']=s['shots'][1]['aim'];assert restored==s
raw=json.dumps(candidate,ensure_ascii=False,indent=2).encode()+b'\n'
old=cm.audit(native,canon,oldraw,H(native),H(canon),H(oldraw));new=cm.audit(native,canon,raw,H(native),H(canon),H(raw))
fixed=['index','shotId','levelId','localFrame','timeSecondsExact','localTimeSecondsExact','firstFrameOfShot','transitionAtFirstFrame','planEyeMmFL','gltfEyeM','blenderEyeM','lens']
assert len(old['frames'])==len(new['frames'])==312 and old['frames'][:120]==new['frames'][:120] and all(all(a[k]==b[k]for k in fixed)for a,b in zip(old['frames'],new['frames']))
# World-coordinate relative camera quaternion: diagnostic adjacent angular
# displacement only. This is NOT a shortest-arc authored yaw interpolator.
def qm(a,b):
 w,x,y,z=a;v,p,q,r=b
 return (w*v-x*p-y*q-z*r,w*p+x*v+y*r-z*q,w*q-x*r+y*v+z*p,w*r+x*q-y*p+z*v)
def conjugate(q):return (q[0],-q[1],-q[2],-q[3])
def velocity(q0,q1,fps):
 d=cm.unit(qm(q1,conjugate(q0)),'diagnostic-quaternion')
 if d[0]<0:d=tuple(-x for x in d)
 v=d[1:];n=cm.norm(v)
 if n<1e-15:return (0.,0.,0.)
 theta=math.degrees(2*math.atan2(n,d[0]))
 return tuple(x/n*theta*fps for x in v)
def audit_rate(plan,fps):
 coords=new['identity']['coordinates'];levels={l['id']:l['elevationM']for l in coords['levels']};result=[]
 for shot in plan['shots']:
  nframes=round(shot['durationSeconds']*fps);qs=[];prev=None
  # Endpoint is diagnostic left limit only; no output frame/cross-cut interpolation.
  for i in range(nframes+1):
   pose,prev=cm.frame_pose(shot,{'index':i,'localFrame':i},fps,plan['aspect'],coords,levels,prev)
   qs.append(pose['blenderQuaternionWXYZ'])
  vel=[velocity(a,b,fps)for a,b in zip(qs,qs[1:])]
  acc=[tuple((b-a)*fps for a,b in zip(x,y))for x,y in zip(vel,vel[1:])]
  vmag=[cm.norm(v)for v in vel];amag=[cm.norm(v)for v in acc]
  vi=max(range(len(vmag)),key=vmag.__getitem__);ai=max(range(len(amag)),key=amag.__getitem__)
  result.append({'shotId':shot['id'],'fps':fps,'intervals':len(vel),'accelerationPairs':len(acc),'maxAngularVelocityDegPerSecond':vmag[vi],'velocityWitnessLocalSeconds':[vi/fps,(vi+1)/fps],'maxAngularAccelerationDegPerSecond2':amag[ai],'accelerationWitnessLocalSeconds':(ai+1)/fps,'velocityGate':vmag[vi]<=VELOCITY_LIMIT,'accelerationGate':amag[ai]<=ACCELERATION_LIMIT,'endpointDiagnosticOnly':True})
 return result
rates=audit_rate(candidate,24)+audit_rate(candidate,120)
for f in features:
 from fractions import Fraction
 lo,hi=map(lambda x:Fraction(str(x)),f['holdLocalSeconds']);v=[x['index']for x in new['frames'][120:]if lo<=Fraction(x['localFrame'],24)<hi]
 f['expectedHoldFrames']=v
 assert v
print(json.dumps({'candidate':raw.decode(),'candidateSHA':H(raw),'candidateBytes':len(raw),'features':features,'creativeBounds':{'angularVelocityDegPerSecond':VELOCITY_LIMIT,'angularAccelerationDegPerSecond2':ACCELERATION_LIMIT,'sampleFps':[24,120],'scope':'camera orientation angular vector diagnostic only, not medical comfort; no cut bridging'},'math':{'terminal':new['terminal'],'poseSetSHA':new['poseSetSha256'],'framesSHA':new['framesSha256'],'all312RouteLensCutExact':True,'exterior120Exact':True,'rateRows':rates,'allCreativeMathGates':all(x['velocityGate']and x['accelerationGate']for x in rates),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}},ensure_ascii=False))
