"""Source-only YORU B1+C320 five stool translations; proposed countertop remains external/unplaced."""
import pathlib,json,hashlib,sys,math,copy
P=pathlib.Path;sha=lambda b:hashlib.sha256(b).hexdigest()
BASE_SHA='c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7'
def derive(raw):
 assert sha(raw)==BASE_SHA and raw.count(b'"y":5.5,')==5
 candidate=raw.replace(b'"y":5.5,',b'"y":5.82,');assert candidate.count(b'"y":5.82,')==5 and candidate.replace(b'"y":5.82,',b'"y":5.5,')==raw
 A=json.loads(raw);B=json.loads(candidate);A2=copy.deepcopy(A);delta=[]
 assert len(A['fixtures'])==len(B['fixtures'])==24 and len(A['assets'])==12
 for f,g,h in zip(A['fixtures'],B['fixtures'],A2['fixtures']):
  if f['id'].startswith('fixture-fictional-ramen-yoru-stool'):
   assert f['y']==5.5 and g['y']==5.82 and f['model']=='STIG 104.984.19' and f['rotation']==0 and (f['width'],f['depth'],f['height'])==(.4,.42,.9);h['y']=5.82;delta.append({'id':f['id'],'deltaPlanMm':[0,320],'fromMm':[round(f['x']*1000,1),5500.],'toMm':[round(g['x']*1000,1),5820.]})
  else:assert f==g
 assert len(delta)==5 and A2==B and A['project']['planningReference']==B['project']['planningReference']
 assert len(B['project']['planningReference']['gaps'])==5 and B['project']['planningReference']['gaps'][1]['rectMm']==[300,4800,3300,600]
 wall,op=B['walls'][-1],B['openings'][-1]
 assert wall['id']=='wall-fictional-ramen-yoru-b1-kitchen-front' and op['hostWallId']==wall['id'] and wall['start']=={'x':0,'y':3.8}and wall['end']=={'x':8,'y':3.8}and wall['thickness']==.09 and op['offset']==4 and op['width']==2.88
 return candidate,delta,B
def plan(B):
 # All extents mm [loX,loY,hiX,hiY]. Native B1 nominal geometry only.
 def rect(f):return [round(f['x']*1000,1),round(f['y']*1000,1),round((f['x']+f['width'])*1000,1),round((f['y']+f['depth'])*1000,1)]
 F={f['id']:rect(f)for f in B['fixtures']}
 counter=[300,5120,3600,5720];assert counter==[300,4800+320,3600,5400+320]
 walls={'B1_front_left_nominal':[0,3755,2560,3845],'B1_front_right_nominal':[5440,3755,8000,3845],'south_facade_left_nominal':[0,11420,3700,11580],'south_facade_right_nominal':[5300,11420,8000,11580]}
 def overlap(a,b):return max(0.,min(a[2],b[2])-max(a[0],b[0]))*max(0.,min(a[3],b[3])-max(a[1],b[1]))
 def distance(a,b):
  x=max(a[0]-b[2],b[0]-a[2],0);y=max(a[1]-b[3],b[1]-a[3],0);return round(math.hypot(x,y),1)
 assert all(overlap(counter,r)==0 for r in F.values())
 assert not any(overlap(a,b)>0 for i,a in enumerate(F.values())for b in list(F.values())[i+1:])
 dist={k:distance(counter,r)for k,r in F.items()};assert min(dist.values())==100 and all(dist['fixture-fictional-ramen-yoru-stool'+str(i)]==100 for i in range(5))
 S={
 'staff_vertical':{'centerlineMm':[[4650,2250],[4650,4490.4]],'widthMm':1250,'sweptAabbMm':[4025,1625,5275,5115.4]},
 'staff_horizontal':{'centerlineMm':[[4650,4490.4],[950,4490.4]],'widthMm':1250,'sweptAabbMm':[325,3865.4,5275,5115.4]},
 'customer_main':{'centerlineMm':[[4500,10710],[4500,6970]],'widthMm':1400,'sweptAabbMm':[3800,6270,5200,11410]},
 'customer_branch':{'centerlineMm':[[4500,6970],[1000,6970]],'widthMm':1400,'sweptAabbMm':[300,6270,5200,7670]}}
 # Exact radius-expanded AABB for each orthogonal segment; endpoints overlap as conservative square turn envelope.
 allobs=dict(F,**walls,counter_concept=counter)
 for k,s in S.items():
  a,b=s['centerlineMm'];r=s['widthMm']/2
  assert s['sweptAabbMm']==[round(min(a[0],b[0])-r,1),round(min(a[1],b[1])-r,1),round(max(a[0],b[0])+r,1),round(max(a[1],b[1])+r,1)]
  bounds=s['sweptAabbMm'];assert 0<=bounds[0]<bounds[2]<=8000 and 0<=bounds[1]<bounds[3]<=11500
  hits={o:overlap(bounds,e)for o,e in allobs.items()if overlap(bounds,e)>0};assert not hits,(k,hits)
  s['positiveNominalRectIntersections']=hits
  s['nearestNominalMm']=min(distance(bounds,e)for e in allobs.values())
 assert all(overlap(S[x]['sweptAabbMm'],S[y]['sweptAabbMm'])==0 for x in ('staff_vertical','staff_horizontal')for y in ('customer_main','customer_branch'))
 return {'counterExternalPlanMm':counter,'counterOriginalReservationStillNativeMm':[300,4800,3300,600],'counterExternalTranslationMm':[0,320],'counterPlaced':False,'staffGoalMm':1250,'customerGoalMm':1400,'nominalB1WallSouthmostMm':3845,'oldAActualJambSouthmostMm':3860.75,'minimumTranslationNominalMm':295.0,'minimumTranslationOldJambMm':310.8,'candidateTranslationMm':320.0,'nominalRearGapMm':1275.0,'oldJambRearGapMm':1259.25,'stoolIdleGapMm':100.0,'stoolEndYmm':6240.0,'serviceZoneEndYmm':5900.0,'serviceZoneOverrunMm':340.0,'queueStartYmm':8200.0,'stoolToQueueZoneMm':1960.0,'stoolGenericFrontClearanceMm':900,'counterToFixtureMinMm':dist,'nominalRouteSweeps':S,'routeVerticalWitnessMmFL':[.1,1800],'customerDoorClosedOrOperationUnverified':True,'nativeCounterGapUnfulfilled':True,'limitations':['AABB/rectangular geometry only; not person movement, structure, actual opening effective width, egress, accessibility, staff process, equipment servicing or commercial stool approval.','Counter concept external only, no native fixture registration/placement/prices/quantity. Original planning gap and zone unchanged; semantic overrun and generic frontClearance remain HOLD.','Current B1 authority native scenario, actual B1+C320 GLB not produced; compare actual source A raw only in separate audit.']}
if __name__=='__main__':
 a=sys.argv[1:];assert len(a) in (1,2);raw=P(a[0]).read_bytes();candidate,delta,B=derive(raw);r={'terminal':'PASS_B1_C320_NATIVE_BYTES_AND_NOMINAL_ROUTE_ONLY','baseSHA256':sha(raw),'candidateSHA256':sha(candidate),'candidateBytes':len(candidate),'sourceFixtureCount':24,'sourceAssetCount':12,'deltaFiveStools':delta,'plan':plan(B)}
 if len(a)==2:
  p=P(a[1]);assert not p.exists();p.write_bytes(candidate)
 print(json.dumps(r,ensure_ascii=False,indent=2))
