"""V2 primitive score assignment: one intrinsic largest connected depth-qualified core per groove."""
import sys,math,json
sys.path.insert(0,'/tmp/mugi-close-shape1-prereg')
from shape1 import geom
THRESHOLD_M=.0006
def area(v,t):
 a,b,c=(v[i]for i in t);ab=[b[k]-a[k]for k in range(3)];ac=[c[k]-a[k]for k in range(3)]
 q=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
 return math.sqrt(sum(x*x for x in q))/2
def candidate():
 v,f,old,ds=geom();g=[]
 for t,i in zip(f,old):
  ok=i in(1,2)and sum(ds[k]for k in t)/3>=THRESHOLD_M
  g.append((1 if sum(v[k][0]for k in t)<0 else 2)if ok else 0)
 edges={}
 for i,t in enumerate(f):
  for a,b in zip(t,t[1:]+t[:1]):edges.setdefault(tuple(sorted((a,b))),[]).append(i)
 adj={i:set()for i,x in enumerate(g)if x}
 for es in edges.values():
  if len(es)==2 and es[0]in adj and es[1]in adj and g[es[0]]==g[es[1]]:
   a,b=es;adj[a].add(b);adj[b].add(a)
 components=[]
 while adj:
  q=[next(iter(adj))];seen=set()
  while q:
   x=q.pop()
   if x in seen:continue
   seen.add(x);q.extend(adj[x]-seen)
  components.append((g[next(iter(seen))],tuple(sorted(seen)),sum(area(v,f[i])for i in sorted(seen))))
  for x in seen:del adj[x]
 chosen=[max([c for c in components if c[0]==k],key=lambda c:(c[2],len(c[1]),-c[1][0]))for k in(1,2)]
 new=[1 if i==2 else i for i in old];group=[0]*len(f)
 for k,comp,_ in chosen:
  for i in comp:new[i]=2;group[i]=k
 assert all(a==b or {a,b}=={1,2}for a,b in zip(old,new))
 assert all((b==2)==bool(k)for b,k in zip(new,group))
 assert all(sum(ds[k]for k in t)/3>=THRESHOLD_M for t,b in zip(f,new)if b==2)
 return v,f,old,new,ds,group,components,chosen
def audit():
 v,f,old,new,ds,g,comps,chosen=candidate();n=len(f);assert n==3200 and len(v)==1602 and len(chosen)==2
 removed=sum(a==2 and b==1 for a,b in zip(old,new));added=sum(a==1 and b==2 for a,b in zip(old,new))
 return {'terminal':'PASS_STATIC_TWO_CONNECTED_SCORE_CORES_ONLY','geometryVerticesUnchanged':len(v),'geometryTrianglesUnchanged':n,'oldScoreFaces':old.count(2),'newScoreFaces':new.count(2),'removedOldPaleFaces':removed,'newPhysicalDepressionScoreFaces':added,'sameScoreFaces':sum(a==b==2 for a,b in zip(old,new)),'changedFaces':removed+added,'componentsAll':[{'group':k,'faces':len(t),'surfaceAreaM2':a}for k,t,a in comps],'selectedConnectedCores':[{'group':k,'faces':len(t),'surfaceAreaM2':a,'triangleIds':list(t)}for k,t,a in chosen],'thresholdMeanVertexDepressionM':THRESHOLD_M,'unchangedOtherSlotFaces':sum(a==b and a not in(1,2)for a,b in zip(old,new)),'scope':'only largest connected physical depression core per groove; no fake color on disconnected shallow facets; all other material parameters and geometry unchanged'}
if __name__=='__main__':print(json.dumps(audit(),indent=2))
