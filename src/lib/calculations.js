// STRUCTURA Engineering & Material Quantity Calculation Engine
// All formulas use consistent SI (metric) units and return clearly documented assumptions.
// NOTE: Results are preliminary estimates for planning only — not certified structural designs.

import { parsePositive } from './formatters';

export const MIX_RATIOS = {
  concrete: [
    { id: '1:1.5:3', label: '1 : 1.5 : 3 (M20 — Reinforced beams, columns, slabs)', c: 1, s: 1.5, a: 3 },
    { id: '1:2:4', label: '1 : 2 : 4 (M15 — General slabs, footings, lintels)', c: 1, s: 2, a: 4 },
    { id: '1:3:6', label: '1 : 3 : 6 (M10 — Blinding, mass concrete, lean beds)', c: 1, s: 3, a: 6 },
    { id: '1:4:8', label: '1 : 4 : 8 (M7.5 — Oversite / non-structural blinding)', c: 1, s: 4, a: 8 },
    { id: 'custom', label: 'Custom Mix Ratio', c: 1, s: 2, a: 4 },
  ],
  mortar: [
    { id: '1:3', label: '1 : 3 (Rich mortar — High-strength plaster/pointing)', c: 1, s: 3 },
    { id: '1:4', label: '1 : 4 (Standard external plaster / blockwork)', c: 1, s: 4 },
    { id: '1:5', label: '1 : 5 (General internal plaster / masonry)', c: 1, s: 5 },
    { id: '1:6', label: '1 : 6 (Standard block laying mortar)', c: 1, s: 6 },
  ],
};

export const STEEL_BAR_SIZES = [8, 10, 12, 16, 20, 25, 32];

export const CEMENT_BULK_DENSITY = 1440; // kg/m³
export const SAND_BULK_DENSITY = 1600; // kg/m³ (dry sharp sand approx.)
export const GRANITE_BULK_DENSITY = 1500; // kg/m³ (crushed granite approx.)
export const CONCRETE_DRY_FACTOR = 1.54;
export const MORTAR_DRY_FACTOR = 1.33;

