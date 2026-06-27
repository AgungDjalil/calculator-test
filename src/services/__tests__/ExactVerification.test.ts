import { describe, it, expect } from 'vitest';
import { PanelProperties } from '../PanelProperties';
import { CLTLayupType } from '../../models/CLTLayupType';

describe('Exact Excel Verification', () => {
  const layup: CLTLayupType = {
    analyticalMethod: 'Shear Analogy',
    length: 5,
    effectiveWidth: 1000,
    layers: [
      { grade: 'MGP10', thickness: 35, orientation: 0 },
      { grade: 'MGP10', thickness: 35, orientation: 90 },
      { grade: 'MGP10', thickness: 35, orientation: 0 },
      { grade: 'MGP10', thickness: 35, orientation: 90 },
      { grade: 'MGP10', thickness: 35, orientation: 0 },
    ],
  };

  const calculator = new PanelProperties();
  const result = calculator.calculate(layup);

  it('Shear Analogy total matches Excel exactly', () => {
    // Excel cell H53 = J49 = AF59 = 2,122,312,500,000.0002
    console.log(`SA_EIeff = ${result.shearAnalogyEIeff}`);
    expect(result.shearAnalogyEIeff).toBe(2122312500000.0002);
  });

  it('Gamma total matches Excel exactly', () => {
    // Excel cell H81 = AM79 = 389,055,847,694.8154
    console.log(`Gamma_EIeff = ${result.gammaEIeff}`);
    expect(result.gammaEIeff).toBe(389055847694.8154);
  });

  it('Per-layer Shear Analogy stiffness matches', () => {
    const s = result.shearAnalogyStiffness;
    // T1: AA52 = beff*t^3/12 = 1000*42875/12
    expect(s[0].localInertia).toBe(1000 * Math.pow(35, 3) / 12);
    // T1: AC52 = t*beff*h^2 = 35*1000*192.5^2
    expect(s[0].steinerTerm).toBe(35 * 1000 * Math.pow(192.5, 2));
    // T1: AF52 = (AA52+AC52)*AE52
    expect(s[0].eiEffective).toBe((3572916.6666666665 + 1296968750) * 1100);
    // T5: AF56
    expect(s[4].eiEffective).toBe((3572916.6666666665 + 96468750) * 1100);
  });

  it('Gamma effective distances', () => {
    const g = result.gammaEffectiveLayers;
    // a1 should be ~69.99609571984993
    console.log(`a1 = ${g[0].distanceA}`);
    expect(g[0].distanceA).toBeCloseTo(69.99609571984993, 10);
    // a2 should be ~0.003904280150065157
    console.log(`a2 = ${g[2].distanceA}`);
    expect(g[2].distanceA).toBeCloseTo(0.003904280150065157, 10);
    // a3 should be ~70.00390428015007
    console.log(`a3 = ${g[4].distanceA}`);
    expect(g[4].distanceA).toBeCloseTo(70.00390428015007, 10);
  });

  it('Gamma factors match Excel', () => {
    const g = result.gammaEffectiveLayers;
    // g1 should be 0.9999914885256103
    console.log(`g1 = ${g[0].gammaFactor}`);
    expect(g[0].gammaFactor).toBeCloseTo(0.9999914885256103, 10);
    // g2 should be 1
    expect(g[2].gammaFactor).toBe(1);
    // g3 should be 0.9998241725150491
    console.log(`g3 = ${g[4].gammaFactor}`);
    expect(g[4].gammaFactor).toBeCloseTo(0.9998241725150491, 10);
  });

  it('Gamma per-layer EI matches Excel', () => {
    const g = result.gammaEffectiveLayers;
    // AM74 = 192557559339.6629
    console.log(`AM74 = ${g[0].eiEffective}`);
    expect(g[0].eiEffective).toBeCloseTo(192557559339.6629, -8);
    // AM76 = 3930208920.2043676
    console.log(`AM76 = ${g[2].eiEffective}`);
    expect(g[2].eiEffective).toBeCloseTo(3930208920.2043676, -6);
    // AM78 = 192568079434.94815
    console.log(`AM78 = ${g[4].eiEffective}`);
    expect(g[4].eiEffective).toBeCloseTo(192568079434.94815, -8);
  });
});
