import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {ExportFeedback,placeExportFeedback} from './ExportPanel';

describe('export feedback in separately reserved panel chrome',()=>{
  it('uses existing inline only for standalone embedding and no interim inline before host mounts',()=>{
    const original=<ExportFeedback message={{text:'JSONを書き出しました',tone:'success'}}/>;
    expect(placeExportFeedback(original,undefined)).toBe(original);
    expect(placeExportFeedback(original,null)).toBeNull();
    expect(renderToStaticMarkup(placeExportFeedback(original,undefined))).toBe('<p class="export-message success" role="status" aria-atomic="true">JSONを書き出しました</p>');
  });
  it('retains one exact React element and one destination in portal; does not duplicate action or callback',()=>{
    const click=vi.fn(),message={text:'A3設計図PDFの書き出しに失敗: SVG worker request exceeded 15000ms',tone:'error' as const};
    const original=<ExportFeedback message={message} offer={{busy:false,onClick:click}}/>;
    // ReactDOM portal construction only requires a valid nodeType. Mounted DOM
    // lifecycle/geometry is separately checked through the actual entry point.
    const host={nodeType:1} as HTMLElement;
    const p=placeExportFeedback(original,host) as unknown as {containerInfo:HTMLElement;children:unknown};
    expect(p.containerInfo).toBe(host);expect(p.children).toBe(original);
    const html=renderToStaticMarkup(original);expect(html.match(/role="alert"/g)).toHaveLength(1);expect(html.match(/data-role="a3-recovery-offer"/g)).toHaveLength(1);expect(html).toContain('aria-describedby="a3-recovery-warning"');expect(click).not.toHaveBeenCalled();
  });
  it('places host as existing aside chrome only on output tab and retains direct tab-body scroll owner',()=>{
    const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
    expect(app).toContain('const [exportFeedbackHost,setExportFeedbackHost]=useState<HTMLDivElement|null>(null)');
    expect(app).toMatch(/<\/nav>\s*\{rightTab==='export'&&<div ref=\{setExportFeedbackHost\} className="export-feedback-host" data-role="export-feedback-host"\/>\}\s*<div id="right-tabpanel" className="tab-body"/);
    expect(app.match(/data-role="export-feedback-host"/g)).toHaveLength(1);
    expect(app.match(/<ExportPanel feedbackHost=\{exportFeedbackHost\}/g)).toHaveLength(1);
    const css=readFileSync(new URL('./ExportFeedbackHost.css',import.meta.url),'utf8');
    expect(css).toMatch(/\.export-feedback-host:empty\s*\{\s*display:\s*none;\s*\}/);
    expect(css).toMatch(/\.export-feedback-host\s*>\s*\.export-message\s*\{[^}]*position:\s*static;/);
    expect(css).not.toMatch(/overflow-[xy]\s*:|\.tab-body\s*\{/);
  });
});