// A. Concrete Volume Calculator
export function calculateConcreteVolume(inputs) {
  const { shape = 'slab', count = 1, wastagePct = 5 } = inputs;
  const qty = parsePositive(count);
  const waste = parsePositive(wastagePct, true);
  if (qty === null) return { error: 'Number of elements must be greater than 0.' };
  if (waste === null || waste > 50) return { error: 'Wastage allowance must be between 0% and 50%.' };

  let singleVol = 0;
  let formula = '';
  let label = '';

  if (shape === 'slab') {
    const L = parsePositive(inputs.length);
    const W = parsePositive(inputs.width);
    const T = parsePositive(inputs.thickness);
    if (!L || !W || !T) return { error: 'Enter valid positive values for length, width, and thickness.' };
    singleVol = L * W * T;
    label = 'Concrete Slab';
    formula = `V = L × W × T × N = ${L} × ${W} × ${T} × ${qty}`;
  } else if (shape === 'beam') {
    const L = parsePositive(inputs.length);
    const B = parsePositive(inputs.width);
    const D = parsePositive(inputs.depth);
    if (!L || !B || !D) return { error: 'Enter valid positive values for beam length, width, and depth.' };
    singleVol = L * B * D;
    label = 'Concrete Beam';
    formula = `V = L × B × D × N = ${L} × ${B} × ${D} × ${qty}`;
  } else if (shape === 'column') {
    const B = parsePositive(inputs.width);
    const D = parsePositive(inputs.depth);
    const H = parsePositive(inputs.height);
    if (!B || !D || !H) return { error: 'Enter valid positive values for column width, depth, and height.' };
    singleVol = B * D * H;
    label = 'Rectangular Column';
    formula = `V = B × D × H × N = ${B} × ${D} × ${H} × ${qty}`;
  } else if (shape === 'circular_column') {
    const dia = parsePositive(inputs.diameter);
    const H = parsePositive(inputs.height);
    if (!dia || !H) return { error: 'Enter valid positive values for column diameter and height.' };
    const r = dia / 2;
    singleVol = Math.PI * r * r * H;
    label = 'Circular Column';
    formula = `V = π × (D/2)² × H × N = π × (${dia}/2)² × ${H} × ${qty}`;
  } else if (shape === 'footing') {
    const L = parsePositive(inputs.length);
    const W = parsePositive(inputs.width);
    const D = parsePositive(inputs.depth);
    if (!L || !W || !D) return { error: 'Enter valid positive values for footing length, width, and depth.' };
    singleVol = L * W * D;
    label = 'Pad Footing';
    formula = `V = L × W × D × N = ${L} × ${W} × ${D} × ${qty}`;
  } else if (shape === 'foundation') {
    const L = parsePositive(inputs.length);
    const W = parsePositive(inputs.width);
    const D = parsePositive(inputs.depth);
    if (!L || !W || !D) return { error: 'Enter valid positive values for foundation length, width, and depth.' };
    singleVol = L * W * D;
    label = 'Rectangular Strip Foundation';
    formula = `V = L × W × D × N = ${L} × ${W} × ${D} × ${qty}`;
  } else {
    return { error: 'Select a valid structural element.' };
  }

  const netVolume = singleVol * qty;
  const totalVolume = netVolume * (1 + waste / 100);
  const dryVolume = totalVolume * CONCRETE_DRY_FACTOR;

  return {
    title: `${label} Concrete Volume`,
    primaryLabel: 'Total Wet Volume (incl. wastage)',
    primaryValue: `${totalVolume.toFixed(3)} m³`,
    primarySub: `Net volume: ${netVolume.toFixed(3)} m³ + ${waste}% wastage`,
    metrics: [
      { label: 'Volume per Element', value: `${singleVol.toFixed(3)} m³` },
      { label: 'Net Wet Volume', value: `${netVolume.toFixed(3)} m³` },
      { label: 'Wastage Allowance', value: `${(totalVolume - netVolume).toFixed(3)} m³ (${waste}%)` },
      { label: 'Equivalent Dry Volume', value: `${dryVolume.toFixed(3)} m³` },
    ],
    formula,
    assumptions: `Consistent metric units (m). Wastage of ${waste}% accounts for spillage, over-excavation, or formwork tolerances. Dry volume factor of ${CONCRETE_DRY_FACTOR} converts compacted wet concrete to loose dry ingredients.`,
    raw: { netVolume, totalVolume, dryVolume, shape },
  };
}

