"""Independent source-only board groups from exact current DINING128_B_ONLY native ray replay."""
import numpy as np,json,hashlib,pathlib,sys
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();base=P(__file__).resolve().parent;out=P(sys.argv[1]);s=json.loads((out/'source-base-receipt.json').read_text());d=json.loads((base/'diagnosis.json').read_text())
assert H(base/'diagnosis.json')=='815e09a9078e2b276390dd3c0ec689f8e81c91b83376a876846b87d113b5e8db' and d['terminal']=='PASS_BOARDREAD1_SOURCE_FREQUENCY_DIAGNOSIS_ONLY'
assert s['terminal']=='HOLD_Q1_SOURCE_ROLE_GEOMETRY' and s['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True}
z=np.load(out/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in s['sourceFieldsSHA'].items())
xy=z['floorXY'].astype(float);m=(z['role-floor']>0)&(xy[:,:,1]<8.25)&(xy[:,:,0]>0)&(xy[:,:,1]>0);assert int(m.sum())==132778
ap=P('/tmp/cafe-oak-FOH-FIGURE1-prereg');assert H(ap/'atlas.py')=='13981710cae0f7a4f11a04c4c1b53bc6aa7c438917e93bd8ea0974c23cb69c36';sys.path.insert(0,str(ap));import atlas
assert atlas.digest()=='a8ed93b612761e067a9c6992f3b216b359baa636dced41069ef132db9b971854'
sy,sx=np.where(m);xw,yw=xy[sy,sx].T;at=np.concatenate(list(atlas.chunks()))[:,:,:3];fx=xw/.005-.5;fy=yw/.005-.5;ix=np.floor(fx).astype(int);iy=np.floor(fy).astype(int);tx=fx-ix;ty=fy-iy
def sample(dx,dy):return at[np.clip(iy+dy,0,1649),np.clip(ix+dx,0,1799)]
bil=(1-ty[:,None])*((1-tx[:,None])*sample(0,0)+tx[:,None]*sample(1,0))+ty[:,None]*((1-tx[:,None])*sample(0,1)+tx[:,None]*sample(1,1));v=bil@np.array([.2126,.7152,.0722]);r=np.floor(yw/.15).astype(int);groups=[];fields={'foh':m.astype('u1')};pooled={'bright':np.zeros_like(fields['foh']),'dark':np.zeros_like(fields['foh'])}
for row in np.unique(r):
 ix=np.flatnonzero(r==row);seam=atlas.rows[int(row)]['targetSeamPx']/512*1.8;n=np.floor((xw[ix]-seam)/1.8).astype(int);u=xw[ix]-seam-n*1.8;vv=yw[ix]-row*.15
 for board in np.unique(n):
  k=(n==board)&(u>=.05)&(u<=1.75)&(vv>=.03)&(vv<=.12)
  if k.sum()<100:continue
  ids=ix[k];mask=np.zeros((720,1280),'u1');mask[sy[ids],sx[ids]]=1;mean=float(v[ids].mean());cl='bright'if mean>=1.06 else'dark'if mean<=.94 else'neutral'
  g={'row':int(row),'board':int(board),'pixels':int(k.sum()),'sourceMeanMultiplierY':mean,'sourceMultiplierStd':float(v[ids].std()),'sourceMaskSHA':hashlib.sha256(mask.tobytes()).hexdigest(),'class':cl};groups.append(g)
  if cl!='neutral':
   key=f'{cl}-{row}-{board}';fields[key]=mask;assert not (pooled[cl]&mask).any();pooled[cl]|=mask
# All 103 source groups exactly equal prior source-only diagnosis; 38 scored masks and both pooled groups.
assert groups==d['existingFIGURE1BoardGroupSupport']['groups'] and len(groups)==103 and sum(x['class']=='bright'for x in groups)==19 and sum(x['class']=='dark'for x in groups)==19
assert not(pooled['bright']&pooled['dark']).any();fields.update(pooled);np.savez_compressed(out/'board-masks.npz',**fields)
res={'terminal':'PASS_BOARDREAD1_EXACT_38_SOURCE_GROUPS','sourceRoleMaskSHA':H(out/'source-base-masks.npz'),'sourceRoleReceiptSHA':H(out/'source-base-receipt.json'),'boardMaskSHA':H(out/'board-masks.npz'),'fieldSHA':{k:hashlib.sha256(v.tobytes()).hexdigest()for k,v in fields.items()},'groups':groups,'scoredGroups':38,'pooledPixels':{k:int(v.sum())for k,v in pooled.items()},'fohPixels':int(m.sum()),'scope':'current exact accepted DINING128_B_ONLY source, no candidate pixels'}
(out/'board-mask-receipt.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps({k:v for k,v in res.items()if k not in ('groups','fieldSHA')},indent=2))
