"""Build exact source-only candidate files, never mutate source root.
Input root may be current guarded compatible stage; verify each preimage hash."""
import pathlib,hashlib,difflib,json,sys
P=pathlib.Path;S=P(sys.argv[1]);O=P(sys.argv[2]);assert not O.exists();O.mkdir(parents=True)
H=lambda s:hashlib.sha256(s.encode()).hexdigest()
from pathlib import Path
def rep(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
rows=[]
for f,h in [('src/App.tsx','ae68a2f359519ef15590f9c01e889fc934bbf63c4d1efbc02f051361e232f55b'),('src/components/ExportPanel.tsx','9e0666955065b6abe9a0cc7b79e31369b2a6e08ae3b6e3037bb3d411c8dac1c7'),('src/lib/useWalkthroughSidecarAppSession.ts','15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33')]:
 raw=(S/f).read_bytes();assert hashlib.sha256(raw).hexdigest()==h,(f,'preimage')
 # Exact original line-ending profile retained per file.
 s=raw.decode();nl='\r\n' if b'\r\n'in raw else '\n';x=s.replace('\r\n','\n')
 if f.endswith('useWalkthroughSidecarAppSession.ts'):
  x=rep(x,"const initial=(owner:SidecarOwner):State=>({session:emptyWalkthroughSidecarSession(owner),checked:null,pending:false});","const initial=(owner:SidecarOwner):State=>({session:emptyWalkthroughSidecarSession(owner),checked:null,pending:false});\n/** Read-only reference boundary for the separate export scope. No view lease or mutations. */\nexport function readWalkthroughAcceptedExportReferenceV4(current:Pick<State,'session'|'checked'|'pending'>,expected:FloorplanDocument,epoch:number,liveEpoch:number){\n const record=current.session.record;\n if(liveEpoch!==epoch||current.session.owner.projectId!==expected.project.id||current.session.owner.replacementEpoch!==epoch||current.pending||current.checked!==expected||!record||record.sourceState!=='current')return null;\n return {record,checkedDocument:expected};\n}")
  anchor=' const session=reconcileWalkthroughSidecarSession(state.session,owner);' 
  block=""" /** Read-only export reference, deliberately separate from the view editing lease.
  * Source hash is rederived by the production package after this exact reference check. */
 const readAcceptedExportReference=useCallback((expected:FloorplanDocument,epoch:number)=>{
  return readWalkthroughAcceptedExportReferenceV4(stateRef.current,expected,epoch,replacementRef.current);
 },[replacementRef]);
"""
  x=rep(x,anchor,block+anchor)
  x=rep(x,"notice:sameOwner?state.notice:undefined,onLoad,onSave,onClear,onApplyEdit};","notice:sameOwner?state.notice:undefined,onLoad,onSave,onClear,onApplyEdit,readAcceptedExportReference};")
 elif f.endswith('App.tsx'):
  anchor="import { useWalkthroughSidecarAppSession } from './lib/useWalkthroughSidecarAppSession';"
  x=rep(x,anchor,anchor+"\nimport {canStartWalkthroughAwareThreeExportV4,createWalkthroughPackageBridgeV4,useWalkthroughPackageExportV4} from './lib/useWalkthroughPackageExportV4';")
  x=rep(x,"  const [pendingThreeExports, setPendingThreeExports] = useState(0);","  const [pendingThreeExports, setPendingThreeExports] = useState(0);\n  const [walkthroughPackageBridge]=useState(createWalkthroughPackageBridgeV4);")
  x=rep(x,"const requestThreeExport = useCallback(async (kind: 'glb' | 'png', cgOptions?: CgGlbExportOptions, cgOwner?: HistoryState): Promise<Blob> => {","const requestThreeExport = useCallback(async (kind: 'glb' | 'png', cgOptions?: CgGlbExportOptions, cgOwner?: HistoryState, walkthroughToken?:object): Promise<Blob> => {\n    if(!canStartWalkthroughAwareThreeExportV4(walkthroughPackageBridge,walkthroughToken))throw new Error('制作素材の出力中です');")
  x=rep(x,"    setPendingThreeExports((current) => current + 1);","    walkthroughPackageBridge.inFlight++;\n    setPendingThreeExports((current) => current + 1);")
  x=rep(x,"      if (appMountedRef.current) setPendingThreeExports((current) => Math.max(0, current - 1));","      walkthroughPackageBridge.inFlight=Math.max(0,walkthroughPackageBridge.inFlight-1);\n      if (appMountedRef.current) setPendingThreeExports((current) => Math.max(0, current - 1));")
  x=rep(x,"  }, [acquireThreeExportHandle]);","  }, [acquireThreeExportHandle,walkthroughPackageBridge]);")
  anchor='  // One SAR350 case preview: ephemeral view state, independent from checkout/NKB and history.'
  block="""  const walkthroughPackageLiveGuard=useCallback((expected:object,epoch:number,levelId:string)=>appMountedRef.current&&presentRef.current===expected&&walkthroughReplacementRef.current===epoch&&activeLevelIdRef.current===levelId&&frontageAuthoringLiveRef.current.rightTab==='export'&&!frontageAuthoringLiveRef.current.topologyPending&&!gestureBaseRef.current&&!tenantConceptActiveRef.current,[]);
  const requestWalkthroughPackageProducer=useCallback((options:CgGlbExportOptions,expected:object,token:object)=>{
    if(presentRef.current!==expected)return Promise.reject(new Error('CG用GLBの設計が変更されました'));
    return requestThreeExport('glb',options,presentRef.current,token);
  },[requestThreeExport]);
  const walkthroughPackage=useWalkthroughPackageExportV4({document:documentValue,historyOwner:history.present,replacementEpoch:walkthroughReplacementEpoch,activeLevelId:resolvedActiveLevelId,
    scopeAllowed:viewMode==='three'&&(viewSettings.template==='presentation'||viewSettings.template==='walkthrough')&&rightTab==='export'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!topologyPending&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent,
    acceptedRecord:walkthroughSidecar.session.record,acceptedPending:walkthroughSidecar.pending,readAccepted:walkthroughSidecar.readAcceptedExportReference,stillLive:walkthroughPackageLiveGuard,bridge:walkthroughPackageBridge,requestProducer:requestWalkthroughPackageProducer});
"""
  x=rep(x,anchor,block+anchor)
  x=rep(x,"requestThreePng={requestThreePng} onImport={handleImport} />","requestThreePng={requestThreePng} walkthroughPackage={walkthroughPackage} onImport={handleImport} />")
 else:
  x=rep(x,"  onImport: (raw: string) => boolean | Promise<boolean>;","  onImport: (raw: string) => boolean | Promise<boolean>;\n  walkthroughPackage?: {show:boolean;ready:boolean;requestPackage:()=>Promise<string>};")
  x=rep(x,"requestCgGlb, requestThreePng, onImport }: ExportPanelProps)","requestCgGlb, requestThreePng, onImport, walkthroughPackage }: ExportPanelProps)")
  x=rep(x,"  const [busy, setBusy] = useState<string | null>(null);","  const [busy, setBusy] = useState<string | null>(null);\n  const walkthroughBusyRef=useRef(false),ordinaryOutputRef=useRef(0);")
  x=rep(x,"    if (busy) return;\n    if(!recoveryOwn)","    if (busy||walkthroughBusyRef.current) return;\n    if(!recoveryOwn)")
  x=rep(x,"    setBusy(label);\n    setMessage(null);\n    try {","    setBusy(label);\n    setMessage(null);\n    ordinaryOutputRef.current++;\n    try {")
  x=rep(x,"    } finally {\n      setBusy(null);\n    }\n  };\n\n  const items:","    } finally {\n      ordinaryOutputRef.current=Math.max(0,ordinaryOutputRef.current-1);\n      setBusy(null);\n    }\n  };\n  const requestWalkthroughInput=async()=>{\n    if(!walkthroughPackage?.ready||busy||walkthroughBusyRef.current||ordinaryOutputRef.current!==0)return;\n    walkthroughBusyRef.current=true;setBusy('制作素材ZIP');setMessage(null);\n    try{recovery.invalidate();setMessage({text:await walkthroughPackage.requestPackage(),tone:'success'});}\n    catch(error){setMessage({text:error instanceof Error?error.message:'制作素材ZIPの出力に失敗しました',tone:'error'});}\n    finally{walkthroughBusyRef.current=false;setBusy(null);}\n  };\n\n  const items:")
  anchor="        <ArchitecturalOpeningNativePdfDownload document={doc}"
  block="""        {walkthroughPackage?.show&&<details className="panel-disclosure" data-role="walkthrough-input-package-v4">
          <summary style={{minHeight:44}} onKeyDown={event=>{if(event.code==='Space')event.stopPropagation();}}><span>制作素材ZIP（参考）</span><span className="disclosure-summary-value">未レンダー</span></summary>
          <div className="panel-disclosure-content"><button type="button" className="secondary wide" style={{minHeight:44}} disabled={busy!==null||!walkthroughPackage.ready} aria-busy={busy==='制作素材ZIP'} onClick={requestWalkthroughInput}>{busy==='制作素材ZIP'?'書き出し中…':'CG・撮影計画をまとめる'}</button><p className="hint">{walkthroughPackage.ready?'標準白天井・照合用源データ・CG素材のみ。動画未生成。':'現在の撮影計画を確認してください。'}</p></div>
        </details>}
"""
  x=rep(x,anchor,block+anchor)
 if nl=='\r\n':x=x.replace('\n',nl)
 target=O/f;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(x.encode());rows.append({'path':f,'preSha':h,'postSha':H(x)})
for f in ['useWalkthroughPackageExportV4.ts']:
 target=O/'src/lib'/f;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes((P(__file__).parent/f).read_bytes());rows.append({'path':'src/lib/'+f,'preSha':None,'postSha':hashlib.sha256(target.read_bytes()).hexdigest()})
(O/'manifest.json').write_text(json.dumps({'terminal':'SOURCE_ONLY_APP_HOOK_CANDIDATE_NOT_EXECUTED','sourceRoot':str(S),'rows':rows,'ordinaryExportPayloadImplementationChanged':False,'scope':'explicit W5 V4 optional input package only, no runtime adoption'},indent=2)+'\n')
print(json.dumps(rows,indent=2))