// B. Block Quantity Calculator
export function calculateBlocks(inputs) {
  const L = parsePositive(inputs.wallLength);
  const H = parsePositive(inputs.wallHeight);
  const bLenMm = parsePositive(inputs.blockLengthMm);
  const bHtMm = parsePositive(inputs.blockHeightMm);
  const bThickMm = parsePositive(inputs.blockThicknessMm);
  const jointMm = parsePositive(inputs.mortarJointMm ?? 10, true);
  const waste = parsePositive(inputs.wastagePct ?? 5, true);

  if (!L || !H) return { error: 'Wall length and height must be positive numbers.' };
  if (!bLenMm || !bHtMm || !bThickMm) return { error: 'Block dimensions must be positive (in mm).' };
  if (jointMm === null || jointMm > 40) return { error: 'Mortar joint thickness must be between 0 and 40 mm.' };
  if (waste === null || waste > 50) return { error: 'Wastage allowance must be between 0% and 50%.' };

  const grossArea = L * H;
  const openings = Array.isArray(inputs.openings) ? inputs.openings : [];
  let openingsArea = 0;

  for (const op of openings) {
    const ow = parsePositive(op.width, true);
    const oh = parsePositive(op.height, true);
    const oq = parsePositive(op.count, true);
    if (ow === null || oh === null || oq === null) {
      return { error: 'All opening dimensions and counts must be valid non-negative numbers.' };
    }
    openingsArea += ow * oh * oq;
  }

  if (openingsArea >= grossArea) {
    return { error: 'Total area of openings cannot be equal to or larger than the gross wall area.' };
  }

  const netArea = grossArea - openingsArea;
  const blockFaceAreaWithJoint = ((bLenMm + jointMm) / 1000) * ((bHtMm + jointMm) / 1000);
  const netBlocks = netArea / blockFaceAreaWithJoint;
  const totalBlocks = Math.ceil(netBlocks * (1 + waste / 100));
  const estMortarVol = netArea * (bThickMm / 1000) * 0.14; // approx. ~14% mortar joint volume ratio

  return {
    title: 'Sandcrete Block Quantity',
    primaryLabel: 'Estimated Blocks Required',
    primaryValue: `${totalBlocks.toLocaleString()} blocks`,
    primarySub: `Net: ${Math.ceil(netBlocks).toLocaleString()} blocks + ${waste}% wastage (${bThickMm} mm thick)`,
    metrics: [
      { label: 'Gross Wall Area', value: `${grossArea.toFixed(2)} m²` },
      { label: 'Openings Deducted', value: `${openingsArea.toFixed(2)} m²` },
      { label: 'Net Blockwork Area', value: `${netArea.toFixed(2)} m²` },
      { label: 'Blocks per m² (with joint)', value: `${(1 / blockFaceAreaWithJoint).toFixed(2)} pcs/m²` },
      { label: 'Approx. Laying Mortar', value: `${estMortarVol.toFixed(2)} m³` },
      { label: 'Wastage Allowance', value: `${waste}% (+${totalBlocks - Math.ceil(netBlocks)} blocks)` },
    ],
    formula: `Blocks = ceil([ (L×H − A_openings) ÷ ((L_b + j) × (H_b + j)) ] × (1 + w/100))`,
    assumptions: `Block size ${bLenMm}×${bHtMm}×${bThickMm} mm with ${jointMm} mm mortar bed & perpend joint. Does not deduct lintels, ring beams, or stiffener columns unless added as openings.`,
    raw: { grossArea, openingsArea, netArea, netBlocks, totalBlocks, estMortarVol },
  };
}

// C. Cement Calculator
export function calculateCement(inputs) {
  const mode = inputs.mode || 'concrete';
  const wetVol = parsePositive(inputs.volume);
  const bagSizeKg = parsePositive(inputs.bagSizeKg ?? 50);
  const waste = parsePositive(inputs.wastagePct ?? 0, true);
  const c = parsePositive(inputs.ratioCement);
  const s = parsePositive(inputs.ratioSand);
  const a = mode === 'concrete' ? parsePositive(inputs.ratioAggregate) : 0;

  if (!wetVol) return { error: 'Enter a valid positive volume (m³).' };
  if (!bagSizeKg) return { error: 'Enter a valid cement bag size (kg).' };
  if (waste === null || waste > 50) return { error: 'Wastage must be between 0% and 50%.' };
  if (!c || !s || (mode === 'concrete' && !a)) return { error: 'Enter valid positive mix ratio parts.' };

  const dryFactor = mode === 'concrete' ? CONCRETE_DRY_FACTOR : MORTAR_DRY_FACTOR;
  const totalParts = c + s + a;
  const adjustedWet = wetVol * (1 + waste / 100);
  const dryVol = adjustedWet * dryFactor;
  const cementVol = (c / totalParts) * dryVol;
  const cementKg = cementVol * CEMENT_BULK_DENSITY;
  const exactBags = cementKg / bagSizeKg;
  const roundedBags = Math.ceil(exactBags);
  const ratioLabel = mode === 'concrete' ? `${c}:${s}:${a}` : `${c}:${s}`;

  return {
    title: `Cement Requirement (${mode === 'concrete' ? 'Concrete' : 'Mortar'} ${ratioLabel})`,
    primaryLabel: `Estimated Cement Bags (${bagSizeKg} kg)`,
    primaryValue: `${roundedBags.toLocaleString()} bags`,
    primarySub: `Exact: ${exactBags.toFixed(2)} bags (${cementKg.toFixed(1)} kg total)`,
    metrics: [
      { label: 'Adjusted Wet Volume', value: `${adjustedWet.toFixed(3)} m³` },
      { label: `Dry Volume (×${dryFactor})`, value: `${dryVol.toFixed(3)} m³` },
      { label: 'Cement Volume', value: `${cementVol.toFixed(3)} m³` },
      { label: 'Total Cement Weight', value: `${cementKg.toFixed(1)} kg` },
    ],
    formula: `Bags = ceil([ (C / (${mode === 'concrete' ? 'C+S+A' : 'C+S'})) × V_wet × ${dryFactor} × ${CEMENT_BULK_DENSITY} ] ÷ ${bagSizeKg})`,
    assumptions: `Assumes dry bulk density of Ordinary Portland Cement = ${CEMENT_BULK_DENSITY} kg/m³ (1 × 50 kg bag ≈ 0.0347 m³). Dry factor ${dryFactor} accounts for voids and shrinkage. Site batching method may vary yield slightly.`,
    raw: { adjustedWet, dryVol, cementVol, cementKg, exactBags, roundedBags },
  };
}

