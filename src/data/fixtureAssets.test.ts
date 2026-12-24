import { describe, expect, it } from 'vitest';
import { FIXTURE_ASSET_PRESETS, resolveAssetRenderProfile, createFixtureFromPreset } from './fixtureAssets';

describe('explicit black SANDSBERG table variant',()=>{
  it('retains old generic preset separately and uses exact official table-only dimensions',()=>{
    const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='ikea-sandsberg-09420394-black')!;
    const old=FIXTURE_ASSET_PRESETS.find(p=>p.id==='ikea-sandsberg-table')!;
    expect([p.widthMm,p.depthMm,p.heightMm]).toEqual([1100,670,750]);
    expect(p.model).toContain('094.203.94');expect(p.label).toContain('椅子別');expect(old.color).not.toBe(p.color);
    expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'table-light',placementMode:'floor'});
  });
});
describe('manufacturer worktable variants', () => {
  it('distinguishes the standard backguard model from the explicit NB with the same tabletop height', () => {
    const standard = FIXTURE_ASSET_PRESETS.find(p => p.id === 'tanico-tre-wt180')!;
    const nb = FIXTURE_ASSET_PRESETS.find(p => p.id === 'tanico-tre-wt180nb')!;
    expect(standard.model).toBe('TRE-WT-180');
    expect(nb.model).toBe('TRE-WT-180NB');
    expect([nb.widthMm, nb.depthMm, nb.heightMm]).toEqual([1800, 600, 850]);
    expect(standard.heightMm).toBe(850); // Existing support plane; not a certified complete envelope.
    expect(standard.sourceNote).toContain('全高未認証');
    expect(nb.sourceNote).toContain('バックガードなし');
    expect(resolveAssetRenderProfile(nb.id)).toEqual({ shapeKey: 'worktable-open', placementMode: 'floor' });
    expect(new Set(FIXTURE_ASSET_PRESETS.map(p => p.id)).size).toBe(FIXTURE_ASSET_PRESETS.length);
  });
});

describe('manufacturer drainboard sink variants', () => {
  it('does not silently replace the right-drainboard BSM1-126R with no-backguard RN', () => {
    const standard = FIXTURE_ASSET_PRESETS.find(p => p.id === 'maruzen-bsm1-126r')!;
    const nb = FIXTURE_ASSET_PRESETS.find(p => p.id === 'maruzen-bsm1-126rn')!;
    expect(standard.model).toBe('BSM1-126R');
    expect(nb.model).toBe('BSM1-126RN');
    expect([nb.widthMm, nb.depthMm, nb.heightMm]).toEqual([1200, 600, 800]);
    expect(standard.sourceNote).toContain('全高未認証');
    expect(nb.sourceNote).toContain('バックガードなし');
    expect(resolveAssetRenderProfile(nb.id)).toEqual({ shapeKey: 'sink-single', placementMode: 'floor' });
    expect(new Set(FIXTURE_ASSET_PRESETS.map(p=>p.id)).size).toBe(FIXTURE_ASSET_PRESETS.length);
  });
});

it('keeps the independent chair SKU and table-only SKU separate',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='ikea-sandsberg-chair-80605430-black')!;
  expect(p.kind).toBe('chair');
  expect(p.model).toContain('806.054.30');
  expect([p.widthMm,p.depthMm,p.heightMm]).toEqual([390,470,770]);
  expect(p.sourceNote).toContain('座面高450mm');
});

it('treats the Web3800P G3 10.4 customer display as an explicit counter-standing variant',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='teraoka-web3800p-g3-customer104')!;
  expect([p.widthMm,p.depthMm,p.heightMm]).toEqual([360,368,332]);
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'pos-compact',placementMode:'surface'});
  expect(p.model).not.toBe(FIXTURE_ASSET_PRESETS.find(p=>p.id==='teraoka-web3800p')?.model);
});

it('keeps the household STIG counter chair distinct from dining chairs',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='ikea-stig-10498419-black-63')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['chair',400,420,900]);
  expect(p.sourceNote).toContain('座面高630mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'chair-counter-high',placementMode:'floor'});
});

