import { Armchair, Banknote, LayoutGrid, List, ScanLine } from 'lucide-react';
import './MetricsFixtureEstimateDisclosure.css';
import './MetricsBuildingEstimateDisclosure.css';
import {ManufacturerReferenceBudgetSummary} from './ManufacturerReferenceBudgetSummary';
import type { Fixture, StoreProject, Zone } from '../types';
import { computeMetrics } from '../lib/metrics';
import { formatArea, formatYen } from '../lib/geometry';
import type { AnalysisScopeInfo, DesignAnalysis } from '../lib/analysis';
import { MANUFACTURER_REFERENCE_SCOPE_NOTE } from '../lib/manufacturerReferenceBudget';

interface MetricsPanelProps {
  project: StoreProject;
  zones: Zone[];
  fixtures: Fixture[];
  analysis: DesignAnalysis;
  scope: AnalysisScopeInfo;
  onScopeChange: (scope: AnalysisScopeInfo['kind']) => void;
}

/** Exact authored unit/subtotal number for individual fixture estimate rows only. */
export function formatFixtureCostYenExact(value:number):string {
  if(!Number.isFinite(value))return '—';
  const text=String(value===0?0:value);
  if(/[eE]/.test(text))return text+'円';
  const [integer,fraction]=text.split('.');
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(fraction===undefined?'':'.'+fraction)+'円';
}

