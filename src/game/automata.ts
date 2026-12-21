export type CellKey = string;

export function toCellKey(x: number, y: number): CellKey {
  return `${x},${y}`;
}

export function fromCellKey(key: CellKey): [number, number] {
  const comma = key.indexOf(',');
  return [
    parseInt(key.slice(0, comma), 10),
    parseInt(key.slice(comma + 1), 10),
  ];
}

/**
 * Pure Conway's Game of Life (B3/S23) step function.
 * Returns the next set of living cells without mutating the input.
 */
export function stepConway(current: ReadonlySet<CellKey>): Set<CellKey> {
  const nextAlive = new Set<CellKey>();
  if (current.size === 0) return nextAlive;

  const neighborCounts = new Map<CellKey, number>();

  for (const cellKey of current) {
    const [cx, cy] = fromCellKey(cellKey);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        if (dx === 0 && dy === 0) continue;
        const neighborKey = toCellKey(cx + dx, cy + dy);
        neighborCounts.set(neighborKey, (neighborCounts.get(neighborKey) || 0) + 1);
      }
    }
  }

  for (const [cellKey, count] of neighborCounts.entries()) {
    if (count === 3 || (count === 2 && current.has(cellKey))) {
      nextAlive.add(cellKey);
    }
  }

  return nextAlive;
}

/**
 * Computes a sequence of Conway generations for 3D spacetime visualization.
 */
export function computeConwayHistory(
  initialCells: ReadonlyArray<[number, number]>,
  generations: number,
  bounds?: number
): Array<Array<[number, number]>> {
  let state = new Set<CellKey>(initialCells.map(([x, y]) => toCellKey(x, y)));
  const history: Array<Array<[number, number]>> = [];

  for (let g = 0; g < generations; g++) {
    const layer: Array<[number, number]> = [];
    state.forEach((key) => {
      const [x, y] = fromCellKey(key);
      if (bounds === undefined || (Math.abs(x) <= bounds && Math.abs(y) <= bounds)) {
        layer.push([x, y]);
      }
    });
    history.push(layer);
    state = stepConway(state);
  }

  return history;
}

/**
 * Computes an elementary 1D cellular automaton (Wolfram rule 0..255)
 * returning rows of 0 | 1 values representing spacetime evolution.
 */
export function computeElementaryCA(
  ruleNumber: number,
  width: number,
  steps: number,
  seed?: ReadonlyArray<number>
): number[][] {
  const safeRule = Math.max(0, Math.min(255, Math.floor(ruleNumber)));
  const grid: number[][] = [];
  let row: number[];

  if (seed && seed.length === width) {
    row = [...seed];
  } else {
    row = new Array(width).fill(0);
    row[Math.floor(width / 2)] = 1;
  }

  grid.push(row);

  for (let t = 1; t < steps; t++) {
    const prev = grid[t - 1];
    const next = new Array<number>(width).fill(0);

    for (let i = 0; i < width; i++) {
      const left = prev[(i - 1 + width) % width];
      const center = prev[i];
      const right = prev[(i + 1) % width];
      const pattern = (left << 2) | (center << 1) | right;
      next[i] = (safeRule >> pattern) & 1;
    }

    grid.push(next);
  }

  return grid;
}

export interface QuestEvaluation {
  passed: boolean;
  reason:
    | 'quest1_success'
    | 'quest1_incomplete'
    | 'quest2_success'
    | 'quest2_incomplete'
    | 'quest3_success'
    | 'quest3_fail';
  count: number;
}