// D. Sand and Granite Calculator
export function calculateSandGranite(inputs) {
  const wetVol = parsePositive(inputs.volume);
  const waste = parsePositive(inputs.wastagePct ?? 5, true);
  const c = parsePositive(inputs.ratioCement);
  const s = parsePositive(inputs.ratioSand);
  const a = parsePositive(inputs.ratioAggregate);

  if (!wetVol) return { error: 'Enter a valid positive concrete volume (m³).' };
  if (waste === null || waste > 50) return { error: 'Wastage must be between 0% and 50%.' };
  if (!c || !s || !a) return { error: 'Enter valid positive mix ratio parts (C:S:A).' };

  const totalParts = c + s + a;
  const adjustedWet = wetVol * (1 + waste / 100);
  const dryVol = adjustedWet * CONCRETE_DRY_FACTOR;

  const cementVol = (c / totalParts) * dryVol;
  const sandVol = (s / totalParts) * dryVol;
  const graniteVol = (a / totalParts) * dryVol;

  const cementBags = Math.ceil((cementVol * CEMENT_BULK_DENSITY) / 50);
  const sandTonnes = (sandVol * SAND_BULK_DENSITY) / 1000;
  const graniteTonnes = (graniteVol * GRANITE_BULK_DENSITY) / 1000;

  return {
    title: `Sand & Granite (${c}:${s}:${a} Mix)`,
    primaryLabel: 'Fine & Coarse Aggregates',
    primaryValue: `${sandVol.toFixed(2)} m³ / ${graniteVol.toFixed(2)} m³`,
    primarySub: `Sharp Sand: ${sandTonnes.toFixed(2)} t  •  Granite: ${graniteTonnes.toFixed(2)} t`,
    metrics: [
      { label: 'Sharp Sand Volume', value: `${sandVol.toFixed(3)} m³` },
      { label: 'Sharp Sand Weight', value: `${sandTonnes.toFixed(2)} tonnes` },
      { label: 'Granite Volume', value: `${graniteVol.toFixed(3)} m³` },
      { label: 'Granite Weight', value: `${graniteTonnes.toFixed(2)} tonnes` },
      { label: 'Cement (50 kg bags, ref.)', value: `${cementBags.toLocaleString()} bags` },
      { label: '10-Ton Tipper Loads (approx.)', value: `Sand ${(sandTonnes / 10).toFixed(1)} • Granite ${(graniteTonnes / 10).toFixed(1)}` },
    ],
    formula: `V_sand = (S / (C+S+A)) × V_wet × 1.54  |  V_granite = (A / (C+S+A)) × V_wet × 1.54`,
    assumptions: `Assumes dry volume factor = 1.54, bulk density of sharp sand = ${SAND_BULK_DENSITY} kg/m³, crushed granite = ${GRANITE_BULK_DENSITY} kg/m³, cement = ${CEMENT_BULK_DENSITY} kg/m³. Moisture bulking of wet sand is not included.`,
    raw: { adjustedWet, dryVol, sandVol, graniteVol, sandTonnes, graniteTonnes, cementBags },
  };
}

