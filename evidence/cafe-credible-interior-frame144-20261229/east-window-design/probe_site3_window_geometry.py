"""Read-only raw projection of current actual source window patches onto SITE3 ground.
This is a straight-line analytic continuation, not ray tracing through glass.
No Blender, no image pixels, no source mutation.
"""
import hashlib,json,struct,math
from pathlib import Path
import numpy as np
PATHS={
"native":("/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json","c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8"),
"scene":("/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb","88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0"),
"frame":("/tmp/ceil1-frame144-private-v1/receipt.json","fed1dde8b148274424d4aaac1c268cdc010cf7652965454fe1d908d81bb41919"),
"site":("/tmp/cafe-cinematic48-SITE3-source/descriptor.json","9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501"),
"siteStatic":("/tmp/cafe-cinematic48-SITE3-source/static.json","f356c2012981cad86d479cec1a96164f68894dd2728149555f7979fd802038fe"),
"siteActual":("/tmp/cafe-cinematic48-SITE3-render-actual/receipt.json","7fc4b49aa1de6e565c247203f4721cd68d8b6e238b848e1d03cab14d0818e333"),
"siteGeometry":("/tmp/cafe-cinematic48-SITE3-render-actual/context-geometry.json","071e02564f8274cd61dcddc3cdc9f8464b8554ea4de05a8eaa4ee0473698c72a")}
def need(ok,msg):
    if not ok:raise ValueError(msg)
def read(key):
    path,want=PATHS[key];p=Path(path);b=p.read_bytes();need(hashlib.sha256(b).hexdigest()==want,key+"-pin");return b
def main():
    native=json.loads(read("native"));r=json.loads(read("frame"));site=json.loads(read("site"));st=json.loads(read("siteStatic"));act=json.loads(read("siteActual"));geo=json.loads(read("siteGeometry"))
    need(r["terminal"]=="CEIL1_FRAME144_PRIVATE_RAW_CAPTURE_UNVERIFIED"and r["pose"]["index"]==144 and r["sourceGeometryUnchanged"]and act["terminal"]=="PASS_SITE3_ACTUAL_CONTEXT_LOCAL_REFERENCE_VISUAL_REVIEW_REQUIRED"and geo["terminal"]=="PASS_SITE3_ACTUAL_CONTEXT_GEOMETRY_ONLY"and st["terminal"]=="PASS_SITE3_STATIC_GRADE_SOURCE_ONLY","source-terminal")
    need(site["source"]["projectSHA256"]==PATHS["native"][1]and site["source"]["cgGLBSHA256"]==PATHS["scene"][1],"SITE-source")
    raw=read("scene");n,t=struct.unpack_from("<II",raw,12);need(t==0x4e4f534a,"glb");j=json.loads(raw[20:20+n]);nodes=j["nodes"];parents={ch:i for i,o in enumerate(nodes)for ch in o.get("children",[])};wm={}
    def world(i):
        if i not in wm:
            o=nodes[i];need(not any(k in o for k in ("translation","rotation","scale")),"matrix-only")
            m=np.array(o["matrix"]).reshape(4,4).T if "matrix"in o else np.eye(4)
            wm[i]=world(parents[i])@m if i in parents else m
        return wm[i]
    panes={}
    for i,node in enumerate(nodes):
        x=node.get("extras",{})
        if x.get("facadeRole")!="glazing"or x.get("footprintRingEdgeIndex")!=1 or "mesh"not in node:continue
        p=j["meshes"][node["mesh"]]["primitives"][0];need(p["material"]==177 and not x["actualOpeningIds"],"concept-side-pane")
        a=j["accessors"][p["attributes"]["POSITION"]];lo,hi=a["min"],a["max"]
        pts=[(q,w,e,1)for q in (lo[0],hi[0])for w in (lo[1],hi[1])for e in (lo[2],hi[2])]
        xyz=(world(i)@np.array(pts).T).T[:,:3];panes[i]=(xyz.min(0),xyz.max(0),x["facadeElementId"])
    need(set(panes)=={406,426,446,466,486,506,526,546},"pane-roster")
    ma=j["materials"][177];need(ma["alphaMode"]=="BLEND"and ma["extensions"]["KHR_materials_transmission"]["transmissionFactor"]==.84,"raw-material")
    pose=r["pose"];eye=np.array(pose["gltfEyeM"]);f=np.array(pose["gltfForward"]);u=np.array([pose["blenderUp"][0],pose["blenderUp"][2],-pose["blenderUp"][1]]);right=np.cross(f,u);hh=math.tan(math.radians(pose["lens"]["horizontalFovDeg"])/2);vv=math.tan(math.radians(pose["lens"]["verticalFovDeg"])/2)
    def ray(x,y):d=f+right*((x+.5)/640-1)*hh+u*(1-(y+.5)/360)*vv;return d/np.linalg.norm(d)
    def slab(d,lo,hi):
        a=(lo-eye)/d;b=(hi-eye)/d;near=max(np.minimum(a,b));far=min(np.maximum(a,b));return float(near)if near>0 and far>=near else None
    out=[]
    for row in r["native1280SourceMasks"]["window-control"]:
        need(row["eligible"]and row["source"][0]=="glazing|None","source-witness")
        x,y=row["pixelXY"]
        for yy in range(y-1,y+2):
            for xx in range(x-1,x+2):
                d=ray(xx,yy);hits=[(slab(d,lo,hi),i)for i,(lo,hi,_)in panes.items()];hits=sorted((t,i)for t,i in hits if t is not None)
                need(len(hits)==1,"pane-AABB-unique")
                t,i=hits[0];ground=(-.205-eye[1])/d[1];need(ground>t,"forward-ground")
                q=eye+ground*d;need(abs(q[0])<=138 and abs(q[2])<=138,"site-ground-outline")
                # AABB straight continuation tests all finite raised context bounds
                # conservatively. This is not refracted/transmitted optical ray.
                others=[]
                for z in site["roles"]:
                    if z["role"]=="shadow-receiving-ground":continue
                    for lo,hi in z["boundsMm"]:
                        qhit=slab(d,np.array(lo)/1000,np.array(hi)/1000)
                        if qhit is not None and t<qhit<ground:others.append((z["role"],qhit))
                out.append({"pixel":[xx,yy],"parentPixel":[x,y],"priorActualSourceRole":row["source"],"rawPaneNode":i,"paneElementId":panes[i][2],"paneAabbEntryM":t,"straightGroundDistanceM":float(ground),"straightGroundPointM":q.tolist(),"possibleOtherSiteBoxHits":others})
    need(len(out)==108,"window-source-count")
    print(json.dumps({"terminal":"SOURCE_STRAIGHT_WINDOW_SITE_PROBE_ONLY","scope":"analytic AABB pane and ground continuation, not actual first-hit, refraction, visible pixels, real site or daylight","sourcePins":PATHS,"nativeActualWindows":[o["id"]for o in native["openings"]if o["kind"]=="window"],"eastConceptPaneNodes":sorted(panes),"rawMaterial177":ma,"siteGroundOnlyCount":sum(not x["possibleOtherSiteBoxHits"]for x in out),"rows":out,"rendererAdmission":False,"qualityAdmission":False,"videoAdmission":False},indent=2))
if __name__=="__main__":main()
