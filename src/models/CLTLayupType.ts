import { CLTLayerType } from './CLTLayerType';

export type AnalyticalMethod = 'Gamma' | 'Shear Analogy';

export interface CLTLayupType {
  analyticalMethod: AnalyticalMethod;
  length: number;
  effectiveWidth: number;
  layers: CLTLayerType[];
}

export function createDefaultLayup(): CLTLayupType {
  return {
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
}
