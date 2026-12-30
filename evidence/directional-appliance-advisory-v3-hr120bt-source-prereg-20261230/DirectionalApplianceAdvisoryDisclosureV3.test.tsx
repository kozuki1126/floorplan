import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {FloorplanDocument} from '../types';
import {directionalApplianceAdvisoryV2} from '../lib/directionalApplianceAdvisoryV2';
import {directionalApplianceAdvisoryV3,type DirectionalApplianceAdvisoryContext} from '../lib/directionalApplianceAdvisoryV3';
import {DirectionalApplianceAdvisoryDisclosureV2} from './DirectionalApplianceAdvisoryDisclosureV2';
import {DirectionalApplianceAdvisoryDisclosureV3} from './DirectionalApplianceAdvisoryDisclosureV3';
const context=(p:string,sha:string):DirectionalApplianceAdvisoryContext=>{
 const raw=readFileSync(p);expect(createHash('sha256').update(raw).digest('hex')).toBe(sha);
 const d=JSON.parse(raw.toString('utf8')) as FloorplanDocument;
 return {project:d.project,levelId:'level_ground',levels:d.levels,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections};
};
describe('V3 compact disclosure, no action',()=>{
 it('exact MUGI source shows source-only details and one native disclosure, no inferred airflow requirement/controls',()=>{
  const dir=process.env.FLOORPLAN_HR120BT_FIXTURE_DIR;if(!dir)throw Error('exact source required');
  const c=context(join(dir,'mugi-A-source.json'),'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'),id='fixture-fictional-bakery-mugi-20261227-fridge';
  const html=renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV3 result={directionalApplianceAdvisoryV3(c,id)}/>);
  expect(html.match(/<details/g)).toHaveLength(1);expect(html).toContain('min-height:44px');expect(html).toContain('508mm');expect(html).toContain('58mm');expect(html).toContain('D1191');expect(html).toContain('D683');expect(html).toContain('D650');expect(html).toContain('D39032');expect(html).toContain('https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf#page=1');expect(html).toContain('正面上部吸込');expect(html).not.toContain('500mm以上');expect(html).not.toContain('<button');expect(html).not.toContain('<input');
  const bad={...c,fixtures:c.fixtures.map(x=>x.id===id?{...x,assetPresetId:undefined}:x)};
  const hold=renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV3 result={directionalApplianceAdvisoryV3(bad,id)}/>);expect(hold).toContain('確認保留');expect(hold).not.toContain('508mm');expect(hold).not.toContain('D39032');
 });
 it('exact East34 legacy JWE and RT markup remains identical',()=>{
  const c=context('assets/samples/fictional-projects/east-court.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
  for(const id of ['fixture-fictional-cafe-morning-light-dish','fixture-fictional-cafe-morning-light-cold-table-reference'])expect(renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV3 result={directionalApplianceAdvisoryV3(c,id)}/>)).toBe(renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV2 result={directionalApplianceAdvisoryV2(c,id)}/>));
 });
});
