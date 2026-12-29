import React, { useState } from 'react';
import {
  Layers,
  Blocks,
  Package,
  Mountain,
  Wrench,
  Square,
  Grid,
  Paintbrush,
  Home,
  RotateCcw,
  Calculator as CalcIcon,
  Save,
  Trash2,
  Plus,
  History,
  Info,
  Download,
} from 'lucide-react';
import {
  MIX_RATIOS,
  STEEL_BAR_SIZES,
  calculateConcreteVolume,
  calculateBlocks,
  calculateCement,
  calculateSandGranite,
  calculateSteel,
  calculatePlastering,
  calculateFlooring,
  calculatePainting,
  calculateRoofing,
} from '../lib/calculations';
import { generateCalculationsPDF } from '../lib/pdfGenerator';
import { useApp } from '../context/AppContext';
import { formatDateTime } from '../lib/formatters';
import { Disclaimer } from '../components/common/Disclaimer';

const CALC_DEFS = [
  { id: 'concrete', name: 'Concrete Volume', sub: 'Slabs, beams, columns', icon: Layers },
  { id: 'blocks', name: 'Block Quantity', sub: '6" / 9" sandcrete walls', icon: Blocks },
  { id: 'cement', name: 'Cement Bags', sub: 'Concrete & mortar', icon: Package },
  { id: 'aggregates', name: 'Sand & Granite', sub: 'Mix aggregates', icon: Mountain },
  { id: 'steel', name: 'Reinforcement Steel', sub: 'Length & tonnage', icon: Wrench },
  { id: 'plastering', name: 'Plastering', sub: 'Area & mortar', icon: Square },
  { id: 'flooring', name: 'Flooring & Tiles', sub: 'Tiles & boxes', icon: Grid },
  { id: 'painting', name: 'Painting', sub: 'Coats & buckets', icon: Paintbrush },
  { id: 'roofing', name: 'Roofing', sub: 'Gable, hip, mono', icon: Home },
];

const INITIAL_FORMS = {
  concrete: { shape: 'slab', length: '10', width: '6', thickness: '0.15', depth: '0.45', height: '3', diameter: '0.3', count: '1', wastagePct: '5' },
  blocks: {
    wallLength: '12',
    wallHeight: '3',
    blockLengthMm: '450',
    blockHeightMm: '225',
    blockThicknessMm: '225',
    mortarJointMm: '10',
    wastagePct: '5',
    openings: [{ id: 1, label: 'Door', width: '0.9', height: '2.1', count: '1' }, { id: 2, label: 'Window', width: '1.2', height: '1.2', count: '2' }],
  },
  cement: { mode: 'concrete', volume: '5', mixId: '1:2:4', ratioCement: '1', ratioSand: '2', ratioAggregate: '4', bagSizeKg: '50', wastagePct: '5' },
  aggregates: { volume: '10', mixId: '1:2:4', ratioCement: '1', ratioSand: '2', ratioAggregate: '4', wastagePct: '5' },
  steel: { mode: 'count', diameterMm: '12', barLengthM: '12', numberOfBars: '20', spanLengthM: '6', spacingMm: '200', wastagePct: '5' },
  plastering: { wallLength: '12', wallHeight: '3', sides: '2', openingsArea: '4.5', thicknessMm: '15', mixId: '1:4', ratioCement: '1', ratioSand: '4', wastagePct: '10' },
  flooring: { mode: 'dimensions', length: '8', width: '6', area: '48', tileLengthMm: '600', tileWidthMm: '600', tilesPerBox: '4', wastagePct: '10' },
  painting: { mode: 'dimensions', length: '16', height: '3', area: '48', openingsArea: '4', coats: '2', coverageRate: '10', bucketSizeL: '20', wastagePct: '5' },
  roofing: { roofType: 'gable', length: '14', width: '10', overhang: '0.6', pitchDegrees: '25', sheetWidthM: '0.76', sheetLengthM: '3.0', wastagePct: '10' },
};

function Field({ label, unit, children, hint }) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      {unit ? (
        <div className="input-with-unit">
          {children}
          <span className="input-unit">{unit}</span>
        </div>
      ) : (
        children
      )}
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}

