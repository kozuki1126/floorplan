import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ArchitecturalOpeningNativePdfDownload} from './ArchitecturalOpeningNativePdfDownload';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
describe('collapsed architectural native schedule preview',()=>{
 it('default closed, no heavy action or file input before explicit expansion',()=>{
  const document=makeDocument(createDefaultProject('retail'),[],[],[]),before=JSON.stringify(document);
  const html=renderToStaticMarkup(<ArchitecturalOpeningNativePdfDownload document={document} activeLevelId={document.levels[0]!.id} filenameStem="x" busy={null} run={vi.fn(()=>async()=>{})}/>);
  expect(html).toContain('建具表（検索可能PDF・試作）');expect(html).toContain('data-role="architectural-opening-disclosure"');expect(html).not.toContain('data-role="architectural-opening-action"');expect(html).not.toContain('専用フォントパック');expect(html).not.toContain('data-role="architectural-opening-mark-action"');expect(html).not.toContain('開口符号＋建具表PDFを保存（試作）');expect(JSON.stringify(document)).toBe(before);
 });
});
