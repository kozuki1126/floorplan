"""Pure fail-closed image ownership/record guard for private floorplan alias scenes.

No bpy, no scene I/O, no renderer, no permission or runtime admission. Caller must
independently collect complete image users, links, metadata, packed and decoded
float32 receipts before editing, at COW birth, after editing and after reopen.
Historical materialization receipts are anchor projections, NOT fresh captures.
"""
from collections import Counter
import hashlib, json, re
from math import isfinite

SCHEMA = "floorplan-private-image-edit-isolation-record-v1"
SOURCE_PINS = {
    "east34": {
        "receiptSHA": "713ed275fc8c94363cde9546c4f5d14fcb9df4598b02a5b8fc530334a2f955aa",
        "snapshotSHA": "2b58f29e58d10b12a96ff93763dbe79f087cd0e2d0254b9243d201690f9abce7",
        "historicalImages": 293, "aliasImages": 16, "uses": 435,
    },
    "fos6": {
        "receiptSHA": "c38c283f41db8c577f53629c7adcda30ceaa677685ffb07c247e57051ae11006",
        "snapshotSHA": "99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144",
        "historicalImages": 345, "aliasImages": 16, "uses": 516,
    },
}
ALIAS_CONTRACT_SHA = "01766fdb7f25196843d9138cd805cecb1958c4320f27c3123fd6d7e98285bd59"
FOS_POUCH_POLICY_SHA = "e8cc1fc1548298d4c4f256fbbe26494b1d419b085178ce9b5b8a6b52bd2e3fca"

class GuardHold(ValueError):
    """A record is missing, ambiguous, stale, or violates the frozen plan."""

def need(x, why):
    if not x:
        raise GuardHold(why)

def H(b):
    return hashlib.sha256(b).hexdigest()

def sha(x):
    return type(x) is str and re.fullmatch(r"[0-9a-f]{64}", x) is not None

def name(x):
    return type(x) is str and 0 < len(x) <= 256 and not any(ord(c) < 32 for c in x)

def integer(x, lo=0):
    return type(x) is int and x >= lo

def json_unique(rows):
    out = {}
    for k, v in rows:
        need(k not in out, "duplicate JSON key")
        out[k] = v
    return out

def load(raw):
    need(type(raw) is bytes, "receipt must be raw bytes")
    try:
        x = json.loads(raw, object_pairs_hook=json_unique,
                       parse_constant=lambda c: (_ for _ in ()).throw(GuardHold("nonfinite JSON")))
        # Reject escape-produced infinities and nonfinite overflow (1e999).
        canonical(x)
        return x
    except (TypeError, ValueError, UnicodeDecodeError) as e:
        raise GuardHold("invalid receipt JSON") from e

def canonical(x):
    try:
        return json.dumps(x, sort_keys=True, separators=(",", ":"), ensure_ascii=True,
                          allow_nan=False).encode("ascii")
    except (ValueError, TypeError) as e:
        raise GuardHold("not canonical finite JSON") from e

def digest(x):
    return H(canonical(x))

def exact(a, b):
    return canonical(a) == canonical(b)

def fields(x, keys, what):
    need(type(x) is dict and set(x) == set(keys), "unexpected " + what + " fields")

def indexed(rows, key, what):
    need(type(rows) is list, what + " must be a list")
    out = {}
    for r in rows:
        need(type(r) is dict, "invalid " + what + " row")
        k = key(r)
        need(k not in out, "duplicate " + what)
        out[k] = r
    return out

def pair(a):
    need(type(a) is list and len(a) == 2 and all(name(x) for x in a), "invalid material/node key")
    return tuple(a)

def packed(x):
    fields(x, ("bytes", "sha256"), "packed")
    need(integer(x["bytes"], 1) and sha(x["sha256"]), "invalid packed proof")