export function Calculators() {
  const {
    activeCalculator,
    setActiveCalculator,
    calculations,
    saveCalculation,
    deleteCalculation,
    clearCalculations,
    user,
    showToast,
  } = useApp();

  const [forms, setForms] = useState(INITIAL_FORMS);
  const [results, setResults] = useState({});
  const [errors, setErrors] = useState({});
  const [showHistory, setShowHistory] = useState(false);

  const curId = activeCalculator || 'concrete';
  const curForm = forms[curId];
  const curResult = results[curId];
  const curError = errors[curId];

  const updateField = (key, val) => {
    setForms((prev) => ({
      ...prev,
      [curId]: { ...prev[curId], [key]: val },
    }));
    setErrors((prev) => ({ ...prev, [curId]: '' }));
  };

  const applyMixPreset = (mixId, kind = 'concrete') => {
    const list = MIX_RATIOS[kind];
    const preset = list.find((m) => m.id === mixId);
    if (!preset) return;
    setForms((prev) => ({
      ...prev,
      [curId]: {
        ...prev[curId],
        mixId,
        ratioCement: String(preset.c),
        ratioSand: String(preset.s),
        ...(kind === 'concrete' ? { ratioAggregate: String(preset.a) } : {}),
      },
    }));
  };

  const handleCalculate = (e) => {
    e?.preventDefault();
    let res;
    switch (curId) {
      case 'concrete': res = calculateConcreteVolume(curForm); break;
      case 'blocks': res = calculateBlocks(curForm); break;
      case 'cement': res = calculateCement(curForm); break;
      case 'aggregates': res = calculateSandGranite(curForm); break;
      case 'steel': res = calculateSteel(curForm); break;
      case 'plastering': res = calculatePlastering(curForm); break;
      case 'flooring': res = calculateFlooring(curForm); break;
      case 'painting': res = calculatePainting(curForm); break;
      case 'roofing': res = calculateRoofing(curForm); break;
      default: return;
    }

    if (res.error) {
      setErrors((prev) => ({ ...prev, [curId]: res.error }));
      setResults((prev) => ({ ...prev, [curId]: null }));
    } else {
      setErrors((prev) => ({ ...prev, [curId]: '' }));
      setResults((prev) => ({ ...prev, [curId]: res }));
    }
  };

  const handleReset = () => {
    setForms((prev) => ({ ...prev, [curId]: INITIAL_FORMS[curId] }));
    setResults((prev) => ({ ...prev, [curId]: null }));
    setErrors((prev) => ({ ...prev, [curId]: '' }));
  };

  const handleSave = () => {
    if (!curResult) return;
    saveCalculation({
      calculatorType: curId,
      title: curResult.title,
      inputs: curForm,
      result: curResult,
      formula: curResult.formula,
      assumptions: curResult.assumptions,
    });
  };

  // Block opening rows helpers
  const updateOpening = (idx, field, value) => {
    const next = curForm.openings.map((o, i) => (i === idx ? { ...o, [field]: value } : o));
    updateField('openings', next);
  };
  const addOpening = () => {
    updateField('openings', [...curForm.openings, { id: Date.now(), label: 'Opening', width: '1.0', height: '1.2', count: '1' }]);
  };
  const removeOpening = (idx) => {
    updateField('openings', curForm.openings.filter((_, i) => i !== idx));
  };

  const handleExportPDF = () => {
    if (!calculations.length) {
      showToast('Save at least one calculation to export a PDF.', 'warning');
      return;
    }
    generateCalculationsPDF(calculations, { userName: user?.fullName });
    showToast('Material quantities PDF downloaded.');
  };

  return (
    <div className="stack-lg">
      {/* Header row with history toggle */}
      <div className="row-between">
        <div>
          <h2 style={{ fontSize: 18 }}>Engineering & Material Calculators</h2>
          <p className="text-sm text-muted">Consistent SI (metric) formulas with transparent assumptions and wastage options.</p>
        </div>
        <div className="row-wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHistory((s) => !s)}>
            <History size={15} /> {showHistory ? 'Hide History' : `History (${calculations.length})`}
          </button>
          {calculations.length > 0 && (
            <button type="button" className="btn btn-navy btn-sm" onClick={handleExportPDF}>
              <Download size={15} /> Export PDF
            </button>
          )}
        </div>
      </div>

      {/* Calculator Selector Grid */}
      <div className="calc-grid-tabs">
        {CALC_DEFS.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              type="button"
              className={`calc-pill ${curId === c.id ? 'active' : ''}`}
              onClick={() => { setActiveCalculator(c.id); setShowHistory(false); }}
            >
              <div className="calc-pill-icon"><Icon size={17} /></div>
              <div>
                <div className="calc-pill-title">{c.name}</div>
                <div className="calc-pill-sub">{c.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* History Drawer View */}
      {showHistory && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Saved Calculation History ({calculations.length})</h3>
              <p className="card-subtitle">Saved records can also be exported in Reports</p>
            </div>
            {calculations.length > 0 && (
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={clearCalculations}>
                <Trash2 size={14} /> Clear All
              </button>
            )}
          </div>
          {calculations.length === 0 ? (
            <div className="card-body text-sm text-muted">No saved calculations yet. Run a calculation and click “Save to History”.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Calculation</th>
                    <th>Result</th>
                    <th>Summary</th>
                    <th>Date</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {calculations.map((c) => (
                    <tr key={c.id}>
                      <td className="font-semibold">{c.title}</td>
                      <td className="font-bold text-green mono">{c.result?.primaryValue}</td>
                      <td className="text-xs text-muted">{c.result?.primarySub}</td>
                      <td className="text-xs text-muted">{formatDateTime(c.createdAt)}</td>
                      <td className="text-right">
                        <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => deleteCalculation(c.id)} title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Main Split: Inputs + Result */}
      <div className="grid-asymmetric">
        <form className="card" onSubmit={handleCalculate}>
          <div className="card-header">
            <div>
              <h3 className="card-title">{CALC_DEFS.find((c) => c.id === curId)?.name} Calculator</h3>
              <p className="card-subtitle">Enter positive values in consistent metric units</p>
            </div>
          </div>

          <div className="card-body stack-md">
            {curError && (
              <div className="disclaimer-box" style={{ background: 'var(--danger-soft)', borderColor: 'var(--danger-border)', color: 'var(--danger)' }}>
                {curError}
              </div>
            )}

            {/* A. CONCRETE VOLUME */}
            {curId === 'concrete' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Structural Element Type</label>
                  <select className="select" value={curForm.shape} onChange={(e) => updateField('shape', e.target.value)}>
                    <option value="slab">Slab</option>
                    <option value="beam">Beam</option>
                    <option value="column">Rectangular Column</option>
                    <option value="circular_column">Circular Column</option>
                    <option value="footing">Pad Footing</option>
                    <option value="foundation">Rectangular Foundation / Strip</option>
                  </select>
                </div>

                {(curForm.shape === 'slab') && (
                  <>
                    <Field label="Length (L)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.length} onChange={(e) => updateField('length', e.target.value)} /></Field>
                    <Field label="Width (W)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.width} onChange={(e) => updateField('width', e.target.value)} /></Field>
                    <Field label="Thickness (T)" unit="m" hint="e.g., 0.15 m = 150 mm"><input type="number" step="any" min="0" className="input" value={curForm.thickness} onChange={(e) => updateField('thickness', e.target.value)} /></Field>
                  </>
                )}

                {(curForm.shape === 'beam' || curForm.shape === 'footing' || curForm.shape === 'foundation') && (
                  <>
                    <Field label="Length (L)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.length} onChange={(e) => updateField('length', e.target.value)} /></Field>
                    <Field label="Width / Breadth (B)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.width} onChange={(e) => updateField('width', e.target.value)} /></Field>
                    <Field label="Depth (D)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.depth} onChange={(e) => updateField('depth', e.target.value)} /></Field>
                  </>
                )}

                {curForm.shape === 'column' && (
                  <>
                    <Field label="Width (B)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.width} onChange={(e) => updateField('width', e.target.value)} /></Field>
                    <Field label="Depth (D)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.depth} onChange={(e) => updateField('depth', e.target.value)} /></Field>
                    <Field label="Height (H)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.height} onChange={(e) => updateField('height', e.target.value)} /></Field>
                  </>
                )}

                {curForm.shape === 'circular_column' && (
                  <>
                    <Field label="Diameter (D)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.diameter} onChange={(e) => updateField('diameter', e.target.value)} /></Field>
                    <Field label="Height (H)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.height} onChange={(e) => updateField('height', e.target.value)} /></Field>
                  </>
                )}

                <Field label="Number of Elements (N)" unit="pcs"><input type="number" step="1" min="1" className="input" value={curForm.count} onChange={(e) => updateField('count', e.target.value)} /></Field>
                <Field label="Wastage Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* B. BLOCK QUANTITY */}
            {curId === 'blocks' && (
              <div className="stack-md">
                <div className="form-grid">
                  <Field label="Wall Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.wallLength} onChange={(e) => updateField('wallLength', e.target.value)} /></Field>
                  <Field label="Wall Height" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.wallHeight} onChange={(e) => updateField('wallHeight', e.target.value)} /></Field>
                  <div className="form-group full">
                    <label className="form-label">Standard Block Preset</label>
                    <div className="row-wrap">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForms((p) => ({ ...p, blocks: { ...p.blocks, blockLengthMm: '450', blockHeightMm: '225', blockThicknessMm: '225' } }))}>9-Inch (225 mm)</button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForms((p) => ({ ...p, blocks: { ...p.blocks, blockLengthMm: '450', blockHeightMm: '225', blockThicknessMm: '150' } }))}>6-Inch (150 mm)</button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setForms((p) => ({ ...p, blocks: { ...p.blocks, blockLengthMm: '450', blockHeightMm: '225', blockThicknessMm: '125' } }))}>5-Inch (125 mm)</button>
                    </div>
                  </div>
                  <Field label="Block Length" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.blockLengthMm} onChange={(e) => updateField('blockLengthMm', e.target.value)} /></Field>
                  <Field label="Block Height" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.blockHeightMm} onChange={(e) => updateField('blockHeightMm', e.target.value)} /></Field>
                  <Field label="Block Thickness" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.blockThicknessMm} onChange={(e) => updateField('blockThicknessMm', e.target.value)} /></Field>
                  <Field label="Mortar Joint" unit="mm"><input type="number" step="any" min="0" max="40" className="input" value={curForm.mortarJointMm} onChange={(e) => updateField('mortarJointMm', e.target.value)} /></Field>
                  <Field label="Wastage Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
                </div>

                <div>
                  <div className="row-between mb-2">
                    <span className="form-label">Openings to Deduct (Doors & Windows)</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addOpening}><Plus size={14} /> Add Opening</button>
                  </div>
                  <div className="stack-sm">
                    {curForm.openings.map((op, i) => (
                      <div key={op.id} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 0.7fr auto', gap: 8, alignItems: 'center' }}>
                        <input className="input" placeholder="Label" value={op.label} onChange={(e) => updateOpening(i, 'label', e.target.value)} />
                        <input type="number" step="any" min="0" className="input" placeholder="W (m)" value={op.width} onChange={(e) => updateOpening(i, 'width', e.target.value)} />
                        <input type="number" step="any" min="0" className="input" placeholder="H (m)" value={op.height} onChange={(e) => updateOpening(i, 'height', e.target.value)} />
                        <input type="number" step="1" min="0" className="input" placeholder="Qty" value={op.count} onChange={(e) => updateOpening(i, 'count', e.target.value)} />
                        <button type="button" className="btn btn-ghost btn-icon text-danger" onClick={() => removeOpening(i)} aria-label="Remove opening"><Trash2 size={15} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* C. CEMENT */}
            {curId === 'cement' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Application Mode</label>
                  <div className="row">
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'concrete' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => { updateField('mode', 'concrete'); applyMixPreset('1:2:4', 'concrete'); }}>Concrete Mix</button>
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'mortar' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => { updateField('mode', 'mortar'); applyMixPreset('1:4', 'mortar'); }}>Mortar / Screed</button>
                  </div>
                </div>
                <Field label={`Wet ${curForm.mode === 'concrete' ? 'Concrete' : 'Mortar'} Volume`} unit="m³"><input type="number" step="any" min="0" className="input" value={curForm.volume} onChange={(e) => updateField('volume', e.target.value)} /></Field>
                <Field label="Bag Size" unit="kg" hint="Standard Nigeria bag = 50 kg"><input type="number" step="any" min="1" className="input" value={curForm.bagSizeKg} onChange={(e) => updateField('bagSizeKg', e.target.value)} /></Field>
                <div className="form-group full">
                  <label className="form-label">Select Mix Ratio</label>
                  <select className="select" value={curForm.mixId} onChange={(e) => applyMixPreset(e.target.value, curForm.mode)}>
                    {MIX_RATIOS[curForm.mode].map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </div>
                <Field label="Cement Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioCement} onChange={(e) => updateField('ratioCement', e.target.value)} /></Field>
                <Field label="Sand Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioSand} onChange={(e) => updateField('ratioSand', e.target.value)} /></Field>
                {curForm.mode === 'concrete' && (
                  <Field label="Aggregate (Granite) Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioAggregate} onChange={(e) => updateField('ratioAggregate', e.target.value)} /></Field>
                )}
                <Field label="Wastage Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* D. SAND & GRANITE */}
            {curId === 'aggregates' && (
              <div className="form-grid">
                <Field label="Wet Concrete Volume" unit="m³"><input type="number" step="any" min="0" className="input" value={curForm.volume} onChange={(e) => updateField('volume', e.target.value)} /></Field>
                <Field label="Wastage Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
                <div className="form-group full">
                  <label className="form-label">Concrete Mix Ratio</label>
                  <select className="select" value={curForm.mixId} onChange={(e) => applyMixPreset(e.target.value, 'concrete')}>
                    {MIX_RATIOS.concrete.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </div>
                <Field label="Cement Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioCement} onChange={(e) => updateField('ratioCement', e.target.value)} /></Field>
                <Field label="Sharp Sand Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioSand} onChange={(e) => updateField('ratioSand', e.target.value)} /></Field>
                <Field label="Crushed Granite Part"><input type="number" step="any" min="0" className="input" value={curForm.ratioAggregate} onChange={(e) => updateField('ratioAggregate', e.target.value)} /></Field>
              </div>
            )}

            {/* E. REINFORCEMENT STEEL */}
            {curId === 'steel' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Input Method</label>
                  <div className="row">
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'count' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'count')}>Number of Bars</button>
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'spacing' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'spacing')}>Spacing Arrangement</button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bar Diameter (mm)</label>
                  <select className="select" value={curForm.diameterMm} onChange={(e) => updateField('diameterMm', e.target.value)}>
                    {STEEL_BAR_SIZES.map((s) => <option key={s} value={s}>Y{s} ({s} mm)</option>)}
                  </select>
                </div>
                <Field label="Single Bar Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.barLengthM} onChange={(e) => updateField('barLengthM', e.target.value)} /></Field>
                {curForm.mode === 'count' ? (
                  <Field label="Number of Bars" unit="pcs"><input type="number" step="1" min="1" className="input" value={curForm.numberOfBars} onChange={(e) => updateField('numberOfBars', e.target.value)} /></Field>
                ) : (
                  <>
                    <Field label="Distribution Span" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.spanLengthM} onChange={(e) => updateField('spanLengthM', e.target.value)} /></Field>
                    <Field label="Bar Spacing (c/c)" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.spacingMm} onChange={(e) => updateField('spacingMm', e.target.value)} /></Field>
                  </>
                )}
                <Field label="Wastage / Lap Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* F. PLASTERING */}
            {curId === 'plastering' && (
              <div className="form-grid">
                <Field label="Wall Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.wallLength} onChange={(e) => updateField('wallLength', e.target.value)} /></Field>
                <Field label="Wall Height" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.wallHeight} onChange={(e) => updateField('wallHeight', e.target.value)} /></Field>
                <div className="form-group">
                  <label className="form-label">Wall Sides</label>
                  <select className="select" value={curForm.sides} onChange={(e) => updateField('sides', e.target.value)}>
                    <option value="1">1 Side</option>
                    <option value="2">2 Sides (Both faces)</option>
                  </select>
                </div>
                <Field label="Openings Deducted" unit="m²"><input type="number" step="any" min="0" className="input" value={curForm.openingsArea} onChange={(e) => updateField('openingsArea', e.target.value)} /></Field>
                <Field label="Plaster Thickness" unit="mm" hint="Internal 12–15 mm; External 15–20 mm"><input type="number" step="any" min="1" className="input" value={curForm.thicknessMm} onChange={(e) => updateField('thicknessMm', e.target.value)} /></Field>
                <div className="form-group">
                  <label className="form-label">Mortar Mix Ratio</label>
                  <select className="select" value={curForm.mixId} onChange={(e) => applyMixPreset(e.target.value, 'mortar')}>
                    {MIX_RATIOS.mortar.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                </div>
                <Field label="Wastage / Unevenness" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* G. FLOORING */}
            {curId === 'flooring' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Floor Input Mode</label>
                  <div className="row">
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'dimensions' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'dimensions')}>Length × Width</button>
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'area' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'area')}>Direct Area (m²)</button>
                  </div>
                </div>
                {curForm.mode === 'dimensions' ? (
                  <>
                    <Field label="Floor Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.length} onChange={(e) => updateField('length', e.target.value)} /></Field>
                    <Field label="Floor Width" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.width} onChange={(e) => updateField('width', e.target.value)} /></Field>
                  </>
                ) : (
                  <Field label="Total Floor Area" unit="m²"><input type="number" step="any" min="0" className="input" value={curForm.area} onChange={(e) => updateField('area', e.target.value)} /></Field>
                )}
                <Field label="Tile Length" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.tileLengthMm} onChange={(e) => updateField('tileLengthMm', e.target.value)} /></Field>
                <Field label="Tile Width" unit="mm"><input type="number" step="any" min="1" className="input" value={curForm.tileWidthMm} onChange={(e) => updateField('tileWidthMm', e.target.value)} /></Field>
                <Field label="Tiles per Box / Carton" unit="pcs"><input type="number" step="1" min="1" className="input" value={curForm.tilesPerBox} onChange={(e) => updateField('tilesPerBox', e.target.value)} /></Field>
                <Field label="Cutting / Breakage Waste" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* H. PAINTING */}
            {curId === 'painting' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Wall Input Mode</label>
                  <div className="row">
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'dimensions' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'dimensions')}>Length × Height</button>
                    <button type="button" className={`btn btn-sm ${curForm.mode === 'area' ? 'btn-navy' : 'btn-secondary'}`} onClick={() => updateField('mode', 'area')}>Direct Area (m²)</button>
                  </div>
                </div>
                {curForm.mode === 'dimensions' ? (
                  <>
                    <Field label="Total Wall Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.length} onChange={(e) => updateField('length', e.target.value)} /></Field>
                    <Field label="Wall Height" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.height} onChange={(e) => updateField('height', e.target.value)} /></Field>
                  </>
                ) : (
                  <Field label="Gross Wall Area" unit="m²"><input type="number" step="any" min="0" className="input" value={curForm.area} onChange={(e) => updateField('area', e.target.value)} /></Field>
                )}
                <Field label="Openings Deducted" unit="m²"><input type="number" step="any" min="0" className="input" value={curForm.openingsArea} onChange={(e) => updateField('openingsArea', e.target.value)} /></Field>
                <Field label="Number of Coats" unit="coats"><input type="number" step="1" min="1" max="10" className="input" value={curForm.coats} onChange={(e) => updateField('coats', e.target.value)} /></Field>
                <Field label="Coverage Rate" unit="m²/L" hint="Emulsion typically 8–12 m²/L"><input type="number" step="any" min="1" className="input" value={curForm.coverageRate} onChange={(e) => updateField('coverageRate', e.target.value)} /></Field>
                <Field label="Bucket Size" unit="L"><input type="number" step="any" min="1" className="input" value={curForm.bucketSizeL} onChange={(e) => updateField('bucketSizeL', e.target.value)} /></Field>
                <Field label="Wastage Allowance" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}

            {/* I. ROOFING */}
            {curId === 'roofing' && (
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label">Roof Type</label>
                  <select className="select" value={curForm.roofType} onChange={(e) => updateField('roofType', e.target.value)}>
                    <option value="gable">Gable Roof (Double-slope)</option>
                    <option value="hip">Hip Roof</option>
                    <option value="mono">Mono-Pitch / Shed Roof</option>
                  </select>
                </div>
                <Field label="Building Length" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.length} onChange={(e) => updateField('length', e.target.value)} /></Field>
                <Field label="Building Width" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.width} onChange={(e) => updateField('width', e.target.value)} /></Field>
                <Field label="Eaves Overhang (per side)" unit="m"><input type="number" step="any" min="0" className="input" value={curForm.overhang} onChange={(e) => updateField('overhang', e.target.value)} /></Field>
                <Field label="Roof Pitch Angle" unit="deg (°)"><input type="number" step="any" min="1" max="65" className="input" value={curForm.pitchDegrees} onChange={(e) => updateField('pitchDegrees', e.target.value)} /></Field>
                <Field label="Effective Sheet Width" unit="m" hint="Common aluminium sheet: 0.76 m"><input type="number" step="any" min="0.1" className="input" value={curForm.sheetWidthM} onChange={(e) => updateField('sheetWidthM', e.target.value)} /></Field>
                <Field label="Sheet Length" unit="m"><input type="number" step="any" min="0.1" className="input" value={curForm.sheetLengthM} onChange={(e) => updateField('sheetLengthM', e.target.value)} /></Field>
                <Field label="Overlap / Wastage" unit="%"><input type="number" step="any" min="0" max="50" className="input" value={curForm.wastagePct} onChange={(e) => updateField('wastagePct', e.target.value)} /></Field>
              </div>
            )}
          </div>

          <div className="card-footer">
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <RotateCcw size={15} /> Reset
            </button>
            <button type="submit" className="btn btn-primary btn-lg">
              <CalcIcon size={16} /> Calculate
            </button>
          </div>
        </form>

        {/* Result Panel */}
        <div className="result-panel">
          {!curResult ? (
            <div style={{ padding: '48px 16px', textAlign: 'center' }}>
              <div className="empty-state-icon" style={{ margin: '0 auto 12px' }}>
                <CalcIcon size={24} />
              </div>
              <h3 style={{ fontSize: 16 }}>Ready to Calculate</h3>
              <p className="text-sm text-muted mt-1" style={{ maxWidth: 280, margin: '6px auto 0' }}>
                Fill in your dimensions and click <strong>Calculate</strong> to view quantities, formula breakdown, and assumptions.
              </p>
            </div>
          ) : (
            <div>
              <div className="result-primary">
                <div className="result-primary-label">{curResult.primaryLabel}</div>
                <div className="result-primary-value mono">{curResult.primaryValue}</div>
                <div className="result-primary-sub">{curResult.primarySub}</div>
              </div>

              <div className="result-breakdown">
                {curResult.metrics.map((m, i) => (
                  <div key={i} className="result-metric">
                    <div className="result-metric-label">{m.label}</div>
                    <div className="result-metric-value">{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="formula-box mb-3">
                <div className="font-semibold" style={{ color: 'var(--text-main)' }}>Formula Used</div>
                <code className="formula-code">{curResult.formula}</code>
              </div>

              <div className="info-box mb-3" style={{ fontSize: 12 }}>
                <Info size={16} />
                <div><strong>Assumptions: </strong>{curResult.assumptions}</div>
              </div>

              <button type="button" className="btn btn-navy w-full" onClick={handleSave}>
                <Save size={15} /> Save Calculation to History
              </button>
            </div>
          )}
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
