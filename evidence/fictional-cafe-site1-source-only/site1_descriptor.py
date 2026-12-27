"""SITE1 standalone presentation sidecar source-only diagnostic; no Blender dependency."""
import hashlib,json,sys,copy,unittest
from pathlib import Path

SRC_SHA="e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7"
GLB_SHA="b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a"
HELPER_SHA="38a903d02c00028b0cb42da0fba139d68743442feabc26b23c6f2e0d1f5b23da"
def sha(b): return hashlib.sha256(b).hexdigest()
def require(ok,why):
    if not ok: raise ValueError(why)
def gate(data):
    p=data["project"]
    require(data.get("version")==4,"v4 only")
    require("tenantContext" not in p and "tenantContext" not in data,"tenant context must use separate scope")
    require(p["id"]=="business-sample-fictional-cafe-morning-light","fictional cafe only")
    require(p["frontage"]==9 and p["depth"]==11.5 and p["floorElevation"]==0,"source plan dimensions or FL changed")
    require(len(data["levels"])==1 and data["levels"][0]["id"]=="level_ground" and data["levels"][0]["elevation"]==0,"single ground only")
    shape=p["footprint"]
    require(shape["levelOverrides"]==[] and len(shape["base"]["regions"])==1,"only exact rectangle")
    r=shape["base"]["regions"][0]
    require(r["holes"]==[] and r["outer"]["points"]==[{"x":0,"y":0},{"x":9,"y":0},{"x":9,"y":11.5},{"x":0,"y":11.5}],"exact rectangular footprint only")
    wall=[x for x in data["walls"] if x["id"]=="wall-fictional-cafe-morning-light-front"]
    require(len(wall)==1 and wall[0]["start"]=={"x":0,"y":11.5} and wall[0]["end"]=={"x":9,"y":11.5},"+z front host changed")
    door=[x for x in data["openings"] if x["kind"]=="door"]
    require(len(door)==1 and door[0]["id"]=="opening-fictional-cafe-morning-light-entry" and door[0]["hostWallId"]==wall[0]["id"] and [door[0][k] for k in ("offset","width","height","sillHeight","operation","leafCount")]==[5.05,1.6,2.1,0,"sliding",2],"exact E01 required")
def make_descriptor(raw,glb_sha,helper):
    require(sha(raw)==SRC_SHA,"source bytes changed")
    require(glb_sha==GLB_SHA,"corrected W0 GLB bytes changed")
    require(sha(helper)==HELPER_SHA,"helper source changed")
    data=json.loads(raw);gate(data)
    def surface(role,name,shape,w,d,x,y,z,color,r,m,e,h=0):
        return dict(role=role,sourceHelperMesh=name,shape=shape,dimensionsMeters=[w,h,d],
          centerMetersGLTF=[x,y,z],material=dict(baseColorSRGB=color,roughness=r,metalness=m,sourceEnvMapIntensity=e),authorship="fictional-procedural-presentation-only")
    return dict(schema="floorplan-presentation-context-reference-v1",scope="fictional-cafe-standalone-only",
      classification="not-authored-site-not-construction-not-cost",ordinaryGlbPolicy="byte-identical-separate-file",
      source=dict(projectSha256=SRC_SHA,ordinaryGlbSha256=GLB_SHA,helperSha256=HELPER_SHA,helper="createArchitecturalSiteContext(project,true)",helperVersion="architectural-arrival-v1",units="m",axis="glTF X right,Y up,Z facade outward; Blender X,Y=-Z,Z=Y"),
      enabled=True, sourceOpening=dict(id="opening-fictional-cafe-morning-light-entry",offsetX=5.05,centerXGLTF=.55,width=1.6,height=2.1,sillHeight=0),
      surfaces=[
       surface("shadow-receiving-ground","Context_Ground_Base","plane",276,276,0,-.205,0,"#343d41",1,0,.18),
       surface("site-apron","Context_Site_Apron","plane",19,20.5,0,-.115,-.65,"#666a66",.94,.01,.24),
       surface("street","Context_Road","plane",39,6.4,0,-.17,11.45,"#202527",.97,.01,.16),
       surface("sidewalk","Context_Sidewalk","plane",39,2.5,0,-.045,7,"#a9a69d",.91,.01,.32),
       surface("entrance-approach","Context_Entrance_Approach","plane",3.06,2.85,0,-.012,6.92,"#c6b49b",.78,.01,.42),
       surface("curb","Context_Curb","box",39,.2,0,-.105,8.25,"#d1ccc0",.86,.01,.34,.16)],
      deliberatelyOmitted=["road-scale-markings","arrival-bollards","landscape-planters","landscape-foliage","human-scale-cue"],
      admissionNotes=["approach centered at helper X0, not fabricated offset alignment; source E01 X0.55 contained horizontally", "slab/sidewalk/curb contacts and visible occlusion require actual independent audit", "no land survey, property boundary, road authority, drainage, accessibility or construction assertion", "do not import into design app or ordinary GLB; separate presentation collection only"])