// E. Reinforcement Steel Calculator
export function calculateSteel(inputs) {
  const mode = inputs.mode || 'count';
  const dia = parsePositive(inputs.diameterMm);
  const len = parsePositive(inputs.barLengthM);
  const waste = parsePositive(inputs.wastagePct ?? 5, true);

  if (!dia || dia > 50) return { error: 'Enter a valid bar diameter (typically 6–40 mm).' };
  if (!len) return { error: 'Bar length must be greater than 0 m.' };
  if (waste === null || waste > 50) return { error: 'Wastage/lap allowance must be between 0% and 50%.' };

  let numBars = 0;
  let formulaNote = '';

  if (mode === 'spacing') {
    const spanM = parsePositive(inputs.spanLengthM);
    const spacingMm = parsePositive(inputs.spacingMm);
    if (!spanM || !spacingMm) return { error: 'Enter valid positive span length (m) and spacing (mm).' };
    numBars = Math.floor((spanM * 1000) / spacingMm) + 1;
    formulaNote = `N = floor((${spanM} × 1000) ÷ ${spacingMm}) + 1 = ${numBars} bars`;
  } else {
    const n = parsePositive(inputs.numberOfBars);
    if (!n) return { error: 'Number of bars must be greater than 0.' };
    numBars = Math.ceil(n);
    formulaNote = `N = ${numBars} bars`;
  }

  const unitWeight = (dia * dia) / 162.2; // kg/m
  const netLength = numBars * len;
  const totalLength = netLength * (1 + waste / 100);
  const totalWeightKg = totalLength * unitWeight;
  const totalTonnes = totalWeightKg / 1000;
  const standardLengths12m = Math.ceil(totalLength / 12);

  return {
    title: `Reinforcement Steel (Y${dia})`,
    primaryLabel: 'Estimated Total Weight',
    primaryValue: `${totalWeightKg.toFixed(1)} kg`,
    primarySub: `${totalTonnes.toFixed(3)} metric tonnes (${standardLengths12m} × 12 m lengths)`,
    metrics: [
      { label: 'Unit Weight (D² / 162.2)', value: `${unitWeight.toFixed(3)} kg/m` },
      { label: 'Number of Bars', value: `${numBars.toLocaleString()} pcs` },
      { label: 'Net Total Length', value: `${netLength.toFixed(2)} m` },
      { label: 'Total Length (incl. waste)', value: `${totalLength.toFixed(2)} m` },
      { label: 'Commercial 12 m Lengths', value: `${standardLengths12m} lengths` },
      { label: 'Wastage / Lap Allowance', value: `${waste}%` },
    ],
    formula: `${formulaNote}  |  Unit Wt = ${dia}² ÷ 162.2 = ${unitWeight.toFixed(3)} kg/m  |  Total Wt = L_total × Unit Wt`,
    assumptions: `Steel density taken as 7,850 kg/m³ (yielding D²/162.2 kg/m). Commercial bar length assumed as 12 m (common in Nigeria). Verify exact bar bending schedule, hooks, and laps with a structural engineer.`,
    raw: { unitWeight, numBars, netLength, totalLength, totalWeightKg, totalTonnes, standardLengths12m },
  };
}

