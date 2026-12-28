"""Optional tiny subprocess witness; no Blender. Own fixed Python child, no arbitrary command."""
import json,subprocess,sys,time
import guard as g
e=g.env()
try:g.gate(e,True)
except ValueError as x:
 print(json.dumps({'terminal':'HOLD_TINY_CHILD_PRELAUNCH','reason':str(x),'environment':e,'childStarted':False}));raise SystemExit(2)
p=subprocess.Popen([sys.executable,'-B','-c','import time;time.sleep(.35)'],start_new_session=True)
known={};count=0
def fresh():
 global count
 live,escaped=g.proc_snapshot(p.pid,known);count+=1;return live,escaped,g.env(),sum(q['VmRSS']for q in live)
try:
 # Observe real direct child as alive, then await natural exit before post-poll fresh snapshot.
 stale=fresh();g.need(any(q['pid']==p.pid for q in stale[0]),'tiny-child-initial-not-observed')
 g.check_observation(stale,0);rc=p.wait(timeout=3);g.need(rc==0 and p.poll()==0,'tiny-child-exit')
 g.post_poll_exit(fresh,lambda:1)
 print(json.dumps({'terminal':'PASS_TINY_CHILD_REAL_POST_POLL_EXIT_WITNESS_ONLY','childStarted':True,'exitCode':rc,'oldObservedDirectChild':True,'freshGroupEmpty':True,'snapshots':count,'environmentAtLaunch':e,'rendererExecution':False}))
except Exception as x:
 print(json.dumps({'terminal':'HOLD_TINY_CHILD_WITNESS','reason':str(x),'childStarted':True,'rendererExecution':False}))
 raise SystemExit(2)
finally:
 # Fixed child exits naturally after .35 s, no broad kill and no long-running work.
 if p.poll()is None:p.wait(timeout=3)
