#!/usr/bin/env python3
"""HIBIKI exact source optional components, arithmetic only. No geometry writes."""
import argparse, hashlib, io, json, pathlib, struct, zipfile
NATIVE="1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd"
CANONICAL="ddec6440da2409dff107d7d3b1682e0068c53981b97ed88b3ab7d8ed52e51217"
RENDER="f750f1d9518582944a8462163772b8905b9be56fa0270a6abd2911bfad3d8904"
P="fixture-fictional-mini-super-hibiki-20261227-"
HOSTS={}
for i,y in enumerate((6275,7725,9175,10625),1):
    HOSTS[P+"low-"+str(i)]=("61-535-29-1",1226,876,1200,3075,y,1108,"e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf","61-27-12-6")
for i,y in enumerate((6125,7375,8625,9875),1):
    HOSTS[P+"high-"+str(i)]=("61-651-3-4",926,876,1650,6875,y,1628,"efc53dee714ce7a12302cbd5830a7c40e5d10a410aa95c0154063afd1e8421e0","61-27-11-6")
SHELVES={
 "61-27-12-6":{"plateMm":[1199,405,27],"slitSpanMm":1188,"nearSha":"2bf1bac7f24815ab4c803f972a12662655f6c372b8433f4dc501354ba691f774","nearBytes":7792,"sourceUrl":"https://www.store-express.com/shop/g/g61-27-12-6/","componentRoles":["plate","bracket_left","bracket_right"]},
 "61-27-11-6":{"plateMm":[899,405,27],"slitSpanMm":888,"nearSha":"e0d2c4b23e9c3e1639e794e2359584379c0e20f9e6b392d29042ef6762b624ea","nearBytes":9788,"sourceUrl":"https://www.store-express.com/shop/g/g61-27-11-6/","componentRoles":["plate","bracket_left","bracket_right"]}}
def need(ok,msg):
    if not ok: raise ValueError(msg)
def digest(data): return hashlib.sha256(data).hexdigest()
def read_exact(p,expected):
    b=pathlib.Path(p).read_bytes(); need(digest(b)==expected,"stale "+str(p)); return b