// F. Plastering Calculator
export function calculatePlastering(inputs) {
  const L = parsePositive(inputs.wallLength);
  const H = parsePositive(inputs.wallHeight);
  const sides = parsePositive(inputs.sides ?? 1);
  const openingsArea = parsePositive(inputs.openingsArea ?? 0, true);
  const thickMm = parsePositive(inputs.thicknessMm ?? 15);
  const c = parsePositive(inputs.ratioCement ?? 1);
  const s = parsePositive(inputs.ratioSand ?? 4);
  const waste = parsePositive(inputs.wastagePct ?? 10, true);

  if (!L || !H) return { error: 'Enter valid positive wall length and height.' };
  if (!sides || sides > 2) return { error: 'Number of sides must be 1 or 2.' };
  if (openingsArea === null) return { error: 'Openings area cannot be negative.' };
  if (!thickMm || thickMm > 100) return { error: 'Plaster thickness must be between 1 and 100 mm.' };
  if (waste === null || waste > 50) return { error: 'Wastage allowance must be between 0% and 50%.' };

  const grossArea = L * H * sides;
  if (openingsArea >= grossArea) return { error: 'Openings area cannot exceed total wall area.' };
  const netArea = grossArea - openingsArea;
  const wetVol = netArea * (thickMm / 1000) * (1 + waste / 100);
  const dryVol = wetVol * MORTAR_DRY_FACTOR;

  const totalParts = c + s;
  const cementVol = (c / totalParts) * dryVol;
  const sandVol = (s / totalParts) * dryVol;
  const cementBags = Math.ceil((cementVol * CEMENT_BULK_DENSITY) / 50);

  return {
    title: `Wall Plastering (${thickMm} mm, ${c}:${s})`,
    primaryLabel: 'Total Plastering Area',
    primaryValue: `${netArea.toFixed(2)} m²`,
    primarySub: `${cementBags} bags cement (50 kg)  •  ${sandVol.toFixed(2)} m³ fine sand`,
    metrics: [
      { label: 'Gross Area', value: `${grossArea.toFixed(2)} m²` },
      { label: 'Wet Mortar Volume', value: `${wetVol.toFixed(3)} m³` },
      { label: 'Dry Mortar Volume (×1.33)', value: `${dryVol.toFixed(3)} m³` },
      { label: 'Cement Required (50 kg)', value: `${cementBags} bags` },
      { label: 'Fine Sand Required', value: `${sandVol.toFixed(3)} m³` },
      { label: 'Plaster Thickness / Sides', value: `${thickMm} mm / ${sides} side(s)` },
    ],
    formula: `A_net = (L × H × sides) − A_openings  |  V_dry = A_net × (t/1000) × (1 + w/100) × 1.33`,
    assumptions: `Standard dry mortar factor 1.33 with ${waste}% extra allowance for uneven sandcrete block joints and rebound loss. Mix ratio ${c}:${s}.`,
    raw: { netArea, wetVol, dryVol, cementBags, sandVol },
  };
}

// G. Flooring Calculator
export function calculateFlooring(inputs) {
  const mode = inputs.mode || 'dimensions';
  let area = 0;

  if (mode === 'area') {
    area = parsePositive(inputs.area);
    if (!area) return { error: 'Enter a valid positive floor area (m²).' };
  } else {
    const L = parsePositive(inputs.length);
    const W = parsePositive(inputs.width);
    if (!L || !W) return { error: 'Enter valid positive floor length and width.' };
    area = L * W;
  }

  const tLenMm = parsePositive(inputs.tileLengthMm ?? 600);
  const tWidMm = parsePositive(inputs.tileWidthMm ?? 600);
  const tilesPerBox = parsePositive(inputs.tilesPerBox ?? 4);
  const waste = parsePositive(inputs.wastagePct ?? 10, true);

  if (!tLenMm || !tWidMm) return { error: 'Tile dimensions must be positive (mm).' };
  if (!tilesPerBox) return { error: 'Tiles per box must be greater than 0.' };
  if (waste === null || waste > 50) return { error: 'Wastage must be between 0% and 50%.' };

  const tileArea = (tLenMm / 1000) * (tWidMm / 1000);
  const netTiles = area / tileArea;
  const totalTiles = Math.ceil(netTiles * (1 + waste / 100));
  const boxes = Math.ceil(totalTiles / tilesPerBox);
  const adhesiveBags = Math.ceil((area * 5) / 20); // ~5 kg/m² coverage, 20 kg bag

  return {
    title: `Floor Tiling (${tLenMm}×${tWidMm} mm)`,
    primaryLabel: 'Estimated Tiles Required',
    primaryValue: `${totalTiles.toLocaleString()} tiles`,
    primarySub: `${boxes.toLocaleString()} boxes (${tilesPerBox} tiles/box) • incl. ${waste}% wastage`,
    metrics: [
      { label: 'Floor Area', value: `${area.toFixed(2)} m²` },
      { label: 'Single Tile Area', value: `${tileArea.toFixed(4)} m²` },
      { label: 'Net Tiles (no waste)', value: `${Math.ceil(netTiles).toLocaleString()} tiles` },
      { label: 'Total Boxes (rounded up)', value: `${boxes.toLocaleString()} boxes` },
      { label: 'Approx. Adhesive (20 kg)', value: `${adhesiveBags} bags` },
      { label: 'Cutting/Breakage Waste', value: `${waste}%` },
    ],
    formula: `Tiles = ceil( (A_floor ÷ (L_tile × W_tile)) × (1 + w/100) )  |  Boxes = ceil(Tiles ÷ tiles/box)`,
    assumptions: `Assumes standard straight-lay pattern with ${waste}% allowance for cuts and breakage (use 12–15% for diagonal layouts). Adhesive estimate assumes ~5 kg/m² consumption.`,
    raw: { area, tileArea, netTiles, totalTiles, boxes, adhesiveBags },
  };
}

