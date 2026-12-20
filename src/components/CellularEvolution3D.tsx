import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, ArrowUpRight } from 'lucide-react';
import { computeConwayHistory, computeElementaryCA } from '../game/automata';
import { TranslationSet } from '../translations';
import { Pattern } from '../types';
import { PATTERNS } from '../patterns';

type EraKey = 'vonneumann' | 'conway' | 'turing' | 'wolfram' | 'continuous';
type ConwayPreset = 'glider' | 'pulsar' | 'blinker';

interface CellularEvolution3DProps {
  t: TranslationSet;
  onLoadExample?: (pattern: Pattern) => void;
}

const CONWAY_PRESETS: Record<
  ConwayPreset,
  { cells: [number, number][]; gridHalf: number; layers: number }
> = {
  glider: {
    cells: [
      [-3, -4],
      [-2, -3],
      [-4, -2],
      [-3, -2],
      [-2, -2],
    ],
    gridHalf: 5,
    layers: 12,
  },
  pulsar: {
    cells: [
      [-2, -1],
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, -2],
      [0, -2],
      [0, 0],
      [-1, 0],
      [1, 0],
      [-2, 1],
      [0, 1],
      [2, 1],
    ],
    gridHalf: 5,
    layers: 10,
  },
  blinker: {
    cells: [
      [-2, 0],
      [-1, 0],
      [0, 0],
      [2, -2],
      [2, -1],
      [2, 0],
    ],
    gridHalf: 4,
    layers: 10,
  },
};

