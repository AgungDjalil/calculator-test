import { AnalyticalMethod } from './CLTLayupType';

export interface SectionProperty {
  label: string;
  thickness: number;
  centroidY: number;
  orientation: number;
  modulusE: number;
  distanceH: number;
  shearModulusG: number;
}

export interface ShearAnalogyStiffness {
  label: string;
  localInertia: number;
  steinerTerm: number;
  modulusE: number;
  eiEffective: number;
}

export interface GammaEffectiveLayer {
  label: string;
  modulusE: number;
  layerLabel: string;
  thickness: number;
  ratioBD: number | '-';
  area: number | '-';
  shearModulusGR: number | '-';
  gammaFactor: number | '-';
  distanceA: number | '-';
  localInertia: number | '-';
  steinerTerm: number | '-';
  eiEffective: number | '-';
}

export interface PanelPropertiesType {
  grade: string;
  totalLayers: number;
  length: number;
  beff: number;
  selectedMethod: AnalyticalMethod;

  sectionProperties: SectionProperty[];

  shearAnalogyStiffness: ShearAnalogyStiffness[];
  shearAnalogyEIeff: number;

  gammaEffectiveLayers: GammaEffectiveLayer[];
  gammaEIeff: number;

  effectiveBendingStiffness: number;
}
