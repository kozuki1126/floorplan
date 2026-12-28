"""C320Z alternative: extend the existing service planning zone only; not an actual counter placement."""
import pathlib,json,hashlib,sys,copy
P=pathlib.Path;sha=lambda b:hashlib.sha256(b).hexdigest()
def derive(raw):
 assert sha(raw)=='6513c22bd4ff3eac6bb87d93bc5a3c7fd03a77245c00ee6f857d2e8bd21c5cdb'
 assert raw.count(b'"depth":2.1,')==1
 candidate=raw.replace(b'"depth":2.1,',b'"depth":2.44,');assert candidate.count(b'"depth":2.44,')==1 and candidate.replace(b'"depth":2.44,',b'"depth":2.1,')==raw
 A=json.loads(raw);B=json.loads(candidate);X=copy.deepcopy(A)
 z=next(q for q in X['zones']if q['id']=='zone-fictional-ramen-yoru-service')
 assert (z['x'],z['y'],z['width'],z['depth'])==(0,3.8,3.7,2.1);z['depth']=2.44;assert X==B
 assert len(B['fixtures'])==24 and len(B['assets'])==12 and len(B['project']['planningReference']['gaps'])==5
 assert A['fixtures']==B['fixtures']and A['project']==B['project']and A['walls']==B['walls']and A['openings']==B['openings']
 def rect(q):return [round(q['x']*1000,1),round(q['y']*1000,1),round((q['x']+q['width'])*1000,1),round((q['y']+q['depth'])*1000,1)]
 def overlap(a,b):return max(0.,min(a[2],b[2])-max(a[0],b[0]))*max(0.,min(a[3],b[3])-max(a[1],b[1]))
 Z=rect(z);assert Z==[0,3800,3700,6240];counter=[300,5120,3600,5720]
 def contains(r):return Z[0]<=r[0]<=r[2]<=Z[2]and Z[1]<=r[1]<=r[3]<=Z[3]
 stools=[rect(f)for f in B['fixtures']if f['id'].startswith('fixture-fictional-ramen-yoru-stool')];assert len(stools)==5 and all(contains(r)for r in stools)and contains(counter)
 other={q['id']:overlap(Z,rect(q))for q in B['zones']if q['id']!=z['id']};assert not any(other.values())
 R={'terminal':'PASS_STATIC_C320Z_ONE_ZONE_DEPTH_ONLY','baseSHA256':sha(raw),'candidateSHA256':sha(candidate),'candidateBytes':len(candidate),'zoneId':z['id'],'zoneOriginalDepthMm':2100,'zoneNewDepthMm':2440,'zoneOriginalAreaM2':7.77,'zoneNewAreaM2':9.028,'areaDeltaM2':1.258,'zoneNewPlanMm':Z,'stoolsAllContained':True,'stoolZoneBackResidualMm':0.0,'externalCounterConceptContained':True,'otherZonePositiveOverlapM2':other,'customerBranchSweepSouthEdgeToZoneGapMm':30.0,'all24FixturesAnd12AssetsExact':True,'allFivePlanningGapsExact':True,'nativeCounterPlaced':False,'sourcePlanningBaselineKeyPreserved':True,'scope':'Only semantic zone coverage. Zero containment reserve is not actual ergonomic/operation/access proof. Label remains service, not an assertion of staff/customer exclusive zoning. No source geometry/CSV or generated presentation effect claim until independent actual; source UI may generate zone tint/low boundary/decor by zone dimensions in other modes. Neither native placement nor requirement fulfillment.'}
 return candidate,R
if __name__=='__main__':
 a=sys.argv[1:];assert len(a)in(1,2);B,R=derive(P(a[0]).read_bytes())
 if len(a)==2:
  o=P(a[1]);assert not o.exists();o.write_bytes(B)
 print(json.dumps(R,ensure_ascii=False,indent=2))