it('retains older cassette body preset and separately lists panel-only exterior',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='mitsubishi-pl-zrp80ea-plp-p160ewf-panel')!;
  const old=FIXTURE_ASSET_PRESETS.find(p=>p.id==='mitsubishi-pl-zrp80ea')!;
  expect([p.widthMm,p.depthMm,p.heightMm]).toEqual([950,950,40]);
  expect([old.widthMm,old.depthMm,old.heightMm]).toEqual([840,840,298]);
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'aircon-cassette-panel',placementMode:'ceiling'});
});

it('lists legacy ice maker separately with nominal minimum foot setting and no fridge functionality',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-im25m2')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',395,450,770]);
  expect(p.sourceNote).toContain('770〜800mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'ice-maker-undercounter',placementMode:'floor'});
});

it('lists closed-door microwave separately with manufacturer nominal outer dimensions and countertop placement',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-hmn18d')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',422,476,337]);
  expect(p.sourceNote).toContain('330×310×175mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'microwave-counter',placementMode:'surface'});
});

it('lists exact closed-door floor dishwasher with fixed minimum foot setting, not a sink or other appliance',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-jwe400tuc')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',600,600,800]);
  expect(p.sourceNote).toContain('800〜820mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'dishwasher-undercounter',placementMode:'floor'});
});

it('labels Tiger listed approximate dimensions rather than an actual measured product tolerance',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='tiger-jno-a361xs')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',360,426,383]);
  expect(p.sourceNote).toContain('概寸');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'rice-cooker-closed',placementMode:'surface'});
});

it('lists exact nominal countertop water dispenser without implying functional utility connections',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-diw30ap')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',260,500,660]);
  expect(p.sourceNote).toContain('配管');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'water-dispenser-counter',placementMode:'surface'});
});

it('lists Yamato scale at lowest nominal height with blank display and no measurement certification',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamato-uds211w10-min168')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',248,270,168]);
  expect(p.sourceNote).toContain('168〜175mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'digital-scale-counter',placementMode:'surface'});
});

it('lists exact nominal empty-well fryer without operational certification',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-mef5tae')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',300,420,200]);
  expect(p.sourceNote).toContain('未認証');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'fryer-counter',placementMode:'surface'});
});

it('lists CR-44 full handle envelope separately from the 100mm deck with no support permission',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-cr44')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',450,450,150]);
  expect(p.sourceNote).toContain('載置先対象外');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'rice-cart-low',placementMode:'floor'});
});

it('lists BDS-156 fixed closed cupboard nominal envelope without load or operation claims',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-bds156')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',1500,600,1800]);
  expect(p.sourceNote).toContain('脚高150mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'dish-cupboard-closed',placementMode:'floor'});
});

it('lists MIC-3A including the handle projection at minimum fixed height',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-mic3a-min403')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',500,553,403]);
  expect(p.sourceNote).toContain('取手+53mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'combi-oven-closed',placementMode:'surface'});
});

it('lists RT-120MNCG-ML full handle depth separately from the actual deck',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-rt120mncgml')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',1200,626,800]);
  expect(p.sourceNote).toContain('天板D600');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'cold-worktable-closed',placementMode:'floor'});
});

it('lists BSHD-064H full backsplash height separately from the basin',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-bshd064h')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',600,450,1250]);
  expect(p.sourceNote).toContain('支持先対象外');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'handwash-dispenser-stand',placementMode:'floor'});
});

it('lists YW-20L-ID nominal separate two-sided openings without capacity or support claim',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-yw20lid')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',500,500,990]);
  expect(p.sourceNote).toContain('支持先対象外');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'dual-inlet-wastebin',placementMode:'floor'});
});

it('lists PTE white countertop nominal minimum-height only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='hoshizaki-pte100h3wb-wh-min840')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',450,527,840]);
  expect(p.sourceNote).toContain('最低高840mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'tea-dispenser-counter',placementMode:'surface'});
});

it('lists MCF fixed floor closed exterior only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-mcf085b')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',850,500,1530]);
  expect(p.sourceNote).toContain('脚150mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'knife-board-cabinet-closed',placementMode:'floor'});
});

