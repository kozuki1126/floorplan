"""Read-only actual historical PNG + exact owner category row runs + raw GLB/native + capture rig.
No new rays, Blender, renderer, or source/queue modifications."""
import argparse,collections,copy,hashlib,json,math,re,struct,xml.etree.ElementTree as ET,zipfile
from pathlib import Path
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
PINS={
 "archive":"4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7",
 "nativeRaw":"fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b",
 "canonicalSource":"2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7",
 "capture":"72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986",
 "png":"e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7",
 "ownerCategorySvg":"745d6192d0b8b667836746599354d1611ea30aaf5dd912bf24fd2e91486e01ec",
 "scene":"c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09"}
W,Ht=1280,720
COLORS={"#DAD5C9":"architecture","#B5B3A8":"ceiling","#888C85":"partition","#74909C":"opening","#EAAC58":"bread-b","#70CDB6":"bread-c","#A6A8EB":"cash","#EDF0E7":"other-fixture"}
COUNTS={"architecture":505104,"ceiling":164215,"partition":141527,"opening":27776,"bread-b":39020,"bread-c":16223,"cash":22742,"other-fixture":4993}
ROIS={
 "bread-b-base":{"box":[95,465,330,560],"category":"bread-b"},"bread-c-base":{"box":[463,415,596,475],"category":"bread-c"},
 "floor-near":{"box":[630,540,940,695],"category":"architecture"},"wall":{"box":[715,180,855,247],"category":"architecture"},
 "partition":{"box":[368,202,460,295],"category":"partition"},"ceiling":{"box":[453,30,780,97],"category":"ceiling"},
 "cash-front":{"box":[1007,400,1098,514],"category":"cash"}}
TARGET="PRESENTATION_ONLY__fixture-fictional-bakery-mugi-xfx-03-02"
DONORS=["PRESENTATION_ONLY__fixture-fictional-bakery-mugi-xfx-01-0"+str(i) for i in (1,2,3)]
def checked(path,key):
 b=Path(path).read_bytes();assert H(b)==PINS[key],key;return b
def readmask(svg):
 r=ET.fromstring(svg);out=np.zeros((Ht,W),np.uint8);labels={}
 for i,e in enumerate([e for e in r.iter() if e.tag.endswith('path')],1):
  n=COLORS[e.get('fill')];labels[n]=i;d=e.get('d')
  runs=re.findall(r'M(\d+) (\d+)h(\d+)v1h-(\d+)Z',d)
  assert ' '.join('M%s %sh%sv1h-%sZ'%q for q in runs)==d
  for x,y,w,w2 in runs:
   x,y,w,w2=map(int,(x,y,w,w2));assert w==w2 and 0<=x<x+w<=W and 0<=y<Ht and (out[y,x:x+w]==0).all()
   out[y,x:x+w]=i
 assert not (out==0).any() and {n:int((out==i).sum()) for n,i in labels.items()}==COUNTS
 return out,labels
def measure(a,v):
 Y=a@np.array([.2126,.7152,.0722],dtype=np.float64);values=Y[v];assert len(values)>0
 # Only interior 4-neighbor pixels, same fixed ROI/owner; high frequency includes
 # texture and shading as well as sampling noise, not a pure noise estimator.
 center=v[1:-1,1:-1]&v[:-2,1:-1]&v[2:,1:-1]&v[1:-1,:-2]&v[1:-1,2:]
 hp=np.abs(Y[1:-1,1:-1]-(Y[:-2,1:-1]+Y[2:,1:-1]+Y[1:-1,:-2]+Y[1:-1,2:])/4)[center]
 rgb=a[v].astype(np.float64);den=np.maximum(1.,rgb.sum(axis=1))
 return {"pixels":int(len(values)),"p10LumaDN":round(float(np.quantile(values,.1)),6),"medianLumaDN":round(float(np.median(values)),6),
 "p90LumaDN":round(float(np.quantile(values,.9)),6),"meanLumaDN":round(float(values.mean()),6),
 "nearWhiteAnyRGBFraction":round(float((rgb.max(axis=1)>=250).mean()),8),"nearBlackAllRGBFraction":round(float((rgb.max(axis=1)<=5).mean()),8),
 "medianRedMinusGreenNormalized":round(float(np.median((rgb[:,0]-rgb[:,1])/den)),8),"medianGreenMinusBlueNormalized":round(float(np.median((rgb[:,1]-rgb[:,2])/den)),8),
 "interiorNeighborCount":int(center.sum()),"medianAbsHighpassDN":round(float(np.median(hp)),6) if len(hp) else None}
