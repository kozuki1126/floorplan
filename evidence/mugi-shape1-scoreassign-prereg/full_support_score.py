"""V3: whole positive piecewise-linear groove support per triangle, not depth-core cutoff."""
import sys,math,json
sys.path.insert(0,'/tmp/mugi-close-shape1-prereg')
from shape1 import geom
THRESHOLD_M=1e-9
def candidate():
 v,f,old,ds=geom();new=[];groups=[]
 for t,i in zip(f,old):
  # Only the original crust/score material roles; untouched top/bottom and other slots.
  dep=sum(ds[k]for k in t)/3
  if i in(1,2)and dep>=THRESHOLD_M:
   new.append(2);groups.append(1 if sum(v[k][0]for k in t)<0 else 2)
  else:new.append(1 if i==2 else i);groups.append(0)
 return v,f,old,new,ds,groups
def audit():
 v,f,old,new,ds,groups=candidate();n=len(f);assert n==3200 and len(v)==1602
 assert all(a==b or {a,b}=={1,2}for a,b in zip(old,new))
 assert all((b==2)==bool(g)for b,g in zip(new,groups))
 assert all(sum(ds[k]for k in t)/3>=THRESHOLD_M for t,b in zip(f,new)if b==2)
 assert all(sum(ds[k]for k in t)/3<THRESHOLD_M for t,b in zip(f,new)if b==1)
 edges={}
 for i,t in enumerate(f):
  for a,b in zip(t,t[1:]+t[:1]):edges.setdefault(tuple(sorted((a,b))),[]).append(i)
 adjacency={i:set()for i,g in enumerate(groups)if g}
 for es in edges.values():
  if len(es)==2 and es[0]in adjacency and es[1]in adjacency and groups[es[0]]==groups[es[1]]:
   a,b=es;adjacency[a].add(b);adjacency[b].add(a)
 components=[]
 while adjacency:
  q=[next(iter(adjacency))];seen=set()
  while q:
   x=q.pop()
   if x in seen:continue
   seen.add(x);q.extend(adjacency[x]-seen)
  components.append((groups[next(iter(seen))],len(seen)))
  for x in seen:del adjacency[x]
 assert sorted(x[0]for x in components)==[1,2]
 removed=sum(a==2 and b==1 for a,b in zip(old,new));added=sum(a==1 and b==2 for a,b in zip(old,new))
 return {'terminal':'PASS_STATIC_TWO_COMPLETE_PHYSICAL_SCORE_REGIONS','geometryVerticesUnchanged':len(v),'geometryTrianglesUnchanged':n,'oldScoreFaces':old.count(2),'newScoreFaces':new.count(2),'removedOldPaleFaces':removed,'newPhysicalDepressionScoreFaces':added,'sameScoreFaces':sum(a==b==2 for a,b in zip(old,new)),'changedFaces':removed+added,'twoConnectedScoreRegions':sorted(components),'numericalPositiveSupportEpsilonM':THRESHOLD_M,'unchangedOtherSlotFaces':sum(a==b and a not in(1,2)for a,b in zip(old,new))}
if __name__=='__main__':print(json.dumps(audit(),indent=2))
