"""Pure synthetic tests; optional exact historical receipt projection (read-only).
Synthetic capture flags below are test fixtures, not Blender or reopen evidence.
"""
from copy import deepcopy
import json, pathlib, sys, unittest
from unittest.mock import patch
import image_edit_isolation_guard_v1 as g

def hx(s):
    return g.H(s.encode())

def node(material, image):
    return dict(material=material, node="Image Texture", image=image, state={
        "sampler":{"interpolation":"Linear","projection":"FLAT","extension":"REPEAT"},
        "mapping":{"translation":[0.,0.,0.],"rotation":[0.,0.,0.],"scale":[1.,1.,1.]},
        "imageUser":{"frame_current":0},"roles":[["Color","Base Color"]],
        "inputs":[["Vector",True,[0.,0.,0.]]],
        "links":[["Mapping","Vector","Image Texture","Vector"],
                 ["Image Texture","Color","Principled","Base Color"]],
        "colorMapping":{"saturation":1.0},
    })

def source_fixture():
    binds=[("MatA","Image_A"),("MatB","Image_A"),("MatC","Image_B")]
    im={}
    closure=[]
    decoded={}
    for name in ("Image_A","Image_B"):
        packed={"bytes":100,"sha256":hx(name+" packed")}
        floatsha=hx(name+" float32")
        r={"name":name,"source":"FILE","size":[4,2],"colorspace":"sRGB",
           "alphaMode":"CHANNEL_PACKED","packedFiles":[packed],
           "uses":[[m,"Image Texture"] for m,n in binds if n==name]}
        closure.append(r)
        decoded[name]={"packedSHA":packed["sha256"],"floatSHA":floatsha,
                       "floatElements":32,"independentSourceDecodeExact":True}
        im[name]={"source":"FILE","size":[4,2],"colorspace":"sRGB",
                  "alphaMode":"CHANNEL_PACKED","packed":packed,"floatSHA":floatsha,
                  "floatElements":32,"metadata":{"channels":4,"isFloat":False,
                  "depth":32,"type":"IMAGE","fileFormat":"PNG","useViewAsRender":False,
                  "useHalfPrecision":True,"multiview":False},
                  "users":len(r["uses"]),"dirty":False,"fakeUser":False}
    ns=[node(m,n) for m,n in binds]
    snapsha=hx("synthetic snapshot")
    receipt={"snapshot":{"sha256":snapsha},"snapshotPackedImageClosure":closure,
             "preimportAliasProof":{"nodeRows":[dict(material=m,node="Image Texture",
              originalImage=n,actualImage=n,packedSHA=im[n]["packed"]["sha256"]) for m,n in binds],
              "decodedUnique":decoded,"historicalImageCount":3,"actualImageCount":2,
              "historicalImageUseCount":3}}
    raw=g.canonical(receipt)
    pin={"receiptSHA":g.H(raw),"snapshotSHA":snapsha,"historicalImages":3,"aliasImages":2,"uses":3}
    base={"schema":g.SCHEMA,"label":"east34","receiptSHA":pin["receiptSHA"],
          "snapshotSHA":snapsha,"completeImageInventory":True,
          "completeShaderNodeInventory":True,"independentUserCensus":True,
          "images":im,"nodes":ns}
    return raw,pin,base