it('lists MSD fixed open receiver only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-msdl5151')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',530,640,900]);
  expect(p.sourceNote).toContain('受台510×510mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'open-lift-dish-dispenser',placementMode:'floor'});
});

it('lists deployed X-J fixed empty cart only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-ca387000xmb')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',710,660,950]);
  expect(p.sourceNote).toContain('交換袋460×530×700mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'x-frame-dust-cart-open',placementMode:'floor'});
});

it('lists P-24 blue fixed empty stand only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-ya97lidbl')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',972,208,540]);
  expect(p.sourceNote).toContain('24本用');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'umbrella-stand-octo-open',placementMode:'floor'});
});

it('lists the fixed retracted YG guide pole only',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-yg41lpc')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',406,406,972]);
  expect(p.sourceNote).toContain('収納状態のみ表示');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'guide-pole-belt-stowed',placementMode:'floor'});
});

it('lists the C sign body without an optional panel',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-yo52lpc')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',460,300,680]);
  expect(p.sourceNote).toContain('別売表示面板は含めず');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'sign-brilliant-c-blank',placementMode:'floor'});
});

it('lists the empty twenty-level MBRC cart without trays',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-mbrc620')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',495,620,1705]);
  expect(p.sourceNote).toContain('天板なし');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'bakery-rack-cart-empty',placementMode:'floor'});
});

it('lists minimum fixed YB standing support, not an adjustable chair',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-yb173lle-min600')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',430,375,600]);
  expect(p.sourceNote).toContain('最小600mm固定');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'stand-support-chair-min600',placementMode:'floor'});
});

it('lists independent three-seat plywood bench as an exterior-only custom fixture',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamazaki-yb168lwn')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',1480,395,430]);
  expect(p.sourceNote).toContain('自作数式木目');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'three-seat-plywood-bench',placementMode:'floor'});
});

it('lists the empty two tier PVN901 cart independently from baskets',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamato-pvn901ec100')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',521,571,951]);
  expect(p.sourceNote).toContain('かごは含まない');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'shopping-cart-two-tier-empty',placementMode:'floor'});
});

it('lists empty SL20 basket as surface placement, not compatible cart load',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='yamato-sl20-red-darkgray-folded')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',510,360,240]);
  expect(p.sourceNote).toContain('カート適合');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'shopping-basket-perforated-folded',placementMode:'surface'});
});

it('lists fixed minimum height smart elbow rack with no goods or shelf',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='storeexpress-61-818-91-2-black-min1160')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',1250,470,1160]);
  expect(p.sourceNote).toContain('最低高1160mm固定');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'garment-rack-h-base-min1160',placementMode:'floor'});
});

it('lists the open top fitting room with the separately sold curtain absent',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='storeexpress-61-427-34-1-white-curtainless')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',870,900,2100]);
  expect(p.sourceNote).toContain('別売カーテンなし');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'fitting-room-curtainless-open-top',placementMode:'floor'});
});

it('lists mirrored shoe-fitting stool as a visual floor display, not a dining table',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='storeexpress-61-139-7-1-shoe-mirror-stool')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',760,355,400]);
  expect(p.sourceNote).toContain('鏡面280×310mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'shoe-mirror-stool-dual-ended',placementMode:'floor'});
});

it('lists the open static CM691 signage, no display operation',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='first-comabo-cm691-yellow-open')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',330,380,887]);
  expect(p.sourceNote).toContain('画面消灯');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'signage-digital-a-frame-open',placementMode:'floor'});
});

it('lists BS2-126N as a twin independent empty sink, not a worktable',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-bs2-126n')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',1200,600,800]);
  expect(p.sourceNote).toContain('各槽545×460×250mm');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'sink-double-no-backguard',placementMode:'floor'});
});