export function MetricsPanel({ project, zones, fixtures, analysis, scope, onScopeChange }: MetricsPanelProps) {
  const m = computeMetrics(project, zones, fixtures, scope.levelCount, scope.kind, scope.levelId);
  const isFood = project.storeType === 'restaurant' || project.storeType === 'cafe';
  const registeredCost = Math.round(analysis.totalCostYen);
  const budgetUsedRatio = scope.kind === 'building' && project.budgetYen > 0 ? registeredCost / project.budgetYen : null;
  const fixtureCostLines = analysis.costLines.filter((line) => line.category === 'fixture');
  const fixtureCostQuantity=fixtureCostLines.reduce((sum,line)=>sum+line.quantity,0);
  const fixtureCostTotalLabel=formatYen(Math.round(fixtureCostLines.reduce((sum,line)=>sum+line.subtotalYen,0)));
  const buildingCostLines=analysis.costLines.filter(line=>line.category!=='fixture');
  const buildingWallRows=buildingCostLines.filter(line=>line.category==='wall').length;
  const buildingCeilingRows=buildingCostLines.filter(line=>line.category==='ceiling').length;
  const buildingCostTotalLabel=formatYen(Math.round(buildingCostLines.reduce((sum,line)=>sum+line.subtotalYen,0)));
  const manufacturerBudget=analysis.manufacturerReferenceBudget;

  const stats: { icon: React.ReactNode; label: string; value: string; sub?: string }[] = [
    {
      icon: <LayoutGrid size={16} />,
      label: '総面積',
      value: formatArea(m.area.total),
      sub: `売場 ${formatArea(m.salesFloorArea)}`,
    },
    isFood
      ? { icon: <Armchair size={16} />, label: '想定席数', value: `${m.seats}席`, sub: `明示椅子 ${m.explicitChairSeats}席 / その他推計 ${m.seats - m.explicitChairSeats}席` }
      : {
        icon: <ScanLine size={16} />,
        label: 'レジ台数',
        value: `${m.registers}台`,
        sub: scope.kind === 'active-level' ? '需要負荷は全館で評価' : m.registerLoad !== null ? `${m.registerLoad}人/台・日` : '—',
      },
    {
      icon: <Banknote size={16} />,
      label: '登録範囲概算',
      value: formatYen(registeredCost),
      sub: scope.kind === 'active-level' ? '予算比較は全館で評価' : budgetUsedRatio !== null ? `予算の${Math.round(budgetUsedRatio * 100)}%` : '予算未設定',
    },
    {
      icon: <ScanLine size={16} />,
      label: '通路余地',
      value: `${Math.round(m.area.circulationRatio * 100)}%`,
      sub: `目標通路 ${project.aisleWidth.toFixed(1)}m`,
    },
  ];

  const bar = [
    { label: '顧客', ratio: m.area.customerRatio, color: '#e9c46a' },
    { label: 'バックヤード', ratio: m.area.backyardRatio, color: '#8a9a94' },
    { label: '通路', ratio: m.area.circulationRatio, color: '#4fb6a2' },
  ];

  return (
    <div className="metrics">
      <section className="panel-block" aria-label="指標の集計範囲">
        <div className="block-header"><h2>集計範囲</h2><span className="rule-tag">{scope.label}</span></div>
        <div className="shape-actions" role="group" aria-label="指標の集計範囲を選択">
          <button type="button" className={scope.kind === 'active-level' ? 'secondary active' : 'secondary'} aria-pressed={scope.kind === 'active-level'} onClick={() => onScopeChange('active-level')}>現在階</button>
          <button type="button" className={scope.kind === 'building' ? 'secondary active' : 'secondary'} aria-pressed={scope.kind === 'building'} onClick={() => onScopeChange('building')}>全館</button>
        </div>
      </section>
      <section className="panel-block">
        <h2>主要指標</h2>
        <div className="stat-grid">
          {stats.map((stat) => (
            <div className="stat-tile" key={stat.label}>
              <span className="stat-icon">{stat.icon}</span>
              <div className="stat-text">
                <small>{stat.label}</small>
                <strong>{stat.value}</strong>
                {stat.sub && <span className="stat-sub">{stat.sub}</span>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-block">
        <h2>面積内訳</h2>
        <div className="area-bar" role="img" aria-label="面積内訳">
          {bar.map((seg) => (
            <span key={seg.label} className="area-seg" style={{ width: `${Math.max(0, seg.ratio * 100)}%`, background: seg.color }} title={`${seg.label} ${Math.round(seg.ratio * 100)}%`} />
          ))}
        </div>
        <div className="area-legend">
          {bar.map((seg) => (
            <span key={seg.label} className="legend-item">
              <span className="swatch" style={{ background: seg.color }} />
              {seg.label} {Math.round(seg.ratio * 100)}%（{formatArea(m.area.total * seg.ratio)}）
            </span>
          ))}
        </div>
      </section>

      <section className="panel-block grow">
        <h2>工種別概算コスト</h2>
        <div className="meta-row" data-role="metrics-cost-summary" style={{flexWrap:'wrap',alignItems:'baseline',gap:'4px 8px',minWidth:0}}>
          <span data-role="metrics-cost-total" style={{display:'inline-flex',flexWrap:'wrap',alignItems:'baseline',gap:'2px 6px',minWidth:0,maxWidth:'100%'}}>
            <span style={{whiteSpace:'nowrap'}}>登録範囲合計</span><strong style={{flex:'0 0 auto',maxWidth:'100%',overflowWrap:'anywhere',fontVariantNumeric:'tabular-nums'}}>{formatYen(Math.round(analysis.totalCostYen))}</strong>
          </span>
          <span data-role="metrics-cost-route-status" style={{minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'}}>{scope.kind === 'active-level' ? '全館避難は全館で評価' : analysis.routeStatus === 'unevaluated' ? '動線 未評価' : `動線到達 ${Math.round(analysis.routeCoverage * 100)}%${analysis.routeStatus === 'partial' ? '（要確認）' : ''}`}</span>
          {scope.kind === 'building' && analysis.verticalRouteStatus !== 'not-applicable' && <span data-role="metrics-cost-vertical-status" style={{minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'}}>階間避難 {analysis.verticalRouteStatus === 'complete' ? '接続済み' : analysis.verticalRouteStatus === 'unevaluated' ? '未評価' : '未接続あり'} / バリアフリー {analysis.accessibleVerticalRouteStatus === 'complete' ? '接続済み' : analysis.accessibleVerticalRouteStatus === 'unevaluated' ? '未評価' : '未接続あり'}</span>}
        </div>
        {fixtureCostLines.length === 0 ? (
          <p className="hint">新設什器の概算対象がありません。「什器自動配置」または右上の什器パレットから追加してください。</p>
        ) : (
          <details key={scope.kind+':'+(scope.levelId??'all')} className="panel-disclosure fixture-estimate-disclosure" data-role="fixture-estimate-disclosure">
            <summary aria-label={`新設什器の登録概算内訳：合計数量 ${fixtureCostQuantity}、概算合計 ${fixtureCostTotalLabel}`}
              onKeyDown={event=>{if(event.code==='Space'||event.key===' ')event.stopPropagation();}}>
              <span>新設什器の概算内訳</span>
              <span className="fixture-estimate-summary-value"><span>数 {fixtureCostQuantity}</span><strong>{fixtureCostTotalLabel}</strong></span>
            </summary>
          <table className="cost-table fixture-estimate-cost-table" data-role="fixture-estimate-cost-table" role="table" aria-label="新設什器の登録概算内訳">
            <thead className="sr-only" role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">什器</th>
                <th scope="col" role="columnheader">数</th>
                <th scope="col" role="columnheader">単価</th>
                <th scope="col" role="columnheader">小計</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {fixtureCostLines.map((line, index) => (
                <tr key={`${line.label}-${index}`} role="row">
                  <td role="cell">{line.label}</td>
                  <td role="cell" className="num" data-cost-label="数" aria-label={`数量 ${line.quantity.toFixed(line.quantity % 1 === 0 ? 0 : 1)}`}><span className="fixture-cost-value">{line.quantity.toFixed(line.quantity % 1 === 0 ? 0 : 1)}</span></td>
                  <td role="cell" className="num fixture-cost-exact" data-cost-label="単価" data-role="fixture-cost-unit-exact" aria-label={`概算単価 ${formatFixtureCostYenExact(line.unitPriceYen)}`}><span className="fixture-cost-value">{formatFixtureCostYenExact(line.unitPriceYen)}</span></td>
                  <td role="cell" className="num fixture-cost-exact" data-cost-label="小計" data-role="fixture-cost-subtotal-exact" aria-label={`概算小計 ${formatFixtureCostYenExact(line.subtotalYen)}`}><span className="fixture-cost-value">{formatFixtureCostYenExact(line.subtotalYen)}</span></td>
                </tr>
              ))}
            </tbody>
            <tfoot role="rowgroup">
              <tr role="row">
                <td role="cell">合計</td>
                <td role="cell" className="num" data-cost-label="数" aria-label={`合計数量 ${fixtureCostQuantity}`}><span className="fixture-cost-value">{fixtureCostQuantity}</span></td>
                <td role="cell" className="fixture-cost-empty" />
                <td role="cell" className="num" data-cost-label="金額" aria-label={`概算合計 ${fixtureCostTotalLabel}`}><span className="fixture-cost-value">{fixtureCostTotalLabel}</span></td>
              </tr>
            </tfoot>
          </table>
          </details>
        )}
        {buildingCostLines.length > 0 && (
          <details key={project.id+':'+scope.kind+':'+(scope.levelId??'all')} className="panel-disclosure building-estimate-disclosure" data-role="building-estimate-disclosure">
            <summary aria-label={`建築・仕上内訳：壁 ${buildingWallRows}行、天井 ${buildingCeilingRows}行、概算合計 ${buildingCostTotalLabel}`}
              onKeyDown={event=>{if(event.code==='Space'||event.key===' '||event.key==='Enter')event.stopPropagation();}}>
              <span>建築・仕上内訳</span>
              <span className="building-estimate-summary-value"><span>壁 {buildingWallRows}行 / 天井 {buildingCeilingRows}行</span><strong>{buildingCostTotalLabel}</strong></span>
            </summary>
            <table className="cost-table">
              <thead><tr><th>建築・仕上</th><th>数量</th><th>単価</th><th>小計</th></tr></thead>
              <tbody>{buildingCostLines.map((line, index) => <tr key={`${line.category}-${index}`}><td>{line.label}</td><td className="num">{line.quantity.toFixed(1)}{line.unit}</td><td className="num">{formatYen(line.unitPriceYen)}</td><td className="num">{formatYen(Math.round(line.subtotalYen))}</td></tr>)}</tbody>
            </table>
          </details>
        )}
        <section className="analysis-summary" aria-label="メーカー公表参考価格（登録概算と別枠）" data-role="manufacturer-reference-budget">
          <strong>メーカー・公式商品公表参考（税抜）</strong>
          <ManufacturerReferenceBudgetSummary counts={manufacturerBudget} subtotalLabel={manufacturerBudget.subtotalExTaxYen===null?'—（資料一致単価なし）':formatFixtureCostYenExact(manufacturerBudget.subtotalExTaxYen)}/>
          {manufacturerBudget.lines.length>0&&<details className="manufacturer-reference-price-detail">
            <summary aria-label="SKU別の参考価格・出典" onKeyDown={event=>{if(event.code==='Space'||event.key===' '||event.key==='Enter')event.stopPropagation();}}>
              <span className="manufacturer-reference-detail-label"><List size={14} aria-hidden="true"/>SKU別価格・出典</span>
            </summary>
            <table className="cost-table" aria-label="メーカー公表参考価格のSKU内訳">
              <thead><tr><th>製品/出典</th><th>数</th><th>税抜単価</th><th>税抜小計</th></tr></thead>
              <tbody>{manufacturerBudget.lines.map(({reference:r,quantity,subtotalExTaxYen})=><tr key={r.presetId} data-reference-preset={r.presetId}>
                <td>{r.manufacturer}<br/>{r.model}<br/><a href={r.sourceUrl} target="_blank" rel="noreferrer" title={r.sourceObservation} aria-label={`${r.model} 参考価格資料`}>公式資料</a><br/><small>{r.checkedDateJst} JST</small><br/><small>{r.productScope} {r.sourceObservation}</small></td>
                <td className="num">{quantity}</td><td className="num fixture-cost-exact">{formatFixtureCostYenExact(r.unitPriceExTaxYen)}</td><td className="num fixture-cost-exact">{formatFixtureCostYenExact(subtotalExTaxYen)}</td>
              </tr>)}</tbody>
            </table>
          </details>}
          <p className="hint">{MANUFACTURER_REFERENCE_SCOPE_NOTE}</p>
        </section>
        <div className="analysis-summary">
          <strong>設備要求</strong>
          <p>{Object.keys(analysis.utilityCounts).length > 0 ? Object.entries(analysis.utilityCounts).map(([kind, count]) => `${kind} ${count}`).join(' / ') : '登録なし'}</p>
          {analysis.unreachableZoneIds.length > 0 && <p className="hint">到達未確認ゾーン {analysis.unreachableZoneIds.length}件。検証タブで確認してください。</p>}
          {analysis.unevaluatedZoneIds.length > 0 && <p className="hint">入口未指定のため未評価 {analysis.unevaluatedZoneIds.length}件。階ごとに明示的な出入口を配置してください。</p>}
        </div>
        <p className="hint">新設什器・新設壁仕上・天井仕上の概算です。既存物と撤去物は合計から除外し、撤去費、施工条件、設備配管、諸経費は別途見積で確定してください。</p>
      </section>
    </div>
  );
}
