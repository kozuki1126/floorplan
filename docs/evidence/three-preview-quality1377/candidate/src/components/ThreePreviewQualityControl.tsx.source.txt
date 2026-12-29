import {useId} from 'react';

type Mode='editing'|'viewing';
type Lod='fast'|'detailed';
type Renderer='software'|'hardware'|'unknown';
type Phase='ready'|'switching'|'retained';
type Props=Readonly<{interactionMode:Mode;effectiveLod:Lod;rendererClass:Renderer;fixtureCount:number;detailedLodMaximum:number;phase:Phase;onToggle:()=>void}>;
/** Only the label and reachability of the existing screen-preview control.
 * Its pressed state is the existing policy target, not a rendered image or
 * presentation-quality admission. Pending/retained never claim a new frame. */
export function ThreePreviewQualityControl({interactionMode,effectiveLod,rendererClass,fixtureCount,detailedLodMaximum,phase,onToggle}:Props){
 const id=useId(),editing=interactionMode==='editing',software=rendererClass==='software',over=fixtureCount>detailedLodMaximum;
 const disabled=editing||software||over;
 const restriction=editing?'editing':software?'software':over?'fixture-count':'none';
 const target=effectiveLod==='detailed'?'詳細':'軽量';
 const legacyTitle=editing?'編集モードは操作性能を優先し、軽量3D描画に固定されます':software?'この描画環境では高品質を安全に準備できないため、軽量3D表示を継続します':over?`什器${fixtureCount}件のため軽量3D表示へ自動切替`:effectiveLod==='detailed'?'詳細3D表示':'軽量3D表示';
 const state=phase==='switching'?'切替中':phase==='retained'?'前回保持':disabled&&effectiveLod==='detailed'?'状態未確認':editing?'軽量固定':software?'軽量・環境':over?'自動軽量':effectiveLod==='detailed'?'詳細設定':'軽量設定';
 const phaseNote=phase==='switching'?`画面表示を${target}設定へ切替中。新しい描画は未確定です。`:phase==='retained'?'新しい描画を確定できず、前回表示を保持しています。':disabled&&effectiveLod==='detailed'?'画面状態未確認。':`画面表示設定：${target}。`;
 const description=`${phaseNote}${legacyTitle}。画面プレビューのみ。CG・動画出力のレンダリング品質とは別です。`;
 return <>
  <button className={effectiveLod==='detailed'?'icon-tool active':'icon-tool'} type="button"
   data-three-preview-quality-control="" data-preview-quality-phase={phase} data-preview-quality-restriction={restriction}
   aria-label={editing?'3D描画品質、編集モードは軽量描画固定':'3D描画品質'} aria-describedby={id}
   aria-pressed={effectiveLod==='detailed'} aria-busy={phase==='switching'} aria-disabled={disabled} disabled={disabled}
   title={description} onClick={onToggle}
   style={{width:'auto',minWidth:44,minHeight:44,padding:'2px 4px',display:'inline-flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:0,fontSize:10,lineHeight:1.2,whiteSpace:'nowrap',boxSizing:'border-box'}}>
   <span>画面</span><strong style={{fontSize:11}}>{state}</strong>
  </button>
  <span id={id} className="sr-only">{description}</span>
 </>;
}
