import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Fixture,FixtureTypeDefinition,Level} from '../types';
import {findAssetPreset,createFixtureFromPreset} from '../data/fixtureAssets';
import {createFixture,FIXTURE_KINDS} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import bakery13Text from '../../assets/samples/bakery-equipment-line.json?raw';
import bakery14Text from '../../assets/samples/bakery-mixer-line.json?raw';
import ramen22Text from '../../assets/samples/ramen-fryer-extension.json?raw';
import baselineScenesText from '../../assets/samples/business-samples-linked.json?raw';
import espressoText from '../../assets/samples/cafe-espresso-extension.json?raw';
import bakery10Text from '../../assets/samples/bakery-workline-width-variants.json?raw';
import apparelCutawayText from '../../assets/samples/apparel-cutaway-checkout.json?raw';
import apparel17Text from '../../assets/samples/apparel-smalltop-checkout.json?raw';
import ramen23Text from '../../assets/samples/ramen-bs096-width-trial.json?raw';
import convenience39Text from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import board33Text from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import tre9Text from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import hr22Text from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import mry23Text from '../../assets/samples/ramen-mrycl06-fixed-trial.json?raw';
import mbk15Text from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
import mihl24Text from '../../assets/samples/ramen-mihl10-reference-trial.json?raw';
import mrs34Text from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';
import {analyzeDesign,analyzeDesignScope} from './analysis';
import {fixtureSpecificationAudit,fixtureSpecificationAuditCsvBlob,summarizeFixtureSpecificationBudget} from './fixtureSpecificationAudit';
import {MetricsPanel} from '../components/MetricsPanel';
import {FixtureSpecificationCard} from '../components/FixtureSpecificationCard';
import {
 MANUFACTURER_REFERENCE_DATE,MANUFACTURER_REFERENCE_PRICES,MANUFACTURER_REFERENCE_SCOPE_NOTE,
 manufacturerReferencePriceAudit,manufacturerReferencePriceContext,summarizeManufacturerReferenceBudget
} from './manufacturerReferenceBudget';

const catalog=MANUFACTURER_REFERENCE_PRICES;
const LEVELS:Level[]=[{id:'level_ground',name:'1階',elevation:0,height:3.2,locked:false},{id:'level_upper',name:'2階',elevation:3.2,height:3.2,locked:false}];
const unit=(id:string,i:number,overrides:Partial<Fixture>={}):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,2+i*.25,2),id:'instance-'+i,phase:'new',...overrides});
const unknown=(id='unpriced',overrides:Partial<Fixture>={}):Fixture=>({...createFixture('custom',2,2),id,phase:'new',...overrides});
const registeredType=(id:string,unitCostYen:number):FixtureTypeDefinition=>({id,name:'入力単価の型',width:1,depth:1,height:1,unitCostYen,frontClearance:0,sideClearance:0,utilities:[]});
const sourceTotal=12080000;
function csvRows(s:string):string[][]{
 const rows:string[][]=[];let row:string[]=[],cell='',q=false;
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(ch==='"'){if(q&&s[i+1]==='"'){cell+='"';i++;}else q=!q;}
  else if(!q&&ch===','){row.push(cell);cell='';}
  else if(!q&&ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';}
  else if(!q&&ch==='\r'&&s[i+1]==='\n')continue;
  else if(ch!=='\uFEFF')cell+=ch;
 }
 if(cell||row.length){row.push(cell);rows.push(row);}return rows;
}

