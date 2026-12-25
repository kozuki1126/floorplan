import { useEffect, useRef, useState } from 'react';
import { runGeometryReference, type GeometryReferenceAdmission, type GeometryReferenceReceipt, type GeometryReferenceRequest } from '../lib/fixtureGeometryInspection';

type InspectionState={request:GeometryReferenceRequest;phase:'checking'|'cancelled'|'failed'|'matched';receipt?:GeometryReferenceReceipt;reason?:string};
const sameRequest=(a:GeometryReferenceRequest|null,b:GeometryReferenceRequest|null)=>Boolean(a&&b&&a.key===b.key&&a.state===b.state);
const mm=(value:number)=>String(Number(value.toFixed(3)));

/** Volatile, explicit selected-item CPU verification. No model or viewport mutation. */
export function FixtureGeometryInspectionCard({admission,contextBlock}:{admission:GeometryReferenceAdmission;contextBlock:string|null}){
  const request=admission.status==='eligible'&&!contextBlock?admission.request:null;
  const liveRequest=useRef<GeometryReferenceRequest|null>(request);liveRequest.current=request;
  const controller=useRef<AbortController|null>(null);
  const [state,setState]=useState<InspectionState|null>(null);
  const shown=request&&state&&sameRequest(request,state.request)?state:null;
  useEffect(()=>{
    setState(null); // A blocked/changed request cannot revive a prior receipt.
    return ()=>{controller.current?.abort();controller.current=null;};
  },[request?.key,request?.state]);
  if(admission.status==='unsupported')return null;
  const blocked=admission.status==='blocked'?admission.reason:contextBlock;
  const check=()=>{
    if(!request||controller.current)return;
    const abortController=new AbortController();
    controller.current=abortController;
    const isCurrent=()=>controller.current===abortController&&!abortController.signal.aborted&&sameRequest(liveRequest.current,request);
    setState({request,phase:'checking'});
    void runGeometryReference(request,abortController.signal,isCurrent).then(receipt=>{
      if(isCurrent())setState({request,phase:'matched',receipt});
    }).catch(error=>{
      if(isCurrent())setState({request,phase:'failed',reason:error instanceof Error?error.message:'実GLBの確認に失敗しました'});
    }).finally(()=>{if(controller.current===abortController)controller.current=null;});
  };
  const cancel=()=>{
    if(!request||!controller.current)return;
    controller.current.abort();controller.current=null;
    setState({request,phase:'cancelled'});
  };
  return <div className="model-reference-detail-body" aria-label="実GLB形状の独立確認" style={{display:'grid',gap:6}}>
    <p className="model-reference-scope">登録Near GLBの実データ・寸法・材質構成を確認。フロア3Dの現在表示・描画確認とは別です。</p>
    {blocked?<small role="status" data-geometry-reference-status="blocked">{blocked}</small>:<>
      <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
        <button type="button" className="secondary" disabled={shown?.phase==='checking'} onClick={check}>登録GLB実形状を確認</button>
        {shown?.phase==='checking'&&<button type="button" className="secondary" onClick={cancel}>確認を中止</button>}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true" data-geometry-reference-status={shown?.phase??'unchecked'}>
        {shown?.phase==='checking'?'実GLB形状を照合中…':shown?.phase==='cancelled'?'確認を中止しました':shown?.phase==='failed'?'確認未成立：'+shown.reason:shown?.phase==='matched'?'実GLB形状・材質構成照合済（Near）':'実GLB本体は未確認'}
      </div>
      {shown?.phase==='matched'&&shown.receipt&&<div className="model-reference-detail-body">
        <span>実外形 W{mm(shown.receipt.widthMm)} × D{mm(shown.receipt.depthMm)} × H{mm(shown.receipt.heightMm)} mm</span>
        <span>原点下端Y {mm(shown.receipt.minYMm)} mm・実測許容差 ±1 mm</span>
        <span>Near v{shown.receipt.revision}・{shown.receipt.meshCount}メッシュ・{shown.receipt.triangleCount}三角形</span>
        <span>SHA256 <code style={{overflowWrap:'anywhere'}}>{shown.receipt.sha256}</code></span>
        <small>照合時間 {Math.round(shown.receipt.elapsedMs)} ms</small>
      </div>}
    </>}
    <small className="model-reference-scope">描画・全景への反映・実機能・現物・施工は認証しません。図面・出力・履歴の変更なし。</small>
  </div>;
}
