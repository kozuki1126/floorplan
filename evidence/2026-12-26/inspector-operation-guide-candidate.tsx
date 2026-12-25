/** Presentation-only disclosure for the existing no-selection operations guide.
 * Native open state is local to this mounted guide, never project data/history. */
export function InspectorOperationGuide({readOnly}:{readOnly:boolean}){
 return <details className="panel-disclosure inspector-operation-guide" data-role="inspector-operation-guide">
  <summary style={{minHeight:44}} onKeyDown={event=>{if(event.key===' '||event.code==='Space')event.stopPropagation();}}>
   <span>{readOnly?'閲覧ガイド':'操作ガイド（ショートカット）'}</span>
  </summary>
  <div className="panel-disclosure-content">
   {readOnly ? (
    <ul className="help-list">
     <li>クリックで要素を選択し、プロパティを確認</li>
     <li>プリセットは検索・カテゴリで絞り込み可能</li>
     <li>ホイール: ズーム / Alt+ドラッグ: パン</li>
    </ul>
   ) : (
    <ul className="help-list">
     <li>クリックで選択、ドラッグで移動</li>
     <li>ゾーン角のハンドルで寸法変更</li>
     <li>外/O・穴/H: 現在階へ外周/中庭を作図（Enter確定 / Backspace / Esc）</li>
     <li>◇またはB: 建物外形編集（Shift直交 / Ctrl・Cmd平行 / 両方で15°）</li>
     <li>矢印キー: 微移動（Shiftで5倍）</li>
     <li>R: 什器を30°回転</li>
     <li>Ctrl+D: 複製 / Delete: 削除</li>
     <li>Ctrl+Z / Ctrl+Y: 元に戻す / やり直す</li>
     <li>ホイール: ズーム / Alt+ドラッグ: パン</li>
    </ul>
   )}
  </div>
 </details>;
}
