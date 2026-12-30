import {createElement as h} from 'react';
import {privateWalkthroughJobEligibilityV1,type JobEligibilityInputV1} from '../lib/privateWalkthroughJobEligibilityV1';

/** Dormant replacement for the V1 reference-only summary, not an additional
 * progress widget. Counts are evidence diagnostics, never percentages. */
const reason={
 'source-unconfirmed':'現在の設計と撮影計画を未照合。',
 'package-preparing':'入力ZIP作成中。映像処理は未実行。',
 'package-required':'今回の入力ZIPが未確認。開き直し後は再照合が必要。',
 'external-receipt-required':'今回のZIPに対応した外部照合を待機。',
 'reference-only-blocked':'照合済み参考資料。元画像は動画に未採用。',
 'reference-cancelled':'中止記録。参考資料のみ保持し、再開は未対応。',
} as const;
export function WalkthroughPrivateJobEligibilityReadoutV1(input:JobEligibilityInputV1){
 const v=privateWalkthroughJobEligibilityV1(input);if(!v)return null;
 const item=(label:string,n:number|null)=>h('div',{key:label},
  h('dt',null,label),h('dd',{style:{margin:0,fontVariantNumeric:'tabular-nums'}},n??'—'));
 return h('section',{'data-role':'private-w5-job-readout-v1','aria-label':'動画制作状況（参考資料）','data-status':v.state},
  h('dl',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(90px,1fr))',gap:6,margin:0}},
   item('予定',v.planned),item('未生成・参考',v.pendingReference),item('元画像',v.stagedOriginalPreview),item('完成確認',v.actualFinishedFrames)),
  h('p',{className:'hint',role:'status'},reason[v.state]+'動画生成・完成確認・実行・再開は未対応。'));
}
