"""Private glTF topology adapter. No Blender, no render. Original GLB immutable."""
import collections,copy,hashlib,json,struct,sys
from pathlib import Path
SOURCE="88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0"
TARGET=1009
LINE_NODES={849:831,851:833,854:835}
NODES=[1087,1094,1101,1108,1122,1129,1136,1143,1157,1164,1171,1178,1192,1199,1206,1213]
PAIRS=[((59,(66,65,64)),(77,(64,65,66))),((1104,(1188,1187,1186)),(1422,(1186,1187,1188))),((1408,(1521,1519,1464)),(1726,(1464,1519,1521))),((2755,(2694,2965,2963)),(2773,(2963,2965,2694)))]
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode()
def require(v,msg):
    if not v:raise ValueError(msg)
def decode(raw):
    magic,ver,total,n,typ=struct.unpack_from("<4sIIII",raw)
    require((magic,ver,total,typ)==(b"glTF",2,len(raw),0x4e4f534a),"glb-header")
    j=json.loads(raw[20:20+n]);m,typ=struct.unpack_from("<II",raw,20+n)
    require(typ==0x004e4942 and len(raw)==28+n+m,"glb-bin")
    return j,raw[28+n:]
def entries(j,buf,index):
    a=j["accessors"][index];v=j["bufferViews"][a["bufferView"]]
    require(v["buffer"]==0 and "sparse"not in a and not a.get("normalized",False),"accessor")
    width={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]];fmt={5123:"H",5126:"f"}[a["componentType"]]
    size=struct.calcsize("<"+fmt*width);stride=v.get("byteStride",size);off=v.get("byteOffset",0)+a.get("byteOffset",0)
    require(stride>=size and off>=v.get("byteOffset",0) and off+(a["count"]-1)*stride+size<=v.get("byteOffset",0)+v["byteLength"]<=len(buf),"accessor-bounds")
    return [buf[off+i*stride:off+i*stride+size]for i in range(a["count"])]
def triangles(j,buf,m):
    ps=j["meshes"][m]["primitives"];require(len(ps)==1,"primitive")
    p=ps[0];require(p.get("mode",4)==4,"mode")
    attrs={k:entries(j,buf,n)for k,n in sorted(p["attributes"].items())}
    require("POSITION"in attrs and "NORMAL"in attrs and len(set(map(len,attrs.values())))==1,"attribute-count")
    ix=[struct.unpack("<H",x)[0]for x in entries(j,buf,p["indices"])]if "indices"in p else list(range(len(attrs["POSITION"])))
    require(len(ix)%3==0 and all(0<=i<len(attrs["POSITION"])for i in ix),"index-range")
    def corner(i):return tuple((k,vals[i].hex())for k,vals in attrs.items())
    ts=[tuple(corner(i)for i in ix[n:n+3])for n in range(0,len(ix),3)]
    return p,attrs,ix,ts
def lines(j,buf,m):
    ps=j["meshes"][m]["primitives"];require(len(ps)==1,"line-primitive")
    p=ps[0];require(p.get("mode",4)==1 and set(p["attributes"])=={"POSITION"},"line-mode")
    positions=entries(j,buf,p["attributes"]["POSITION"])
    ix=[struct.unpack("<H",x)[0]for x in entries(j,buf,p["indices"])]if "indices"in p else list(range(len(positions)))
    require(len(ix)==24 and all(0<=i<len(positions)for i in ix),"line-count")
    return p,[(positions[a].hex(),positions[b].hex())for a,b in zip(ix[::2],ix[1::2])]