class GuardTests(unittest.TestCase):
    def setUp(self):
        self.raw,self.pin,self.base=source_fixture()
        self.patch=patch.dict(g.SOURCE_PINS, {"east34":self.pin})
        self.patch.start(); self.addCleanup(self.patch.stop)
    def plan(self, mode):
        return dict(schema=g.SCHEMA, mode=mode,label="east34",
                    baselineSHA=g.digest(self.base),
                    targetNodes=[] if mode=="image-readonly" else [["MatA","Image Texture"]],
                    mappingEdits=[],variants=[])
    def run_guard(self,p,out,births=None,reopen=None,base=None,baseline_reopen=None,plan_sha=None):
        b=self.base if base is None else base
        return g.verify(self.raw,p,g.digest(p) if plan_sha is None else plan_sha,
                        b,deepcopy(b) if baseline_reopen is None else baseline_reopen,
                        out,deepcopy(out) if reopen is None else reopen,births or [])
    def cow(self,mode="pixel-cow"):
        p=self.plan(mode); out=deepcopy(self.base)
        original=out["images"]["Image_A"]; v=deepcopy(original)
        birth=deepcopy(v); birth["users"]=0; v["users"]=1
        if mode=="pixel-cow":
            v["packed"]={"bytes":103,"sha256":hx("edited packed")}
            v["floatSHA"]=hx("edited decoded")
        else:
            v["colorspace"]="Non-Color"; v["floatSHA"]=hx("color decode")
        out["images"]["Image_A"]["users"]=1
        out["images"]["COW_A"]=deepcopy(v)
        out["nodes"][0]["image"]="COW_A"
        p["variants"]=[{"target":["MatA","Image Texture"],"original":"Image_A",
                        "variant":"COW_A","expected":v}]
        births=[dict(target=["MatA","Image Texture"],original="Image_A",variant="COW_A",
                     method="REIMPORT_PINNED_PACKED_ORIGINAL",
                     sourcePackedSHA=original["packed"]["sha256"],sourceFloatSHA=original["floatSHA"],
                     birth=birth)]
        return p,out,births
    def assertPass(self,p,o,b=None):
        r=self.run_guard(p,o,b)
        self.assertEqual(r["status"],"PASS_IMAGE_ISOLATION_RECORDS_ONLY")
        self.assertFalse(r["actualBlenderExecution"] or r["renderAdmission"] or r["memoryAdmission"])
        self.assertFalse(r["semanticMaterialAdmission"] or r["publicAdmission"])
        return r
    def test_readonly_fos_style_no_image_target(self):
        r=self.assertPass(self.plan("image-readonly"),deepcopy(self.base))
        self.assertEqual((r["targetNodes"],r["variants"]),(0,0))
    def test_roughness_graph_scope_only_preserves_image_state(self):
        self.assertPass(self.plan("uv-or-roughness"),deepcopy(self.base))
    def test_uv_mapping_exact_target(self):
        p=self.plan("uv-or-roughness");out=deepcopy(self.base)
        p["mappingEdits"]=[dict(target=["MatA","Image Texture"],field="scale",before=[1.,1.,1.],after=[2.,1.,1.])]
        out["nodes"][0]["state"]["mapping"]["scale"]=[2.,1.,1.]
        self.assertPass(p,out)
    def test_pixel_cow_exact(self):
        p,o,b=self.cow()
        self.assertEqual(self.assertPass(p,o,b)["outputImages"],3)
    def test_colorspace_cow_exact_packed(self):
        self.assertPass(*self.cow("colorspace-cow"))
    def test_colorspace_decoded_may_equal(self):
        p,o,b=self.cow("colorspace-cow");v=self.base["images"]["Image_A"]["floatSHA"]
        p["variants"][0]["expected"]["floatSHA"]=v;o["images"]["COW_A"]["floatSHA"]=v
        self.assertPass(p,o,b)
    def test_reject_unbound_plan(self):
        with self.assertRaises(g.GuardHold):
            self.run_guard(self.plan("image-readonly"),deepcopy(self.base),plan_sha=hx("wrong"))
    def test_reject_original_reopen_change(self):
        o=deepcopy(self.base);o["images"]["Image_A"]["floatSHA"]=hx("changed")
        with self.assertRaises(g.GuardHold):
            self.run_guard(self.plan("image-readonly"),deepcopy(self.base),baseline_reopen=o)
    def test_reject_shared_packed_mutation_readonly(self):
        o=deepcopy(self.base);o["images"]["Image_A"]["packed"]["sha256"]=hx("changed")
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("image-readonly"),o)
    def test_reject_shared_decoded_mutation_readonly(self):
        o=deepcopy(self.base);o["images"]["Image_A"]["floatSHA"]=hx("changed")
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("image-readonly"),o)
    def test_reject_census_false(self):
        o=deepcopy(self.base);o["independentUserCensus"]=False
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("image-readonly"),o)
    def test_reject_extra_image_user(self):
        o=deepcopy(self.base);o["images"]["Image_A"]["users"]+=1
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("image-readonly"),o)
    def test_reject_unplanned_sampler_edit(self):
        o=deepcopy(self.base);o["nodes"][0]["state"]["sampler"]["extension"]="EXTEND"
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("uv-or-roughness"),o)
    def test_reject_non_target_mapping(self):
        o=deepcopy(self.base);o["nodes"][1]["state"]["mapping"]["scale"]=[2.,1.,1.]
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("uv-or-roughness"),o)
    def test_reject_unplanned_node(self):
        o=deepcopy(self.base);o["nodes"].append(deepcopy(o["nodes"][0]))
        with self.assertRaises(g.GuardHold):self.run_guard(self.plan("image-readonly"),o)
    def test_reject_invalid_mapping_value(self):
        p=self.plan("uv-or-roughness");o=deepcopy(self.base)
        p["mappingEdits"]=[dict(target=["MatA","Image Texture"],field="scale",before=[1.,1.,1.],after=[True,1.,1.])]
        o["nodes"][0]["state"]["mapping"]["scale"]=[True,1.,1.]
        with self.assertRaises(g.GuardHold):self.run_guard(p,o)
    def test_reject_pixel_and_colorspace_combination(self):
        p,o,b=self.cow();p["variants"][0]["expected"]["colorspace"]="Non-Color"
        o["images"]["COW_A"]["colorspace"]="Non-Color"
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_colorspace_packed_change(self):
        p,o,b=self.cow("colorspace-cow")
        p["variants"][0]["expected"]["packed"]["sha256"]=hx("packed changed")
        o["images"]["COW_A"]["packed"]["sha256"]=hx("packed changed")
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_birth_from_dirty_copy(self):
        p,o,b=self.cow();b[0]["method"]="Image.copy"
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_mismatched_birth_decoded(self):
        p,o,b=self.cow();b[0]["birth"]["floatSHA"]=hx("wrong decode")
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_variant_undeclared_post(self):
        p,o,b=self.cow();o["images"]["COW_A"]["floatSHA"]=hx("other output")
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_original_modified_during_cow(self):
        p,o,b=self.cow();o["images"]["Image_A"]["colorspace"]="Non-Color"
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_non_target_link_change(self):
        p,o,b=self.cow();o["nodes"][1]["image"]="Image_B"
        o["images"]["Image_A"]["users"]=0;o["images"]["Image_B"]["users"]=2
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_changed_target_link_state(self):
        p,o,b=self.cow();o["nodes"][0]["state"]["links"][0][0]="Other Mapping"
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_third_party_user_of_variant(self):
        p,o,b=self.cow();o["nodes"][2]["image"]="COW_A"
        o["images"]["COW_A"]["users"]=2;o["images"]["Image_B"]["users"]=0
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_reopen_image_drift(self):
        p,o,b=self.cow();r=deepcopy(o);r["images"]["COW_A"]["floatSHA"]=hx("reopen")
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b,reopen=r)
    def test_reject_stale_source_binding(self):
        p,o,b=self.cow();o["snapshotSHA"]=hx("other scene")
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_orphan_source_in_cow(self):
        p,o,b=self.cow()
        target=["MatC","Image Texture"];p["targetNodes"]=[target]
        p["variants"][0]["target"]=target;p["variants"][0]["original"]="Image_B"
        old=deepcopy(self.base["images"]["Image_B"])
        b[0]["target"]=target;b[0]["original"]="Image_B";b[0]["sourcePackedSHA"]=old["packed"]["sha256"]
        b[0]["sourceFloatSHA"]=old["floatSHA"];off=deepcopy(old);off["users"]=0;b[0]["birth"]=off
        o=deepcopy(self.base);o["images"]["COW_A"]=deepcopy(p["variants"][0]["expected"])
        o["images"]["Image_B"]["users"]=0;o["nodes"][2]["image"]="COW_A"
        with self.assertRaises(g.GuardHold):self.run_guard(p,o,b)
    def test_reject_duplicate_json_and_nonfinite(self):
        for raw in (b'{"a":1,"a":2}',b'{"a":NaN}',b'{"a":1e999}'):
            with self.assertRaises(g.GuardHold):g.load(raw)
    def test_reject_stale_actual_source_projection(self):
        with self.assertRaises(g.GuardHold):g.historical_projection("east34",self.raw+b"\n")
    def test_reject_malformed_required_node_fields(self):
        p=self.plan("image-readonly");o=deepcopy(self.base);del o["nodes"][0]["material"]
        with self.assertRaises(g.GuardHold):self.run_guard(p,o)

def read_historical(label, path):
    # Hash a known exact archive only; no Blender loading/saving/rendering.
    p=g.historical_projection(label,pathlib.Path(path).read_bytes())
    print(json.dumps({"terminal":"PASS_PINNED_HISTORICAL_PROJECTION_ONLY","label":label,
                      "images":len(p["images"]),"uses":len(p["bindings"]),
                      "projectionSHA":g.digest(p),"freshReopen":False,
                      "independentUserCensus":False,"actualBlenderExecution":False},
                      sort_keys=True))

if __name__=="__main__":
    if len(sys.argv)==4 and sys.argv[1]=="--history":
        read_historical(sys.argv[2],sys.argv[3])
    else:
        unittest.main(verbosity=2)
