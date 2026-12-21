import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stepConway,
  computeConwayHistory,
  computeElementaryCA,
  evaluateQuest,
  toCellKey,
  pushHistoryState,
  undoHistoryState,
  redoHistoryState,
  type GridHistoryState,
} from './automata';

test('underpopulation kills isolated single cell', () => {
  const next = stepConway(new Set(['0,0']));
  assert.equal(next.size, 0);
});

test('reproduction spawns center cell with 3 neighbors', () => {
  const seed = new Set(['-1,0', '1,0', '0,-1']);
  const next = stepConway(seed);
  assert.equal(next.has('0,0'), true);
});

test('2x2 block still life remains invariant', () => {
  const block = new Set(['0,0', '1,0', '0,1', '1,1']);
  const next = stepConway(block);
  assert.deepEqual([...next].sort(), [...block].sort());
});

test('blinker oscillates with period 2', () => {
  const horizontal = new Set(['-1,0', '0,0', '1,0']);
  const gen1 = stepConway(horizontal);
  assert.deepEqual([...gen1].sort(), ['0,-1', '0,0', '0,1'].sort());
  const gen2 = stepConway(gen1);
  assert.deepEqual([...gen2].sort(), [...horizontal].sort());
});

test('glider shifts diagonally by (1, 1) after 4 generations', () => {
  const glider: [number, number][] = [
    [0, -1],
    [1, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
  ];
  const history = computeConwayHistory(glider, 5);
  assert.equal(history.length, 5);
  const expectedGen4 = glider.map(([x, y]) => toCellKey(x + 1, y + 1)).sort();
  const actualGen4 = history[4].map(([x, y]) => toCellKey(x, y)).sort();
  assert.deepEqual(actualGen4, expectedGen4);
});

test('elementary CA Rule 30 produces expected first transitions', () => {
  const grid = computeElementaryCA(30, 7, 3);
  assert.deepEqual(grid[0], [0, 0, 0, 1, 0, 0, 0]);
  assert.deepEqual(grid[1], [0, 0, 1, 1, 1, 0, 0]);
  assert.deepEqual(grid[2], [0, 1, 1, 0, 0, 1, 0]);
});

test('elementary CA Rule 90 produces symmetric Sierpinski row', () => {
  const grid = computeElementaryCA(90, 7, 3);
  assert.deepEqual(grid[1], [0, 0, 1, 0, 1, 0, 0]);
  assert.deepEqual(grid[2], [0, 1, 0, 0, 0, 1, 0]);
});

test('pentadecathlon 10-cell bar oscillates with period 15', () => {
  let state = new Set([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].map((x) => toCellKey(x, 0)));
  const gen2 = stepConway(stepConway(state));
  const sigGen2 = [...gen2].sort().join('|');
  state = gen2;
  for (let i = 0; i < 15; i++) {
    state = stepConway(state);
  }
  assert.equal([...state].sort().join('|'), sigGen2);
  assert.ok(state.size >= 10);
});

test('r-pentomino erupts from 5 cells into a large dynamic colony', () => {
  let state = new Set(
    [
      [0, -1],
      [1, -1],
      [-1, 0],
      [0, 0],
      [0, 1],
    ].map(([x, y]) => toCellKey(x, y))
  );
  for (let g = 0; g < 100; g++) {
    state = stepConway(state);
  }
  assert.ok(state.size > 100);
});

test('evaluateQuest validates all three dynamic challenges accurately', () => {
  assert.equal(evaluateQuest(0, new Set(['0,0', '1,0']), 0).reason, 'quest1_incomplete');
  assert.equal(
    evaluateQuest(0, new Set(Array.from({ length: 12 }, (_, i) => `${i},0`)), 2).passed,
    true
  );

  assert.equal(evaluateQuest(1, new Set(['0,0', '1,0', '0,1', '1,1']), 1).reason, 'quest2_incomplete');
  assert.equal(
    evaluateQuest(1, new Set(Array.from({ length: 20 }, (_, i) => `${i},0`)), 10).passed,
    true
  );

  assert.equal(evaluateQuest(2, new Set(['4,5']), 4).passed, true);
  assert.equal(evaluateQuest(2, new Set(['4,5']), 1).passed, false);
});

test('grid history supports push, undo, redo, branch reset, and max cap', () => {
  let history: GridHistoryState = { past: [], present: new Set(), future: [] };
  history = pushHistoryState(history, new Set(['0,0']));
  history = pushHistoryState(history, new Set(['0,0', '1,0']));
  assert.equal(history.past.length, 2);
  assert.equal(history.present.size, 2);

  // Duplicate push is a no-op
  history = pushHistoryState(history, new Set(['0,0', '1,0']));
  assert.equal(history.past.length, 2);

  // Undo back to 1 cell then 0 cells
  history = undoHistoryState(history);
  assert.deepEqual([...history.present], ['0,0']);
  assert.equal(history.future.length, 1);

  history = undoHistoryState(history);
  assert.equal(history.present.size, 0);
  assert.equal(history.future.length, 2);

  // Redo forward
  history = redoHistoryState(history);
  assert.deepEqual([...history.present], ['0,0']);

  // New branch clears redo stack
  history = pushHistoryState(history, new Set(['0,0', '2,2']));
  assert.equal(history.future.length, 0);
  assert.deepEqual([...history.present].sort(), ['0,0', '2,2'].sort());

  // Max entries cap works
  let capped: GridHistoryState = { past: [], present: new Set(), future: [] };
  for (let i = 0; i < 10; i++) {
    capped = pushHistoryState(capped, new Set([`${i},0`]), 4);
  }
  assert.equal(capped.past.length, 4);
});

test('simulation timeline supports multi-step backward/forward with ages, generation, and cap', async () => {
  const {
    cloneSimSnapshot,
    pushSimSnapshot,
    stepBackSimTimeline,
    stepForwardSimTimeline,
  } = await import('./automata');

  let timeline = { past: [], future: [] } as {
    past: ReturnType<typeof cloneSimSnapshot>[];
    future: ReturnType<typeof cloneSimSnapshot>[];
  };

  let current = cloneSimSnapshot(new Set(['-1,0', '0,0', '1,0']), new Map([['-1,0', 1], ['0,0', 1], ['1,0', 1]]), 0);

  // Advance 5 generations
  for (let g = 0; g < 5; g++) {
    timeline = pushSimSnapshot(timeline, current);
    const nextCells = stepConway(current.cells);
    const nextAges = new Map<string, number>();
    nextCells.forEach((k) => nextAges.set(k, (current.ages.get(k) || 0) + 1));
    current = cloneSimSnapshot(nextCells, nextAges, current.generation + 1);
  }
  assert.equal(current.generation, 5);
  assert.equal(timeline.past.length, 5);

  // Step back 3 times (5 -> 4 -> 3 -> 2)
  for (let i = 0; i < 3; i++) {
    const res = stepBackSimTimeline(timeline, current);
    assert.ok(res);
    timeline = res.timeline;
    current = res.snapshot;
  }
  assert.equal(current.generation, 2);
  assert.equal(timeline.past.length, 2);
  assert.equal(timeline.future.length, 3);
  assert.deepEqual([...current.cells].sort(), ['-1,0', '0,0', '1,0']);

  // Step forward 2 times (2 -> 3 -> 4)
  for (let i = 0; i < 2; i++) {
    const res = stepForwardSimTimeline(timeline, current);
    assert.ok(res);
    timeline = res.timeline;
    current = res.snapshot;
  }
  assert.equal(current.generation, 4);
  assert.equal(timeline.past.length, 4);
  assert.equal(timeline.future.length, 1);

  // Pushing a new computed step clears future branch
  timeline = pushSimSnapshot(timeline, current);
  assert.equal(timeline.future.length, 0);

  // Max entries cap works
  let capped = { past: [], future: [] } as typeof timeline;
  for (let i = 0; i < 10; i++) {
    capped = pushSimSnapshot(capped, cloneSimSnapshot(new Set([`${i},0`]), new Map(), i), 3);
  }
  assert.equal(capped.past.length, 3);
  assert.equal(capped.past[0].generation, 7);
});
