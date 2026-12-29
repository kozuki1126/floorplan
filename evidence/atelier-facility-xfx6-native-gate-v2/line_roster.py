from raw_reader import Raw,sha,canon,fail
def roster(g):
 seen=[]; rows=[]
 def walk(i,path,owner):
  fail(i not in seen,'unique scene traversal');seen.append(i)
  n=g.nodes[i];u=n.get('extras',{})
  if 'selectableId' in u:owner=[u.get('selectableType'),u['selectableId']]
  if 'mesh' in n:
   for k,p in enumerate(g.j['meshes'][n['mesh']]['primitives']):
    if p.get('mode',4)==4:continue
    fail(p.get('mode')==1 and set(p)=={'mode','attributes','material'} and set(p['attributes'])=={'POSITION'},'only historical wall edges mode1 with single POSITION and no indices')
    fail(owner and owner[0]=='wall' and not n.get('children') and n.get('name') is None,'existing wall outline owner')
    a=g.j['accessors'][p['attributes']['POSITION']];fail(a['componentType']==5126 and a['type']=='VEC3' and a['count']==24,'24 exact historical line positions')
    rows.append({'childSlotPath':path,'primitiveSlot':k,'owner':owner,'mode':1,'positionCount':24,'segmentCount':12,'resolvedMeshNodeSha':sha(canon(g.node(i)).encode())})
  for k,c in enumerate(n.get('children',[])):walk(c,path+[k],owner)
 fail(g.j['scenes']==[{'name':'AuxScene','nodes':[0]}],'exact scene root grammar')
 walk(0,[],None);fail(len(seen)==len(g.nodes),'all nodes reachable')
 return rows
