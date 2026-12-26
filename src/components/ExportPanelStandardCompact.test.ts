import {describe,expect,it,vi} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ExportPanel,standardExportCompactNote} from './ExportPanel';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
const notes=[
 ['JSON','プロジェクト保存・再読込用','プロジェクト保存・再読込'],
 ['SVG図面','A3・標準尺度・mm寸法','A3・標準尺度・mm寸法'],
 ['PNG画像','A3比率・縮尺バー付き','A3比率・縮尺バー付き'],
 ['3DビューPNG','現在の3D視点画像・軽量／代理表示の場合あり','現在の3D視点画像・軽量／代理表示の場合あり'],
 ['DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証','R12・1単位=1m／取込m指定・自動倍率非保証'],
 ['A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）','標準尺度・100%印刷／規格適合未認証'],
 ['PDFレポート','A4計画レポート','A4計画レポート'],
 ['面積表CSV','階ID・階名付きゾーン一覧','階ID・階名／ゾーン一覧'],
 ['什器表CSV','階ID・階名付き什器一覧','階ID・階名／什器一覧'],
 ['仕様根拠CSV','現在階・登録寸法差／価格出典（参考）','現在階・登録寸法差／価格出典（参考）'],
 ['全館什器台帳PDF','全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ','全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ'],
 ['GLB 3Dモデル','単位m・内蔵実寸モデルは表示LODに関わらず近景原本','単位m・内蔵実寸モデルは表示LODに関わらず近景原本'],
 ['ZIP一括','図面+資料+3D一式','図面+資料+3D一式'],
]as const;
describe('standard export compact visible metadata, exact full accessible name contract',()=>{
 it('limits compact layout to exact 13 label+note pairs; future revised cautions remain original',()=>{
  for(const [label,original,short]of notes){
   expect(standardExportCompactNote(label,original)).toBe(short);
   expect(standardExportCompactNote(label,original+'・追加警告')).toBeUndefined();
  }
  expect(standardExportCompactNote('将来出力（試作）','新規注意')).toBeUndefined();
  expect(standardExportCompactNote('__proto__','注意')).toBeUndefined();
 });
 it.each([false,true])('exact order, visible metadata, and one complete accessible note, no default actions (readOnly=%s)',readOnly=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),before=JSON.stringify(doc),noop=vi.fn();
  const html=renderToStaticMarkup(createElement(ExportPanel,{readOnly,document:doc,activeLevelId:doc.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:noop,requestThreePng:noop,onImport:noop}));
  const start=html.indexOf('data-role="standard-plan-exports"'),trial=html.indexOf('data-role="prototype-plan-exports"'),end=html.indexOf('</details>',trial);
  expect(start).toBeGreaterThan(0);expect(trial).toBeGreaterThan(start);expect(end).toBeGreaterThan(trial);
  const standard=html.slice(start,trial),prototype=html.slice(trial,end),equipment=html.slice(0,start);
  const rows=Array.from(standard.matchAll(/<button[^>]*data-role="standard-export-compact-item"[^>]*>([\s\S]*?)<\/button>/g),m=>m[1]);
  expect(rows).toHaveLength(13);
  rows.forEach((row,i)=>{
   const [label,original,short]=notes[i];
   expect(row).toContain('<span data-role="standard-export-format">'+label+'</span>');
   if(short===original){
    expect(row).toContain('<small data-role="standard-export-metadata">'+original+'</small>');
    expect(row).not.toContain('class="sr-only"');
   }else{
    expect(row).toContain('<small data-role="standard-export-metadata" aria-hidden="true" title="'+original+'">'+short+'</small>');
    expect(row).toContain('<span class="sr-only">'+original+'</span>');
    expect(row.match(/class="sr-only"/g)).toHaveLength(1);
   }
  });
  expect(standard.match(/data-role="standard-export-format"/g)).toHaveLength(13);
  expect(prototype).not.toContain('data-role="standard-export-compact-item"');expect(equipment).not.toContain('data-role="standard-export-compact-item"');
  expect(prototype).toContain('試作出力（6件）');expect(prototype).toContain('非正本・規格／施工未認証');
  expect(equipment).toContain('単体機器DXF（試作）');expect(equipment).toContain('R12・原寸1 unit = 1 mm');
  expect(equipment).toContain('規格適合・施工図としての認証は未取得です');
  expect(html.slice(end)).toContain('全出力は初期検討用です。施工・申請用の最終成果物ではありません。');
  expect(standard).toContain('R12・1単位=1m／取込m指定・自動倍率非保証');
  expect(standard).toContain('標準尺度・100%印刷／規格適合未認証');
  expect(standard).toContain('現在の3D視点画像・軽量／代理表示の場合あり');
  expect(standard).toContain('単位m・内蔵実寸モデルは表示LODに関わらず近景原本');
  expect(standard).toContain('全階・全件・A4。対応する登録寸法・座標・ASCII識別子・メーカー型番を選択可、他はラスタ');
  expect(JSON.stringify(doc)).toBe(before);expect(noop).not.toHaveBeenCalled();
 });
});
