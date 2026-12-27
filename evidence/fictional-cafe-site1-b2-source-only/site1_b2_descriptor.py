"""SITE1-B2: explicit fictional CG site; independent source-only audit. No writes."""
import hashlib,json,struct,sys,math,copy,itertools
from pathlib import Path
SOURCE="e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7"
GLB="b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a"
B1_GIT="519463a4ec8c9e9416a8151aa8c50991348e28fd"
def sha(b):return hashlib.sha256(b).hexdigest()
def gitsha(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def require(x,m):
    if not x:raise ValueError(m)
def box(x0,x1,z0,z1,top):
    return [[x0,-205,z0],[x1,top,z1]]
def make(raw,glb,b1):
    require(sha(raw)==SOURCE and sha(glb)==GLB and gitsha(b1)==B1_GIT,"exact frozen pins required")
    b=json.loads(b1)
    require(b["scope"]=="fictional-cafe-standalone-only","scope")
    sr=json.loads(raw)
    require("tenantContext" not in sr and "tenantContext" not in sr["project"],"tenant separate")
    mat={x["role"]:x["material"] for x in b["surfaces"]}
    parts={
       "shadow-receiving-ground":[[[-138000,-205,-138000],[138000,-205,138000]]],
       "site-apron":[box(-9500,9500,-10900,5750,-160)],
       "sidewalk":[box(-19500,-980,5750,8250,-12),box(2080,19500,5750,8250,-12)],
       "entrance-approach":[box(-980,2080,5750,8250,-12)],
       "curb":[box(-19500,19500,8250,8450,-12)],
       "street":[box(-19500,19500,8450,14850,-170)]
    }
    return {"schema":"floorplan-fictional-presentation-context-v2","classification":"explicit fictional CG-only dimensions; not surveyed or construction source", 
      "source":{"projectSha256":SOURCE,"ordinaryGlbSha256":GLB,"priorB1GitBlob":B1_GIT,"coordinateUnit":"mm","axes":"glTF X right,Y up,Z outward; Blender X,-Z,Y /1000"},
      "scope":"fictional-cafe-standalone-only","sourceGeometryPolicy":"unchanged original JSON and GLB; separate B2 collection",
      "sourceSlabReference":{"nodeIndex":2,"nodeName":"Shell_Floor","nominalMinMm":[-4500,-160,-5750],"nominalMaxMm":[4500,0,5750]},
      "entryReference":{"centerX":550,"clearWidth":1600,"clearIntervalX":[-250,1350],"slabFrontZ":5750,"registeredDoorH":2100},
      "roles":[{"role":r,"shape":"plane" if r=="shadow-receiving-ground" else "closed-box-parts","boundsMm":parts[r],"materialInheritedFromB1":mat[r],"classification":"fictional authored CG-only"} for r in parts],
      "geometryBudget":{"roles":6,"materials":6,"meshObjects":6,"boxParts":6,"planeParts":1,"triangles":74},
      "notIncluded":["land survey","boundaries","actual roads","accessibility proof","drainage","people","plants","vehicles","tenant shared corridor"]}
def glb_bounds(blob):
    require(len(blob)>20 and blob[:4]==b"glTF","GLB")
    magic,version,total,n,typ=struct.unpack_from("<4sIIII",blob)
    require(version==2 and total==len(blob) and typ==0x4E4F534A,"GLB header")
    d=json.loads(blob[20:20+n]); bounds=[]; visited=set()
    I=[[1.0 if a==b else 0.0 for b in range(4)] for a in range(4)]
    def mul(a,b):return [[sum(a[i][k]*b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
    def walk(i,p):
      require(i not in visited,"shared/cyclic GLB node");visited.add(i)
      node=d["nodes"][i];require(not any(k in node for k in ("translation","rotation","scale","skin")),"matrix-only frozen source")
      m=node.get("matrix"); m=I if m is None else [[m[c*4+r] for c in range(4)] for r in range(4)]
      w=mul(p,m)
      require(w[3]==[0,0,0,1],"not affine")
      if "mesh" in node:
        lo=[math.inf]*3;hi=[-math.inf]*3
        for q in d["meshes"][node["mesh"]]["primitives"]:
          a=d["accessors"][q["attributes"]["POSITION"]];require(a["type"]=="VEC3" and len(a["min"])==3 and len(a["max"])==3,"bounds")
          for xyz in itertools.product(*zip(a["min"],a["max"])):
            c=(*xyz,1)
            v=[sum(w[k][j]*c[j] for j in range(4))*1000 for k in range(3)]
            require(all(math.isfinite(x) for x in v),"finite")
            lo=[min(lo[k],v[k]) for k in range(3)];hi=[max(hi[k],v[k]) for k in range(3)]
        bounds.append((i,node.get("name"),lo,hi))
      for c in node.get("children",[]):walk(c,w)
    for i in d["scenes"][d["scene"]]["nodes"]:walk(i,I)
    require(len(visited)==len(d["nodes"]),"unreachable source nodes")
    require(len(d["meshes"])==1027 and len(d["nodes"])==1223,"frozen resource/node count")
    return bounds
def overlaps(a,b):
    return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i]) for i in range(3)]
def positive(a,b):return all(x>0 for x in overlaps(a,b))
def validate(raw,glb,b1,d):
    require(json.dumps(d,sort_keys=True,allow_nan=False)==json.dumps(make(raw,glb,b1),sort_keys=True,allow_nan=False),"exact descriptor")
    r={x["role"]:x["boundsMm"] for x in d["roles"]}
    a,ap,c,street=(r[x][0] for x in ("site-apron","entrance-approach","curb","street"))
    left,right=r["sidewalk"]
    allboxes=[(role,i,b) for role,bs in r.items() if role!="shadow-receiving-ground" for i,b in enumerate(bs)]
    require(len(allboxes)==6 and all(all(isinstance(k,int) for p in b for k in p) and all(x<y for x,y in zip(*b)) and b[0][1]==-205 for _,_,b in allboxes),"integer closed boxes & ground seam")
    require(all(not positive(x[2],y[2]) for x,y in itertools.combinations(allboxes,2)),"site positive volume overlap")
    require(a[1][2]==ap[0][2]==5750 and street[0][2]==c[1][2]==8450 and c[0][2]==ap[1][2]==8250,"longitudinal seams")
    require(left[1][0]==ap[0][0] and ap[1][0]==right[0][0] and all(b[1][1]==-12 and b[0][2]==5750 and b[1][2]==8250 for b in (left,ap,right)),"coplanar non-overlap paving partition")
    require(2*550==ap[0][0]+ap[1][0] and ap[0][0]<=-250 and ap[1][0]>=1350,"entry centered & clear interval contained")
    bounds=glb_bounds(glb)
    require(len(bounds)==1081,"exact mesh-bearing node count")
    floor=[x for x in bounds if x[0]==2 and x[1]=="Shell_Floor"]
    require(len(floor)==1 and all(abs(x-y)<.01 for x,y in zip(floor[0][2]+floor[0][3],[-4500,-160,-5750,4500,0,5750])),"slab raw AABB")
    low=[x for x in bounds if x[2][1]<-1]
    require(len(low)==1 and low[0][0]==2,"unexpected sub-FL source bounds")
    gap=floor[0][2][1]-a[1][1]
    require(0<=gap<.01,"no slab intersection; numeric contact gap less than .01mm")
    require(all(not positive([lo,hi],b) for _,_,lo,hi in bounds for _,_,b in allboxes),"no conservative source AABB volume penetration")
    require(ap[0][2]==floor[0][3][2],"approach begins exact slab outer edge")
    return {"sourceMeshBounds":len(bounds),"sourceBelowMinus1mm":[{"node":i,"name":n,"minMm":lo,"maxMm":hi} for i,n,lo,hi in low],"slabSupportContactGapMm":gap,"sitePairVolumeOverlapCount":0,"sourceAabbVolumePenetrationCount":0,"pairChecks":len(list(itertools.combinations(allboxes,2))),"sourceAabbPairChecks":len(bounds)*len(allboxes),"approachSlabZGapMm":ap[0][2]-floor[0][3][2],"approachRoadZGapMm":street[0][2]-ap[1][2],"actualRender":"NOT_RUN"}
def main():
    raw,glb,b1=[Path(x).read_bytes() for x in sys.argv[1:4]]
    d=make(raw,glb,b1);receipt=validate(raw,glb,b1,d)
    for field in ("scope","sourceGeometryPolicy","roles","source","geometryBudget"):
      q=copy.deepcopy(d);q[field]=None
      try: validate(raw,glb,b1,q)
      except ValueError:pass
      else:raise AssertionError(field)
    for x,y,z in [(raw+b" ",glb,b1),(raw,glb+b" ",b1),(raw,glb,b1+b" ")]:
      try: make(x,y,z)
      except ValueError:pass
      else:raise AssertionError("pins")
    receipt["negativeTestsPassed"]=8
    print(json.dumps({"descriptor":d,"receipt":receipt},ensure_ascii=False,indent=2))
if __name__=="__main__":main()
