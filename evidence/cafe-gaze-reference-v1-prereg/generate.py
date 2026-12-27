import json,hashlib,copy,pathlib,sys
sys.path.insert(0,'/tmp/W5-camera-math-v1')
import walkthrough_camera_math_v1 as cm
p=pathlib.Path('/tmp/W5b-recovered-inputs');nr=(p/'cafe.floorplan.json').read_bytes();cr=(p/'cafe-canonical-source.json').read_bytes();sr=(p/'cafe-walkthrough-plan-v1.json').read_bytes()
def H(b):return hashlib.sha256(b).hexdigest()
assert (H(nr),H(cr),H(sr))==('e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7','540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098','5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5')
n=json.loads(nr);s=json.loads(sr);fs={f['id']:f for f in n['fixtures']};zs={z['id']:z for z in n['zones']}
def mm(m):return round(m*1000,1)
def fixture_center(i,fl_mode):
 f=fs[i];assert f['rotation']==0 and f['levelId']=='level_ground' and f['placementMode']=='floor'
 if fl_mode=='top':return [mm(f['x']+f['width']/2),mm(f['y']+f['depth']/2),mm(f['height'])]
 if fl_mode=='aisle-envelope':return [mm(f['x']+f['width']/2),mm(f['y']+f['depth']),mm(f['height']*.75)]
 raise ValueError(fl_mode)
seat='fixture-fictional-cafe-morning-light-seat3-t';order='zone-fictional-cafe-morning-light-order';pickup='fixture-fictional-cafe-morning-light-pickup-table-reference';display='fixture-fictional-cafe-morning-light-display'
z=zs[order];assert z['kind']=='checkout' and z['levelId']=='level_ground'
features=[
 {'id':seat,'kind':'installed-fixture','label':'客席東・4人用テーブル','anchorMmFL':fixture_center(seat,'top'),'holdLocalSeconds':[0,1.4],'basis':'native unrotated tabletop center/top FL, not measured optical centroid'},
 {'id':order,'kind':'planning-zone-only','label':'注文受付の計画範囲（POS未配置）','anchorMmFL':[mm(z['x']+z['width']/2),mm(z['y']+z['depth']/2),1000],'holdLocalSeconds':[2.8,3.8],'basis':'native zone center, reference FL1000 chosen only for gaze; no counter/POS modeled or functional claim'},
 {'id':pickup,'kind':'installed-fixture','label':'受取用参考作業台','anchorMmFL':fixture_center(pickup,'top'),'holdLocalSeconds':[5.2,6.4],'basis':'native worktable center/top FL850; not operational pickup proof'},
 {'id':display,'kind':'installed-fixture','label':'小形冷蔵ショーケース','anchorMmFL':fixture_center(display,'aisle-envelope'),'holdLocalSeconds':[7.4,8.0],'basis':'native unrotated max-Y envelope, X center, 75% nominal height; physical front-face orientation/visibility not inferred'}
]
candidate=copy.deepcopy(s);candidate['id']='cafe-morning-light-gaze-reference-v1';candidate['title']='朝灯珈琲 13秒 視線構成参考V1'
keys=[]
for f in features:
 for t in f['holdLocalSeconds']:
  x,y,fl=f['anchorMmFL'];keys.append({'timeSeconds':t,'xMm':x,'yMm':y,'flMm':fl})
candidate['shots'][1]['aim']={'kind':'target','track':{'interpolation':'smoothstep','keys':keys}}
# exact intended change only, source/duration/position/lens/eye/FL/cuts unchanged
restored=copy.deepcopy(candidate);restored['id']=s['id'];restored['title']=s['title'];restored['shots'][1]['aim']=s['shots'][1]['aim'];assert restored==s
candidate_raw=json.dumps(candidate,ensure_ascii=False,indent=2).encode()+b'\n'
old=cm.audit(nr,cr,sr,H(nr),H(cr),H(sr));new=cm.audit(nr,cr,candidate_raw,H(nr),H(cr),H(candidate_raw))
assert len(old['frames'])==len(new['frames'])==312
fixed=['index','shotId','levelId','localFrame','timeSecondsExact','localTimeSecondsExact','firstFrameOfShot','transitionAtFirstFrame','planEyeMmFL','gltfEyeM','blenderEyeM','lens']
assert all(all(x[k]==y[k]for k in fixed)for x,y in zip(old['frames'],new['frames']))
assert old['frames'][:120]==new['frames'][:120]
for f in features:
 import fractions
 lo,hi=map(lambda v:fractions.Fraction(str(v)),f['holdLocalSeconds'])
 f['expectedHoldFrames']=[r['index']for r in new['frames'][120:]if lo<=fractions.Fraction(r['localFrame'],24)<hi]
 assert f['expectedHoldFrames']
print(json.dumps({'candidate':candidate_raw.decode(),'candidateSHA':H(candidate_raw),'candidateBytes':len(candidate_raw),'features':features,'mathReceipt':{'terminal':new['terminal'],'poseSetSHA':new['poseSetSha256'],'framesSHA':new['framesSha256'],'frameCount':312,'exterior120Exact':True,'all312RouteLensCutExact':True,'interiorAimChangedFrames':sum(x['aim']!=y['aim']for x,y in zip(old['frames'][120:],new['frames'][120:])), 'sourceSHA':H(cr),'oldPlanSHA':H(sr),'oldPoseSetSHA':old['poseSetSha256'],'rendererAdmission':False,'packageAdmission':False,'sampleFrames':[new['frames'][i]for i in [120,153,188,211,245,273,298,311]]}},ensure_ascii=False))
