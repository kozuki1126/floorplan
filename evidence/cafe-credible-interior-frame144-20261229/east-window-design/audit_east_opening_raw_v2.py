#!/usr/bin/env python3
"""Independent new owner GLB audit. Read only; capture stdout, no rendering."""
import argparse,hashlib,json,struct,math
from pathlib import Path
import numpy as np
def sha(b):return hashlib.sha256(b).hexdigest()
def need(ok,msg):
    if not ok:raise ValueError(msg)
HOST='wall-fictional-cafe-east-court-v1-fixed-window-host'
CENTERS=(3800,5031,6469,7906,9344,10781)
IDS=[f'opening-fictional-cafe-east-court-v1-fixed-{i:02}'for i in range(1,7)]
FRONT=['opening-fictional-cafe-morning-light-left','opening-fictional-cafe-morning-light-right']
def rawscene(p):
    data=Path(p).read_bytes();magic,ver,n=struct.unpack_from('<III',data,0);need(magic==0x46546c67 and ver==2 and n==len(data),'GLB-header')
    ln,tag=struct.unpack_from('<II',data,12);need(tag==0x4e4f534a,'JSON');j=json.loads(data[20:20+ln]);k,bt=struct.unpack_from('<II',data,20+ln);need(bt==0x004e4942 and 28+ln+k==len(data),'BIN');buf=data[28+ln:]
    return j,buf,sha(data)
def audit(path,new):
    j,buf,fsha=rawscene(path);nodes=j['nodes'];parent={}
    for i,n in enumerate(nodes):
        for ch in n.get('children',[]):
            need(ch not in parent,'duplicate-parent');parent[ch]=i
    wm={}
    def world(i):
        if i not in wm:
            n=nodes[i];need(not any(k in n for k in ('translation','rotation','scale')),'expected-matrix-only-modern-export')
            m=np.array(n.get('matrix',np.eye(4).flatten().tolist())).reshape(4,4).T
            wm[i]=world(parent[i])@m if i in parent else m
        return wm[i]
    def descendants(i):
        yield i
        for ch in nodes[i].get('children',[]):yield from descendants(ch)
    def accessor(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];need('sparse'not in a and v.get('buffer',0)==0,'dense buffer')
        ct={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];sz=np.dtype(ct).itemsize
        d={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];stride=v.get('byteStride',d*sz)
        off=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.ndarray((a['count'],d),dtype=ct,buffer=buf,offset=off,strides=(stride,sz)).copy()
    def geom(i):
        n=nodes[i];result=[]
        for p in j['meshes'][n['mesh']]['primitives']:
            need(p.get('mode',4)==4,'window surface triangles')
            pos=accessor(p['attributes']['POSITION'])
            idx=accessor(p['indices']).ravel()if 'indices'in p else np.arange(len(pos));need(len(idx)%3==0,'indices')
            pts=(world(i)@np.c_[pos,np.ones(len(pos))].T).T[:,:3]
            result.append((pts,idx,j['materials'][p['material']]))
        need(len(result)==1,'single primitive');return result[0]
    def opening(id):
        rows=[i for i,n in enumerate(nodes)if n.get('extras',{}).get('sourceOpeningId')==id and n.get('extras',{}).get('exteriorOpeningPlan') is True]
        need(len(rows)==1,'single exterior group '+id);g=rows[0];e=nodes[g]['extras'];need(e['openingKind']=='window'and e['openingOperation']=='fixed'and e['exteriorOpeningSource']=='authored','native fixed owner')
        sels=[i for i in descendants(g)if nodes[i].get('extras',{}).get('selectableType')=='opening'and nodes[i].get('extras',{}).get('selectableId')==id]
        need(len(sels)==1,'single selection group '+id)
        meshes=[i for i in descendants(sels[0])if 'mesh'in nodes[i]];need(len(meshes)==5,'pane+4 frame '+id)
        rec=[]
        for i in meshes:
            q,ix,m=geom(i);rec.append({'node':i,'min':q.min(0).tolist(),'max':q.max(0).tolist(),'tris':len(ix)//3,'worldDirectedPositionSha':sha(q[ix].astype('<f8').tobytes()),'material':m})
        pane=[x for x in rec if x['material'].get('alphaMode')=='BLEND'and 'KHR_materials_transmission'in x['material'].get('extensions',{})]
        need(len(pane)==1,'single authored glass pane')
        need(sum(x['tris'] for x in rec)==60,'five boxes 12 triangles each')
        return {'id':id,'owner':e,'pane':pane[0],'meshes':rec}
    front=[opening(id)for id in FRONT]
    east=[]
    if new:
        concepts=[i for i,n in enumerate(nodes)if n.get('extras',{}).get('facadeRole')=='glazing'and n.get('extras',{}).get('footprintRingEdgeIndex')==1 and 'mesh'in n]
        need(not concepts,'no east conceptual glazing')
        for id,c in zip(IDS,CENTERS):
            a=opening(id);e=a['owner'];need(e['sourceWallId']==HOST and e['openingWidthMm']==900 and e['openingHeightMm']==1400 and e['shellEdgeIndex']==1,'native ownership '+id)
            for p in ('gapStart','gapEnd'):need(abs(e[p]['x']-9)<=1e-9,'east host x')
            need(sorted(round(e[p]['y']*1000)for p in ('gapStart','gapEnd'))==[c-450,c+450],'exact rough station')
            pane=a['pane'];wantmin=[4.5-.0144,.65,(c-450)/1000-5.75];wantmax=[4.5+.0144,2.05,(c+450)/1000-5.75]
            need(np.max(np.abs(np.array(pane['min'])-wantmin))<=1e-6 and np.max(np.abs(np.array(pane['max'])-wantmax))<=1e-6,'independent world pane XYZ '+id)
            need(pane['material']==front[0]['pane']['material'],'actual native glass source same existing window (no optical equivalence claim)')
            east.append(a)
    return {'glbSha':fsha,'front':front,'east':east}
def without_node(x):
    if isinstance(x,list):return [without_node(v)for v in x]
    if isinstance(x,dict):return {k:without_node(v)for k,v in x.items()if k!='node'}
    return x
def main():
    ap=argparse.ArgumentParser();ap.add_argument('a0');ap.add_argument('b');args=ap.parse_args()
    a=audit(args.a0,False);b=audit(args.b,True)
    # Only stable existing window groups, geometry and actual material rows. Full non-target fixture and
    # layout comparisons separate from this narrow source opening check.
    need(without_node(a['front'])==without_node(b['front']),'existing native front windows exact')
    print(json.dumps({'terminal':'EAST_COURT_RAW_OPENING_GEOMETRY_ONLY','a0':a,'b':b,'newSixOwnedNativePanes':True,'newEastConceptualPaneCount':0,'existingFrontExact':True,'physicalOpeningVoidRaysPending':True,'fullFixtureNonTargetAuditPending':True,'opticalRendererAdmission':False,'videoAdmission':False},indent=2))
if __name__=='__main__':main()
