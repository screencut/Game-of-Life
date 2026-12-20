import { Pattern } from './types';

export const PATTERNS: Pattern[] = [
  {
    id: 'glider',
    name: 'The Glider',
    description: 'The smallest, most famous, and first-discovered spaceship. It crawls diagonally across the grid, shifting 1 cell every 4 generations.',
    category: 'spaceship',
    author: 'Richard K. Guy',
    year: '1970',
    cells: [
      [0, -1],
      [1, 0],
      [-1, 1],
      [0, 1],
      [1, 1]
    ],
    storyHook: 'Discovered in 1970, the Glider became the mascot of hackers, early computer scientists, and cellular automata. It proves that local rules can generate self-propelled motion. Its discoverer, Richard K. Guy, noticed it while working with Conway at Cambridge.'
  },
  {
    id: 'gosper-gun',
    name: 'Gosper Glider Gun',
    description: 'The first known gun pattern. It oscillates back and forth, shooting out a new Glider every 30 generations in an endless stream.',
    category: 'gun',
    author: 'Bill Gosper',
    year: '1970',
    cells: [
      [-18, 0], [-18, 1], [-17, 0], [-17, 1],
      [-8, 0], [-8, 1], [-8, 2],
      [-7, -1], [-7, 3],
      [-6, -2], [-6, 4],
      [-5, -2], [-5, 4],
      [-4, 1],
      [-3, -1], [-3, 3],
      [-2, 0], [-2, 1], [-2, 2],
      [-1, 1],
      [2, -2], [2, -1], [2, 0],
      [3, -2], [3, -1], [3, 0],
      [4, -3], [4, 1],
      [6, -4], [6, -3], [6, 1], [6, 2],
      [16, -2], [16, -1],
      [17, -2], [17, -1]
    ],
    storyHook: 'Initially, John Conway conjectured that no pattern could grow infinitely and offered a $50 reward to anyone who could prove otherwise. In November 1970, Bill Gosper of MIT claimed the prize by creating this gun, showing that the Game of Life could produce infinite matter from a finite seed, and confirming the game is Turing Complete.'
  },
  {
    id: 'pulsar',
    name: 'The Pulsar',
    description: 'A magnificent, symmetric period-3 oscillator. It looks like a breathing cosmic clockwork mechanism.',
    category: 'oscillator',
    author: 'John Conway',
    year: '1970',
    cells: [
      [-4, -6], [-3, -6], [-2, -6], [2, -6], [3, -6], [4, -6],
      [-6, -4], [-1, -4], [1, -4], [6, -4],
      [-6, -3], [-1, -3], [1, -3], [6, -3],
      [-6, -2], [-1, -2], [1, -2], [6, -2],
      [-4, -1], [-3, -1], [-2, -1], [2, -1], [3, -1], [4, -1],
      [-4, 1], [-3, 1], [-2, 1], [2, 1], [3, 1], [4, 1],
      [-6, 2], [-1, 2], [1, 2], [6, 2],
      [-6, 3], [-1, 3], [1, 3], [6, 3],
      [-6, 4], [-1, 4], [1, 4], [6, 4],
      [-4, 6], [-3, 6], [-2, 6], [2, 6], [3, 6], [4, 6]
    ],
    storyHook: 'The Pulsar is one of the largest and most intricate oscillators. Its complex, expansion-and-contraction cycle is heavily reminiscent of a beating heart or a rotating celestial pulsar, hence its name. It is highly resilient, but if its outer shield is breached, it collapses rapidly.'
  },
  {
    id: 'acorn',
    name: 'The Acorn',
    description: 'A tiny "methuselah" seed of just 7 cells. It takes 5,206 generations to stabilize, generating 633 cells, including 13 flying gliders.',
    category: 'methuselah',
    author: 'Charles Corderman',
    year: '1971',
    cells: [
      [-1, -1],
      [1, 0],
      [-2, 1],
      [-1, 1],
      [2, 1],
      [3, 1],
      [4, 1]
    ],
    storyHook: 'Methuselahs are small, simple seeds that go through long, highly turbulent, chaotic expansions. The Acorn is a legendary example: starting as a microscopic 7-cell layout, it triggers a wild chain reaction that lasts for over 5,000 generations, spawning gliders that sail off into the void before eventually settling into a tranquil city of still lifes.'
  },
  {
    id: 'diehard',
    name: 'Diehard',
    description: 'A 7-cell methuselah that undergoes chaotic turbulence for 130 generations before completely vanishing from existence.',
    category: 'methuselah',
    author: 'Conway Research Group',
    year: '1970',
    cells: [
      [2, -1],
      [-4, 0], [-3, 0],
      [-3, 1], [1, 1], [2, 1], [3, 1]
    ],
    storyHook: 'Diehard is a poignant reminder of mortality in mathematical universes. It is a "disappearing methuselah". For 130 generations, it undergoes intense growth and activity, seeming destined for permanence—only to suddenly collapse into complete emptiness, leaving no traces behind.'
  },
  {
    id: 'metapixel',
    name: 'OTCA Metapixel Unit',
    description: 'A simulated conceptual metapixel. Game of Life simulating Game of Life. It demonstrates the profound reality of recursive computation.',
    category: 'metapixel',
    cells: [
      // We will place a schematic grid representing a pixel box
      [-5, -5], [-4, -5], [-3, -5], [-2, -5], [-1, -5], [0, -5], [1, -5], [2, -5], [3, -5], [4, -5], [5, -5],
      [-5, 5], [-4, 5], [-3, 5], [-2, 5], [-1, 5], [0, 5], [1, 5], [2, 5], [3, 5], [4, 5], [5, 5],
      [-5, -4], [-5, -3], [-5, -2], [-5, -1], [-5, 0], [-5, 1], [-5, 2], [-5, 3], [-5, 4],
      [5, -4], [5, -3], [5, -2], [5, -1], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4],
      // Nested glider structures inside
      [-2, -2], [-1, -2], [0, -2],
      [-2, -1], [0, -1],
      [-2, 0],
      [2, 2], [1, 2], [0, 2],
      [2, 1], [0, 1],
      [2, 0]
    ],
    storyHook: 'The OTCA Metapixel is a giant grid of cells (2048x2048 each) that simulates a single pixel. By wiring together glider guns and logic gates, scientists built a "meta-grid" that can run the Game of Life itself! This means the Game of Life can simulate a copy of the Game of Life, which in turn can simulate another, proving the fractal nature of universal computation.'
  }
];
