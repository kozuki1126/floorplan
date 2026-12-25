import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultProject } from '../data/templates';
import { makeDocument } from '../lib/storage';
import { ViewPanel } from './ViewPanel';

describe('level attributes overview disclosure',()=>{
  const doc=makeDocument(createDefaultProject('restaurant'),[],[],[]);
  const levelName='参考階・'+ 'LongLevelNameWithoutSpaces'.repeat(4);
  const render=(readOnly=false,locked=false)=>{
    const level={...doc.levels[0],name:levelName,elevation:1.2345,height:3.5001,locked};
    const noop=vi.fn();
    const html=renderToStaticMarkup(<ViewPanel readOnly={readOnly} project={doc.project} levels={[level]} verticalConnections={[]} activeLevelId={level.id}
      onActiveLevel={noop} assets={[]} underlays={[]} settings={doc.viewSettings} onUpdate={noop} onTemplate={noop}
      onImportAsset={async()=>{}} modelImportDisabled={true} assetUsage={{}} onAssignModelAsset={noop} onDeleteModelAsset={async()=>false}
      onUpdateUnderlay={noop} onDeleteUnderlay={noop} onAddLevel={noop} onUpdateLevel={noop}
      onAddVerticalConnection={noop} onUpdateVerticalConnection={noop} onDeleteVerticalConnection={noop}/>);
    expect(noop).not.toHaveBeenCalled();
    return html;
  };
  for(const [readOnly,locked]of [[false,false],[true,false],[false,true],[true,true]]as const){
    it(`keeps precise overview and original native controls (readOnly=${readOnly}, locked=${locked})`,()=>{
      const html=render(readOnly,locked);
      const start=html.indexOf('data-role="level-attributes-disclosure"'),end=html.indexOf('</details>',start);
      expect(start).toBeGreaterThan(html.indexOf('id="active-level-panel"'));
      const part=html.slice(html.lastIndexOf('<details',start),end);
      expect(part.slice(0,part.indexOf('>'))).not.toContain('open=""');
      expect(part).toContain(`aria-label="階属性：現在階 ${levelName}、FL 1.2345m、階高 3.5001m"`);
      expect(part).toContain(`現在階: ${levelName}</span>`);
      expect(part).toContain('FL 1.2345m · 階高 3.5001m');
      const inputs=part.match(/<input\b[^>]*>/g)??[];
      expect(inputs).toHaveLength(3);
      expect(inputs.some(i=>i.includes(`value="${levelName}"`))).toBe(true);
      expect(inputs.some(i=>i.includes('value="1.2345"'))).toBe(true);
      expect(inputs.some(i=>i.includes('value="3.5001"'))).toBe(true);
      expect(inputs.every(i=>i.includes('disabled=""')===(readOnly||locked))).toBe(true);
      // Lock must stay directly accessible, with its existing protection.
      expect(part).not.toContain('type="checkbox"');
      const lock=html.slice(end).match(/<label class="check"><input[^>]*type="checkbox"[^>]*\/>ロック<\/label>/)?.[0]??'';
      expect(lock).not.toBe('');
      expect(lock.includes('disabled=""')).toBe(readOnly);
      expect(lock.includes('checked=""')).toBe(locked);
      if(locked)expect(html.indexOf('この階はロック中です。ロック解除以外の階属性・配置要素の変更は履歴境界で拒否されます。')).toBeGreaterThan(end);
      if(readOnly)expect(html.indexOf('閲覧モード中です。表示・カメラ設定だけを変更でき')).toBeLessThan(start);
      expect(html).toContain('role="tablist" aria-label="編集する階"');
      expect(html).toContain('aria-label="階を追加"');
    });
  }
});