// H. Painting Calculator
export function calculatePainting(inputs) {
  const mode = inputs.mode || 'dimensions';
  let grossArea = 0;

  if (mode === 'area') {
    grossArea = parsePositive(inputs.area);
    if (!grossArea) return { error: 'Enter a valid positive wall area (m²).' };
  } else {
    const L = parsePositive(inputs.length);
    const H = parsePositive(inputs.height);
    if (!L || !H) return { error: 'Enter valid positive wall length and height.' };
    grossArea = L * H;
  }

  const openingsArea = parsePositive(inputs.openingsArea ?? 0, true);
  const coats = parsePositive(inputs.coats ?? 2);
  const coverage = parsePositive(inputs.coverageRate ?? 10);
  const bucketLitres = parsePositive(inputs.bucketSizeL ?? 20);
  const waste = parsePositive(inputs.wastagePct ?? 5, true);

  if (openingsArea === null || openingsArea >= grossArea) {
    return { error: 'Openings area must be non-negative and smaller than wall area.' };
  }
  if (!coats || coats > 10) return { error: 'Number of coats must be between 1 and 10.' };
  if (!coverage) return { error: 'Coverage rate must be positive (m²/L).' };
  if (!bucketLitres) return { error: 'Container size must be positive (litres).' };
  if (waste === null || waste > 50) return { error: 'Wastage must be between 0% and 50%.' };

  const netArea = grossArea - openingsArea;
  const totalCoatArea = netArea * coats;
  const litresNeeded = (totalCoatArea / coverage) * (1 + waste / 100);
  const buckets = Math.ceil(litresNeeded / bucketLitres);

  return {
    title: `Paint Quantity (${coats} Coats)`,
    primaryLabel: 'Estimated Paint Required',
    primaryValue: `${litresNeeded.toFixed(1)} L`,
    primarySub: `${buckets} × ${bucketLitres} L bucket(s) (incl. ${waste}% allowance)`,
    metrics: [
      { label: 'Net Paintable Area', value: `${netArea.toFixed(2)} m²` },
      { label: 'Total Coverage Area', value: `${totalCoatArea.toFixed(2)} m² (${coats} coats)` },
      { label: 'Coverage Rate', value: `${coverage} m² / litre` },
      { label: `Buckets (${bucketLitres} L)`, value: `${buckets} bucket(s)` },
    ],
    formula: `Litres = [ (A_net × coats) ÷ coverage_rate ] × (1 + w/100)`,
    assumptions: `Typical smooth-plastered wall coverage: emulsion 8–12 m²/L, satin/gloss 10–14 m²/L per coat. Rough or unprimed surfaces require additional primer/undercoat.`,
    raw: { netArea, totalCoatArea, litresNeeded, buckets },
  };
}

