import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import apparelText from '../../assets/samples/apparel-smalltop-checkout.json?raw';
import ramenText from '../../assets/samples/ramen-fryer-extension.json?raw';
import type {BusinessSampleManifest} from '../lib/businessSampleDocument';
import {buildBusinessSampleDocument} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {PlanningReservationOverlay,PlanningReservationPanel} from './PlanningReservationReference';

function sample(raw:string){return parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(raw) as BusinessSampleManifest).document))!;}
const apparel=sample(apparelText),ramen=sample(ramenText);
const noop=()=>{};
describe('display-only planning reference prototype',()=>{
 it('renders a separate immutable BL007 dashed outline at exact original coordinate, not an entity or fit extent',()=>{
  const reference=apparel.project.planningReference!;
  const markup=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference,status:'original-layout',selectedKey:'cash'}} project={apparel.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(markup).toContain('data-role="planning-reservation-overlay"');expect(markup).toContain('pointer-events="none"');expect(markup).toContain('aria-hidden="true"');
  expect(markup).toContain('data-gap-key="cash"');expect(markup).toContain('data-rect-mm="5400,500,600,600"');expect(markup).toContain('x="5.4" y="0.5" width="0.6" height="0.6"');expect(markup).toContain('stroke-dasharray="4 3"');
  expect(markup.match(/data-role="planning-reservation-outline"/g)).toHaveLength(2);
  expect(markup).not.toContain('data-fit-extent');expect(markup).not.toContain('data-editor-entity');expect(markup).not.toContain('未配置 BL-007'); // too narrow at 45px/m; details stay in panel
 });
 it('retains original rect and marks edited reference, never redraws on another level or missing source',()=>{
  const reference=apparel.project.planningReference!;
  const props={project:apparel.project,activeLevelId:'level_ground',scale:200};
  const markup=renderToStaticMarkup(<svg><PlanningReservationOverlay {...props} display={{reference,status:'edited-layout',selectedKey:'cash'}}/></svg>);
  expect(markup).toContain('data-reference-status="edited-layout"');expect(markup).toContain('data-rect-mm="5400,500,600,600"');
  for(const [status,level]of [['edited-layout','other-level'],['source-level-missing','level_ground']] as const){
   const q=renderToStaticMarkup(<svg><PlanningReservationOverlay {...props} activeLevelId={level} display={{reference,status,selectedKey:null}}/></svg>);
   expect(q).not.toContain('data-role="planning-reservation-outline"');
  }
 });
 it('OFF only shows the distinct toggle; ON detail shows exact BL007 residual and unconfirmed shortage, no pricing or product commitment',()=>{
  const reference=apparel.project.planningReference!;
  const props={reference,status:'original-layout' as const,project:apparel.project,activeLevelId:'level_ground',selectedKey:'cash',onToggle:noop,onSelect:noop};
  const off=renderToStaticMarkup(<PlanningReservationPanel {...props} visible={false}/>);
  expect(off).toContain('aria-pressed="false"');expect(off).not.toContain('data-role="planning-reservation-detail"');
  const on=renderToStaticMarkup(<PlanningReservationPanel {...props} visible/>);
  expect(on).toContain('aria-label="未配置予約（4）"');expect(on).toContain('未配置予約一覧');expect(on).toContain('台帳参照ID：BL-007');expect(on).toContain('X 5400 / Y 500 mm');expect(on).toContain('W 600 × D 600 mm');expect(on).toContain('必要製品寸法・不足寸法：未確定');expect(on).toContain('製品寸法ではない');expect(on).not.toContain('不足幅600');
 });
 it('shows dimensional trial memos separately without increasing gap count or drawing extra rectangles',()=>{
  const reference={...apparel.project.planningReference!,planningMemos:[{key:'trial',label:'独立配置試験',detail:'余幅230／残奥行250、充足未判定',state:'layout-trial-not-fulfillment' as const,backlogIds:['BL-008']}]};
  const props={reference,status:'original-layout' as const,project:apparel.project,activeLevelId:'level_ground',visible:true,selectedKey:'cash',onToggle:noop,onSelect:noop};
  const markup=renderToStaticMarkup(<PlanningReservationPanel {...props}/>);
  expect(markup).toContain('未配置予約（4）');expect(markup).toContain('予約数に含めない計画参考メモ');expect(markup).toContain('余幅230／残奥行250、充足未判定');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference,status:'original-layout',selectedKey:'trial'}} project={apparel.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).not.toContain('data-gap-key="trial"');expect(overlay.match(/data-role="planning-reservation-outline"/g)).toHaveLength(2);
 });
 it('preserves explicit MREY candidate as unregistered and keeps no-rect gaps as list-only',()=>{
  const reference=ramen.project.planningReference!;
  const props={reference,status:'edited-layout' as const,project:ramen.project,activeLevelId:'level_ground',visible:true,onToggle:noop,onSelect:noop};
  const noodle=renderToStaticMarkup(<PlanningReservationPanel {...props} selectedKey="noodle"/>);
  expect(noodle).toContain('レイアウト編集済・元予約参考（要確認）');expect(noodle).toContain('BL-022');expect(noodle).toContain('MREY参考・未登録');expect(noodle).toContain('登録・配置なし');expect(noodle).toContain('W 900 × D 650 mm');
  const soup=renderToStaticMarkup(<PlanningReservationPanel {...props} selectedKey="soup"/>);
  expect(soup).toContain('位置・寸法未確定（図示なし）');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference,status:'edited-layout',selectedKey:'soup'}} project={ramen.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).not.toContain('data-gap-key="soup"');expect(overlay).not.toContain('data-gap-key="hood"');expect(overlay.match(/data-role="planning-reservation-outline"/g)).toHaveLength(3);
 });
});
