"""Explicit source-bound MUGI 6s/4fps diagnostic keyframe shot plan, source-only W5 math."""
from pathlib import Path
import json,hashlib,subprocess
P=Path(__file__).resolve().parent
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
N=Path('/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json');C=Path('/tmp/mugi-current1255-cad-v1/canonical.json');S=Path('/tmp/mugi-current1255-sales-composition-source/static-camera.json');G=Path('/tmp/mugi-industry-audit-1255-source/static.json')
assert H(N)=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858' and H(C)=='33d820d1c4b36588f0524bd23adbcd36a45c2426347c28115373bd1b5db6dd54'
assert H(S)=='b2a12000f299a03ab0a10bbb65186f9197041ac7a2d1fce4b49a8d9e644848c3'and H(G)=='a68c6f42be8dec566da132e867eda06ead2bec46b540192269ee5de3a991cd6a'
doc=json.loads(N.read_text());c1=json.loads(S.read_text());g1=json.loads(G.read_text())
conv=lambda v:round(v*1000,1)
def shot(id,title,seconds,poseA,poseB,transition):
 assert poseA['lensMm']==poseB['lensMm'] and poseA['eyePlanM'][2]==poseB['eyePlanM'][2]==1.62
 def positions(p,t):return {'timeSeconds':t,'xMm':conv(p['eyePlanM'][0]),'yMm':conv(p['eyePlanM'][1])}
 def aim(p,t):return {'timeSeconds':t,'xMm':conv(p['aimPlanM'][0]),'yMm':conv(p['aimPlanM'][1]),'flMm':conv(p['aimPlanM'][2])}
 return {'id':id,'title':title,'levelId':'level_ground','domain':'interior','durationSeconds':seconds,'transition':transition,'eyeHeightMm':1620,'lens':{'focalLengthMm':poseA['lensMm'],'sensorWidthMm':36,'nearClipMm':50},'position':{'interpolation':'linear','keys':[positions(poseA,0),positions(poseB,seconds)]},'aim':{'kind':'target','track':{'interpolation':'linear','keys':[aim(poseA,0),aim(poseB,seconds)]}}}
plan={'app':'floorplan-walkthrough-plan','version':1,'id':'mugi-current1255-6s-diagnostic-v1','title':'麦ノ庭 BAKERY・売場と製造窓の参考撮影計画','coordinateUnit':'mm','timeUnit':'seconds','axis':'plan-x-right-y-down-local-fl','source':{'projectId':doc['project']['id'],'documentVersion':4,'profile':'native-v4-scene-no-view-time-sha256-v1','sha256':H(C)},'aspect':{'width':16,'height':9},'frameRate':4,'shots':[shot('sales-approach','売場・陳列棚へ近づく',3,c1['oldPose'],c1['newPose'],{'kind':'start'}),shot('production-window','製造窓・客側から観察',1.5,g1['poses']['window'],g1['poses']['window'],{'kind':'hard-cut','reason':'editorial'}),shot('production-staff','厨房・独立したスタッフ側参考視点',1.5,g1['poses']['production'],g1['poses']['production'],{'kind':'hard-cut','reason':'editorial'})]}
out=P/'mugi-pilot.floorplan-walkthrough.json';assert not out.exists();out.write_text(json.dumps(plan,ensure_ascii=False,indent=2)+'\n')
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/scripts');q=R/'walkthrough_camera_math_v1.py'
assert H(q)=='276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386'and H(R/'walkthrough_package_preflight_v1.py')=='d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892'and H(R/'walkthrough_frame_ledger_v1.py')=='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
cmd=['python','-B',str(q),'--mode','source-math-only','--native-json',str(N),'--canonical-source-json',str(C),'--sidecar',str(out),'--expected-native-json-sha256',H(N),'--expected-source-sha256',H(C),'--expected-sidecar-sha256',H(out)]
res=subprocess.run(cmd,capture_output=True,check=False);p=P/'camera-math-actual.json';assert not p.exists();p.write_bytes(res.stdout)
assert res.returncode==0,res.stdout
j=json.loads(res.stdout);assert j['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'and len(j['frames'])==24 and all(j[k]is False for k in ['rendererAdmission','videoAdmission','packageAdmission'])
assert [f['index']for f in j['frames']if f['firstFrameOfShot']]==[0,12,18]
print(H(out),H(p),j['poseSetSha256'],j['identity']['shotIntervals'])
