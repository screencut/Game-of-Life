export interface Coordinate {
  x: number;
  y: number;
}

export interface Pattern {
  id: string;
  name: string;
  description: string;
  category: 'still-life' | 'oscillator' | 'spaceship' | 'gun' | 'methuselah' | 'metapixel';
  cells: [number, number][]; // Relative coordinates from pattern center
  storyHook: string; // The specific educational text related to this pattern
  author?: string;
  year?: string;
}

export type CanvasMode = 'draw' | 'pan';

export type LayoutMode = 'split' | 'canvas' | 'journal';

export type Theme = 'light' | 'dark';

export interface SimulationStats {
  generation: number;
  population: number;
  speed: number; // updates per second
  isPlaying: boolean;
}
