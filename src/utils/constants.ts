export const GRADE_TABLE: Record<string, { E: number; E_90: number; G: number; G_90: number }> = {
  MGP10: { E: 1100, E_90: 110, G: 687.5, G_90: 62.5 },
  MGP12: { E: 1100, E_90: 110, G: 687.5, G_90: 62.5 },
};

export const GRADE_NAMES = Object.keys(GRADE_TABLE);

export const MAX_LAYERS = 9;
export const MIN_LAYERS = 1;

export const METHOD_CONSTRAINTS = {
  Gamma: { min: 3, max: 5 },
  'Shear Analogy': { min: 3, max: 9 },
} as const;

export const EXTERNAL_REF = {
  CH53: 0,
  CH89: 0,
  CJ25: 0,
  AA15: 0,
} as const;

export const UNITS = {
  MM: 'mm',
  MPA: 'MPa',
  MM4: 'mm⁴',
  NMM2_PER_M: 'N-mm²/m',
  MM2: 'mm²',
} as const;