def audit(native,canonical,render,w120,w90zip,request):
    read_exact(native,NATIVE)
    doc=json.loads(read_exact(canonical,CANONICAL)); r=json.loads(read_exact(render,RENDER))
    need(r["sourceGeometryUnchanged"] and r["import"]["rawTriangles"]==r["import"]["actualTriangles"]==109488,"source render")
    near120=read_exact(w120,SHELVES["61-27-12-6"]["nearSha"])
    z=read_exact(w90zip,"073db27c177b04e0cd8335c2c6889448bab14adb965175caeec6e66c7ce9858c")
    with zipfile.ZipFile(io.BytesIO(z)) as a:
        near90=a.read("output/storeexpress-61-27-11-6-kz-black-shelf-component-horizontal-near.glb")
    need(digest(near90)==SHELVES["61-27-11-6"]["nearSha"] and len(near90)==9788 and len(near120)==7792,"shelf bytes")
    for sku,blob,names in [("61-27-12-6",near120,["bracket_left","bracket_right","shelf_plate"]),("61-27-11-6",near90,["Bracket_left_visual_approximation","Bracket_right_visual_approximation","Shelf_plate_899x405x27"])]:
        need(blob[:4]==b"glTF" and struct.unpack_from("<I",blob,12)[0]>0,"component GLB header")
        glb=json.loads(blob[20:20+struct.unpack_from("<I",blob,12)[0]])
        need(sorted(n["name"] for n in glb["nodes"] if "mesh" in n)==sorted(names),"component source role roster "+sku)
    fs={f["id"]:f for f in doc["fixtures"]};ts={t["id"]:t for t in doc["fixtureTypes"]};rows={o["id"]:o for o in r["import"]["fixtures"]}
    need(len(fs)==len(rows)==28,"source roster")
    for id,(sku,w,d,h,x,y,tri,sha,shelf) in HOSTS.items():
        f=fs[id]; t=ts[f["fixtureTypeId"]]; row=rows[id]
        need((f["model"],f["width"],f["depth"],f["height"],f["x"],f["y"],f["rotation"],f["placementMode"],f["levelId"])==(sku,w/1000,d/1000,h/1000,x/1000,y/1000,90,"floor","level_ground"),"fixture pose "+id)
        need(t["model"]==sku and t["assetModelId"].endswith(sha[:12]) and row["sourceAssetSha"]==sha and row["actualTriangleCount"]==tri,"host identity "+id)
        need(f.get("supportFixtureId") is None,"host support "+id)
    req=json.loads(pathlib.Path(request).read_bytes())
    need(set(req)=={"schema","nativeSha256","canonicalSha256","purpose","components"} and req["schema"]=="hibiki-optional-shelf-intent-v1" and req["nativeSha256"]==NATIVE and req["canonicalSha256"]==CANONICAL and req["purpose"]=="fictional-catalog-reference-only","request header")
    items=req["components"]; need(type(items) is list and len(items)<=16,"face input budget")
    seen=set();out=[];counts={sku:0 for sku in SHELVES}
    for x in items:
        need(type(x) is dict and set(x)=={"hostId","face","sku","kitCount","topFlMm","angleDeg"},"exact request fields")
        id=x["hostId"];face=x["face"];sku=x["sku"];n=x["kitCount"]
        need(id in HOSTS and face in ("front","rear") and sku==HOSTS[id][-1] and type(n) is int and 1<=n<=6 and x["topFlMm"] is None and type(x["angleDeg"]) is int and x["angleDeg"]==0,"catalog intent only")
        need((id,face) not in seen,"duplicate face"); seen.add((id,face)); counts[sku]+=n
        out.append({"hostId":id,"face":face,"shelfSku":sku,"requestedKitCount":n,"componentIds":[f"{id}:optional-reference:{face}:{j}:{role}" for j in range(1,n+1) for role in SHELVES[sku]["componentRoles"]],"topFlMm":None,"mountDatum":None,"status":"HOLD_UNVERIFIED_INTERFACE"})
    # 90deg source hosts' centers computed from pre-rotation footprint convention;
    # this is projected plate only, not actual install or aisle.
    bare= (6875+926/2-876/2)-(3075+1226/2+876/2)
    assert bare==2774
    total=sum(counts.values())
    return {"terminal":"HIBIKI_OPTIONAL_COMPONENT_INTENT_ARITHMETIC_ONLY","nativeSha256":NATIVE,"canonicalSha256":CANONICAL,"renderReceiptSha256":RENDER,"rows":out,"shelfSource":SHELVES,"requestedCounts":counts,"requestedPlateCount":total,"requestedBracketCount":2*total,"grossPlateAreaMm2":sum(counts[k]*SHELVES[k]["plateMm"][0]*SHELVES[k]["plateMm"][1] for k in counts),"nominalBareRowSeparationMm":bare,"conditionalPlateOnlyRowSeparationMmAtOverlappingStationIfBothInwardFacesSelected":bare-14,"actualRouteClearanceMm":None,"actualMountDatum":None,"nativeAdmission":False,"rendererAdmission":False,"registered":False,"fulfilled":False,"budgetEffectYen":0,"quantityCommitted":0}
def main():
    p=argparse.ArgumentParser();p.add_argument("--native",required=True);p.add_argument("--canonical",required=True);p.add_argument("--render-receipt",required=True);p.add_argument("--w120-near",required=True);p.add_argument("--w90-zip",required=True);p.add_argument("--request",required=True);a=p.parse_args()
    print(json.dumps(audit(a.native,a.canonical,a.render_receipt,a.w120_near,a.w90_zip,a.request),ensure_ascii=False,indent=2))
if __name__=="__main__":main()
