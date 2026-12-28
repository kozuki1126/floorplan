"""Pure CG-only TREC apron material-continuity derivative; 48 original triangles only, no native/registry."""
import json,hashlib,pathlib,struct,argparse,copy
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
SRC='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
AUDIT_GIT='37f93c0c1b6ef518a2df50ad9329560b0f2c2916'
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));i=12;cs={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in cs and n%4==0 and i+n<=len(b);cs[k]=b[i:i+n];i+=n
 assert i==len(b) and set(cs)=={b'JSON',b'BIN\0'}
 return json.loads(cs[b'JSON']),cs[b'BIN\0']
def emit(j,b):
 x=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();x+=b' '*(-len(x)%4);assert len(b)%4==0
 return struct.pack('<4sII',b'glTF',2,28+len(x)+len(b))+struct.pack('<I4s',len(x),b'JSON')+x+struct.pack('<I4s',len(b),b'BIN\0')+b
def ix(j,b,i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['type']=='SCALAR' and a['componentType']==5123 and v.get('byteStride',2)==2
 return struct.unpack_from('<'+'H'*a['count'],b,v.get('byteOffset',0)+a.get('byteOffset',0))
def derivative(raw,audit):
 assert H(raw)==SRC and gitsha(audit)==AUDIT_GIT
 r=json.loads(audit);assert r['sourceSceneSha']==SRC and r['apronSourceTriangleIndices']==list(range(48))and r['frameOtherTriangles']==760 and len(r['apronTopFixedPatches'])==6
 j,BIN=parse(raw);q=copy.deepcopy(j);node=j['nodes'][1029];assert node['name']=='Batch_Satin_steel_frame_and_round_legs' and node['mesh']==964 and [i for i,n in enumerate(j['nodes'])if n.get('mesh')==964]==[1029]
 orig=j['meshes'][964]['primitives'];assert len(orig)==1 and orig[0]['material']==218 and orig[0]['indices']==3719 and orig[0]['attributes']==dict(POSITION=3717,NORMAL=3718)
 assert j['nodes'][1030]['mesh']==965 and j['meshes'][965]['primitives'][0]['material']==219
 idx=ix(j,BIN,3719);a=j['accessors'][3719];assert len(idx)==2424 and a['count']==2424 and a.get('byteOffset',0)==0 and a['bufferView']==3719
 assert j['materials'][218]['name']=='Satin steel frame and round legs' and j['materials'][219]['name']=='Satin SUS430 worktop reference'
 pri=[];newi=[]
 for lo,hi,mi in [(0,144,219),(144,2424,218)]:
  z=copy.deepcopy(a);vals=idx[lo:hi];z['count']=len(vals);z['byteOffset']=lo*2;z['min']=[min(vals)];z['max']=[max(vals)]
  ind=len(q['accessors']);q['accessors'].append(z);p=copy.deepcopy(orig[0]);p['indices']=ind;p['material']=mi;pri.append(p);newi.append(ind)
 q['meshes'][964]['primitives']=pri
 b=emit(q,BIN);d,b2=parse(b);assert d==q and BIN==b2
 assert ix(d,b2,newi[0])+ix(d,b2,newi[1])==idx and len(ix(d,b2,newi[0]))==144 and len(ix(d,b2,newi[1]))==2280
 assert d['meshes'][964]['primitives'][0]['attributes']==d['meshes'][964]['primitives'][1]['attributes']==orig[0]['attributes']
 # Restore only the exact explicit changed primitive and remove two appended accessors; entire semantic JSON must return to frozen source.
 d['meshes'][964]['primitives']=copy.deepcopy(orig);d['accessors']=d['accessors'][:-2];assert d==j
 return b,dict(terminal='PASS_PURE_TREC_APRON_EXISTING_SUS430_MATERIAL_CONTINUITY_ONLY',sourceRawSHA256=SRC,sourceAuditGit=AUDIT_GIT,candidateSHA256=H(b),sourceBytes=len(raw),candidateBytes=len(b),rawBinSame=True,rawBinSHA256=H(BIN),sourceMeshNode=1029,sourceMeshIndex=964,originalFrameTriangles=808,apronSelectedIndices=list(range(48)),apronTriangleCount=48,otherFrameTriangleCount=760,oldMat=218,newMat=219,newIndexAccessors=newi,originalIndexByteRanges=[[0,288],[288,4848]],existingPositionNormalAccessorIndices=[3717,3718],existingAllMaterialsUnchanged=True,allOtherSourceFieldsExact=True,sourceDimensionsUnchanged=True,scope='CG-only same existing source worktop material assigned to four authored folded apron boxes; manufacturer SUS430/source folded appearance qualitative, precise finish not calibrated; no real product modification or native/ordinary export, no render, no physical support/hygiene/electrical/safety claim.')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--raw',type=P,required=True);p.add_argument('--audit',type=P,required=True);p.add_argument('--output',type=P);p.add_argument('--explicit-cg-only',action='store_true');a=p.parse_args();b,r=derivative(a.raw.read_bytes(),a.audit.read_bytes())
 if a.output:assert a.explicit_cg_only and not a.output.exists()and a.output.resolve()!=a.raw.resolve();a.output.write_bytes(b);assert H(a.output.read_bytes())==r['candidateSHA256']
 print(json.dumps(r,ensure_ascii=False,indent=2))
