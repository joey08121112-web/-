export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface HandResults {
  landmarks: HandLandmark[][];
  handedness: { index: number; score: number; categoryName: 'Left' | 'Right' | 'CANNOT_DETERMINE' }[];
}

export interface EarthState {
  rotation: { x: number; y: number };
  scale: number;
  activeContinent: string;
}

export interface PanelPosition {
  x: number;
  y: number;
}