describe('Manufacturer official tax-exclusive comparison budget, independent from authored estimate',()=>{
 it('all twenty-five exact records with verified identity, reference dimensions, source and price',()=>{
  expect(catalog).toHaveLength(25);
  expect(catalog.map(x=>x.unitPriceExTaxYen)).toEqual([25970,27960,53000,75000,880000,307000,1612000,548000,1020000,219000,93000,86000,106000,1373000,23880,16190,54000,76000,1323000,1148000,83000,929000,992000,92000,917000]);
  expect(new Set(catalog.map(x=>x.presetId)).size).toBe(25);
  expect(catalog.slice(0,24).every(x=>x.taxScope==='ex-tax'&&x.checkedDateJst===MANUFACTURER_REFERENCE_DATE&&x.sourceUrl.startsWith('https://'))).toBe(true);
  expect(catalog[24]).toMatchObject({presetId:'panasonic-sar-es90fu-four-side-open-island-reference',unitPriceExTaxYen:917000,checkedDateJst:'2026-12-26',taxScope:'ex-tax'});
  const fixtures=catalog.map((r,i)=>unit(r.presetId,i));
  const before=JSON.stringify(fixtures);
  for(let i=0;i<catalog.length;i++){
   const r=catalog[i],f=fixtures[i];
   expect(manufacturerReferencePriceAudit(f)).toEqual({status:'reference-listed',reference:r});
   expect(fixtureSpecificationAudit(f).manufacturerReferencePrice.reference).toEqual(r);
   expect(r.registeredDimensionsMm).toEqual([f.width,f.depth,f.height!].map(v=>Math.round(v*10000)/10));
   expect(r.productScope).toContain(r.presetId.includes('storeexpress')?'本体1台':r.presetId.includes('maruzen-bw')?'1台':'単体');
  }
  const summary=summarizeManufacturerReferenceBudget(fixtures,LEVELS.map(l=>l.id));
  expect(summary).toMatchObject({newFixtureRecordCount:25,pricedFixtureCount:25,unconfirmedPriceCount:0,conditionExcludedCount:0,duplicateExcludedCount:0,phaseExcludedCount:0,subtotalExTaxYen:sourceTotal});
  expect(summary.lines).toHaveLength(25);
  expect(JSON.stringify(fixtures)).toBe(before);
  const hoshi=catalog.filter(x=>x.manufacturer==='ホシザキ'&&x.model!=='HR-120BT');
  expect(hoshi.every(x=>x.sourceObservation.includes('検索索引')&&x.sourceObservation.includes('メンテナンス'))).toBe(true);
  expect(catalog.find(x=>x.model==='HR-120BT')?.sourceObservation).toContain('当日取得本文');
  expect(MANUFACTURER_REFERENCE_SCOPE_NOTE).toContain('送料・組立／施工');
 });
 it.each(catalog)('deny price for same-sized wrong SKU/identity or any edited shape/dimensions/adjustment: $model',r=>{
  const f=unit(r.presetId,1),other=catalog.find(q=>q.presetId!==r.presetId)!;
  const invalid:Partial<Fixture>[]=[
   {manufacturer:'other'},{model:'別SKU'},{kind:r.kind==='counter'?'shelf':'counter'},{shapeKey:'worktable-open'},
   {assetPresetId:other.presetId},{width:f.width+.0001},{depth:f.depth+.0001},{height:f.height!+.0001},
   {placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{hostWallId:''},
   {supportFixtureId:'fake'},{supportFixtureId:''},{wallMountBaseElevation:0},{hostWallSide:1},
   {adjustment:{kind:'custom-dimension',referencePresetId:r.presetId,reason:'原寸変更なしでも別調整'}}
  ];
  for(const p of invalid)expect(manufacturerReferencePriceAudit({...f,...p}),JSON.stringify(p)).toEqual({status:'identity-dimensions-unconfirmed',reference:null});
  expect(manufacturerReferencePriceAudit({...f,assetPresetId:undefined})).toEqual({status:'price-unconfirmed',reference:null});
  expect(manufacturerReferencePriceAudit({...f,phase:'existing'})).toEqual({status:'phase-excluded',reference:null});
  expect(manufacturerReferencePriceAudit({...f,phase:'demolish'})).toEqual({status:'phase-excluded',reference:null});
  expect(manufacturerReferencePriceAudit({...f,levelId:'unknown'},manufacturerReferencePriceContext([f],['level_ground']))).toEqual({status:'unplaced-invalid',reference:null});
  expect(manufacturerReferencePriceAudit({...f,x:NaN})).toEqual({status:'unplaced-invalid',reference:null});
  expect(manufacturerReferencePriceAudit({...f,id:''})).toEqual({status:'unplaced-invalid',reference:null});
 });
 it('distinct instances count once, duplicate IDs entirely excluded; requirements/assembly not fabricated',()=>{
  const r=catalog[0],mbkh=catalog.find(x=>x.model==='MBKH-4E')!;
  const one=unit(r.presetId,1),two=unit(r.presetId,2),duplicate=unit(r.presetId,3);
  const proofer=unit(mbkh.presetId,4);
  const oven=unknown('oven-child',{model:'MBCO-4E',placementMode:'surface',supportFixtureId:proofer.id});
  const checkout=unit('storeexpress-61-838-6-1-black-flat-open-h910-reference',5);
  const legacy=unit('maruzen-bw126',6);
  const fixtures=[
   one,two,duplicate,{...duplicate},proofer,oven,checkout,legacy,
   unit(r.presetId,7,{phase:'existing'}),unit(r.presetId,8,{phase:'demolish'}),
   unit(r.presetId,9,{levelId:'missing-level'}),unit(r.presetId,10,{height:1.1999}),
   unknown('adjustment-only',{adjustment:{kind:'custom-dimension',referencePresetId:r.presetId,reason:'参考のみ'}})
  ];
  const summary=summarizeManufacturerReferenceBudget(fixtures,LEVELS.map(l=>l.id));
  expect(summary).toMatchObject({newFixtureRecordCount:11,pricedFixtureCount:3,unconfirmedPriceCount:4,conditionExcludedCount:2,duplicateExcludedCount:2,phaseExcludedCount:2,subtotalExTaxYen:2*r.unitPriceExTaxYen+mbkh.unitPriceExTaxYen});
  expect(summary.lines).toHaveLength(2);
  expect(summary.lines.find(line=>line.reference.presetId===r.presetId)).toMatchObject({quantity:2,subtotalExTaxYen:51940});
  expect(summary.lines.find(line=>line.reference.presetId===mbkh.presetId)).toMatchObject({quantity:1,subtotalExTaxYen:548000});
  expect(manufacturerReferencePriceAudit(checkout)).toEqual({status:'price-unconfirmed',reference:null});
  expect(summarizeManufacturerReferenceBudget([checkout])).toMatchObject({pricedFixtureCount:0,unconfirmedPriceCount:1,subtotalExTaxYen:null,lines:[]});
  expect(summarizeManufacturerReferenceBudget([])).toMatchObject({pricedFixtureCount:0,subtotalExTaxYen:null,lines:[]});
 });
 it('no replacement/addition to existing input zero, type or category estimates, scoped analysis unchanged',()=>{
  const fs=[
   unit(catalog[0].presetId,1,{unitCostYen:0,fixtureTypeId:'t'}),
   unit(catalog[4].presetId,2,{fixtureTypeId:'t',levelId:'level_upper'}),
   unit(catalog[5].presetId,3),
   unknown('generic'),unit(catalog[7].presetId,4,{phase:'existing',unitCostYen:99999})
  ];
  const types=[registeredType('t',12345)],project={...createDefaultProject('retail'),budgetYen:500000};
  const input={project,zones:[],fixtures:fs,fixtureTypes:types,levels:LEVELS};
  const before=JSON.stringify(input);
  const analysis=analyzeDesign(input);
  const expected=[0,12345,FIXTURE_KINDS[fs[2].kind].unitPriceYen,FIXTURE_KINDS[fs[3].kind].unitPriceYen];
  expect(analysis.costLines.filter(x=>x.category==='fixture').map(x=>x.unitPriceYen)).toEqual(expected);
  expect(analysis.totalCostYen).toBe(expected.reduce((a,b)=>a+b,0));
  expect(analysis.manufacturerReferenceBudget.subtotalExTaxYen).toBe(25970+880000+307000);
  expect(analysis.issues.some(issue=>issue.ruleId==='cost.budget')).toBe(false);
  const ground=analyzeDesignScope(input,'level_ground'),upper=analyzeDesignScope(input,'level_upper');
  expect(ground.analysis.manufacturerReferenceBudget.subtotalExTaxYen).toBe(25970+307000);
  expect(upper.analysis.manufacturerReferenceBudget.subtotalExTaxYen).toBe(880000);
  const audits=fs.map(f=>fixtureSpecificationAudit(f,types));
  expect(audits.slice(0,2).map(x=>[x.priceBasis,x.enteredUnitPriceYen])).toEqual([['individual',0],['registered-type',12345]]);
  expect(audits[2]).toMatchObject({priceBasis:'category-estimate',enteredUnitPriceYen:null,estimateUnitPriceYen:expected[2]});
  expect(summarizeFixtureSpecificationBudget(audits)).toEqual({newFixtureCount:4,enteredSubtotalYen:12345,estimatedSubtotalYen:expected[2]+expected[3],unpricedCount:0,categoryEstimateCount:2,quoteUnverifiedCount:4});
  expect(JSON.stringify(input)).toBe(before);
 });
 it('appends source-backed tax-exclusive columns without altering the previous CSV prefix or inventing unknown amounts',async()=>{
  const a=unit(catalog[0].presetId,1,{unitCostYen:0,name:'=SUM(1,2)'}),b=unit(catalog[7].presetId,2,{phase:'existing'}),u=unit('storeexpress-61-838-6-1-black-flat-open-h910-reference',3);
  const changed=unit(catalog[4].presetId,4,{depth:.6}),upper=unit(catalog[6].presetId,5,{levelId:'level_upper'});
  const doc=makeDocument(createDefaultProject('retail'),[],[a,b,u,changed,upper],[],{levels:LEVELS});
  const before=JSON.stringify(doc),[header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(doc).text());
  expect(header.slice(0,31)).toEqual(['什器ID','階ID','名称','工事区分','登録製品ID','比較資料の役割','比較資料ID','資料メーカー','資料型番','寸法資料URL','資料注記','登録幅(mm)','編集幅(mm)','幅差(mm)','登録奥行(mm)','編集奥行(mm)','奥行差(mm)','登録高さ(mm)','編集高さ(mm)','高さ差(mm)','寸法比較','製品名照合','モデル台帳参照のみ','調整区分','調整参照ID','調整理由','調整状態','単価根拠','入力・登録単価(円)','種別概算参考(円)','見積確認']);
  expect(rows).toHaveLength(5);expect(rows.every(r=>r.length===header.length)).toBe(true);
  expect(rows[0][2]).toBe("'=SUM(1,2)");expect(rows[0].slice(27,31)).toEqual(['individual','0','','unverified']);
  expect(rows[0].slice(31,37)).toEqual(['reference-listed','25970',catalog[0].sourceUrl,MANUFACTURER_REFERENCE_DATE,catalog[0].priceSourceKind,catalog[0].sourceObservation]);
  expect(rows[0][37]).toContain('登録範囲概算との合算不可');
  expect(rows[1].slice(31)).toEqual(['phase-excluded','','','','','','']);
  expect(rows[2].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(rows[3].slice(31)).toEqual(['identity-dimensions-unconfirmed','','','','','','']);
  expect(rows[4][32]).toBe('1612000');
  expect(csvRows(await fixtureSpecificationAuditCsvBlob(doc,{levelId:'level_upper'}).text())).toHaveLength(2);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('AS25C catalog publisher disclosed, old bakery estimate unchanged, plus one distinct physical mixer only',async()=>{
  const a=buildBusinessSampleDocument(JSON.parse(bakery13Text) as BusinessSampleManifest);
  const b=buildBusinessSampleDocument(JSON.parse(bakery14Text) as BusinessSampleManifest);
  expect(a.diagnostics.issues).toEqual([]);expect(b.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([a.document,b.document]);
  const analyze=(doc:typeof a.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,fixtureTypes:doc.fixtureTypes});
  const old=analyze(a.document),next=analyze(b.document);
  expect(old.totalCostYen).toBe(1960000);expect(next.totalCostYen).toBe(2010000);
  expect(old.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:13,pricedFixtureCount:4,unconfirmedPriceCount:9,subtotalExTaxYen:1556000});
  expect(next.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:14,pricedFixtureCount:5,unconfirmedPriceCount:9,subtotalExTaxYen:2576000});
  expect(next.costLines.filter(x=>x.category==='fixture').slice(0,13).map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen])).toEqual(old.costLines.filter(x=>x.category==='fixture').map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen]));
  const mixer=b.document.fixtures.find(f=>f.assetPresetId==='aicohsha-as25c-closed')!;
  const ref=manufacturerReferencePriceAudit(mixer);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'愛工舎',model:'AS25C',registeredDimensionsMm:[566,847,1055],unitPriceExTaxYen:1020000,taxScope:'ex-tax',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=35'}});
  expect(ref.reference?.sourceObservation).toContain('マルゼン公式関連機器カタログ');
  expect(ref.reference?.sourceObservation).toContain('愛工舎の現行見積ではない');
  expect(manufacturerReferencePriceAudit({...mixer,height:1.315}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...mixer,depth:.800}).status).toBe('identity-dimensions-unconfirmed');
  expect(summarizeManufacturerReferenceBudget([mixer,{...mixer}])).toMatchObject({duplicateExcludedCount:2,pricedFixtureCount:0,subtotalExTaxYen:null});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(b.document).text());
  const mixerRow=rows.find(r=>r[0]===mixer.id)!;
  expect(header).toHaveLength(38);expect(rows).toHaveLength(14);
  expect(mixerRow.slice(27,31)).toEqual(['category-estimate','','50000','unverified']);
  expect(mixerRow.slice(31,34)).toEqual(['reference-listed','1020000','https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=35']);
  expect(mixerRow[35]).toBe('official-catalog-standard');
  expect(mixerRow[36]).toContain('愛工舎の現行見積ではない');
  expect(mixerRow[37]).toContain('税抜');
  expect(JSON.stringify([a.document,b.document])).toBe(before);
 });
 it('MGF catalog standard accessories disclosed; ramen only one exact physical fryer; original 21 cost rows unchanged',async()=>{
  const baseScenes=JSON.parse(baselineScenesText) as {scenes:BusinessSampleManifest[]};
  const old=buildBusinessSampleDocument(baseScenes.scenes.find(s=>s.id==='ramen-quick')!);
  const sample=buildBusinessSampleDocument(JSON.parse(ramen22Text) as BusinessSampleManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(sample.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([old.document,sample.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials,fixtureTypes:doc.fixtureTypes});
  const a=analyze(old.document),b=analyze(sample.document);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:21,pricedFixtureCount:0,unconfirmedPriceCount:21,subtotalExTaxYen:null});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:22,pricedFixtureCount:1,unconfirmedPriceCount:21,subtotalExTaxYen:219000});
  expect(b.totalCostYen-a.totalCostYen).toBe(50000);
  expect(b.costLines.filter(x=>x.category==='fixture').slice(0,21).map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen])).toEqual(a.costLines.filter(x=>x.category==='fixture').map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen]));
  const fryer=sample.document.fixtures.find(f=>f.assetPresetId==='maruzen-mgf18k-bg-chimney1015')!;
  const ref=manufacturerReferencePriceAudit(fryer);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'MGF-18K',registeredDimensionsMm:[430,600,1015],unitPriceExTaxYen:219000,taxScope:'ex-tax',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/warmer-all/flyer/item-fryer_230/'}});
  expect(ref.reference?.productScope).toContain('右油切板は標準付属だがモデル未装着');
  for(const height of [.8,.95,1.0151])expect(manufacturerReferencePriceAudit({...fryer,height}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...fryer,model:'MGF-18K-LO'}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit(unit('maruzen-mef5tae',42)).status).toBe('price-unconfirmed');
  expect(summarizeManufacturerReferenceBudget([fryer,{...fryer}])).toMatchObject({duplicateExcludedCount:2,pricedFixtureCount:0,subtotalExTaxYen:null});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(sample.document).text());
  const row=rows.find(r=>r[0]===fryer.id)!;
  expect(header).toHaveLength(38);expect(rows).toHaveLength(22);
  expect(row.slice(27,31)).toEqual(['category-estimate','','50000','unverified']);
  expect(row.slice(31,34)).toEqual(['reference-listed','219000','https://www.maruzen-kitchen.co.jp/product/warmer-all/flyer/item-fryer_230/']);
  expect(row[37]).toContain('標準付属だがモデル未装着');
  expect(row[37]).toContain('合算不可');
  expect(rows.filter(r=>r[31]==='reference-listed')).toHaveLength(1);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(21);
  expect(JSON.stringify([old.document,sample.document])).toBe(before);
 });
 it('BL005 white open exact SKU price separate from BL006, other divisions, POS support, authored cost and reference only',async()=>{
  const f=unit('storeexpress-61-830-18-1-white-smalltop-open-h1100',1);
  const flat=unit('storeexpress-61-838-6-1-black-flat-open-h910-reference',2);
  const ref=manufacturerReferencePriceAudit(f);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'ストア・エキスプレス',model:'61-830-18-1',kind:'counter',registeredDimensionsMm:[1200,600,1100],unitPriceExTaxYen:93000,taxScope:'ex-tax',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/'}});
  expect(ref.reference?.sourceObservation).toContain('税込102,300円とは別');
  expect(ref.reference?.productScope).toContain('可動棚0枚');
  expect(ref.reference?.productScope).toContain('作業面H900／全高H1100');
  for(const p of [{height:.9},{height:.91},{height:1.1001},{model:'61-830-18-2'},{model:'61-830-18-3'},{model:'61-830-18-4'}])expect(manufacturerReferencePriceAudit({...f,...p}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit(flat).status).toBe('price-unconfirmed');
  expect(manufacturerReferencePriceAudit({...f,assetPresetId:flat.assetPresetId}).status).toBe('price-unconfirmed');
  expect(manufacturerReferencePriceAudit({...flat,assetPresetId:f.assetPresetId,height:1.1}).status).toBe('identity-dimensions-unconfirmed');
  expect(summarizeManufacturerReferenceBudget([f,flat])).toMatchObject({newFixtureRecordCount:2,pricedFixtureCount:1,unconfirmedPriceCount:1,subtotalExTaxYen:93000});
  const authored=unit(f.assetPresetId!,3,{unitCostYen:0});
  const docs=makeDocument(createDefaultProject('retail'),[],[f,flat,authored],[]);
  const prior=JSON.stringify(docs);
  const analysis=analyzeDesign({project:docs.project,zones:docs.zones,fixtures:docs.fixtures,fixtureTypes:docs.fixtureTypes,levels:docs.levels});
  expect(analysis.totalCostYen).toBe(240000);
  expect(analysis.manufacturerReferenceBudget.subtotalExTaxYen).toBe(186000);
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(docs).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(3);
  expect(rows[0].slice(27,31)).toEqual(['category-estimate','','120000','unverified']);
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','93000','https://www.store-express.com/shop/g/g61-830-18-1/']);
  expect(rows[1].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(rows[2].slice(27,31)).toEqual(['individual','0','','unverified']);
  expect(JSON.stringify(docs)).toBe(prior);
 });
 it('BL007 candidate adds separate 92000 ex-tax reference only; prior apparel and BL005 unchanged',async()=>{
  const base=JSON.parse(baselineScenesText) as {scenes:BusinessSampleManifest[]};
  const docs=[base.scenes.find(s=>s.id==='apparel')!,JSON.parse(apparel17Text) as BusinessSampleManifest,JSON.parse(apparelCutawayText) as BusinessSampleManifest].map(s=>buildBusinessSampleDocument(s));
  expect(docs.every(x=>x.diagnostics.issues.length===0)).toBe(true);
  const results=docs.map(({document:d})=>analyzeDesign({project:d.project,zones:d.zones,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,levels:d.levels,walls:d.walls,openings:d.openings,ceilings:d.ceilings,materials:d.materials}));
  expect(results.map(a=>[a.totalCostYen,a.manufacturerReferenceBudget.subtotalExTaxYen,a.manufacturerReferenceBudget.pricedFixtureCount])).toEqual([[830000,null,0],[950000,93000,1],[950000,92000,1]]);
  const d=docs[2].document, before=JSON.stringify(d), f=d.fixtures.find(f=>f.assetPresetId==='storeexpress-61-830-2-1-white-cutaway-h900-reference')!;
  expect(f.unitCostYen).toBeUndefined();
  expect(manufacturerReferencePriceAudit(f)).toMatchObject({status:'reference-listed',reference:{model:'61-830-2-1',unitPriceExTaxYen:92000,taxScope:'ex-tax',registeredDimensionsMm:[1200,600,900]}});
  expect(manufacturerReferencePriceAudit({...f,model:'61-830-26-2'}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...f,assetPresetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100'}).status).toBe('identity-dimensions-unconfirmed');
  expect(summarizeManufacturerReferenceBudget([...d.fixtures,f]).subtotalExTaxYen).toBeNull();
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(d).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(17);
  const listed=rows.filter(r=>r[31]==='reference-listed');
  expect(listed).toHaveLength(1);expect(listed[0].slice(31,34)).toEqual(['reference-listed','92000','https://www.store-express.com/shop/g/g61-830-2-1/']);
  expect(JSON.stringify(d)).toBe(before);
 });
 it('all sixteen prior built-in samples retain exact old estimates and prior reference subtotals; unplaced reservations never count',()=>{
  const base=JSON.parse(baselineScenesText) as {scenes:BusinessSampleManifest[]};
  const scenes=[...base.scenes,...[espressoText,bakery10Text,bakery13Text,bakery14Text,ramen22Text,apparel17Text,ramen23Text,convenience39Text,board33Text,tre9Text].map(t=>JSON.parse(t) as BusinessSampleManifest)];
  // Independent pre-HR120BT totals derived from the existing manifests + preset kind/category rates.
  const want:Record<string,readonly [number,number,number,number|null]>={
   'cafe-compact':[26,1342000,0,null],'ramen-quick':[21,1116000,0,null],
   bakery:[8,1200000,0,null],convenience:[30,2420000,0,null],apparel:[16,830000,0,null],
   'mini-super':[60,5510000,0,null],'cafe-espresso':[28,1442000,0,null],
   'bakery-workline-width-variants':[10,1670000,3,1008000],
   'bakery-equipment-line':[13,1960000,4,1556000],'bakery-mixer-line':[14,2010000,5,2576000],
   'ramen-fryer-extension':[22,1166000,1,219000],
   'apparel-smalltop-checkout':[17,950000,1,93000],
   'ramen-bs096-width-trial':[23,1276000,3,411000],
   'convenience-open-chilled-trial':[39,5570000,9,12357000],
   'convenience-board-gondola-trial':[33,5210000,11,12397070],
   'bakery-tre-nb-width-trial':[9,1320000,2,130000]
  };
  expect(scenes).toHaveLength(16);
  for(const sample of scenes){
   const {document:doc,diagnostics}=buildBusinessSampleDocument(sample);
   expect(diagnostics.issues,sample.id).toEqual([]);
   const [n,old,priced,subtotal]=want[sample.id],before=JSON.stringify(doc);
   const analysis=analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
   expect(doc.fixtures,sample.id).toHaveLength(n);
   expect(analysis.totalCostYen,sample.id).toBe(old);
   expect(analysis.manufacturerReferenceBudget,sample.id).toMatchObject({newFixtureRecordCount:n,pricedFixtureCount:priced,unconfirmedPriceCount:n-priced,subtotalExTaxYen:subtotal});
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>l.reference.model==='61-830-18-1'),sample.id).toBe(sample.id==='apparel-smalltop-checkout');
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>['BS1-096','BS2-096'].includes(l.reference.model)),sample.id).toBe(sample.id==='ramen-bs096-width-trial');
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>l.reference.model==='SAR-350TVC'),sample.id).toBe(['convenience-open-chilled-trial','convenience-board-gondola-trial'].includes(sample.id));
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>['61-535-29-1','61-26-5-1'].includes(l.reference.model)),sample.id).toBe(sample.id==='convenience-board-gondola-trial');
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>['TRE-WT-90NB','TRE-WT-150NB'].includes(l.reference.model)),sample.id).toBe(sample.id==='bakery-tre-nb-width-trial');
   expect(analysis.manufacturerReferenceBudget.lines.some(l=>l.reference.model==='HR-120BT'),sample.id).toBe(false);
   expect(JSON.stringify(doc),sample.id).toBe(before);
  }
 });
 it('BS096 same W/D/H but single vs double exact model/shape, N and legacy different; old sink estimates unchanged',async()=>{
  const a=unit('maruzen-bs1096-bg950',1),b=unit('maruzen-bs2096-bg950',2);
  const old=unit('maruzen-bs2-126n',3),oldOne=unit('maruzen-bsm1-126r-bg950',4);
  const ar=manufacturerReferencePriceAudit(a),br=manufacturerReferencePriceAudit(b);
  expect(ar).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'BS1-096',kind:'sink',registeredDimensionsMm:[900,600,950],unitPriceExTaxYen:86000,taxScope:'ex-tax',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_010/'}});
  expect(br).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'BS2-096',kind:'sink',registeredDimensionsMm:[900,600,950],unitPriceExTaxYen:106000,taxScope:'ex-tax',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_090/'}});
  expect(a.shapeKey).not.toBe(b.shapeKey);
  expect(ar.reference?.productScope).toContain('一槽・バックガード付');
  expect(br.reference?.productScope).toContain('二槽・バックガード付');
  for(const [f,other] of [[a,b],[b,a]] as const){
   for(const patch of [{assetPresetId:other.assetPresetId},{shapeKey:other.shapeKey},{model:other.model},{model:f.model+'N'},{height:.8},{width:1.2},{adjustment:{kind:'custom-dimension' as const,referencePresetId:f.assetPresetId,reason:'別寸法'}},{supportFixtureId:'unapproved'}])
    expect(manufacturerReferencePriceAudit({...f,...patch}).status).toBe('identity-dimensions-unconfirmed');
  }
  for(const f of [old,oldOne])expect(manufacturerReferencePriceAudit(f).status).toBe('price-unconfirmed');
  const docs=makeDocument(createDefaultProject('restaurant'),[],[a,b,old,oldOne],[]);
  const prior=JSON.stringify(docs);
  const result=analyzeDesign({project:docs.project,zones:docs.zones,fixtures:docs.fixtures,fixtureTypes:docs.fixtureTypes,levels:docs.levels});
  expect(result.totalCostYen).toBe(290000); // Legacy BS2-126N is custom, not sink: 50,000 yen estimate.
  expect(result.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:4,pricedFixtureCount:2,unconfirmedPriceCount:2,subtotalExTaxYen:192000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(docs).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(4);
  expect(rows.map(r=>r.slice(27,31))).toEqual(['80000','80000','50000','80000'].map(v=>['category-estimate','',v,'unverified']));
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','86000','https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_010/']);
  expect(rows[1].slice(31,34)).toEqual(['reference-listed','106000','https://www.maruzen-kitchen.co.jp/product/work-equipment/sink/item-snk_090/']);
  expect(rows.slice(2).map(r=>r.slice(31))).toEqual(Array.from({length:2},()=>['price-unconfirmed','','','','','','']));
  expect(JSON.stringify(docs)).toBe(prior);
 });
 it('SAR350TVC manufacturer suggested retail price for nine independent units, no linked case or old island price inference',async()=>{
  const baseScenes=JSON.parse(baselineScenesText) as {scenes:BusinessSampleManifest[]};
  const old=buildBusinessSampleDocument(baseScenes.scenes.find(s=>s.id==='convenience')!);
  const sample=buildBusinessSampleDocument(JSON.parse(convenience39Text) as BusinessSampleManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(sample.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([old.document,sample.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(sample.document);
  expect(a.totalCostYen).toBe(2420000);expect(b.totalCostYen).toBe(5570000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:30,pricedFixtureCount:0,unconfirmedPriceCount:30,subtotalExTaxYen:null});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:39,pricedFixtureCount:9,unconfirmedPriceCount:30,subtotalExTaxYen:12357000});
  expect(b.manufacturerReferenceBudget.lines).toHaveLength(1);
  expect(b.manufacturerReferenceBudget.lines[0]).toMatchObject({quantity:9,subtotalExTaxYen:12357000,reference:{model:'SAR-350TVC',manufacturer:'パナソニック',registeredDimensionsMm:[890,600,1500],taxScope:'ex-tax',unitPriceExTaxYen:1373000,sourceUrl:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC'}});
  expect(b.manufacturerReferenceBudget.lines[0].reference.sourceObservation).toContain('希望小売価格');
  expect(b.manufacturerReferenceBudget.lines[0].reference.sourceObservation).toContain('搬入据付費・その他工事費用等は含まない');
  expect(b.manufacturerReferenceBudget.lines[0].reference.productScope).toContain('側板撤去・連結・施工は別確認');
  const fs=sample.document.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides');
  expect(fs).toHaveLength(9);expect(new Set(fs.map(f=>f.id)).size).toBe(9);
  expect(fs.every(f=>manufacturerReferencePriceAudit(f).status==='reference-listed')).toBe(true);
  expect(b.costLines.filter(x=>x.category==='fixture').slice(0,30).map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen])).toEqual(a.costLines.filter(x=>x.category==='fixture').map(x=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen]));
  const island=unit('panasonic-sar-es120fu-open-glass',50);
  expect(manufacturerReferencePriceAudit(island).status).toBe('price-unconfirmed');
  expect(manufacturerReferencePriceAudit({...fs[0],model:'SAR-ES120FU'}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...fs[0],width:8.01}).status).toBe('identity-dimensions-unconfirmed');
  expect(summarizeManufacturerReferenceBudget([...fs,fs[0]])).toMatchObject({pricedFixtureCount:8,duplicateExcludedCount:2,subtotalExTaxYen:10984000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(sample.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(39);
  const sarRows=rows.filter(r=>r[31]==='reference-listed');
  expect(sarRows).toHaveLength(9);expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(30);
  expect(sarRows.every(r=>r[29]==='350000'&&r[32]==='1373000'&&r[33]==='https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC'&&r[36].includes('搬入据付費')&&r[37].includes('合算不可'))).toBe(true);
  expect(JSON.stringify([old.document,sample.document])).toBe(before);
 });
 it('KZ solid board exact standalone SKUs with separate stages; legacy net prices and authored estimates unchanged',async()=>{
  const a=unit('storeexpress-61-535-29-1-black-board-double',1),b=unit('storeexpress-61-26-5-1-white-board-single',2);
  const net1=unit('storeexpress-61-651-3-1-black-net-double',3),net2=unit('storeexpress-61-651-3-4-black-net-double',4);
  const ar=manufacturerReferencePriceAudit(a),br=manufacturerReferencePriceAudit(b);
  expect(ar).toMatchObject({status:'reference-listed',reference:{manufacturer:'ストア・エキスプレス',model:'61-535-29-1',kind:'shelf',registeredDimensionsMm:[1226,876,1200],unitPriceExTaxYen:23880,taxScope:'ex-tax',sourceUrl:'https://www.store-express.com/shop/g/g61-535-29-1/'}});
  expect(br).toMatchObject({status:'reference-listed',reference:{manufacturer:'ストア・エキスプレス',model:'61-26-5-1',kind:'shelf',registeredDimensionsMm:[926,478,1200],unitPriceExTaxYen:16190,taxScope:'ex-tax',sourceUrl:'https://www.store-express.com/shop/g/g61-26-5-1/'}});
  expect(ar.reference?.productScope).toContain('標準ステージD400×2面のみ');
  expect(br.reference?.productScope).toContain('標準ステージD400×1面のみ');
  expect(ar.reference?.sourceObservation).toContain('税込26,268円とは別');
  expect(br.reference?.sourceObservation).toContain('税込17,809円とは別');
  expect(a.shapeKey).not.toBe(b.shapeKey);
  for(const [f,other] of [[a,b],[b,a]] as const){
   for(const patch of [{assetPresetId:other.assetPresetId},{shapeKey:other.shapeKey},{model:other.model},{shapeKey:net1.shapeKey},{assetPresetId:net1.assetPresetId},{model:net1.model},{height:1.35},{width:f.width+.0001},{depth:f.depth+.0001},{adjustment:{kind:'custom-dimension' as const,referencePresetId:f.assetPresetId,reason:'連結参考のみ'}},{supportFixtureId:'unapproved'}])
    expect(manufacturerReferencePriceAudit({...f,...patch}).status).toBe('identity-dimensions-unconfirmed');
  }
  expect(manufacturerReferencePriceAudit(net1).reference?.unitPriceExTaxYen).toBe(25970);
  expect(manufacturerReferencePriceAudit(net2).reference?.unitPriceExTaxYen).toBe(27960);
  const docs=makeDocument(createDefaultProject('retail'),[],[a,b,net1,net2],[]);
  const prior=JSON.stringify(docs);
  const result=analyzeDesign({project:docs.project,zones:docs.zones,fixtures:docs.fixtures,fixtureTypes:docs.fixtureTypes,levels:docs.levels});
  expect(result.totalCostYen).toBe(240000);
  expect(result.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:4,pricedFixtureCount:4,unconfirmedPriceCount:0,subtotalExTaxYen:94000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(docs).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(4);
  expect(rows.map(r=>r.slice(27,31))).toEqual(Array.from({length:4},()=>['category-estimate','','60000','unverified']));
  expect(rows.map(r=>r[32])).toEqual(['23880','16190','25970','27960']);
  expect(rows[0][33]).toBe('https://www.store-express.com/shop/g/g61-535-29-1/');
  expect(rows[1][33]).toBe('https://www.store-express.com/shop/g/g61-26-5-1/');
  expect(summarizeManufacturerReferenceBudget([a,a,b])).toMatchObject({duplicateExcludedCount:2,pricedFixtureCount:1,subtotalExTaxYen:16190});
  expect(JSON.stringify(docs)).toBe(prior);
 });
 it('15th board trial removes eight unknown net substitutes only; 31 legacy fixtures and SAR9 prices retained',async()=>{
  const old=buildBusinessSampleDocument(JSON.parse(convenience39Text) as BusinessSampleManifest);
  const next=buildBusinessSampleDocument(JSON.parse(board33Text) as BusinessSampleManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(5570000);expect(b.totalCostYen).toBe(5210000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:39,pricedFixtureCount:9,unconfirmedPriceCount:30,subtotalExTaxYen:12357000});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:33,pricedFixtureCount:11,unconfirmedPriceCount:22,subtotalExTaxYen:12397070});
  expect(b.manufacturerReferenceBudget.lines).toHaveLength(3);
  const known=Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]));
  expect(known).toEqual({'SAR-350TVC':[9,1373000,12357000],'61-535-29-1':[1,23880,23880],'61-26-5-1':[1,16190,16190]});
  const oldFixtures=old.document.fixtures,newFixtures=next.document.fixtures;
  const key=(f:Fixture)=>f.id.replace(/^fixture-convenience-(?:open-chilled|board-gondola)-trial-/,'');
  const oldKeys=new Set(oldFixtures.map(key)),newKeys=new Set(newFixtures.map(key));
  const removed=oldFixtures.filter(f=>!newKeys.has(key(f))),added=newFixtures.filter(f=>!oldKeys.has(key(f)));
  expect(removed).toHaveLength(8);expect(removed.every(f=>f.assetPresetId==='zap-a25706-single-mesh-925515'&&manufacturerReferencePriceAudit(f).status==='price-unconfirmed')).toBe(true);
  expect(added.map(f=>f.model)).toEqual(['61-535-29-1','61-26-5-1']);
  const oldCost=a.costLines.filter(x=>x.category==='fixture'),newCost=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof oldCost[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  const surviving=oldFixtures.flatMap((f,i)=>newKeys.has(key(f))?[cost(oldCost[i])]:[]);
  expect(surviving).toHaveLength(31);expect(newCost.slice(0,31).map(cost)).toEqual(surviving);
  expect(newCost.slice(31).map(x=>x.unitPriceYen)).toEqual([60000,60000]);
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(33);
  const priced=rows.filter(r=>r[31]==='reference-listed');expect(priced).toHaveLength(11);
  expect(priced.reduce((sum,r)=>sum+Number(r[32]),0)).toBe(12397070);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(22);
  expect(priced.filter(r=>r[32]==='1373000')).toHaveLength(9);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('TRE NB exact width variants separate source body prices, legacy 180NB and BW unchanged',async()=>{
  const a=unit('tanico-tre-wt90nb',1),b=unit('tanico-tre-wt150nb',2);
  const old=unit('tanico-tre-wt180nb',3),bw=unit('maruzen-bw096-bg950',4);
  const ar=manufacturerReferencePriceAudit(a),br=manufacturerReferencePriceAudit(b);
  const url='https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=#page=1';
  expect(ar).toMatchObject({status:'reference-listed',reference:{manufacturer:'タニコー',model:'TRE-WT-90NB',kind:'counter',registeredDimensionsMm:[900,600,850],unitPriceExTaxYen:54000,taxScope:'ex-tax',sourceUrl:url}});
  expect(br).toMatchObject({status:'reference-listed',reference:{manufacturer:'タニコー',model:'TRE-WT-150NB',kind:'counter',registeredDimensionsMm:[1500,600,850],unitPriceExTaxYen:76000,taxScope:'ex-tax',sourceUrl:url}});
  expect(ar.reference?.productScope).toContain('取外し式スノコW350×2枚');
  expect(br.reference?.productScope).toContain('W250×1枚＋W350×3枚');
  expect(ar.reference?.sourceObservation).toContain('荷作り・運賃は別');
  for(const [f,other] of [[a,b],[b,a]] as const){
   for(const patch of [{assetPresetId:other.assetPresetId},{model:other.model},{width:other.width},{shapeKey:old.shapeKey},{model:'TRE-WT-180NB'},{height:.8},{height:.95},{depth:.75},{adjustment:{kind:'custom-dimension' as const,referencePresetId:f.assetPresetId,reason:'別寸法'}},{supportFixtureId:'unapproved'}])
    expect(manufacturerReferencePriceAudit({...f,...patch}).status).toBe('identity-dimensions-unconfirmed');
  }
  expect(manufacturerReferencePriceAudit(old).status).toBe('price-unconfirmed');
  expect(manufacturerReferencePriceAudit(bw).reference?.unitPriceExTaxYen).toBe(53000);
  const docs=makeDocument(createDefaultProject('restaurant'),[],[a,b,old,bw],[]);
  const prior=JSON.stringify(docs);
  const result=analyzeDesign({project:docs.project,zones:docs.zones,fixtures:docs.fixtures,fixtureTypes:docs.fixtureTypes,levels:docs.levels});
  expect(result.totalCostYen).toBe(480000);
  expect(result.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:4,pricedFixtureCount:3,unconfirmedPriceCount:1,subtotalExTaxYen:183000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(docs).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(4);
  expect(rows.map(r=>r.slice(27,31))).toEqual(Array.from({length:4},()=>['category-estimate','','120000','unverified']));
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','54000',url]);
  expect(rows[1].slice(31,34)).toEqual(['reference-listed','76000',url]);
  expect(rows[2].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(rows[3][32]).toBe('53000');
  expect(JSON.stringify(docs)).toBe(prior);
 });
 it('16th bakery NB trial preserves seven legacy fixtures, replaces one 180NB only and adds a distinct 90NB reference',async()=>{
  const base=JSON.parse(baselineScenesText) as {scenes:BusinessSampleManifest[]};
  const old=buildBusinessSampleDocument(base.scenes.find(s=>s.id==='bakery')!);
  const next=buildBusinessSampleDocument(JSON.parse(tre9Text) as BusinessSampleManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(1200000);expect(b.totalCostYen).toBe(1320000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:8,pricedFixtureCount:0,unconfirmedPriceCount:8,subtotalExTaxYen:null});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:9,pricedFixtureCount:2,unconfirmedPriceCount:7,subtotalExTaxYen:130000});
  const known=Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]));
  expect(known).toEqual({'TRE-WT-90NB':[1,54000,54000],'TRE-WT-150NB':[1,76000,76000]});
  const oldRows=old.document.fixtures,newRows=next.document.fixtures;
  expect(oldRows.filter(f=>f.assetPresetId==='tanico-tre-wt180nb')).toHaveLength(2);
  const retained180=newRows.filter(f=>f.assetPresetId==='tanico-tre-wt180nb');
  expect(retained180).toHaveLength(1);expect(retained180[0].id).toContain('prep2');expect(manufacturerReferencePriceAudit(retained180[0]).status).toBe('price-unconfirmed');
  expect(newRows.find(f=>f.id.endsWith('-prep'))).toMatchObject({assetPresetId:'tanico-tre-wt150nb',width:1.5,depth:.6,height:.85,rotation:180,placementMode:'floor'});
  expect(newRows.find(f=>f.id.endsWith('-prep-90nb'))).toMatchObject({assetPresetId:'tanico-tre-wt90nb',width:.9,depth:.6,height:.85,rotation:0,placementMode:'floor'});
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(previous.filter((_,i)=>i!==1).map(cost)).toEqual(current.slice(0,8).filter((_,i)=>i!==1).map(cost));
  expect([previous[1].unitPriceYen,current[1].unitPriceYen,current[8].unitPriceYen]).toEqual([120000,120000,120000]);
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(9);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual(['76000','54000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(7);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('HR120BT newly retrieved source exact all-refrigerator sku only; old HR75 and same-envelope HRF prices independent',async()=>{
  const hr=unit('hoshizaki-hr120bt-handle683',1),h75=unit('hoshizaki-hr75bt3',2),hrf=unit('hoshizaki-hrf120bt3-handle683',3);
  const ref=manufacturerReferencePriceAudit(hr);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'ホシザキ',model:'HR-120BT',kind:'fridge',registeredDimensionsMm:[1200,683,1910],unitPriceExTaxYen:1323000,taxScope:'ex-tax',sourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-120t/'}});
  expect(ref.reference?.sourceObservation).toContain('当日取得本文');
  expect(ref.reference?.productScope).toContain('公称D650＋閉時取手参考33＝登録D683');
  expect(ref.reference?.productScope).toContain('開扉D1191');
  for(const patch of [{assetPresetId:hrf.assetPresetId},{shapeKey:hrf.shapeKey},{model:hrf.model},{kind:hrf.kind},{model:'HR-120BT-ML'},{model:'HR-120BT3'},{model:'HR-120XT-1'},{depth:.650},{depth:1.191},{height:1.940},{width:.75},{supportFixtureId:'unapproved'},{adjustment:{kind:'custom-dimension' as const,referencePresetId:hr.assetPresetId,reason:'編集'}}])
   expect(manufacturerReferencePriceAudit({...hr,...patch}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit(h75).status).toBe('price-unconfirmed');
  expect(manufacturerReferencePriceAudit(hrf).reference?.unitPriceExTaxYen).toBe(1612000);
  expect(manufacturerReferencePriceAudit({...hrf,assetPresetId:hr.assetPresetId}).status).toBe('identity-dimensions-unconfirmed');
  const docs=makeDocument(createDefaultProject('restaurant'),[],[hr,h75,hrf],[]);
  const prior=JSON.stringify(docs);
  const result=analyzeDesign({project:docs.project,zones:docs.zones,fixtures:docs.fixtures,fixtureTypes:docs.fixtureTypes,levels:docs.levels});
  expect(result.totalCostYen).toBe(1100000);
  expect(result.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:3,pricedFixtureCount:2,unconfirmedPriceCount:1,subtotalExTaxYen:2935000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(docs).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(3);
  expect(rows.map(r=>r.slice(27,31))).toEqual(['350000','350000','400000'].map(x=>['category-estimate','',x,'unverified']));
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','1323000','https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-120t/']);
  expect(rows[1].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(rows[2][32]).toBe('1612000');
  expect(JSON.stringify(docs)).toBe(prior);
 });
 it('17th HR trial replaces only old HR75 in a distinct 22-fixture variant, no estimate delta, two reference prices',async()=>{
  const old=buildBusinessSampleDocument(JSON.parse(ramen22Text) as BusinessSampleManifest);
  const next=buildBusinessSampleDocument(JSON.parse(hr22Text) as BusinessSampleManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(1166000);expect(b.totalCostYen).toBe(1166000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:22,pricedFixtureCount:1,unconfirmedPriceCount:21,subtotalExTaxYen:219000});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:22,pricedFixtureCount:2,unconfirmedPriceCount:20,subtotalExTaxYen:1542000});
  const known=Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]));
  expect(known).toEqual({'MGF-18K':[1,219000,219000],'HR-120BT':[1,1323000,1323000]});
  const oldHr=old.document.fixtures.find(f=>f.assetPresetId==='hoshizaki-hr75bt3')!,newHr=next.document.fixtures.find(f=>f.assetPresetId==='hoshizaki-hr120bt-handle683')!;
  expect(manufacturerReferencePriceAudit(oldHr).status).toBe('price-unconfirmed');
  expect(next.document.fixtures.some(f=>f.assetPresetId==='hoshizaki-hr75bt3')).toBe(false);
  expect(newHr).toMatchObject({assetPresetId:'hoshizaki-hr120bt-handle683',shapeKey:'fridge-four-door-single-refrigerator-closed',width:1.2,depth:.683,height:1.91,rotation:0,placementMode:'floor'});
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(previous.filter((_,i)=>i!==5).map(cost)).toEqual(current.filter((_,i)=>i!==5).map(cost));
  expect([previous[5].unitPriceYen,current[5].unitPriceYen]).toEqual([350000,350000]);
  expect(next.diagnostics.unplaced).toHaveLength(5);
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(22);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual(['1323000','219000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(20);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('MRY-CL06 only source-backed exact automatic gas SKU and raised lift static reference; no manual, alternate or installed inference',async()=>{
  const source='https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_rmn_030/';
  const mry=unit('maruzen-mrycl06-fixed-lift1190',1);
  const ref=manufacturerReferencePriceAudit(mry);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'MRY-CL06',kind:'custom',registeredDimensionsMm:[600,700,1190],unitPriceExTaxYen:1148000,taxScope:'ex-tax',sourceUrl:source}});
  for(const term of ['公称H800','BG参考H950','排気筒参考H1145','上昇リフト参考H1190（登録）','カゴ未装着','実稼働範囲・施工は別確認'])expect(ref.reference?.productScope).toContain(term);
  expect(ref.reference?.sourceObservation).toContain('公式カタログ印刷p4');
  for(const value of ['MRY-C06','MRY-CL04','MRY-CL06D','MREY-06','MREY-L06','MRIY-06'])expect(manufacturerReferencePriceAudit({...mry,model:value}).status).toBe('identity-dimensions-unconfirmed');
  for(const h of [.8,.85,.95,1.145,1.19+.0001])expect(manufacturerReferencePriceAudit({...mry,height:h}).status).toBe('identity-dimensions-unconfirmed');
  const manual=unknown('manual-mrey',{manufacturer:'マルゼン',model:'MREY-06',width:.45,depth:.6,height:1.04});
  const gasManual=unknown('manual-c06',{manufacturer:'マルゼン',model:'MRY-C06',width:.45,depth:.7,height:1.19});
  const other=[manual,gasManual];
  expect(other.map(f=>manufacturerReferencePriceAudit(f).status)).toEqual(['price-unconfirmed','price-unconfirmed']);
  const doc=makeDocument(createDefaultProject('restaurant'),[],[mry,...other],[]);
  const before=JSON.stringify(doc);
  const analysis=analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels});
  expect(analysis.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:3,pricedFixtureCount:1,unconfirmedPriceCount:2,subtotalExTaxYen:1148000});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(doc).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(3);
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','1148000',source]);
  expect(rows[1].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(rows[2].slice(31)).toEqual(['price-unconfirmed','','','','','','']);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('18th fixed MRY trial adds one exact SKU and keeps all 22 old budget rows and five unplaced requirements unchanged',async()=>{
  const oldManifest=JSON.parse(hr22Text) as BusinessSampleManifest,nextManifest=JSON.parse(mry23Text) as BusinessSampleManifest;
  const old=buildBusinessSampleDocument(oldManifest),next=buildBusinessSampleDocument(nextManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  expect(nextManifest.gaps).toEqual(oldManifest.gaps);expect(nextManifest.routes).toEqual(oldManifest.routes);expect(nextManifest.zones).toEqual(oldManifest.zones);
  expect(nextManifest.fixtures.slice(0,-1)).toEqual(oldManifest.fixtures);
  expect(old.diagnostics.unplaced).toHaveLength(5);expect(next.diagnostics.unplaced).toHaveLength(5);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(1166000);expect(b.totalCostYen).toBe(1216000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:22,pricedFixtureCount:2,unconfirmedPriceCount:20,subtotalExTaxYen:1542000});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:23,pricedFixtureCount:3,unconfirmedPriceCount:20,subtotalExTaxYen:2690000});
  expect(Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]))).toEqual({'MGF-18K':[1,219000,219000],'HR-120BT':[1,1323000,1323000],'MRY-CL06':[1,1148000,1148000]});
  const mry=next.document.fixtures.find(f=>f.assetPresetId==='maruzen-mrycl06-fixed-lift1190')!;
  expect(mry).toMatchObject({manufacturer:'マルゼン',model:'MRY-CL06',kind:'custom',shapeKey:'noodle-boiler-auto-lift-closed-shutter-reference',width:.6,depth:.7,height:1.19,rotation:0,placementMode:'floor'});
  expect(mry.x).toBeCloseTo(1.7,9);expect(mry.y).toBeCloseTo(2.2,9);
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(current.slice(0,-1).map(cost)).toEqual(previous.map(cost));
  expect(current.at(-1)).toMatchObject({unitPriceYen:50000,subtotalYen:50000,quantity:1});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(23);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual(['1323000','219000','1148000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(20);
  expect(rows.at(-1)!.slice(27,31)).toEqual(['category-estimate','','50000','unverified']);
  expect(rows.at(-1)!.slice(31,34)).toEqual(['reference-listed','1148000','https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_rmn_030/']);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('MBK-4 stand only, no price inheritance or combination / unsupported oven double count',()=>{
  const stand=unit('maruzen-mbk4-stand770645850',1),proof=unit('maruzen-mbkh4e-handle680-closed',2);
  const ref=manufacturerReferencePriceAudit(stand);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'MBK-4',kind:'custom',registeredDimensionsMm:[770,645,850],unitPriceExTaxYen:83000,taxScope:'ex-tax',sourceUrl:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=27'}});
  expect(ref.reference?.productScope).toContain('組合せ税抜957,000円は別資料の参考小計のみ（本件に合算しない）');
  for(const model of ['MBCO-4E','MBCO-4E＋MBK-4','MBK-S4','MBK-5','MBKH-4E'])expect(manufacturerReferencePriceAudit({...stand,model}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...stand,height:1.410}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...stand,shapeKey:proof.shapeKey}).status).toBe('identity-dimensions-unconfirmed');
  expect(manufacturerReferencePriceAudit({...stand,supportFixtureId:proof.id}).status).toBe('identity-dimensions-unconfirmed');
  const oven=unknown('oven-hold',{manufacturer:'マルゼン',model:'MBCO-4E',placementMode:'surface',supportFixtureId:stand.id});
  expect(manufacturerReferencePriceAudit(oven).reference).toBeNull();
  expect(manufacturerReferencePriceAudit(unknown('group-reference',{manufacturer:'マルゼン',model:'MBCO-4E＋MBK-4',height:1.410})).reference).toBeNull();
  expect(summarizeManufacturerReferenceBudget([stand,proof,oven])).toMatchObject({pricedFixtureCount:2,subtotalExTaxYen:631000});
 });
 it('19th MBK stand adds 83000 reference only and 50000 estimate; previous 14 fixtures and reservations stay intact',async()=>{
  const oldManifest=JSON.parse(bakery14Text) as BusinessSampleManifest,nextManifest=JSON.parse(mbk15Text) as BusinessSampleManifest;
  expect(nextManifest.fixtures.slice(0,-1)).toEqual(oldManifest.fixtures);
  expect(nextManifest.gaps).toEqual(oldManifest.gaps);expect(nextManifest.routes).toEqual(oldManifest.routes);expect(nextManifest.zones).toEqual(oldManifest.zones);
  const old=buildBusinessSampleDocument(oldManifest),next=buildBusinessSampleDocument(nextManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  expect(old.diagnostics.unplaced).toHaveLength(7);expect(next.diagnostics.unplaced).toHaveLength(7);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(2010000);expect(b.totalCostYen).toBe(2060000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:14,pricedFixtureCount:5,unconfirmedPriceCount:9,subtotalExTaxYen:2576000});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:15,pricedFixtureCount:6,unconfirmedPriceCount:9,subtotalExTaxYen:2659000});
  const known=Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]));
  expect(known).toEqual({'BW-096':[1,53000,53000],'BW-156':[1,75000,75000],'RT-150MNCJ':[1,880000,880000],'MBKH-4E':[1,548000,548000],'AS25C':[1,1020000,1020000],'MBK-4':[1,83000,83000]});
  const stand=next.document.fixtures.find(f=>f.assetPresetId==='maruzen-mbk4-stand770645850')!;
  expect(stand).toMatchObject({manufacturer:'マルゼン',model:'MBK-4',kind:'custom',shapeKey:'stand-seven-rail-open-bay-reference',width:.770,depth:.645,height:.850,rotation:180,placementMode:'floor'});
  expect(stand.x).toBeCloseTo(4.565,9);expect(stand.y).toBeCloseTo(3,9);
  expect(next.document.fixtures.some(f=>f.model==='MBCO-4E'||f.supportFixtureId===stand.id)).toBe(false);
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(current.slice(0,-1).map(cost)).toEqual(previous.map(cost));expect(current.at(-1)).toMatchObject({unitPriceYen:50000,subtotalYen:50000,quantity:1});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(15);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual(['75000','53000','880000','548000','1020000','83000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(9);
  expect(rows.at(-1)!.slice(27,31)).toEqual(['category-estimate','','50000','unverified']);
  expect(rows.at(-1)!.slice(31,34)).toEqual(['reference-listed','83000','https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=27']);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('MIHL-10 exact standard-plate SKU and estimated D765 reference only; nominal, K/S variants, edited or supported units never inherit price',async()=>{
  const ih=unit('maruzen-mihl10-back1325-reference',1),source='https://www.maruzen-kitchen.co.jp/product/warmer-all/ih-stove/item-ih_rtcs_070/';
  const ref=manufacturerReferencePriceAudit(ih);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'マルゼン',model:'MIHL-10',kind:'custom',registeredDimensionsMm:[600,765,1325],unitPriceExTaxYen:929000,taxScope:'ex-tax',sourceUrl:source}});
  for(const term of ['公称本体600×750×450mm','総高H1325','突出15mmは独立推定','登録参考D765','公称D750／設置寸法保証ではない','水栓S・耐衝撃K別型','支持架台を含まない'])expect(ref.reference?.productScope).toContain(term);
  for(const p of [{model:'MIHL-10S'},{model:'MIHL-K10'},{model:'MIHL-K10S'},{model:'MIHL-03D'},{depth:.750},{depth:.7651},{height:.450},{height:1.2},{sourceUrl:source},{supportFixtureId:'stand'},{placementMode:'surface' as const}])expect(manufacturerReferencePriceAudit({...ih,...p}).status).toBe('identity-dimensions-unconfirmed');
  const other=[unknown('ih-s',{manufacturer:'マルゼン',model:'MIHL-10S',width:.6,depth:.765,height:1.325}),unknown('ih-k',{manufacturer:'マルゼン',model:'MIHL-K10',width:.6,depth:.765,height:1.325})];
  expect(other.map(f=>manufacturerReferencePriceAudit(f).status)).toEqual(['price-unconfirmed','price-unconfirmed']);
  const edited={...ih,id:'edited',depth:.7651};
  expect(summarizeManufacturerReferenceBudget([ih,edited,...other])).toMatchObject({newFixtureRecordCount:4,pricedFixtureCount:1,conditionExcludedCount:1,unconfirmedPriceCount:2,subtotalExTaxYen:929000});
  const doc=makeDocument(createDefaultProject('restaurant'),[],[ih,edited,...other],[]);
  const before=JSON.stringify(doc),[header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(doc).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(4);
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','929000',source]);expect(rows[1].slice(31)).toEqual(['identity-dimensions-unconfirmed','','','','','','']);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('20th MIHL static trial adds 929000 reference only; previous 23 estimate rows and five unplaced requirements stay unchanged',async()=>{
  const oldManifest=JSON.parse(mry23Text) as BusinessSampleManifest,nextManifest=JSON.parse(mihl24Text) as BusinessSampleManifest;
  expect(nextManifest.fixtures.slice(0,-1)).toEqual(oldManifest.fixtures);
  expect(nextManifest.gaps).toEqual(oldManifest.gaps);expect(nextManifest.routes).toEqual(oldManifest.routes);expect(nextManifest.zones).toEqual(oldManifest.zones);
  const old=buildBusinessSampleDocument(oldManifest),next=buildBusinessSampleDocument(nextManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  expect(old.diagnostics.unplaced).toHaveLength(5);expect(next.diagnostics.unplaced).toHaveLength(5);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(1216000);expect(b.totalCostYen).toBe(1266000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:23,pricedFixtureCount:3,unconfirmedPriceCount:20,subtotalExTaxYen:2690000});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:24,pricedFixtureCount:4,unconfirmedPriceCount:20,subtotalExTaxYen:3619000});
  expect(Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]))).toEqual({'MGF-18K':[1,219000,219000],'HR-120BT':[1,1323000,1323000],'MRY-CL06':[1,1148000,1148000],'MIHL-10':[1,929000,929000]});
  const ih=next.document.fixtures.find(f=>f.assetPresetId==='maruzen-mihl10-back1325-reference')!;
  expect(ih).toMatchObject({manufacturer:'マルゼン',model:'MIHL-10',kind:'custom',shapeKey:'induction-floor-single-plate-tall-backguard-static-reference',width:.6,depth:.765,height:1.325,rotation:0,placementMode:'floor'});
  expect(ih.x).toBeCloseTo(2.5,9);expect(ih.y).toBeCloseTo(2.2,9);
  expect(next.document.fixtures.some(f=>f.supportFixtureId===ih.id)).toBe(false);
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(current.slice(0,-1).map(cost)).toEqual(previous.map(cost));expect(current.at(-1)).toMatchObject({unitPriceYen:50000,subtotalYen:50000,quantity:1});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(24);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual(['1323000','219000','1148000','929000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(20);
  expect(rows.at(-1)!.slice(27,31)).toEqual(['category-estimate','','50000','unverified']);
  expect(rows.at(-1)!.slice(31,34)).toEqual(['reference-listed','929000','https://www.maruzen-kitchen.co.jp/product/warmer-all/ih-stove/item-ih_rtcs_070/']);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('MRS-060FWSR2-15 exact source identity, fixed closed reference D743.5 and 992000 price; nominal/open/modified/variant prices refused',async()=>{
  const cold=unit('galilei-mrs060fwsr2-15-closed-rear7435-reference',1),source='https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=50&tyubunrui_id=5';
  const ref=manufacturerReferencePriceAudit(cold);
  expect(ref).toMatchObject({status:'reference-listed',reference:{manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',kind:'fridge',registeredDimensionsMm:[602,743.5,1500],unitPriceExTaxYen:992000,taxScope:'ex-tax',sourceUrl:source}});
  for(const term of ['公称600×650×1500mm','正面W602','固定閉参考602×743.5×1500mm','後50＋前93.5','開110°D1262','調整H1510','三重玻璃資料値、単一透過面参考','支持・施工未確認'])expect(ref.reference?.productScope).toContain(term);
  for(const p of [{model:'MRS-060FWSR2'},{model:'MRS-060FWTR2'},{model:'MRS-060FWSR-15'},{manufacturer:'フクシマガリレイ'},{depth:.650},{depth:.7436},{depth:1.262},{height:1.510},{width:.600},{sourceUrl:source},{supportFixtureId:'stand'},{placementMode:'surface' as const}])expect(manufacturerReferencePriceAudit({...cold,...p}).status).toBe('identity-dimensions-unconfirmed');
  const other=[unknown('tall-cold',{manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2',width:.6,depth:.65,height:1.9}),unknown('old-family',{manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR-15',width:.6,depth:.65,height:1.5})];
  expect(other.map(f=>manufacturerReferencePriceAudit(f).status)).toEqual(['price-unconfirmed','price-unconfirmed']);
  const edited={...cold,id:'edited',depth:.7436};
  expect(summarizeManufacturerReferenceBudget([cold,edited,...other])).toMatchObject({newFixtureRecordCount:4,pricedFixtureCount:1,conditionExcludedCount:1,unconfirmedPriceCount:2,subtotalExTaxYen:992000});
  const doc=makeDocument(createDefaultProject('retail'),[],[cold,edited,...other],[]);
  const before=JSON.stringify(doc),[header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(doc).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(4);
  expect(rows[0].slice(31,34)).toEqual(['reference-listed','992000',source]);expect(rows[1].slice(31)).toEqual(['identity-dimensions-unconfirmed','','','','','','']);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('21st MRS frozen reference adds one exact SKU; previous 33 estimates, 4 unfilled requirements and routes stay exact',async()=>{
  const oldManifest=JSON.parse(board33Text) as BusinessSampleManifest,nextManifest=JSON.parse(mrs34Text) as BusinessSampleManifest;
  expect(nextManifest.fixtures.slice(0,-1)).toEqual(oldManifest.fixtures);
  expect(nextManifest.gaps).toEqual(oldManifest.gaps);expect(nextManifest.routes).toEqual(oldManifest.routes);expect(nextManifest.zones).toEqual(oldManifest.zones);
  const old=buildBusinessSampleDocument(oldManifest),next=buildBusinessSampleDocument(nextManifest);
  expect(old.diagnostics.issues).toEqual([]);expect(next.diagnostics.issues).toEqual([]);
  expect(old.diagnostics.unplaced).toHaveLength(4);expect(next.diagnostics.unplaced).toHaveLength(4);
  const before=JSON.stringify([old.document,next.document]);
  const analyze=(doc:typeof old.document)=>analyzeDesign({project:doc.project,zones:doc.zones,fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,levels:doc.levels,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings,materials:doc.materials});
  const a=analyze(old.document),b=analyze(next.document);
  expect(a.totalCostYen).toBe(5210000);expect(b.totalCostYen).toBe(5560000);
  expect(a.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:33,pricedFixtureCount:11,unconfirmedPriceCount:22,subtotalExTaxYen:12397070});
  expect(b.manufacturerReferenceBudget).toMatchObject({newFixtureRecordCount:34,pricedFixtureCount:12,unconfirmedPriceCount:22,subtotalExTaxYen:13389070});
  expect(Object.fromEntries(b.manufacturerReferenceBudget.lines.map(l=>[l.reference.model,[l.quantity,l.reference.unitPriceExTaxYen,l.subtotalExTaxYen]]))).toEqual({'SAR-350TVC':[9,1373000,12357000],'61-535-29-1':[1,23880,23880],'61-26-5-1':[1,16190,16190],'MRS-060FWSR2-15':[1,992000,992000]});
  const cold=next.document.fixtures.find(f=>f.assetPresetId==='galilei-mrs060fwsr2-15-closed-rear7435-reference')!;
  expect(cold).toMatchObject({manufacturer:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',kind:'fridge',shapeKey:'freezer-single-glass-door-six-shelf-closed-reference',width:.602,depth:.7435,height:1.5,rotation:0,placementMode:'floor'});
  expect(cold.x).toBeCloseTo(2,9);expect(cold.y).toBeCloseTo(2.55,9);
  expect(next.document.fixtures.some(f=>f.supportFixtureId===cold.id)).toBe(false);
  const previous=a.costLines.filter(x=>x.category==='fixture'),current=b.costLines.filter(x=>x.category==='fixture');
  const cost=(x:typeof previous[number])=>[x.label,x.quantity,x.unitPriceYen,x.subtotalYen];
  expect(current.slice(0,-1).map(cost)).toEqual(previous.map(cost));expect(current.at(-1)).toMatchObject({unitPriceYen:350000,subtotalYen:350000,quantity:1});
  const [header,...rows]=csvRows(await fixtureSpecificationAuditCsvBlob(next.document).text());
  expect(header).toHaveLength(38);expect(rows).toHaveLength(34);
  expect(rows.filter(r=>r[31]==='reference-listed').map(r=>r[32])).toEqual([...Array(9).fill('1373000'),'23880','16190','992000']);
  expect(rows.filter(r=>r[31]==='price-unconfirmed')).toHaveLength(22);
  expect(rows.at(-1)!.slice(27,31)).toEqual(['category-estimate','','350000','unverified']);
  expect(rows.at(-1)!.slice(31,34)).toEqual(['reference-listed','992000','https://www.galilei.co.jp/products/search/?daibunrui_id=2&syobunrui_id=50&tyubunrui_id=5']);
  expect(JSON.stringify([old.document,next.document])).toBe(before);
 });
 it('visible separate reference subtotal, price source and unknown state in Metrics/Inspector',()=>{
  const a=unit(catalog[0].presetId,1,{unitCostYen:0}),b=unit(catalog[7].presetId,2),u=unit('storeexpress-61-838-6-1-black-flat-open-h910-reference',3);
  const fs=[a,b,u],project=createDefaultProject('retail'),analysis=analyzeDesign({project,zones:[],fixtures:fs,levels:LEVELS});
  const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fs} analysis={analysis} scope={{kind:'building',label:'全館',levelCount:2}} onScopeChange={vi.fn()}/>);
  expect(html).toContain('登録範囲概算');
  expect(html).toContain('data-role="fixture-cost-unit-exact" aria-label="概算単価 0円"');
  expect(html).toContain('data-role="manufacturer-reference-subtotal">573,970円');
  expect(html).toContain('メーカー価格未確認 1件');
  expect(html).toContain(catalog[0].sourceUrl);expect(html).toContain(MANUFACTURER_REFERENCE_DATE);
  expect(html).toContain('登録範囲概算との合算不可');
  const details=renderToStaticMarkup(<FixtureSpecificationCard fixture={a} fixtureTypes={[]} disabled onUpdate={vi.fn()}/>);
  expect(details).toContain('個別入力・見積未確認 ¥0');
  expect(details).toContain('data-role="manufacturer-reference-price"');
  expect(details).toContain('25,970');expect(details).toContain(catalog[0].sourceUrl);
  const unknownDetails=renderToStaticMarkup(<FixtureSpecificationCard fixture={u} fixtureTypes={[]} disabled onUpdate={vi.fn()}/>);
  expect(unknownDetails).toContain('メーカー価格未確認');expect(unknownDetails).not.toContain('公式価格資料');
  const noPrice=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={[u]} analysis={analyzeDesign({project,zones:[],fixtures:[u]})} scope={{kind:'building',label:'全館',levelCount:1}} onScopeChange={vi.fn()}/>);
  expect(noPrice).toContain('—（資料一致単価なし）');
 });
});
