"""Private C420Z authored layout option from verified C320Z, no counter placement."""
import pathlib,sys,json,hashlib,copy,math
P=pathlib.Path;sha=lambda b:hashlib.sha256(b).hexdigest()
BASE='5c2c65b3460bf744fcb75ca1079c71e564c68bc832960e2148cadee1feffb53c'
TARGET={'fixture-fictional-ramen-yoru-stool'+str(i)for i in range(5)};S='zone-fictional-ramen-yoru-service'
def derive(raw):
 assert sha(raw)==BASE and raw.count(b'"y":5.82,')==5 and raw.count(b'"depth":2.44,')==1
 out=raw.replace(b'"y":5.82,',b'"y":5.92,').replace(b'"depth":2.44,',b'"depth":2.54,')
 assert out.count(b'"y":5.92,')==5 and out.count(b'"depth":2.54,')==1 and out.replace(b'"y":5.92,',b'"y":5.82,').replace(b'"depth":2.54,',b'"depth":2.44,')==raw
 A=json.loads(raw);B=json.loads(out);X=copy.deepcopy(A);delta=[]
 for f in X['fixtures']:
  if f['id']in TARGET:
   assert f['y']==5.82 and f['rotation']==0 and f['model']=='STIG 104.984.19';f['y']=5.92;delta.append(f['id'])
 z=next(z for z in X['zones']if z['id']==S);assert (z['x'],z['y'],z['width'],z['depth'])==(0,3.8,3.7,2.44);z['depth']=2.54
 assert X==B and set(delta)==TARGET and len(B['fixtures'])==24 and len(B['assets'])==12 and B['project']['planningReference']==A['project']['planningReference'] and len(B['project']['planningReference']['gaps'])==5
 return out,B
def plan(B):
 def rect(f):return [round(f['x']*1000,1),round(f['y']*1000,1),round((f['x']+f['width'])*1000,1),round((f['y']+f['depth'])*1000,1)]
 F={f['id']:rect(f)for f in B['fixtures']};Z={z['id']:rect(z)for z in B['zones']};zone=Z[S];assert zone==[0,3800,3700,6340]
 counter=[300,5220,3600,5820];walls={'B1_left_nominal':[0,3755,2560,3845],'B1_right_nominal':[5440,3755,8000,3845],'south_left_nominal':[0,11420,3700,11580],'south_right_nominal':[5300,11420,8000,11580]}
 def overlap(a,b):return max(0.,min(a[2],b[2])-max(a[0],b[0]))*max(0.,min(a[3],b[3])-max(a[1],b[1]))
 def distance(a,b):
  x=max(a[0]-b[2],b[0]-a[2],0);y=max(a[1]-b[3],b[1]-a[3],0);return round(math.hypot(x,y),1)
 def contains(r):return zone[0]<=r[0]<=r[2]<=zone[2]and zone[1]<=r[1]<=r[3]<=zone[3]
 assert contains(counter)and all(contains(F[k])for k in TARGET)and all(overlap(zone,r)==0 for k,r in Z.items()if k!=S)
 assert all(overlap(counter,r)==0 for r in F.values())and not any(overlap(a,b)>0 for i,a in enumerate(F.values())for b in list(F.values())[i+1:])
 assert all(distance(counter,F[k])==100.0 for k in TARGET)
 R={'staff_vertical':{'centerlineMm':[[4650,2250],[4650,4540.4]],'widthMm':1250,'sweptAabbMm':[4025,1625,5275,5165.4]},
 'staff_horizontal':{'centerlineMm':[[4650,4540.4],[950,4540.4]],'widthMm':1250,'sweptAabbMm':[325,3915.4,5275,5165.4]},
 'customer_main':{'centerlineMm':[[4500,10660],[4500,7150]],'widthMm':1400,'sweptAabbMm':[3800,6450,5200,11360]},
 'customer_branch':{'centerlineMm':[[4500,7150],[1000,7150]],'widthMm':1400,'sweptAabbMm':[300,6450,5200,7850]}}
 obs=dict(F,**walls,counter_concept=counter)
 for key,s in R.items():
  a,b=s['centerlineMm'];r=s['widthMm']/2;q=s['sweptAabbMm']
  assert q==[round(min(a[0],b[0])-r,1),round(min(a[1],b[1])-r,1),round(max(a[0],b[0])+r,1),round(max(a[1],b[1])+r,1)] and 0<=q[0]<q[2]<=8000 and 0<=q[1]<q[3]<=11500
  hits={k:overlap(q,w)for k,w in obs.items()if overlap(q,w)>0};assert not hits
  s['positiveNominalRectIntersections']=hits;s['nearestNominalGeometricMarginMm']=min(distance(q,w)for w in obs.values())
  assert s['nearestNominalGeometricMarginMm']>=50.,(key,s)
 assert all(overlap(R[x]['sweptAabbMm'],R[y]['sweptAabbMm'])==0 for x in ('staff_vertical','staff_horizontal')for y in ('customer_main','customer_branch'))
 return {'counterExternalPlanMm':counter,'counterNativePlaced':False,'counterOriginalGapUnchanged':True,'originalCounterDeltaYmm':420.,'deltaFromC320Zmm':100.,'staffGoalMm':1250,'customerGoalMm':1400,'designExtraMarginTargetMm':50,'B1NominalRearGapMm':1375.0,'legacyActualJambRearGapMm':1359.25,'staffNominalWallMarginMm':70.4,'staffCounterMarginMm':54.6,'legacyJambMarginMm':54.65,'stoolSeatToCounterIdleGapMm':100.0,'stoolEndYmm':6340.0,'semanticServiceZoneDepthMm':2540.0,'semanticServiceZoneAreaM2':9.398,'zoneDeltaM2FromC320Z':.370,'customerBranchGapToStoolsMm':110.0,'customerBranchGapToQueueZoneMm':350.0,'sweeps':R,'floorWitnessMmFL':[.1,1800],'limitations':['50 mm is a self-imposed additional geometric planning margin beyond source width goal, not statutory or installation clearance.','Service zone containment rear residual zero; generic stool frontClearance900 vs idle counter gap100 unresolved.','Customer route begins inside closed door, ends behind stools, no human operation/access/egress claim.','Actual C320Z raw can be used for virtual additional100mm comparison; new C420Z native raw not made. Counter remains external reference only.']}
if __name__=='__main__':
 a=sys.argv[1:];assert len(a)in(1,2);base=P(a[0]).read_bytes();out,B=derive(base);r={'terminal':'PASS_STATIC_C420Z_PRIVATE_GEOMETRY_OPTION_ONLY','baseSHA256':sha(base),'candidateSHA256':sha(out),'candidateBytes':len(out),'fiveStoolsYmm':[5820,5920],'serviceDepthMm':[2440,2540],'source24Fixtures12Assets5GapsRetained':True,'plan':plan(B)}
 if len(a)==2:
  p=P(a[1]);assert not p.exists();p.write_bytes(out)
 print(json.dumps(r,ensure_ascii=False,indent=2))