def projection_row(row, float_sha, elements):
    need(row["source"] == "FILE" and len(row["packedFiles"]) == 1, "unsupported source")
    need(type(row["size"]) is list and len(row["size"]) == 2 and
         all(integer(n, 1) for n in row["size"]), "bad image size")
    need(name(row["colorspace"]) and name(row["alphaMode"]) and sha(float_sha) and
         integer(elements, 1), "missing decoded metadata")
    packed(row["packedFiles"][0])
    return dict(source=row["source"], size=row["size"], colorspace=row["colorspace"],
                alphaMode=row["alphaMode"], packed=row["packedFiles"][0],
                floatSHA=float_sha, floatElements=elements)

def historical_projection(label, raw):
    """Read exact prior materialization receipts, check 16 images and all uses.
    Does not certify a fresh full image-user census or Blender reopen.
    """
    need(label in SOURCE_PINS, "unknown historical source")
    pin = SOURCE_PINS[label]
    need(H(raw) == pin["receiptSHA"], "historical receipt SHA mismatch")
    v = load(raw)
    need(v["snapshot"]["sha256"] == pin["snapshotSHA"], "snapshot SHA mismatch")
    if label == "east34":
        p = v["preimportAliasProof"]
        need((p["historicalImageCount"], p["actualImageCount"], p["historicalImageUseCount"]) ==
             (pin["historicalImages"], pin["aliasImages"], pin["uses"]), "historical roster mismatch")
        rows = p["nodeRows"]; closure = v["snapshotPackedImageClosure"]
        decoded = p["decodedUnique"]
        nodes = indexed(rows, lambda r: pair([r["material"], r["node"]]), "source node")
        im = {}
        for r in closure:
            n = r["name"]
            need(name(n) and n not in im and n in decoded, "duplicate/unbound image")
            d = decoded[n]
            need(d["independentSourceDecodeExact"] is True and
                 d["packedSHA"] == r["packedFiles"][0]["sha256"], "historical decode binding")
            im[n] = projection_row(r, d["floatSHA"], d["floatElements"])
        need(set(im) == set(decoded), "historical decode roster")
        bindings = {k: row["actualImage"] for k, row in nodes.items()}
        need(all(row["originalImage"] == bindings[k] and
                 row["packedSHA"] == im[bindings[k]]["packed"]["sha256"]
                 for k, row in nodes.items()), "historical packed-link mismatch")
    else:
        need((v["packedImageCountBefore"], v["packedImageCountAfter"], v["shaderImageNodeCountBefore"], v["shaderImageNodeCountAfter"]) ==
             (pin["historicalImages"], pin["aliasImages"], pin["uses"], pin["uses"]), "historical roster mismatch")
        closure = v["aliasContract"]["sourceAndPropPackedImageClosure"]
        nodes = indexed(v["aliasNodeRows"],
                        lambda r: pair([r["material"], r["node"]]), "source node")
        decoded = indexed(v["exactActualBlenderDecodeGroups"],
                          lambda r: r["aliasedImageName"], "decode group")
        im = {}
        for r in closure:
            n = r["name"]
            need(name(n) and n not in im and n in decoded, "duplicate/unbound image")
            d = decoded[n]; md = d["actualMetadata"]; props = md["props"]
            need(d["packedSHA"] == r["packedFiles"][0]["sha256"] and
                 exact(md["packedFiles"], r["packedFiles"]) and md["size"] == r["size"] and
                 md["colorspace"] == r["colorspace"] and props["source"] == r["source"] and
                 props["alpha_mode"] == r["alphaMode"] and integer(props["channels"], 1),
                 "historical image state mismatch")
            im[n] = projection_row(r, d["actualBlenderFloatPixelsSHA"],
                                   md["size"][0]*md["size"][1]*props["channels"])
        need(set(im) == set(decoded), "historical decode roster")
        bindings = {k: row["image"] for k, row in nodes.items()}
        for n, d in decoded.items():
            uses = [pair(x) for x in d["actualShaderUses"]]
            need(len(uses) == len(set(uses)) and set(uses) ==
                 {k for k, value in bindings.items() if value == n}, "group use closure mismatch")
    need(len(im) == pin["aliasImages"] and len(bindings) == pin["uses"] and
         set(bindings.values()) == set(im), "historical image/node roster mismatch")
    full = {}
    for r in closure:
        keys = [pair(x) for x in r["uses"]]
        need(len(keys) == len(set(keys)), "duplicate closure use")
        for k in keys:
            need(k not in full, "closure repeated user")
            full[k] = r["name"]
    need(full == bindings, "closure differs from node rows")
    return dict(schema=SCHEMA, label=label, receiptSHA=pin["receiptSHA"], snapshotSHA=pin["snapshotSHA"],
                images=im, bindings=[[*k, bindings[k]] for k in sorted(bindings)],
                freshReopen=False, independentUserCensus=False)

