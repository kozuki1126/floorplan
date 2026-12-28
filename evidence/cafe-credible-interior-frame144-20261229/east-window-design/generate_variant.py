#!/usr/bin/env python3
"""Emit an independently named fictional native source variant to stdout, not in-place."""
import argparse,copy,hashlib,json,math,pathlib
BASE_PIN="c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8"
SID="wall-fictional-cafe-east-court-v1-fixed-window-host"
STATIONS=(3800,5031,6469,7906,9344,10781)
def encode(value):
    return (json.dumps(value,ensure_ascii=False,indent=2,allow_nan=False)+"\n").encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def build(raw):
    assert sha(raw)==BASE_PIN, "immutable original source mismatch"
    a=json.loads(raw); b=copy.deepcopy(a)
    assert (a["app"],a["version"])==("floorplan",4)
    assert (a["project"]["frontage"],a["project"]["depth"],a["project"]["floorElevation"],a["project"]["ceilingHeight"])==(9,11.5,0,2.8)
    assert (len(a["walls"]),len(a["openings"]),len(a["fixtures"]),len(a["assets"]),len(a["ceilings"]))==(2,4,34,14,1)
    assert len(a["project"]["planningReference"]["gaps"])==4
    b["project"]["id"]="fictional-cafe-morning-light-east-court-v1"
    b["project"]["name"]="架空店舗｜朝灯珈琲 東面固定窓・外庭 V1"
    b["project"]["notes"] += "\n新規架空設計案 V1（原案とは別ID）。東側外周 X=9000、Y=0–11500、仮定壁厚160、固定窓6箇所 W900×H1400、FL650–2050。実店舗・構造・施工・採光・開口性能・法令等未認証。原参考予約は未充足のまま。外庭は別添CG参考設計資料、native面積・購入・価格に含めない。"
    b["walls"].append(dict(id=SID,name="東面仮定外周壁・固定窓用 V1",levelId="level_ground",start={"x":9,"y":0},end={"x":9,"y":11.5},thickness=.16,height=2.8,baseOffset=0,phase="new",locked=False))
    for i,c in enumerate(STATIONS,1):
        b["openings"].append(dict(id=f"opening-fictional-cafe-east-court-v1-fixed-{i:02}",name=f"東面仮定固定窓 {i:02} W900 H1400",kind="window",hostWallId=SID,offset=c/1000,width=.9,height=1.4,sillHeight=.65,handing="left",operation="fixed",locked=False))
    # Narrow exact allowed-delta assertion, including retention of old planning sample metadata.
    probe=copy.deepcopy(b)
    probe["walls"]=probe["walls"][:-1];probe["openings"]=probe["openings"][:-6]
    for k in ("id","name","notes"): probe["project"][k]=a["project"][k]
    assert probe==a
    oldids={x["id"] for k in ("walls","openings","fixtures","zones","ceilings") for x in a[k]}
    newids=[b["walls"][-1]["id"]]+[o["id"] for o in b["openings"][-6:]]
    assert len(set(newids))==7 and not oldids.intersection(newids)
    interval=[(c-450,c+450) for c in STATIONS]
    assert interval[0][0]>=3250+45+50 and interval[-1][1]<=11500-160
    assert min(q[0]-p[1] for p,q in zip(interval,interval[1:]))>=331
    assert 6*900*1400>11500*2800*.2
    # Conservative x extent of rotated nominal rectangles; original hidden/support/geometry still untested.
    extents=[]
    for f in a["fixtures"]:
        r=math.radians(f.get("rotation",0)); maxx=f["x"]+f["width"]/2+abs(math.cos(r))*f["width"]/2+abs(math.sin(r))*f["depth"]/2
        assert maxx<8.92, f["id"]
        extents.append((maxx,f["id"]))
    return b,{"terminal":"FICTIONAL_SOURCE_VARIANT_STATIC_ONLY","originalSha256":sha(raw),"variantSha256":sha(encode(b)),"originalMutated":False,"changedProjectKeys":["id","name","notes"],"wallCount":[2,3],"openingCount":[4,10],"unchangedExisting":{k:len(a[k]) for k in ("walls","openings","fixtures","fixtureTypes","assets","ceilings","zones","materials","obstacles","levels")},"openingCentersMm":STATIONS,"firstWindowAdjustmentMm":206,"firstWindowReason":"rough opening avoids existing kitchen front wall Y3250 +/-45, 55mm nominal residual, not structural clearance","roughIntervalsMm":interval,"pierMinimumMm":min(q[0]-p[1] for p,q in zip(interval,interval[1:])),"roughGlazingMm2":7560000,"sideGlazingCapMm2":6440000,"nominalFixtureMaximumXAndId":max(extents),"nativeSchemaActualImport":False,"native3dCadVisualVideoAdmitted":False,"updatedAtPolicy":"source fixed timestamp retained intentionally, not new authoring clock","gapStatus":"historical baseline and original four unplaced gaps unchanged; edited-layout expected"}
if __name__=="__main__":
    ap=argparse.ArgumentParser();ap.add_argument("source");ap.add_argument("--receipt",action="store_true");ns=ap.parse_args()
    import sys
    b,r=build(pathlib.Path(ns.source).read_bytes());sys.stdout.buffer.write(encode(r if ns.receipt else b))
