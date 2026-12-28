"""Source-only A0 dirty-coordinate risk witness: NOT actual browser interaction or commit."""
from pathlib import Path
import hashlib,json,sys
A=Path(sys.argv[1]) if len(sys.argv)==2 else Path('/tmp/opening-pair-private-ui-1314-v3-private')
assert len(sys.argv)<=2
H=lambda b:hashlib.sha256(b).hexdigest()
paths={'src/AppFloorPointPilot.tsx':'cb0edda791e4cb01a800876727167f019e54415ba29f25fc69aa044beac1b24e','src/components/Editor2DFloorPointPilot.tsx':'817804b89555dad547c0169654ba49f9f878a378ef886167d2c9451a56d444f0','src/components/FloorPointPlacementPilotControls.tsx':'d3f3011ef2e97bc54d40a9060fb40f18f838f8a22607f9c34ca43cacc93ceddc'}
inv={}
for f in (A/'src').rglob('*'):
 assert not f.is_symlink()
 if f.is_file():inv[f.relative_to(A).as_posix()]=[f.stat().st_size,H(f.read_bytes())]
fp=H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(inv.items())).encode());assert [len(inv),fp]==[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795']
for n,h in paths.items():assert H((A/n).read_bytes())==h
app=(A/'src/AppFloorPointPilot.tsx').read_text();editor=(A/'src/components/Editor2DFloorPointPilot.tsx').read_text();controls=(A/'src/components/FloorPointPlacementPilotControls.tsx').read_text()
witness={
 'localNumericStateOnly':"const [x,setX]=useState(''),[y,setY]=useState('');"in controls and 'onChange={e=>setX(e.target.value)}'in controls and 'onChange={e=>setY(e.target.value)}'in controls,
 'panelExactShown':"const exactShown=!!session.point&&currentX===session.point.xDeciMm&&currentY===session.point.yDeciMm;"in controls and 'disabled={!session.chosen||!exactShown||session.result?.ok!==true||session.result.ghost.rotation!==session.rotation}'in controls,
 'canvasEnterOldGhostGate':"if(key==='Enter'){if(floorPointPilot.chosen&&floorPointPilot.result?.ok===true)floorPointPilot.onConfirm();return;}"in editor,
 'appCommitGuard':"if(!draft||!draft.chosen||draft.result?.ok!==true||draft.result.ghost.rotation!==draft.rotation||!floorPointCurrent(draft,live)||floorPointPending.current){floorPointCancel();return;}"in app,
 'appDispatchExists':"dispatch({type:'commitFloorPointPilot',requestId,expectedHistory:draft.owner,epoch:draft.lease.epoch,lease:draft.lease,shown:draft.result,fixtureId});"in app,
 'numericDirtyAbsentFromSessionAndApp':all('numericDirty'not in s for s in (app,editor,controls)),
 'nativeCommitSourceSeparate':'function historyReducer('in app and "if(action.type==='commitFloorPointPilot')"in app
}
assert all(witness.values())
# Symbolic evaluation of the exact matched booleans for ONE reachable-looking state.
# This is not proof that a physical/browser event path reaches that state.
chosen=True;priorGhostValid=True;headingMatches=True;leaseCurrent=True;pending=False;exactShown=False
panelEnabled=chosen and exactShown and priorGhostValid and headingMatches
canvasWouldCall=chosen and priorGhostValid
appGuardWouldPermit=chosen and priorGhostValid and headingMatches and leaseCurrent and not pending
assert not panelEnabled and canvasWouldCall and appGuardWouldPermit
print(json.dumps({'terminal':'A0_DIRTY_NUMERIC_GUARD_SOURCE_ASYMMETRY_ONLY','source':[len(inv),fp],'paths':paths,'sourceWitnesses':witness,'symbolicInputs':{'chosen':chosen,'priorGhostValid':priorGhostValid,'headingMatches':headingMatches,'leaseCurrent':leaseCurrent,'pending':pending,'localExactShown':exactShown},'symbolicResult':{'panelEnabled':panelEnabled,'canvasWouldCallConfirmation':canvasWouldCall,'appGuardWouldPermit':appGuardWouldPermit},'actualEventExecution':False,'actualCommitObserved':False,'actualBrowserAdmission':False,'nativeMutation':False,'publicActivation':False,'scope':'Static source anchors and symbolic evaluation only. Browser reachability, stale placement reproduction and candidate event behavior remain to be independently verified.'},indent=2))
