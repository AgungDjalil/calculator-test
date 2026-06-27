import { describe, it, expect } from 'vitest';
import { PanelProperties } from '../PanelProperties';
import { CLTLayupType } from '../../models/CLTLayupType';

describe('PanelProperties — Excel Verification', () => {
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

  it('computes section properties correctly', () => {
    const sp = result.sectionProperties;

    // Layer T1: thickness=35, yi=192.5, hi=192.5, E=1100, G=687.5
    expect(sp[0].thickness).toBe(35);
    expect(sp[0].centroidY).toBeCloseTo(192.5, 1);
    expect(sp[0].distanceH).toBeCloseTo(192.5, 1);
    expect(sp[0].modulusE).toBe(1100);
    expect(sp[0].shearModulusG).toBe(687.5);

    // Layer T2 (cross): E=0, G=62.5
    expect(sp[1].modulusE).toBe(0);
    expect(sp[1].shearModulusG).toBe(62.5);

    // Layer T5: thickness=35, yi=52.5, hi=52.5
    expect(sp[4].centroidY).toBeCloseTo(52.5, 1);
    expect(sp[4].distanceH).toBeCloseTo(52.5, 1);

    // Layers 6-7 should be empty
    expect(sp[5].thickness).toBe(0);
    expect(sp[6].thickness).toBe(0);
  });

  it('computes Shear Analogy EIeff matching Excel (2,122,312,500,000)', () => {
    const expected = 2122312500000.0002;
    const tolerance = 1;
    expect(result.shearAnalogyEIeff).toBeCloseTo(expected, -11);
    expect(Math.abs(result.shearAnalogyEIeff - expected)).toBeLessThan(tolerance);
  });

  it('computes Gamma EIeff matching Excel (389,055,847,694.8154)', () => {
    const expected = 389055847694.8154;
    const tolerance = 1;
    expect(Math.abs(result.gammaEIeff - expected)).toBeLessThan(tolerance);
  });

  it('uses Shear Analogy as effective bending stiffness when selected', () => {
    const saLayup: CLTLayupType = { ...layup, analyticalMethod: 'Shear Analogy' };
    const saResult = calculator.calculate(saLayup);
    expect(saResult.effectiveBendingStiffness).toBe(saResult.shearAnalogyEIeff);
  });

  it('uses Gamma as effective bending stiffness when selected', () => {
    const gammaLayup: CLTLayupType = { ...layup, analyticalMethod: 'Gamma' };
    const gammaResult = calculator.calculate(gammaLayup);
    expect(gammaResult.effectiveBendingStiffness).toBe(gammaResult.gammaEIeff);
  });

  it('computes Shear Analogy stiffness per layer correctly', () => {
    const sas = result.shearAnalogyStiffness;

    // T1: beff*t^3/12 = 1000*35^3/12 = 3,572,916.667
    expect(sas[0].localInertia).toBeCloseTo(3572916.667, 0);

    // T1: t*beff*h^2 = 35*1000*192.5^2 = 1,296,968,750
    expect(sas[0].steinerTerm).toBeCloseTo(1296968750, 0);

    // T1: (local+steiner)*E = (3572916.667+1296968750)*1100 = 1,430,595,833,333.33
    expect(sas[0].eiEffective).toBeCloseTo(1430595833333.33, -10);
  });

  it('computes Gamma effective layer distances correctly', () => {
    const gel = result.gammaEffectiveLayers;

    // a1 (d1): should be ~69.996
    expect(gel[0].distanceA).not.toBe('-');
    expect(gel[0].distanceA as number).toBeCloseTo(69.996, 1);

    // a2 (d2): should be ~0.0039
    expect(gel[2].distanceA).not.toBe('-');
    expect(gel[2].distanceA as number).toBeCloseTo(0.0039, 2);

    // a3 (d3): should be ~70.004
    expect(gel[4].distanceA).not.toBe('-');
    expect(gel[4].distanceA as number).toBeCloseTo(70.004, 1);
  });

  it('computes Gamma factors correctly', () => {
    const gel = result.gammaEffectiveLayers;

    // g1 (d1): should be ~0.99999
    expect(gel[0].gammaFactor).not.toBe('-');
    expect(gel[0].gammaFactor as number).toBeCloseTo(0.99999, 4);

    // g2 (d2): should be 1
    expect(gel[2].gammaFactor).toBe(1);

    // g3 (d3): should be ~0.99982
    expect(gel[4].gammaFactor).not.toBe('-');
    expect(gel[4].gammaFactor as number).toBeCloseTo(0.99982, 4);
  });
});
