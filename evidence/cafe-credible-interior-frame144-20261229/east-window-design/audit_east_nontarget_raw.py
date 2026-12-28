#!/usr/bin/env python3
"""Independent full raw fixture/ceiling subtree differential, frozen A0/B only."""
import argparse,hashlib,json,struct
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def need(v,msg):
    if not v:raise ValueError(msg)
def scene(path,sup,mode):
    b=Path(path).read_bytes();r=json.loads(Path(sup).read_bytes());h=sha(b)
    need(r['terminal']=='EAST_COURT_RAW_DISCOVERY_ONLY_NOT_ADMITTED'and r['mode']==mode and r['outputSha']==h and r['workerExit']['code']==0 and r['sourceInventory']==r['sourceAfter']and r['sourceInventory']['sha256']=='996b4dfe8b387a7dfa0e547921a94d4bb11dd5401893fa6b3bf1ff2e2671bd34','actual pinned A0/B supervisor')
    magic,v,ln=struct.unpack_from('<III',b);need((magic,v,ln)==(0x46546c67,2,len(b)),'GLB')
    n,t=struct.unpack_from('<II',b,12);need(t==0x4e4f534a,'JSON');j=json.loads(b[20:20+n]);bl,k=struct.unpack_from('<II',b,20+n);need(k==0x004e4942 and 28+n+bl==len(b),'BIN');raw=b[28+n:]
    ns=j['nodes'];parents={}
    for i,node in enumerate(ns):
        for c in node.get('children',[]):need(c not in parents,'unique child');parents[c]=i
    acache={};tcache={};mcache={};meshcache={}
    def view(i):
        v=j['bufferViews'][i];need(v.get('buffer',0)==0,'one BIN');o=v.get('byteOffset',0);n=v['byteLength'];need(o>=0 and n>0 and o+n<=len(raw),'view range');return v,raw[o:o+n]
    def acc(i):
        if i not in acache:
            a=j['accessors'][i];need('sparse'not in a,'no sparse accessor');v,d=view(a['bufferView'])
            size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}[a['type']]
            stride=v.get('byteStride',size);start=a.get('byteOffset',0);cnt=a['count']
            need(start>=0 and cnt>=0 and stride>=size and start+(cnt-1)*stride+size<=len(d),'accessor range')
            dat=b''.join(d[start+k*stride:start+k*stride+size]for k in range(cnt))
            acache[i]={'metadata':{k:x for k,x in a.items()if k not in ('bufferView','byteOffset')},'logicalPayloadSha':sha(dat),'logicalBytes':len(dat)}
        return acache[i]
    def texture(i):
        if i not in tcache:
            t=j['textures'][i];need('source'in t,'embedded texture source')
            im=j['images'][t['source']];need('bufferView'in im and 'uri'not in im,'embedded image only')
            _,d=view(im['bufferView'])
            tcache[i]={'texture':{k:v for k,v in t.items()if k not in ('source','sampler')},'sampler':j['samplers'][t['sampler']]if 'sampler'in t else None,'image':{k:v for k,v in im.items()if k!='bufferView'},'rawImageSha':sha(d),'rawImageBytes':len(d)}
        return tcache[i]
    def resolve_mat(x,parent_key=''):
        if isinstance(x,list):return [resolve_mat(v,parent_key)for v in x]
        if not isinstance(x,dict):return x
        if 'index'in x and parent_key.lower().endswith('texture'):
            return {**{k:resolve_mat(v,k)for k,v in x.items()if k!='index'},'resolvedTexture':texture(x['index'])}
        return {k:resolve_mat(v,k)for k,v in x.items()}
    def mat(i):
        if i not in mcache:mcache[i]=resolve_mat(j['materials'][i])
        return mcache[i]
    def mesh(i):
        if i not in meshcache:
            m=j['meshes'][i];ps=[]
            for p in m['primitives']:
                z={k:v for k,v in p.items()if k not in ('attributes','indices','material','targets')}
                z['attributes']={k:acc(v)for k,v in p['attributes'].items()}
                if 'indices'in p:z['indices']=acc(p['indices'])
                if 'material'in p:z['material']=mat(p['material'])
                if 'targets'in p:z['targets']=[{k:acc(v)for k,v in t.items()}for t in p['targets']]
                ps.append(z)
            meshcache[i]={**{k:v for k,v in m.items()if k!='primitives'},'primitives':ps}
        return meshcache[i]
    def node_tree(i):
        n=ns[i];z={k:v for k,v in n.items()if k not in ('children','mesh')}
        need(not any(k in n for k in ('skin','camera')),'unexpected fixture/ceiling node linkage')
        if 'mesh'in n:z['mesh']=mesh(n['mesh'])
        if 'children'in n:z['children']=[node_tree(c)for c in n['children']]
        return z
    def chain(i):
        a=[]
        while i in parents:
            i=parents[i];n=ns[i];a.append({k:n[k]for k in ('matrix','translation','rotation','scale')if k in n})
        return a
    def tally(t):
        n=1;p=0;a=0;tri=0;lines=0
        if 'mesh'in t:
            for q in t['mesh']['primitives']:
                p+=1;a+=len(q['attributes'])+('indices'in q)
                count=q.get('indices',q['attributes']['POSITION'])['metadata']['count'];mode=q.get('mode',4)
                if mode==4:need(count%3==0,'triangle count');tri+=count//3
                elif mode==1:need(count%2==0,'line count');lines+=count//2
                else:raise ValueError('primitive mode')
        for c in t.get('children',[]):
            rn,rp,ra,rt,rl=tally(c);n+=rn;p+=rp;a+=ra;tri+=rt;lines+=rl
        return n,p,a,tri,lines
    rows={}
    for i,node in enumerate(ns):
        e=node.get('extras',{});typ='fixture'if node.get('name','').startswith('Imported_')else 'ceiling'if e.get('selectableType')=='ceiling'else None
        if typ is None:continue
        id=e.get('selectableId');need(isinstance(id,str)and id not in rows,'unique source fixture/ceiling identity')
        t=node_tree(i);counts=tally(t);rows[id]={'type':typ,'fingerprint':sha(canon({'ancestorTransforms':chain(i),'tree':t})),'nodeCount':counts[0],'primitiveCount':counts[1],'attributeAccessorOccurrences':counts[2],'directedTriangles':counts[3],'lineSegments':counts[4]}
    need(sum(x['type']=='fixture'for x in rows.values())==34 and sum(x['type']=='ceiling'for x in rows.values())==1,'explicit roster')
    return h,rows
def main():
    ap=argparse.ArgumentParser();ap.add_argument('a0');ap.add_argument('a0_supervisor');ap.add_argument('b');ap.add_argument('b_supervisor');a=ap.parse_args()
    ah,x=scene(a.a0,a.a0_supervisor,'a0-passive');bh,y=scene(a.b,a.b_supervisor,'b-passive')
    need(set(x)==set(y),'source IDs exact')
    differences=[{'id':k,'a0':x[k],'b':y[k]}for k in sorted(x)if x[k]!=y[k]]
    need(not differences,'non-target raw subtree difference '+str(differences))
    print(json.dumps({'terminal':'EAST_COURT_FIXTURE_CEILING_RAW_NON_TARGET_PASS_ONLY','a0Sha':ah,'bSha':bh,'exact35Subtrees':x,'scope':'ordered local hierarchy and source metadata; ancestor transforms; logical accessor raw bytes; primitives and full resolved material/image/sampler; no world ray appearance/physical claims','otherBuildingBoundaryNonTargetPending':True,'opticalAdmission':False,'rendererAdmission':False,'videoAdmission':False},indent=2))
if __name__=='__main__':main()