// I. Roofing Calculator
export function calculateRoofing(inputs) {
  const roofType = inputs.roofType || 'gable';
  const L = parsePositive(inputs.length);
  const W = parsePositive(inputs.width);
  const overhang = parsePositive(inputs.overhang ?? 0.6, true);
  const pitchDeg = parsePositive(inputs.pitchDegrees ?? 25);
  const sheetWidth = parsePositive(inputs.sheetWidthM ?? 0.76);
  const sheetLength = parsePositive(inputs.sheetLengthM ?? 3.0);
  const waste = parsePositive(inputs.wastagePct ?? 10, true);

  if (!L || !W) return { error: 'Building length and width must be positive (m).' };
  if (overhang === null) return { error: 'Eaves overhang cannot be negative.' };
  if (!pitchDeg || pitchDeg > 65) return { error: 'Roof pitch must be between 1° and 65°.' };
  if (!sheetWidth || !sheetLength) return { error: 'Sheet effective width and length must be positive (m).' };
  if (waste === null || waste > 50) return { error: 'Wastage/overlap must be between 0% and 50%.' };

  const effL = L + 2 * overhang;
  const effW = W + 2 * overhang;
  const planArea = effL * effW;
  const rad = (pitchDeg * Math.PI) / 180;
  const cosP = Math.cos(rad);
  const slopeArea = planArea / cosP;

  let rafterLength = 0;
  let ridgeCapM = 0;
  let riseM = 0;

  if (roofType === 'gable') {
    rafterLength = (effW / 2) / cosP;
    riseM = (effW / 2) * Math.tan(rad);
    ridgeCapM = effL;
  } else if (roofType === 'hip') {
    rafterLength = (effW / 2) / cosP;
    riseM = (effW / 2) * Math.tan(rad);
    ridgeCapM = Math.max(effL - effW, 0) + 4 * Math.sqrt((effW / 2) ** 2 + rafterLength ** 2);
  } else {
    // mono-pitch / shed
    rafterLength = effW / cosP;
    riseM = effW * Math.tan(rad);
    ridgeCapM = 0;
  }

  const effectiveSheetArea = sheetWidth * sheetLength;
  const areaWithWaste = slopeArea * (1 + waste / 100);
  const sheetsNeeded = Math.ceil(areaWithWaste / effectiveSheetArea);

  return {
    title: `Roofing (${roofType.charAt(0).toUpperCase() + roofType.slice(1)} Roof, ${pitchDeg}°)`,
    primaryLabel: 'Sloped Roof Surface Area',
    primaryValue: `${slopeArea.toFixed(2)} m²`,
    primarySub: `Approx. ${sheetsNeeded.toLocaleString()} sheets (${sheetWidth}×${sheetLength} m effective)`,
    metrics: [
      { label: 'Plan Area (incl. overhang)', value: `${planArea.toFixed(2)} m²` },
      { label: 'Area incl. Overlap/Waste', value: `${areaWithWaste.toFixed(2)} m²` },
      { label: 'Rafter / Slope Length', value: `${rafterLength.toFixed(2)} m` },
      { label: 'Approx. Roof Rise', value: `${riseM.toFixed(2)} m` },
      { label: 'Roofing Sheets Required', value: `${sheetsNeeded.toLocaleString()} sheets` },
      { label: 'Ridge / Hip Cap Length', value: ridgeCapM > 0 ? `${ridgeCapM.toFixed(2)} m` : 'N/A (Mono)' },
    ],
    formula: `A_plan = (L + 2e)(W + 2e)  |  A_slope = A_plan ÷ cos(${pitchDeg}°)  |  Sheets = ceil(A_slope × (1+w/100) ÷ A_sheet)`,
    assumptions: `Assumes uniform ${pitchDeg}° pitch and ${overhang} m eaves overhang on all sides. Effective sheet coverage ${sheetWidth} × ${sheetLength} m = ${effectiveSheetArea.toFixed(2)} m². Complex valleys/dormers require additional cutting allowance.`,
    raw: { planArea, slopeArea, areaWithWaste, rafterLength, riseM, sheetsNeeded, ridgeCapM },
  };
}