export function CellularEvolution3D({ t, onLoadExample }: CellularEvolution3DProps) {
  const [activeEra, setActiveEra] = useState<EraKey>('conway');
  const [conwayPreset, setConwayPreset] = useState<ConwayPreset>('glider');
  const [wolframRule, setWolframRule] = useState<30 | 90 | 110>(30);
  const [visibleLayers, setVisibleLayers] = useState<number>(12);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const [rotation, setRotation] = useState({ rx: 58, rz: -36 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startRx: number;
    startRz: number;
  }>({ active: false, startX: 0, startY: 0, startRx: 58, startRz: -36 });

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<number>(0.4);
  const hasAutoStartedRef = useRef<boolean>(false);

  const visibleLayersRef = useRef<number>(12);
  const rotationRef = useRef(rotation);
  const isAnimatingRef = useRef<boolean>(false);

  useEffect(() => {
    visibleLayersRef.current = visibleLayers;
  }, [visibleLayers]);

  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  useEffect(() => {
    isAnimatingRef.current = isAnimating;
  }, [isAnimating]);

  const [isInView, setIsInView] = useState(false);

  // Auto-start animation once when the user first scrolls this section into view, and pause rendering when off-screen
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setIsInView(visible);
        if (visible && !hasAutoStartedRef.current) {
          hasAutoStartedRef.current = true;
          setVisibleLayers(2);
          visibleLayersRef.current = 2;
          setIsAnimating(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const eras = useMemo(
    () => [
      {
        key: 'vonneumann' as EraKey,
        year: t.evoEra1Year,
        title: t.evoEra1Title,
        formula: t.evoEra1Formula,
        summary: t.evoEra1Summary,
        detail: t.evoEra1Detail,
      },
      {
        key: 'conway' as EraKey,
        year: t.evoEra2Year,
        title: t.evoEra2Title,
        formula: t.evoEra2Formula,
        summary: t.evoEra2Summary,
        detail: t.evoEra2Detail,
      },
      {
        key: 'turing' as EraKey,
        year: t.evoEra3Year,
        title: t.evoEra3Title,
        formula: t.evoEra3Formula,
        summary: t.evoEra3Summary,
        detail: t.evoEra3Detail,
      },
      {
        key: 'wolfram' as EraKey,
        year: t.evoEra4Year,
        title: t.evoEra4Title,
        formula: t.evoEra4Formula,
        summary: t.evoEra4Summary,
        detail: t.evoEra4Detail,
      },
      {
        key: 'continuous' as EraKey,
        year: t.evoEra5Year,
        title: t.evoEra5Title,
        formula: t.evoEra5Formula,
        summary: t.evoEra5Summary,
        detail: t.evoEra5Detail,
      },
    ],
    [t]
  );

  const activeEraData = eras.find((e) => e.key === activeEra) ?? eras[1];

  const conwayData = useMemo(() => {
    const preset = CONWAY_PRESETS[conwayPreset];
    return {
      ...preset,
      history: computeConwayHistory(preset.cells, preset.layers, preset.gridHalf),
    };
  }, [conwayPreset]);

  const wolframGrid = useMemo(
    () => computeElementaryCA(wolframRule, 35, 22),
    [wolframRule]
  );

  // Build a real playable pattern corresponding to the active era
  const buildEraExample = useCallback((): Pattern => {
    if (activeEra === 'vonneumann') {
      // Symmetric self-replicating crystal / expanding seed
      return {
        id: 'era-vonneumann',
        name: t.evoEra1Title,
        description: t.evoEra1Summary,
        category: 'methuselah',
        cells: [
          [-2, -2], [-1, -2], [1, -2], [2, -2],
          [-2, -1], [2, -1],
          [-1, 0], [0, 0], [1, 0],
          [-2, 1], [2, 1],
          [-2, 2], [-1, 2], [1, 2], [2, 2],
        ],
        storyHook: '',
      };
    }

    if (activeEra === 'conway') {
      if (conwayPreset === 'pulsar') {
        const pulsar = PATTERNS.find((p) => p.id === 'pulsar');
        if (pulsar) return pulsar;
      }
      if (conwayPreset === 'blinker') {
        return {
          id: 'era-blinker',
          name: t.evoPatternBlinker,
          description: t.evoEra2Summary,
          category: 'oscillator',
          cells: [
            [-3, 0], [-2, 0], [-1, 0],
            [2, -2], [2, -1], [2, 0],
          ],
          storyHook: '',
        };
      }
      const glider = PATTERNS.find((p) => p.id === 'glider');
      if (glider) return glider;
    }

    if (activeEra === 'turing') {
      // Simplified glider signal collision (logic-gate collision demo)
      return {
        id: 'era-turing',
        name: t.evoEra3Title,
        description: t.evoEra3Summary,
        category: 'spaceship',
        cells: [
          // Glider A moving down-right
          [-6, -5], [-5, -4], [-7, -3], [-6, -3], [-5, -3],
          // Glider B moving down-left to intersect
          [6, -5], [5, -4], [7, -3], [6, -3], [5, -3],
          // Center target block acting as a logic reflector
          [0, 3], [1, 3], [0, 4], [1, 4],
        ],
        storyHook: '',
      };
    }

    if (activeEra === 'wolfram') {
      // Transfer the top slice of the active elementary CA rule straight to the 2D board
      const cols = wolframGrid[0].length;
      const rows = Math.min(12, wolframGrid.length);
      const cells: [number, number][] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (wolframGrid[r][c]) {
            cells.push([c - Math.floor(cols / 2), r - Math.floor(rows / 2)]);
          }
        }
      }
      return {
        id: `era-wolfram-${wolframRule}`,
        name: `Rule ${wolframRule}`,
        description: t.evoEra4Summary,
        category: 'methuselah',
        cells,
        storyHook: '',
      };
    }

    // Continuous / Recursive era -> OTCA Metapixel
    const meta = PATTERNS.find((p) => p.id === 'metapixel');
    return (
      meta ?? {
        id: 'era-continuous',
        name: t.evoEra5Title,
        description: t.evoEra5Summary,
        category: 'metapixel',
        cells: [
          [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0],
        ],
        storyHook: '',
      }
    );
  }, [activeEra, conwayPreset, wolframGrid, wolframRule, t]);

  const handleToggleAnimate = useCallback(() => {
    setIsAnimating((prev) => {
      const next = !prev;
      if (next && activeEra === 'conway' && visibleLayersRef.current >= conwayData.layers) {
        setVisibleLayers(2);
        visibleLayersRef.current = 2;
      }
      return next;
    });
  }, [activeEra, conwayData.layers]);

  useEffect(() => {
    if (!isAnimating || !isInView || activeEra !== 'conway') return;
    const id = window.setInterval(() => {
      setVisibleLayers((prev) => (prev >= conwayData.layers ? 1 : prev + 1));
    }, 420);
    return () => window.clearInterval(id);
  }, [isAnimating, isInView, activeEra, conwayData.layers]);

  useEffect(() => {
    if (!isAnimating) {
      setVisibleLayers(conwayData.layers);
    }
  }, [conwayPreset, conwayData.layers, isAnimating]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startRx: rotation.rx,
      startRz: rotation.rz,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotation({
      rx: Math.max(24, Math.min(78, dragRef.current.startRx - dy * 0.28)),
      rz: dragRef.current.startRz + dx * 0.35,
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const renderCanvasScene = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => {
      // Transparent background so the full-width vignette behind BOTH columns shines seamlessly!
      ctx.clearRect(0, 0, w, h);

      const curRotation = rotationRef.current;
      const curAnimating = isAnimatingRef.current;
      const curVisibleLayers = visibleLayersRef.current;

      const yaw = (curRotation.rz * Math.PI) / 180 + (curAnimating ? Math.sin(time * 0.6) * 0.14 : 0);
      const pitch = (curRotation.rx * Math.PI) / 180 + (curAnimating ? Math.cos(time * 0.45) * 0.04 : 0);
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const project = (x: number, y: number, z: number): [number, number, number] => {
        const rx = x * cosY - y * sinY;
        const ry = x * sinY + y * cosY;
        const screenX = w * 0.5 + rx;
        const screenY = h * 0.54 + ry * cosP - z * sinP;
        return [screenX, screenY, ry];
      };

      const drawPrism = (
        cx: number,
        cy: number,
        cz: number,
        size: number,
        height: number,
        topColor: string,
        leftColor: string,
        rightColor: string
      ) => {
        const s = size * 0.46;
        const b1 = project(cx - s, cy - s, cz);
        const b2 = project(cx + s, cy - s, cz);
        const b3 = project(cx + s, cy + s, cz);
        const b4 = project(cx - s, cy + s, cz);
        const t1 = project(cx - s, cy - s, cz + height);
        const t2 = project(cx + s, cy - s, cz + height);
        const t3 = project(cx + s, cy + s, cz + height);
        const t4 = project(cx - s, cy + s, cz + height);

        const faces = [
          { pts: [b1, b2, t2, t1], color: leftColor, depth: (b1[2] + b2[2]) * 0.5 },
          { pts: [b2, b3, t3, t2], color: rightColor, depth: (b2[2] + b3[2]) * 0.5 },
          { pts: [b3, b4, t4, t3], color: leftColor, depth: (b3[2] + b4[2]) * 0.5 },
          { pts: [b4, b1, t1, t4], color: rightColor, depth: (b4[2] + b1[2]) * 0.5 },
        ].sort((a, b) => a.depth - b.depth);

        faces.slice(2).forEach((f) => {
          ctx.beginPath();
          ctx.moveTo(f.pts[0][0], f.pts[0][1]);
          ctx.lineTo(f.pts[1][0], f.pts[1][1]);
          ctx.lineTo(f.pts[2][0], f.pts[2][1]);
          ctx.lineTo(f.pts[3][0], f.pts[3][1]);
          ctx.closePath();
          ctx.fillStyle = f.color;
          ctx.fill();
        });

        ctx.beginPath();
        ctx.moveTo(t1[0], t1[1]);
        ctx.lineTo(t2[0], t2[1]);
        ctx.lineTo(t3[0], t3[1]);
        ctx.lineTo(t4[0], t4[1]);
        ctx.closePath();
        ctx.fillStyle = topColor;
        ctx.fill();
      };

      if (activeEra === 'conway') {
        const layers = conwayData.history.slice(0, curVisibleLayers);
        const gridHalf = conwayData.gridHalf;
        const cellStep = Math.min(w / 24, h / 16, 27);
        const slabHalf = (gridHalf + 0.65) * cellStep;
        const zSpacing = Math.min(30, 320 / Math.max(layers.length, 4));
        const zBase = -((layers.length - 1) * zSpacing) * 0.45;

        const corners = [
          [-slabHalf, -slabHalf],
          [slabHalf, -slabHalf],
          [slabHalf, slabHalf],
          [-slabHalf, slabHalf],
        ];
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(35, 32, 36, 0.12)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        corners.forEach(([cx, cy]) => {
          const bot = project(cx, cy, zBase);
          const top = project(cx, cy, zBase + (layers.length - 1) * zSpacing);
          ctx.moveTo(bot[0], bot[1]);
          ctx.lineTo(top[0], top[1]);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        const centroids = layers.map((cells, li) => {
          if (cells.length === 0) return null;
          const sx = cells.reduce((acc, c) => acc + c[0], 0) / cells.length;
          const sy = cells.reduce((acc, c) => acc + c[1], 0) / cells.length;
          return project(sx * cellStep, sy * cellStep, zBase + li * zSpacing + 6);
        });

        layers.forEach((cells, li) => {
          const z = zBase + li * zSpacing;
          const isLatest = li === layers.length - 1;
          const ratio = layers.length > 1 ? li / (layers.length - 1) : 1;

          const p1 = project(-slabHalf, -slabHalf, z);
          const p2 = project(slabHalf, -slabHalf, z);
          const p3 = project(slabHalf, slabHalf, z);
          const p4 = project(-slabHalf, slabHalf, z);

          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.lineTo(p4[0], p4[1]);
          ctx.closePath();
          ctx.fillStyle = isLatest
            ? 'rgba(248, 245, 239, 0.86)'
            : `rgba(244, 241, 234, ${0.14 + ratio * 0.28})`;
          ctx.fill();
          ctx.strokeStyle = isLatest
            ? 'rgba(155, 23, 54, 0.58)'
            : `rgba(35, 32, 36, ${0.07 + ratio * 0.08})`;
          ctx.lineWidth = isLatest ? 1.5 : 0.75;
          ctx.stroke();

          if (li === 0 || isLatest) {
            ctx.beginPath();
            ctx.strokeStyle = isLatest
              ? 'rgba(155, 23, 54, 0.14)'
              : 'rgba(35, 32, 36, 0.06)';
            ctx.lineWidth = 0.65;
            for (let g = -gridHalf; g <= gridHalf + 1; g++) {
              const offset = (g - 0.5) * cellStep;
              const a = project(offset, -slabHalf, z);
              const b = project(offset, slabHalf, z);
              ctx.moveTo(a[0], a[1]);
              ctx.lineTo(b[0], b[1]);
              const c = project(-slabHalf, offset, z);
              const d = project(slabHalf, offset, z);
              ctx.moveTo(c[0], c[1]);
              ctx.lineTo(d[0], d[1]);
            }
            ctx.stroke();
          }

          const sortedCells = [...cells]
            .map(([gx, gy]) => ({
              gx,
              gy,
              depth: project(gx * cellStep, gy * cellStep, z)[2],
            }))
            .sort((a, b) => a.depth - b.depth);

          sortedCells.forEach(({ gx, gy }) => {
            drawPrism(
              gx * cellStep,
              gy * cellStep,
              z,
              cellStep * 0.86,
              isLatest ? 14 : 7.5,
              isLatest ? '#9B1736' : `rgba(45, 39, 46, ${0.34 + ratio * 0.55})`,
              isLatest ? '#771029' : `rgba(30, 26, 31, ${0.28 + ratio * 0.52})`,
              isLatest ? '#B82D4F' : `rgba(74, 65, 76, ${0.28 + ratio * 0.52})`
            );
          });

          if (li === 0 || isLatest) {
            ctx.font = '500 13px "JetBrains Mono", monospace';
            ctx.fillStyle = isLatest ? '#9B1736' : '#5E5760';
            ctx.fillText(`t=${li}`, p2[0] + 12, p2[1] + 5);
          }
        });

        ctx.beginPath();
        let started = false;
        centroids.forEach((pt) => {
          if (!pt) return;
          if (!started) {
            ctx.moveTo(pt[0], pt[1]);
            started = true;
          } else {
            ctx.lineTo(pt[0], pt[1]);
          }
        });
        ctx.strokeStyle = 'rgba(155, 23, 54, 0.56)';
        ctx.lineWidth = 2;
        ctx.stroke();
        return;
      }

      if (activeEra === 'wolfram') {
        const cols = wolframGrid[0].length;
        const rows = wolframGrid.length;
        const step = Math.min(w / 42, 16.5);
        const plateHalfX = (cols / 2 + 1.1) * step;
        const plateHalfY = (rows / 2 + 1.1) * step;

        const p1 = project(-plateHalfX, -plateHalfY, -24);
        const p2 = project(plateHalfX, -plateHalfY, -24);
        const p3 = project(plateHalfX, plateHalfY, -24);
        const p4 = project(-plateHalfX, plateHalfY, -24);
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.lineTo(p4[0], p4[1]);
        ctx.closePath();
        ctx.fillStyle = 'rgba(248, 245, 239, 0.65)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(155, 23, 54, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const drawList: Array<{ depth: number; draw: () => void }> = [];
        for (let r = 0; r < rows; r++) {
          const wave = curAnimating ? Math.max(0, Math.sin(time * 2.4 - r * 0.35)) * 10 : 0;
          for (let c = 0; c < cols; c++) {
            if (!wolframGrid[r][c]) continue;
            const x = (c - cols / 2) * step;
            const y = (r - rows / 2) * step;
            const depth = project(x, y, 0)[2];
            const hBar = 12 + (rows - r) * 1.25 + wave;
            const isFrontier = r >= rows - 3;
            drawList.push({
              depth,
              draw: () =>
                drawPrism(
                  x,
                  y,
                  -24,
                  step * 0.9,
                  hBar,
                  isFrontier ? '#9B1736' : '#352E36',
                  isFrontier ? '#7C112B' : '#241F25',
                  isFrontier ? '#B42E4F' : '#4E4550'
                ),
            });
          }
        }
        drawList.sort((a, b) => a.depth - b.depth).forEach((item) => item.draw());
        return;
      }

      if (activeEra === 'vonneumann') {
        const step = Math.min(w / 17, 34);
        const items: Array<{ depth: number; draw: () => void }> = [];

        for (let ix = -4; ix <= 4; ix++) {
          for (let iy = -4; iy <= 4; iy++) {
            const dist = Math.abs(ix) + Math.abs(iy);
            const pulse = curAnimating ? Math.sin(time * 2.4 - dist * 0.65) : 0.45;
            const isCore = Math.abs(ix) <= 1 && Math.abs(iy) <= 1;
            const isArm = (iy === 0 && ix >= 1) || (ix === 2 && iy <= 2 && iy >= -2);
            const x = ix * step;
            const y = iy * step;
            const depth = project(x, y, 0)[2];

            if (isCore || isArm || dist <= 4) {
              const barH = isCore
                ? 42 + pulse * 8
                : isArm
                  ? 26 + pulse * 10
                  : 10 + Math.max(0, pulse) * 8;
              const isSignal = isArm && pulse > 0.25;
              items.push({
                depth,
                draw: () =>
                  drawPrism(
                    x,
                    y,
                    -22,
                    step * 0.86,
                    barH,
                    isSignal ? '#9B1736' : isCore ? '#2D272E' : '#DAD3C7',
                    isSignal ? '#7D122C' : isCore ? '#1E1A1F' : '#C2B9AA',
                    isSignal ? '#B32B4C' : isCore ? '#453D47' : '#E7E2D8'
                  ),
              });
            }
          }
        }
        items.sort((a, b) => a.depth - b.depth).forEach((it) => it.draw());

        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const ang = (i / 48) * Math.PI * 2;
          const [sx, sy] = project(Math.cos(ang) * step * 5.2, Math.sin(ang) * step * 5.2, -22);
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = 'rgba(155, 23, 54, 0.3)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      if (activeEra === 'turing') {
        const isNarrow = w < 520;
        const span = Math.min(w * (isNarrow ? 0.27 : 0.34), 240);
        const layers = isNarrow ? [-48, 0, 48] : [-62, 0, 62];
        layers.forEach((lz, li) => {
          const s = span * (li === 1 ? 0.72 : 0.86);
          const p1 = project(-s, -s * 0.6, lz);
          const p2 = project(s, -s * 0.6, lz);
          const p3 = project(s, s * 0.6, lz);
          const p4 = project(-s, s * 0.6, lz);
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.lineTo(p4[0], p4[1]);
          ctx.closePath();
          ctx.fillStyle = li === 1 ? 'rgba(240, 225, 229, 0.56)' : 'rgba(248, 245, 239, 0.70)';
          ctx.fill();
          ctx.strokeStyle = li === 1 ? 'rgba(155, 23, 54, 0.5)' : 'rgba(35, 32, 36, 0.16)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.fillStyle = li === 1 ? '#9B1736' : '#4E4750';
          ctx.font = isNarrow ? '500 11px "JetBrains Mono", monospace' : '500 13px "JetBrains Mono", monospace';
          const label = li === 0 ? 'INPUT · A / B' : li === 1 ? 'LOGIC · AND / NOT' : 'OUTPUT · BIT';
          if (isNarrow) {
            ctx.fillText(label, p1[0] + 6, p1[1] - 8);
          } else {
            ctx.fillText(label, p2[0] + 12, p2[1] + 5);
          }
        });

        const tNorm = curAnimating ? (time * 0.46) % 1 : 0.45;
        const streamSpecs = [
          { from: [-span * 0.55, -span * 0.25, layers[0]], to: [0, 0, 0] },
          { from: [span * 0.55, span * 0.18, layers[0]], to: [0, 0, 0] },
          { from: [0, 0, 0], to: [span * 0.12, -span * 0.08, layers[2]] },
        ];

        streamSpecs.forEach((st) => {
          const [sx1, sy1] = project(st.from[0], st.from[1], st.from[2]);
          const [sx2, sy2] = project(st.to[0], st.to[1], st.to[2]);
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.strokeStyle = 'rgba(155, 23, 54, 0.4)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);

          for (let k = 0; k < 3; k++) {
            const u = (tNorm + k * 0.33) % 1;
            const px = st.from[0] + (st.to[0] - st.from[0]) * u;
            const py = st.from[1] + (st.to[1] - st.from[1]) * u;
            const pz = st.from[2] + (st.to[2] - st.from[2]) * u;
            drawPrism(px, py, pz, 13, 10, '#9B1736', '#7A112A', '#B52B4D');
          }
        });
        return;
      }

      if (activeEra === 'continuous') {
        const res = 24;
        const span = Math.min(w * 0.42, 270);
        for (let iy = 0; iy < res; iy++) {
          ctx.beginPath();
          for (let ix = 0; ix < res; ix++) {
            const nx = (ix / (res - 1)) * 2 - 1;
            const ny = (iy / (res - 1)) * 2 - 1;
            const r = Math.hypot(nx, ny);
            const angle = Math.atan2(ny, nx);
            const tt = curAnimating ? time * 1.8 : 1.2;
            const ring = Math.exp(-Math.pow((r - 0.46) * 4.2, 2)) * 54;
            const ripple =
              Math.sin(r * 10 - tt * 2 + Math.cos(angle * 2)) * 14 * Math.exp(-r * 1.3);
            const z = ring + ripple - 18;
            const [sx, sy] = project(nx * span, ny * span, z);
            if (ix === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          const intensity = Math.sin((iy / res) * Math.PI);
          ctx.strokeStyle =
            intensity > 0.72
              ? `rgba(155, 23, 54, ${0.36 + intensity * 0.44})`
              : `rgba(38, 33, 38, ${0.16 + intensity * 0.36})`;
          ctx.lineWidth = intensity > 0.72 ? 1.7 : 1.1;
          ctx.stroke();
        }
      }
    },
    [activeEra, conwayData, wolframGrid]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const paint = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = parent.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${rect.width}px`;
        canvas.style.height = `${rect.height}px`;
      }
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        renderCanvasScene(ctx, rect.width, rect.height, phaseRef.current);
        ctx.restore();
      }
    };

    paint();
    const ro = new ResizeObserver(paint);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    if (!isAnimating || !isInView) {
      return () => ro.disconnect();
    }

    let rafId: number;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      phaseRef.current += dt;
      paint();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isAnimating, isInView, renderCanvasScene]);

  // Repaint smoothly whenever paused user drags orbit or scrubs layer depth
  useEffect(() => {
    if (isAnimating) return;
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = parent.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.scale(dpr, dpr);
      renderCanvasScene(ctx, rect.width, rect.height, phaseRef.current);
      ctx.restore();
    }
  }, [rotation, visibleLayers, isAnimating, renderCanvasScene]);

  return (
    <section
      ref={sectionRef}
      id="evolution-section"
      className="scroll-mt-16 w-full bg-[#ECE8DF] border-b border-[#DCD6CA]"
    >
      {/* Frameless full-width top heading + underline era tabs */}
      <div className="px-6 sm:px-10 lg:px-14 pt-16 pb-8 border-b border-[#DCD6CA] space-y-8">
        <div className="max-w-4xl space-y-3">
          <p className="font-mono text-[14px] text-[#9B1736]">{t.evoKicker}</p>
          <h2 className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] tracking-[-0.015em] text-[#232024] text-balance">
            {t.evoTitle}
          </h2>
          <p className="text-[17px] md:text-[18px] text-[#484349] leading-relaxed max-w-3xl">
            {t.evoSub}
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-x-8 gap-y-3"
          role="tablist"
          aria-label={t.evoKicker}
        >
          {eras.map((era) => {
            const isActive = era.key === activeEra;
            return (
              <button
                key={era.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveEra(era.key)}
                className={`pb-3 text-left border-b-2 transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#9B1736] text-[#232024]'
                    : 'border-transparent text-[#69626B] hover:text-[#232024]'
                }`}
              >
                <span
                  className={`block font-mono text-[14px] tabular-nums ${
                    isActive ? 'text-[#9B1736] font-medium' : 'text-[#69626B]'
                  }`}
                >
                  {era.year}
                </span>
                <span className="font-serif text-[22px] leading-snug">
                  {era.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Continuous Full-Width Vignette spanning BOTH the 3D Stage AND the 90%-transparent Frosted Text Panel */}
      <div
        className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch"
        style={{
          background:
            'radial-gradient(ellipse 78% 92% at 32% 48%, #F8F5EF 0%, #EFEBE2 56%, #E2DDD0 100%)',
        }}
      >
        {/* Left: Seamless Edge-to-Edge 3D Canvas — NO solid strip below! */}
        <div
          data-testid="evolution-3d-stage"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="lg:col-span-8 relative h-[480px] sm:h-[560px] lg:h-[630px] w-full overflow-hidden touch-none cursor-grab active:cursor-grabbing"
        >
          <canvas
            ref={canvasRef}
            data-testid="evolution-3d-canvas"
            className="absolute inset-0 w-full h-full block"
          />

          {/* Top overlay: formula on left, presets + moved Animuj czas on right (replacing Reset widoku) */}
          <div className="absolute top-5 left-5 sm:left-8 right-5 sm:right-8 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
            <span className="font-mono text-[14px] text-[#484349]">
              {activeEraData.formula}
            </span>

            <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
              {activeEra === 'conway' && (
                <div className="flex items-center gap-1 p-1 rounded-md bg-[#F8F5EF]/50 backdrop-blur-sm">
                  {(['glider', 'pulsar', 'blinker'] as ConwayPreset[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setConwayPreset(p)}
                      className={`px-3 py-1 rounded text-[14px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                        conwayPreset === p
                          ? 'bg-[#9B1736] text-[#F7F3EE]'
                          : 'text-[#3F3A40] hover:text-[#232024]'
                      }`}
                    >
                      {p === 'glider'
                        ? t.evoPatternGlider
                        : p === 'pulsar'
                          ? t.evoPatternPulsar
                          : t.evoPatternBlinker}
                    </button>
                  ))}
                </div>
              )}

              {activeEra === 'wolfram' && (
                <div className="flex items-center gap-1 p-1 rounded-md bg-[#F8F5EF]/50 backdrop-blur-sm">
                  {([30, 90, 110] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setWolframRule(r)}
                      className={`px-3 py-1 rounded text-[14px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                        wolframRule === r
                          ? 'bg-[#9B1736] text-[#F7F3EE]'
                          : 'text-[#3F3A40] hover:text-[#232024]'
                      }`}
                    >
                      {r === 30 ? t.evoRule30 : r === 90 ? t.evoRule90 : t.evoRule110}
                    </button>
                  ))}
                </div>
              )}

              {/* Animate button (renamed without "time") */}
              <button
                type="button"
                onClick={handleToggleAnimate}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#9B1736] hover:bg-[#7F122C] text-[#F7F3EE] text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap shadow-[0_4px_14px_rgba(155,23,54,0.20)]"
              >
                {isAnimating ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                <span>{isAnimating ? t.evoPauseBtn : t.evoPlayBtn}</span>
              </button>
            </div>
          </div>

          {/* Transparent bottom overlay directly on the vignette floor — NO solid light strip */}
          <div className="absolute bottom-5 left-5 sm:left-8 right-5 sm:right-8 flex flex-wrap items-center justify-between gap-4 pointer-events-none">
            <span className="font-mono text-[14px] text-[#524B54]">
              {t.evoDragHint}
            </span>

            {activeEra === 'conway' && (
              <div className="flex items-center gap-4 pointer-events-auto flex-1 max-w-md justify-end">
                <label
                  htmlFor="evo-layer-slider"
                  className="font-mono text-[14px] text-[#484349] whitespace-nowrap"
                >
                  {t.evoDepthLabel}
                </label>
                <input
                  id="evo-layer-slider"
                  type="range"
                  min={1}
                  max={conwayData.layers}
                  value={visibleLayers}
                  onChange={(e) => {
                    setIsAnimating(false);
                    setVisibleLayers(Number(e.target.value));
                  }}
                  className="ivory-range flex-1 min-w-[100px] max-w-[180px]"
                />
                <span className="font-mono text-[14px] tabular-nums text-[#9B1736] whitespace-nowrap">
                  {t.evoLayerLabel} {visibleLayers}/{conwayData.layers}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Frosted-glass panel (~90% transparent) letting the continuous vignette shine through */}
        <div className="lg:col-span-4 bg-[#F8F5EF]/10 backdrop-blur-md lg:border-l border-t lg:border-t-0 border-[#232024]/10 px-6 sm:px-10 lg:px-12 py-12 lg:py-14 flex flex-col justify-between">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeEraData.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <div className="space-y-3 border-b border-[#232024]/12 pb-5">
                <span className="font-mono text-[15px] tabular-nums text-[#9B1736] block">
                  {activeEraData.year}
                </span>
                <h3 className="font-serif text-[32px] lg:text-[36px] leading-tight text-[#232024]">
                  {activeEraData.title}
                </h3>

                {/* Reset widoku placed neatly right under the title/formula heading */}
                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setRotation({ rx: 58, rz: -36 })}
                    className="inline-flex items-center gap-1.5 font-mono text-[14px] text-[#484349] hover:text-[#9B1736] transition-colors cursor-pointer whitespace-nowrap"
                    aria-label={t.evoResetView}
                  >
                    <RotateCcw size={14} />
                    <span>{t.evoResetView}</span>
                  </button>
                </div>
              </div>

              <p className="font-serif italic text-[22px] lg:text-[24px] leading-relaxed text-[#232024]">
                {activeEraData.summary}
              </p>

              <p className="text-[17px] leading-[1.7] text-[#3F3A40]">
                {activeEraData.detail}
              </p>

              {/* Direct button to load a playable example of this era right onto the main automaton */}
              {onLoadExample && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onLoadExample(buildEraExample())}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#232024] hover:bg-[#9B1736] text-[#F7F3EE] text-[15px] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>{t.evoLoadExampleBtn}</span>
                    <ArrowUpRight size={16} strokeWidth={1.8} />
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="pt-10 mt-10 border-t border-[#232024]/12 flex items-center gap-2.5">
            {eras.map((era, idx) => (
              <button
                key={era.key}
                type="button"
                onClick={() => setActiveEra(era.key)}
                aria-label={`${era.year} ${era.title}`}
                className="flex-1 py-2 group cursor-pointer"
              >
                <span
                  className={`block h-[2.5px] rounded-full transition-colors duration-200 ${
                    era.key === activeEra
                      ? 'bg-[#9B1736]'
                      : 'bg-[#232024]/18 group-hover:bg-[#9B1736]/45'
                  }`}
                />
                <span className="sr-only">{idx + 1}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