IMAGE_FIELDS = ("source", "size", "colorspace", "alphaMode", "packed", "floatSHA",
                "floatElements", "metadata", "users", "dirty", "fakeUser")
PROJ_FIELDS = ("source", "size", "colorspace", "alphaMode", "packed", "floatSHA", "floatElements")
META_FIELDS = ("channels", "isFloat", "depth", "type", "fileFormat", "useViewAsRender",
               "useHalfPrecision", "multiview")
STATE_FIELDS = ("sampler", "mapping", "imageUser", "roles", "inputs", "links", "colorMapping")
MAPPING_FIELDS = ("translation", "rotation", "scale")
def image(record):
    fields(record, IMAGE_FIELDS, "image")
    need(record["source"] == "FILE" and record["dirty"] is False and record["fakeUser"] is False,
         "dirty, nonpacked, or fake-user image unsupported")
    need(type(record["size"]) is list and len(record["size"]) == 2 and
         all(integer(x, 1) for x in record["size"]), "invalid size")
    packed(record["packed"])
    need(name(record["colorspace"]) and name(record["alphaMode"]) and sha(record["floatSHA"]) and
         integer(record["floatElements"], 1) and integer(record["users"]), "invalid image record")
    md = record["metadata"]
    fields(md, META_FIELDS, "image metadata")
    need(integer(md["channels"], 1) and integer(md["depth"], 1) and
         name(md["type"]) and name(md["fileFormat"]) and
         md["multiview"] is False and all(type(md[k]) is bool for k in
                                         ("isFloat", "useViewAsRender", "useHalfPrecision")),
         "unsupported metadata")
    need(record["floatElements"] == record["size"][0]*record["size"][1]*md["channels"],
         "decoded element count mismatch")

def snap(x):
    fields(x, ("schema", "label", "receiptSHA", "snapshotSHA", "completeImageInventory",
               "completeShaderNodeInventory", "independentUserCensus", "images", "nodes"), "snapshot")
    need(x["schema"] == SCHEMA and x["label"] in SOURCE_PINS and
         all(x[k] is True for k in ("completeImageInventory", "completeShaderNodeInventory",
                                    "independentUserCensus")), "incomplete snapshot")
    pin = SOURCE_PINS[x["label"]]
    need(x["receiptSHA"] == pin["receiptSHA"] and x["snapshotSHA"] == pin["snapshotSHA"],
         "snapshot source identity mismatch")
    im = x["images"]
    need(type(im) is dict and im, "no images")
    for n, row in im.items():
        need(name(n), "invalid image identifier")
        image(row)
    nd = indexed(x["nodes"], lambda r: pair([r["material"],r["node"]]), "image node")
    for k, row in nd.items():
        fields(row, ("material", "node", "image", "state"), "image node")
        need(row["image"] in im, "node references unobserved image")
        fields(row["state"], STATE_FIELDS, "image node state")
        for f in ("sampler", "mapping", "imageUser", "colorMapping"):
            need(type(row["state"][f]) is dict and row["state"][f], "missing " + f)
        for f in ("roles", "inputs", "links"):
            need(type(row["state"][f]) is list and row["state"][f], "missing " + f)
        need(set(MAPPING_FIELDS) <= set(row["state"]["mapping"]), "missing image mapping")
    c = Counter(row["image"] for row in nd.values())
    need(set(c) == set(im) and all(row["users"] == c[n] for n, row in im.items()),
         "orphan image or unaccounted Blender image user")
    return im, nd