export function evaluateQuest(
  questIndex: number,
  currentGrid: ReadonlySet<CellKey>,
  generation: number
): QuestEvaluation {
  const count = currentGrid.size;

  // Quest 1: Pentadecathlon (10-cell horizontal bar oscillates with period 15, >= 10 cells alive)
  if (questIndex === 0) {
    const passed = count >= 10 && generation >= 1;
    return {
      passed,
      reason: passed ? 'quest1_success' : 'quest1_incomplete',
      count,
    };
  }

  // Quest 2: R-pentomino (5-cell seed erupts into growing chaotic galaxy)
  if (questIndex === 1) {
    const passed = count >= 12 && generation >= 5;
    return {
      passed,
      reason: passed ? 'quest2_success' : 'quest2_incomplete',
      count,
    };
  }

  // Quest 3: Glider Flight crossing beyond (3, 3)
  let crossedBoundary = false;
  currentGrid.forEach((key) => {
    const [cx, cy] = fromCellKey(key);
    if (cx > 3 && cy > 3) {
      crossedBoundary = true;
    }
  });

  if (crossedBoundary && generation > 2) {
    return { passed: true, reason: 'quest3_success', count };
  }

  return { passed: false, reason: 'quest3_fail', count };
}

export interface GridHistoryState {
  past: Set<CellKey>[];
  present: Set<CellKey>;
  future: Set<CellKey>[];
}

export function setsAreEqual(a: ReadonlySet<CellKey>, b: ReadonlySet<CellKey>): boolean {
  if (a.size !== b.size) return false;
  for (const key of a) {
    if (!b.has(key)) return false;
  }
  return true;
}

export function pushHistoryState(
  history: GridHistoryState,
  next: ReadonlySet<CellKey>,
  maxEntries = 60
): GridHistoryState {
  if (setsAreEqual(history.present, next)) return history;
  const nextPast = [...history.past, new Set(history.present)];
  if (nextPast.length > maxEntries) {
    nextPast.splice(0, nextPast.length - maxEntries);
  }
  return {
    past: nextPast,
    present: new Set(next),
    future: [],
  };
}

export function undoHistoryState(history: GridHistoryState): GridHistoryState {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: new Set(previous),
    future: [new Set(history.present), ...history.future],
  };
}

export function redoHistoryState(history: GridHistoryState): GridHistoryState {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return {
    past: [...history.past, new Set(history.present)],
    present: new Set(next),
    future: rest,
  };
}

export interface SimulationSnapshot {
  cells: Set<CellKey>;
  ages: Map<CellKey, number>;
  generation: number;
}

export interface SimulationTimeline {
  past: SimulationSnapshot[];
  future: SimulationSnapshot[];
}

export function cloneSimSnapshot(
  cells: ReadonlySet<CellKey>,
  ages: ReadonlyMap<CellKey, number>,
  generation: number
): SimulationSnapshot {
  return {
    cells: new Set(cells),
    ages: new Map(ages),
    generation,
  };
}

export function pushSimSnapshot(
  timeline: SimulationTimeline,
  snapshot: SimulationSnapshot,
  maxEntries = 300
): SimulationTimeline {
  const nextPast = [...timeline.past, cloneSimSnapshot(snapshot.cells, snapshot.ages, snapshot.generation)];
  if (nextPast.length > maxEntries) {
    nextPast.splice(0, nextPast.length - maxEntries);
  }
  return {
    past: nextPast,
    future: [],
  };
}

export function stepBackSimTimeline(
  timeline: SimulationTimeline,
  current: SimulationSnapshot
): { timeline: SimulationTimeline; snapshot: SimulationSnapshot } | null {
  if (timeline.past.length === 0) return null;
  const previous = timeline.past[timeline.past.length - 1];
  return {
    timeline: {
      past: timeline.past.slice(0, -1),
      future: [cloneSimSnapshot(current.cells, current.ages, current.generation), ...timeline.future],
    },
    snapshot: cloneSimSnapshot(previous.cells, previous.ages, previous.generation),
  };
}

export function stepForwardSimTimeline(
  timeline: SimulationTimeline,
  current: SimulationSnapshot
): { timeline: SimulationTimeline; snapshot: SimulationSnapshot } | null {
  if (timeline.future.length === 0) return null;
  const [next, ...rest] = timeline.future;
  return {
    timeline: {
      past: [...timeline.past, cloneSimSnapshot(current.cells, current.ages, current.generation)],
      future: rest,
    },
    snapshot: cloneSimSnapshot(next.cells, next.ages, next.generation),
  };
}