it('distinguishes MEG-066 nominal case and fixed projection envelope; new fixtures require a surface',()=>{
  const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='maruzen-meg066')!;
  expect([p.kind,p.widthMm,p.depthMm,p.heightMm]).toEqual(['custom',600,630,400]);
  expect(p.sourceNote).toContain('公称本体600×600×300mm');
  expect(p.sourceNote).toContain('前面保護棒30mm・背ガード100mm');
  expect(p.sourceNote).toContain('支持先対象外');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'electric-griddle-countertop',placementMode:'surface'});
  const f=createFixtureFromPreset(p,1.5,2);
  expect(f).toMatchObject({assetPresetId:p.id,shapeKey:'electric-griddle-countertop',placementMode:'surface',width:.6,depth:.63,height:.4,x:1.2,y:1.685});
  expect(f.supportFixtureId).toBeUndefined();
});

it('retains existing lateral showcase ID and exact nominal size, now verifies the official four-shelf black closed 61-830-39-2 variant',()=>{
  const matches=FIXTURE_ASSET_PRESETS.filter(p=>p.id==='storeexpress-lateral-showcase-90-180');
  expect(matches).toHaveLength(1);
  const p=matches[0];
  expect([p.kind,p.model,p.widthMm,p.depthMm,p.heightMm]).toEqual(['shelf','61-830-39-2',954,419,1800]);
  expect(p.sourceUrl).toBe('https://www.store-express.com/shop/g/g61-830-39-2/');
  expect(p.sourceNote).toContain('既存ASKUL AEK6874');expect(p.sourceNote).toContain('ガラス棚4枚898×348×5mm');
  expect(p.sourceNote).toContain('内寸904×369×1422mm');expect(p.sourceNote).toContain('支持先対象外');
  expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'lateral-glass-showcase-closed',placementMode:'floor'});
  const f=createFixtureFromPreset(p,2,3);
  expect(f).toMatchObject({assetPresetId:p.id,shapeKey:'lateral-glass-showcase-closed',kind:'shelf',placementMode:'floor',width:.954,depth:.419,height:1.8,x:1.523,y:2.791});
});

it('retains AS-X404R2W existing preset exact body envelope distinctly from installation and opening dimensions',()=>{
 const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='fujitsu-as-x404r2')!;
 expect([p.kind,p.model,p.widthMm,p.depthMm,p.heightMm]).toEqual(['aircon','AS-X404R2W',798,396,293]);
 expect(p.sourceNote).toContain('旧表記AS-X404R2-W');expect(p.sourceNote).toContain('据付D401・5mm差と最大開きD550は別条件');
 expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'aircon-wall-dual-side-pods',placementMode:'wall'});
 expect(createFixtureFromPreset(p,2,2)).toMatchObject({assetPresetId:p.id,shapeKey:'aircon-wall-dual-side-pods',placementMode:'wall',width:.798,depth:.396,height:.293});
});

it('lists exact single-operator WebSpeezaSL-S separately from the ambiguous legacy S/W self-checkout',()=>{
 const p=FIXTURE_ASSET_PRESETS.find(p=>p.id==='teraoka-webspeeza-sl-s')!;
 const old=FIXTURE_ASSET_PRESETS.find(p=>p.id==='teraoka-webspeeza-sl')!;
 expect([p.kind,p.model,p.widthMm,p.depthMm,p.heightMm]).toEqual(['register','WebSpeezaSL-S',1700,450,1380]);
 expect(p.label).toContain('1人制');expect(p.sourceNote).toContain('天板FL630・塔部480×170×750mm');
 expect(old.model).toBe('WebSpeezaSL-S/W');expect(old.sourceNote).toContain('型番・形状未確定');
 expect(resolveAssetRenderProfile(p.id)).toEqual({shapeKey:'pos-checkout-lane-tower',placementMode:'floor'});
 expect(resolveAssetRenderProfile(old.id)).toEqual({shapeKey:'pos-self-checkout',placementMode:'floor'});
 expect(createFixtureFromPreset(p,2,2)).toMatchObject({assetPresetId:p.id,shapeKey:'pos-checkout-lane-tower',kind:'register',placementMode:'floor',width:1.7,depth:.45,height:1.38});
 expect(createFixtureFromPreset(old,2,2)).toMatchObject({assetPresetId:old.id,shapeKey:'pos-self-checkout'});
 expect(FIXTURE_ASSET_PRESETS.filter(x=>x.id===p.id)).toHaveLength(1);
});
