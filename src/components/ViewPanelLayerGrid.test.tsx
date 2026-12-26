import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createInitialDocument } from '../lib/storage';
import { ViewPanel } from './ViewPanel';

const labels = ['空間・ゾーン','壁','扉・窓・開口','天井','什器・設備','柱・障害物','寸法・注記・グリッド','下図'];
const doc = createInitialDocument();
const keys = ['spaces','walls','openings','ceilings','fixtures','obstacles','annotations','underlays'] as const;
describe('compact display-layer grid preserves native controls',()=>{
  for(const [readOnly,locked] of [[false,false],[true,false],[false,true],[true,true]] as const){
    it(`keeps full ordered layer labels and checked values (readonly=${readOnly},locked=${locked})`,()=>{
      const noop=vi.fn();
      const level={...doc.levels[0],locked};
      const layers={...doc.viewSettings.layers};
      keys.forEach((key,index)=>{layers[key]=index%2===0;});
      const html=renderToStaticMarkup(<ViewPanel readOnly={readOnly} project={doc.project} levels={[level]} verticalConnections={[]} activeLevelId={level.id}
        onActiveLevel={noop} assets={[]} underlays={[]} settings={{...doc.viewSettings,layers}} onUpdate={noop} onTemplate={noop}
        onImportAsset={async()=>{}} modelImportDisabled={true} assetUsage={{}} onAssignModelAsset={noop} onDeleteModelAsset={async()=>false}
        onUpdateUnderlay={noop} onDeleteUnderlay={noop} onAddLevel={noop} onUpdateLevel={noop}
        onAddVerticalConnection={noop} onUpdateVerticalConnection={noop} onDeleteVerticalConnection={noop}/>);
      const section=html.match(/<div class="layer-list">([\s\S]*?)<\/div>/)?.[1]??'';
      const rows=[...section.matchAll(/<label class="layer-row"><input([^>]+)\/><span>([^<]+)<\/span><\/label>/g)];
      expect(rows.map(row=>row[2])).toEqual(labels);
      expect(rows.map(row=>row[1].includes('checked=""'))).toEqual(keys.map((_,index)=>index%2===0));
      expect(rows.every(row=>row[1].includes('type="checkbox"')&&!row[1].includes('disabled')&&!row[1].includes('tabindex'))).toBe(true);
      expect(noop).not.toHaveBeenCalled();
    });
  }
});
