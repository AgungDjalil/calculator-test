import { describe, it, expect } from 'vitest';
import { LayupValidator } from '../LayupValidator';
import { CLTLayupType } from '../../models/CLTLayupType';

describe('LayupValidator', () => {
  const validator = new LayupValidator();

  it('passes valid 5-layer Shear Analogy layup', () => {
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
    expect(validator.validate(layup)).toEqual([]);
  });

  it('rejects Gamma with 7 layers', () => {
    const layup: CLTLayupType = {
      analyticalMethod: 'Gamma',
      length: 5,
      effectiveWidth: 1000,
      layers: Array(7).fill({ grade: 'MGP10', thickness: 35, orientation: 0 }),
    };
    expect(validator.validate(layup)).toContain(
      'Gamma method supports 3 to 5 layers. Current: 7.'
    );
  });

  it('rejects non-symmetric Shear Analogy layup', () => {
    const layup: CLTLayupType = {
      analyticalMethod: 'Shear Analogy',
      length: 5,
      effectiveWidth: 1000,
      layers: [
        { grade: 'MGP10', thickness: 35, orientation: 0 },
        { grade: 'MGP10', thickness: 35, orientation: 90 },
        { grade: 'MGP10', thickness: 35, orientation: 0 },
        { grade: 'MGP10', thickness: 35, orientation: 90 },
        { grade: 'MGP10', thickness: 35, orientation: 90 },
      ],
    };
    const errors = validator.validate(layup);
    expect(errors.some((e) => e.includes('symmetric'))).toBe(true);
  });

  it('rejects empty layer count', () => {
    const layup: CLTLayupType = {
      analyticalMethod: 'Shear Analogy',
      length: 5,
      effectiveWidth: 1000,
      layers: [],
    };
    expect(validator.validate(layup)).toContain('Add at least one layer.');
  });

  it('rejects layer with negative thickness', () => {
    const layup: CLTLayupType = {
      analyticalMethod: 'Shear Analogy',
      length: 5,
      effectiveWidth: 1000,
      layers: [{ grade: 'MGP10', thickness: -5, orientation: 0 }],
    };
    expect(validator.validate(layup).some((e) => e.includes('thickness'))).toBe(true);
  });

  it('rejects invalid orientation', () => {
    const layup: CLTLayupType = {
      analyticalMethod: 'Shear Analogy',
      length: 5,
      effectiveWidth: 1000,
      layers: [
        { grade: 'MGP10', thickness: 35, orientation: 45 },
        { grade: 'MGP10', thickness: 35, orientation: 45 },
        { grade: 'MGP10', thickness: 35, orientation: 45 },
      ],
    };
    expect(validator.validate(layup).some((e) => e.includes('orientation'))).toBe(true);
  });
});