def rectmask(out,labels,r):
 x,y,x2,y2=r["box"];v=np.zeros_like(out,dtype=bool);v[y:y2,x:x2]=True;return v&(out==labels[r["category"]])
def main():
 p=argparse.ArgumentParser()
 for k in ("archive","capture","png","owner-svg","native-raw"):p.add_argument("--"+k,required=True)
 p.add_argument("--rig-output",required=True)
 a=p.parse_args();cap=json.loads(checked(a.capture,"capture"));png=checked(a.png,"png");svg=checked(a.owner_svg,"ownerCategorySvg")
 archive=checked(a.archive,"archive")
 with zipfile.ZipFile(a.archive) as z:
  native=z.read("source.canonical.floorplan.json");scene=z.read("scene.cg.glb")
 assert H(native)==PINS["canonicalSource"] and H(scene)==PINS["scene"]
 rawNative=checked(a.native_raw,"nativeRaw");d=json.loads(native);dRaw=json.loads(rawNative)
 assert set(d)==set(dRaw) and {k for k in d if d[k]!=dRaw[k]}=={"updatedAt","viewSettings"}
 g=json.loads(scene[20:20+struct.unpack_from("<I",scene,12)[0]])
 assert d["project"]["floorFinish"]=="concrete" and d["project"]["frontage"]==9.6 and d["project"]["depth"]==12.8
 assert len(d["fixtures"])==30 and len(g["nodes"])==1211 and g["nodes"][0]["extras"]["importedFixtureCount"]==30
 assert cap["sourceSha256"]==PINS["scene"] and cap["owner"]["triangles"]==102162
 assert cap["owner"]["subjectPixels"]=={"fixture-fictional-bakery-mugi-20261227-bread-b":39020,"fixture-fictional-bakery-mugi-20261227-bread-c":16223,"fixture-fictional-bakery-mugi-20261227-cash":22742}
 out,labels=readmask(svg);im=np.asarray(Image.open(a.png).convert("RGB"));assert im.shape==(Ht,W,3)
 rig=cap["configuration"]["rig"];assert len(rig)==15 and len({r[0] for r in rig})==15
 proxies=[r for r in rig if r[0].startswith("PRESENTATION_ONLY__")];neutral=[r for r in rig if r[0].startswith("DIAGNOSTIC ")]
 assert len(proxies)==12==len([r for r in proxies if r[3]==36.0]) and len(neutral)==3
 lights={f["id"]:f for f in d["fixtures"] if "xfx-" in f["id"]}
 assert len(lights)==12 and all("（消灯）" in f["name"] for f in lights.values())
 centroid={}
 for r in proxies:
  f=lights[r[0].split("__",1)[1]];x=f["x"]+f["width"]/2;y=f["y"]+f["depth"]/2
  assert abs(r[1][0]-(x-4.8))<1e-6 and abs(r[1][1]-(6.4-y))<1e-6
  centroid[r[0]]={"planMm":[round(x*1000,3),round(y*1000,3)],"blenderM":r[1],"nativeId":f["id"],"nativeName":f["name"],"beforeEnergy":r[3],"nativeAuthoredOff":True}
 changes={TARGET:72.0,**{n:24.0 for n in DONORS}};variant=copy.deepcopy(rig)
 for r in variant:
  if r[0] in changes:r[3]=changes[r[0]]
 assert sum(r[3] for r in proxies)==sum(r[3] for r in variant if r[0].startswith("PRESENTATION_ONLY__"))==432.0
 assert sum(r[3] for r in variant)==sum(r[3] for r in rig)==5932.0
 assert sum(r!=v for r,v in zip(rig,variant))==4
 for r,v in zip(rig,variant):
  assert r[:3]==v[:3] and r[4:]==v[4:] and (v[3]==changes[r[0]] if r[0] in changes else r==v)
 for n,x in centroid.items():x["afterEnergy"]=changes.get(n,x["beforeEnergy"])
 shelf={}
 for f in d["fixtures"]:
  k=f["id"].split("20261227-")[-1]
  if k in ("bread-b","bread-c"):
   x=f["x"]+f["width"]/2;y=f["y"]+f["depth"]/2;shelf[k]={"id":f["id"],"planCenterMm":[round(x*1000,3),round(y*1000,3)],"authoredSizeMm":[f["width"]*1000,f["depth"]*1000,f["height"]*1000],"rotation":f["rotation"],"targetHorizontalDistanceM":round(math.hypot(x-4.8,y-7.25),6)}
 cfgA=cap["configuration"];cfgB=copy.deepcopy(cfgA);cfgB["rig"]=variant
 cfgB["lightingScope"]="same 3 diagnostic neutral lights plus 12 source-bound CG-only proxies; 03-02 energy 72, 01-01/02/03 energy 24, other 8 energy 36, total proxy 432; native lights authored OFF; no physical lux claim; no CG bread props"
 rigRecord={"schema":"mugi-slot48-cg-focal-light-v1-rig-source-only","historicalCaptureSha256":PINS["capture"],"A":cfgA,"B":cfgB,"changes":changes,"A0A1SameFreshVMRequired":True,"historicalPermitReusable":False,"physicalLuxClaim":False}
 Path(a.rig_output).write_text(json.dumps(rigRecord,ensure_ascii=False,indent=2)+"\n")
 receipt={"terminal":"PASS_READ_ONLY_HISTORICAL_PNG_OWNER_CATEGORY_AND_RAW_RIG_AUDIT_ONLY","pins":PINS,"historicalPermitSha256":cap["permitSha256"],"historicalConfigurationSha256":cap["configurationSha256"],"historicalSourceGraphSha256":cap["sourceGraphSha256"],"pngDecodedRGBSha256":H(im.tobytes()),"categoryMapSha256":H(out.tobytes()),"ownerCategoryPixelCounts":COUNTS,
 "architecturalOwnedFraction":round((COUNTS["architecture"]+COUNTS["ceiling"]+COUNTS["partition"])/(W*Ht),8),
 "visibleShelfOwnedFraction":round((COUNTS["bread-b"]+COUNTS["bread-c"])/(W*Ht),8),
 "ownerCategoryStats":{k:measure(im,out==i) for k,i in labels.items()},
 "fixedROIs":{k:{**r,**measure(im,rectmask(out,labels,r))} for k,r in ROIS.items()},
 "lightRig":{"neutralCount":3,"proxyCount":12,"totalCount":15,"proxyEnergyA":432.0,"proxyEnergyB":432.0,"rigEnergyA":5932.0,"rigEnergyB":5932.0,"changes":{n:{"before":36.0,"after":v,"ratio":v/36.0,"normalizedProxyShareBefore":36/432,"normalizedProxyShareAfter":v/432} for n,v in changes.items()},"unchangedLightCount":11,"sourceLights":centroid,"shelves":shelf,"emitterSize unchanged":True,"donorSourceArea":"production, far side of authored partition","units":"Blender CG AREA energy values, not actual electrical input, photometry, lux, room power or equipment state"},
 "rawSource":{"nativeRawToCanonicalSemanticTopLevelDelta":["updatedAt","viewSettings"],"nativeFixtureCount":30,"rawNodeCount":len(g["nodes"]),"rawTriangles":cap["owner"]["triangles"],"floorFinish":d["project"]["floorFinish"],"rawMaterialCount":len(g["materials"]),"rawImageCount":len(g["images"]),"sourceFloorMaterial0":g["materials"][0],"newBreadNodes":False},
 "scope":"owner category SVG exactly reconstructs archived row-run classes (not newly decoded original raw per-owner mask). Historical stats only; no current renderer, new rays, photometry, queue, design or asset changes."}
 print(json.dumps(receipt,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