def normalized_image(x):
    return {k: v for k, v in x.items() if k != "users"}

def anchor(base, projection):
    im, nd = snap(base)
    need(base["label"] == projection["label"] and base["receiptSHA"] == projection["receiptSHA"] and
         base["snapshotSHA"] == projection["snapshotSHA"], "projection source mismatch")
    need(exact({n: {k: row[k] for k in PROJ_FIELDS} for n, row in im.items()},
               projection["images"]), "fresh base image projection mismatch")
    need(exact([[*k, nd[k]["image"]] for k in sorted(nd)], projection["bindings"]),
         "fresh base node projection mismatch")
    return im, nd

def _verify(historical_raw, plan, expected_plan_sha, baseline, baseline_reopen,
            post, post_reopen, births):
    """Check immutable plan/records only; never reconstruct or mutate an image.
    For node-only edits guard verifies image isolation, not that a graph edit
    is visually/semantically a UV or roughness improvement. Existing material,
    object-slot, geometry, source and render A0/B/A1 gates remain independent.
    """
    need(sha(expected_plan_sha) and digest(plan) == expected_plan_sha, "unbound plan SHA")
    fields(plan, ("schema","mode","label","baselineSHA","targetNodes","mappingEdits","variants"), "plan")
    need(plan["schema"] == SCHEMA and plan["mode"] in
         ("image-readonly", "uv-or-roughness", "pixel-cow", "colorspace-cow"), "unsupported plan")
    need(plan["baselineSHA"] == digest(baseline), "baseline SHA mismatch")
    projection = historical_projection(plan["label"], historical_raw)
    im0, nd0 = anchor(baseline, projection)
    need(exact(baseline, baseline_reopen), "original reopen record differs")
    im1, nd1 = snap(post)
    need(post["label"] == baseline["label"] and exact(post, post_reopen),
         "candidate reopen record differs")
    need(set(nd0) == set(nd1), "shader image-node roster changed")
    need(type(plan["targetNodes"]) is list, "invalid target roster")
    targets = [pair(x) for x in plan["targetNodes"]]
    need(len(targets) == len(set(targets)) and set(targets) <= set(nd0) and
         (bool(targets) if plan["mode"] != "image-readonly" else not targets),
         "duplicate, unknown, or empty target")
    targets = set(targets)
    need(type(births) is list, "invalid birth roster")
    need(type(plan["mappingEdits"]) is list and type(plan["variants"]) is list, "invalid edit roster")
    modes = plan["mode"]
    if modes in ("image-readonly", "uv-or-roughness"):
        need(modes != "image-readonly" or not plan["mappingEdits"], "image-readonly permits no mapping edits")
        need(not plan["variants"] and not births and exact(im0, im1), "image mutation in node-only mode")
        expect = {k: json.loads(canonical(v)) for k, v in nd0.items()}
        seen = set()
        for m in plan["mappingEdits"]:
            fields(m, ("target","field","before","after"), "mapping edit")
            k = pair(m["target"]); f = m["field"]
            need(k in targets and f in MAPPING_FIELDS and (k,f) not in seen,
                 "unplanned mapping edit")
            need(all(type(v) is list and len(v) == 3 and
                     all(type(n) in (float,int) and isfinite(n) for n in v)
                     for v in (m["before"],m["after"])), "invalid mapping vector")
            need(exact(expect[k]["state"]["mapping"][f], m["before"]) and
                 not exact(m["before"],m["after"]), "stale/no-op mapping edit")
            expect[k]["state"]["mapping"][f] = m["after"]
            seen.add((k,f))
        # Roughness or upstream UV-only graph operations may leave every image-node row unchanged.
        need(all(exact(expect[k],nd1[k]) for k in expect), "unexpected node/link/state edit")
        variants = {}
    else:
        need(not plan["mappingEdits"], "COW must not mix node mapping changes")
        variants = indexed(plan["variants"], lambda r: pair(r["target"]), "variant")
        children = indexed(births, lambda r: pair(r["target"]), "birth")
        need(set(variants) == targets == set(children), "variant/birth roster mismatch")
        new_names = set()
        expected_links = {k: r["image"] for k,r in nd0.items()}
        for k in sorted(targets):
            v = variants[k]; b = children[k]
            fields(v, ("target","original","variant","expected"), "variant")
            fields(b, ("target","original","variant","method","sourcePackedSHA","sourceFloatSHA",
                       "birth"), "birth")
            n = v["original"]; u = v["variant"]
            need(n == nd0[k]["image"] == b["original"] and name(u) and u not in im0 and
                 u not in new_names and b["variant"] == u, "wrong/shared variant identity")
            need(b["method"] == "REIMPORT_PINNED_PACKED_ORIGINAL" and
                 b["sourcePackedSHA"] == im0[n]["packed"]["sha256"] and
                 b["sourceFloatSHA"] == im0[n]["floatSHA"], "unbound COW provenance record")
            image(b["birth"]); image(v["expected"])
            need(b["birth"]["users"] == 0 and exact(normalized_image(b["birth"]),
                                                    normalized_image(im0[n])),
                 "COW birth not exact freshly reconstructed source")
            old = normalized_image(im0[n]); wanted = normalized_image(v["expected"])
            changed = {f for f in old if not exact(old[f],wanted[f])}
            if modes == "pixel-cow":
                need(changed == {"packed","floatSHA"} and
                     old["packed"]["sha256"] != wanted["packed"]["sha256"],
                     "pixel variant must change packed and decoded hashes only")
            else:
                need(changed in ({"colorspace"}, {"colorspace","floatSHA"}),
                     "colorspace variant must preserve exact packed bytes and other metadata")
            need(v["expected"]["users"] == 1, "new image must be single target user")
            expected_links[k] = u; new_names.add(u)
        need(set(im1) == set(im0) | new_names, "unplanned image addition/deletion")
        counts = Counter(expected_links.values())
        # This first scoped guard supports shared source images only. Keep at
        # least one original, non-target real user so .blend reopen is auditable;
        # do not use fake_user or silently purge an orphan.
        need(all(n in counts for n in im0), "original would lose last real user")
        for n, orig in im0.items():
            need(exact(normalized_image(im1[n]), normalized_image(orig)) and
                 im1[n]["users"] == counts[n], "original image changed")
        for k, v in variants.items():
            need(exact(im1[v["variant"]], v["expected"]), "variant differs from pinned output")
        for k, row in nd0.items():
            expected = dict(row, image=expected_links[k])
            need(exact(nd1[k], expected), "unexpected non-target or target node state/link edit")
    return dict(status="PASS_IMAGE_ISOLATION_RECORDS_ONLY", mode=modes,
                originalImages=len(im0), outputImages=len(im1), imageNodes=len(nd0),
                targetNodes=len(targets), variants=len(variants),
                originalPackedDecodedExact=True, nonTargetLinksExact=True, reopenRecordsExact=True,
                provenanceRecordsChecked=True, actualBlenderExecution=False, renderAdmission=False,
                geometryAdmission=False, semanticMaterialAdmission=False, memoryAdmission=False,
                publicAdmission=False)

def verify(historical_raw, plan, expected_plan_sha, baseline, baseline_reopen,
           post, post_reopen, births):
    """Public entry point, malformed or stale records fail closed as GuardHold."""
    try:
        return _verify(historical_raw, plan, expected_plan_sha, baseline, baseline_reopen,
                       post, post_reopen, births)
    except GuardHold:
        raise
    except (KeyError, TypeError, ValueError, AttributeError, IndexError, OverflowError) as e:
        raise GuardHold("malformed or unsupported isolation record") from e