def build(raw):
    require(sha(raw)==SOURCE,"original-pin")
    j,buf=decode(raw);require(len(j["meshes"])==1026 and len(j["nodes"])==1245 and {i:n["mesh"]for i,n in enumerate(j["nodes"])if n.get("mesh")in LINE_NODES.values()}==LINE_NODES and [i for i,n in enumerate(j["nodes"])if n.get("mesh")==TARGET]==NODES,"target-roster")
    p,attrs,ix,ts=triangles(j,buf,TARGET);require(set(attrs)=={"POSITION","NORMAL"}and p["material"]==225 and j["materials"][225]["doubleSided"]is True,"target-material-no-uv")
    grouped=collections.defaultdict(list)
    for i in range(0,len(ix),3):grouped[tuple(sorted(ix[i:i+3]))].append((i//3,tuple(ix[i:i+3])))
    require([tuple(x)for x in grouped.values()if len(x)>1]==PAIRS,"exact-inverse-pairs")
    d=copy.deepcopy(j);out=bytearray(buf);target=d["meshes"][TARGET]["primitives"][0];newidx=ix[:];newattrs={k:list(v)for k,v in attrs.items()}
    for pair in PAIRS:
        face,verts=pair[1];require(tuple(reversed(pair[0][1]))==verts,"winding")
        for c,vi in enumerate(verts):
            newidx[face*3+c]=len(newattrs["POSITION"])
            for key in newattrs:newattrs[key].append(attrs[key][vi])
    def append(oldindex,values):
        a=copy.deepcopy(j["accessors"][oldindex]);oldview=j["bufferViews"][a["bufferView"]]
        while len(out)%4:out.append(0)
        offset=len(out);data=b"".join(values);out.extend(data)
        vi=len(d["bufferViews"]);d["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":len(data),**({"target":oldview["target"]}if "target"in oldview else {})})
        a["bufferView"]=vi;a.pop("byteOffset",None);a["count"]=len(values)
        ai=len(d["accessors"]);d["accessors"].append(a);return ai
    for key,values in newattrs.items():target["attributes"][key]=append(p["attributes"][key],values)
    target["indices"]=append(p["indices"],[struct.pack("<H",i)for i in newidx]);d["accessors"][target["indices"]]["max"]=[max(newidx)]
    while len(out)%4:out.append(0)
    d["buffers"][0]["byteLength"]=len(out)
    # All original arrays and BIN bytes remain exactly; only target primitive
    # accessor references and buffer length changed in the private derivative.
    require(out[:len(buf)]==buf,"bin-prefix")
    undo=copy.deepcopy(d);undo["meshes"][TARGET]["primitives"][0]=copy.deepcopy(p);undo["accessors"]=undo["accessors"][:len(j["accessors"])];undo["bufferViews"]=undo["bufferViews"][:len(j["bufferViews"])];undo["buffers"]=copy.deepcopy(j["buffers"]);require(undo==j,"json-scope")
    # Entire source triangle tuple lineage, directed order (no sorting of
    # corners), exact raw attributes and owning material. No surface invented.
    rows=[];total=0;lineRows=[]
    for m in range(len(j["meshes"])):
        if m in LINE_NODES.values():
            a,at=lines(j,buf,m);b,bt=lines(d,out,m);require(a==b and at==bt,"line-source-exact")
            lineRows.append({"mesh":m,"segments":len(at),"material":a["material"],"directedEndpointSha256":sha(canonical(at))})
            continue
        a,_,_,at=triangles(j,buf,m);b,_,_,bt=triangles(d,out,m)
        require(at==bt and a.get("material")==b.get("material"),"directed-attribute-lineage-"+str(m))
        n=sum(node.get("mesh")==m for node in j["nodes"]);total+=len(at)*n
        rows.append({"mesh":m,"instances":n,"triangles":len(at),"material":a.get("material"),"rawDirectedAttributeSha256":sha(canonical(at))})
    require(total==191286 and sum(x["segments"]for x in lineRows)==36 and len(newattrs["POSITION"])==len(attrs["POSITION"])+12,"raw-roster-total")
    js=canonical(d);js+=b" "*((-len(js))%4);bits=bytes(out);glb=struct.pack("<4sIIII",b"glTF",2,28+len(js)+len(bits),len(js),0x4e4f534a)+js+struct.pack("<II",len(bits),0x004e4942)+bits
    return glb,{"terminal":"PRIVATE_TOPOLOGY_ADAPTER_RAW_LINEAGE_PASS_ONLY","sourceSha256":SOURCE,"privateDerivativeSha256":sha(glb),"rawTriangles":total,"targetMaterial":225,"lineRows":lineRows,"rawLineSegments":36,"lineRenderSemantics":"HOLD; unchanged source mode1 edges; no mesh conversion","targetTextureCoordinates":"absent in exact source; none fabricated","targetAddedDisconnectedVertices":12,"targetInstances":NODES,"restoredFacesPotential":64,"pairs":PAIRS,"allDirectedAttributesAndMaterialsExact":True,"originalBINPrefixExact":True,"allOtherJsonExact":True,"meshRows":rows,"rendererAdmission":False,"packageAdmission":False,"videoAdmission":False,"audio":"none","video":"none"}
def main():
    src=Path(sys.argv[1]);out=Path(sys.argv[2]);require(not out.exists()and out.parent.resolve()==out.parent,"private-fresh-dir")
    raw=src.read_bytes();glb,r=build(raw);require(sha(src.read_bytes())==SOURCE,"source-after")
    out.mkdir()
    with (out/"private-import-only.glb").open("xb")as f:f.write(glb)
    with (out/"raw-lineage.json").open("x")as f:json.dump(r,f,indent=2);f.write("\n")
    print(r["terminal"])
if __name__=="__main__":main()