def validate(raw,glb_sha,helper,d):
    expected=make_descriptor(raw,glb_sha,helper)
    require(type(d) is dict and json.dumps(d,sort_keys=True,allow_nan=False)==json.dumps(expected,sort_keys=True,allow_nan=False),"descriptor exact source-derived schema/content mismatch")
    return True
def tests(raw,glb_sha,helper):
    d=make_descriptor(raw,glb_sha,helper); assert validate(raw,glb_sha,helper,d)
    for field,value in [("enabled",False),("scope","tenant"),("ordinaryGlbPolicy","replace"),("surfaces",[])]:
        q=copy.deepcopy(d);q[field]=value
        try: validate(raw,glb_sha,helper,q)
        except ValueError: pass
        else: raise AssertionError(field)
    for case in ["center","material","role","renamed","extra"]:
        q=copy.deepcopy(d)
        if case=="center": q["surfaces"][4]["centerMetersGLTF"][0]=.55
        if case=="material": q["surfaces"][0]["material"]["roughness"]=.5
        if case=="role": q["surfaces"][0]["role"]="authored"
        if case=="renamed": q["surfaces"][0]["sourceHelperMesh"]="Fixture_fake"
        if case=="extra": q["surfaces"].append(q["surfaces"][0])
        try: validate(raw,glb_sha,helper,q)
        except ValueError: pass
        else: raise AssertionError(case)
    for case in ["tenant","multi","source","door","footprint"]:
        q=json.loads(raw)
        if case=="tenant": q["project"]["tenantContext"]={}
        if case=="multi":q["levels"].append(q["levels"][0])
        if case=="source":q["project"]["frontage"]=10
        if case=="door":q["openings"][0]["height"]=2.3
        if case=="footprint":q["project"]["footprint"]["base"]["regions"][0]["holes"]=[{}]
        try: gate(q)
        except ValueError: pass
        else: raise AssertionError(case)
    for r,g,h in [(raw+b" ",glb_sha,helper),(raw,"0"*64,helper),(raw,glb_sha,helper+b" ")]:
        try: make_descriptor(r,g,h)
        except ValueError: pass
        else: raise AssertionError("source pin")
    assert d["surfaces"][4]["dimensionsMeters"][0]/2 >= d["sourceOpening"]["centerXGLTF"]+d["sourceOpening"]["width"]/2
    return 19 # exact +9 descriptor negatives +5 source semantic negatives +3 pins +1 horizontal containment
if __name__=="__main__":
    raw=Path(sys.argv[1]).read_bytes(); glb_sha=sha(Path(sys.argv[2]).read_bytes());helper=Path(sys.argv[3]).read_bytes()
    n=tests(raw,glb_sha,helper)
    print(json.dumps({"staticChecks":n,"descriptor":make_descriptor(raw,glb_sha,helper)},ensure_ascii=False,indent=2))
