import React, {
  useRef,
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from 'react';
import { Pattern, Theme } from '../types';
import {
  stepConway,
  fromCellKey,
  toCellKey,
  pushHistoryState,
  undoHistoryState,
  redoHistoryState,
  cloneSimSnapshot,
  pushSimSnapshot,
  stepBackSimTimeline,
  stepForwardSimTimeline,
  type GridHistoryState,
  type SimulationTimeline,
} from '../game/automata';

interface GameCanvasProps {
  theme: Theme;
  viewMode: '2d' | '3d';
  onStatsChange: (generation: number, population: number) => void;
  onZoomChange?: (zoom: number) => void;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  onStepHistoryChange?: (canStepBack: boolean) => void;
  activePatternId?: string;
  labels?: {
    modeDraw: string;
    modePan: string;
    modeOrbit: string;
    recenterBtn: string;
  };
}

export interface GameCanvasHandle {
  loadPattern: (pattern: Pattern) => void;
  clear: () => void;
  randomize: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  undo: () => void;
  redo: () => void;
  setPlayState: (play: boolean) => void;
  setSpeed: (speed: number) => void;
  setZoom: (zoom: number) => void;
  getCurrentGrid: () => Set<string>;
}

const MAX_EXTRUDED_CELLS = 900;

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(
  ({ theme, viewMode, onStatsChange, onZoomChange, onHistoryChange, onStepHistoryChange, labels }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const [aliveCells, setAliveCells] = useState<Set<string>>(new Set());
    const [generation, setGeneration] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [speed, setSpeed] = useState(12);
    const [displayZoom, setDisplayZoom] = useState(20);
    const [isSpacePressed, setIsSpacePressed] = useState(false);

    const aliveCellsRef = useRef<Set<string>>(new Set());
    const cellAgesRef = useRef<Map<string, number>>(new Map());
    const isPlayingRef = useRef(false);
    const speedRef = useRef(12);
    const generationRef = useRef(0);
    const lastTickTimeRef = useRef(0);
    const isHoveredRef = useRef(false);
    const isSpacePressedRef = useRef(false);
    const viewModeRef = useRef<'2d' | '3d'>(viewMode);

    // Key is "x,y", value is opacity (fades from 1.0 to 0)
    const deadCellsHistoryRef = useRef<Map<string, number>>(new Map());
    const historyRef = useRef<GridHistoryState>({
      past: [],
      present: new Set(),
      future: [],
    });
    const simTimelineRef = useRef<SimulationTimeline>({
      past: [],
      future: [],
    });

    // 2D camera state
    const cameraRef = useRef({
      zoom: 20,
      offsetX: 0,
      offsetY: 0,
      isPanning: false,
      startX: 0,
      startY: 0,
      startOffsetX: 0,
      startOffsetY: 0,
    });

    // 3D orbit state
    const orbitRef = useRef({
      rx: 56,
      rz: -36,
      isOrbiting: false,
      startX: 0,
      startY: 0,
      startRx: 56,
      startRz: -36,
    });

    const drawStateRef = useRef<{
      isDrawing: boolean;
      mode: 'birth' | 'death' | null;
      lastCellX: number | null;
      lastCellY: number | null;
      strokeChanged: boolean;
    }>({
      isDrawing: false,
      mode: null,
      lastCellX: null,
      lastCellY: null,
      strokeChanged: false,
    });

    const emitHistoryState = useCallback(() => {
      onHistoryChange?.(historyRef.current.past.length > 0, historyRef.current.future.length > 0);
    }, [onHistoryChange]);

    const emitStepHistoryState = useCallback(() => {
      onStepHistoryChange?.(simTimelineRef.current.past.length > 0);
    }, [onStepHistoryChange]);

    const resetSimTimeline = useCallback(() => {
      if (simTimelineRef.current.past.length === 0 && simTimelineRef.current.future.length === 0) return;
      simTimelineRef.current = { past: [], future: [] };
      emitStepHistoryState();
    }, [emitStepHistoryState]);

    const applyGridSnapshot = useCallback((snapshot: ReadonlySet<string>) => {
      const nextAlive = new Set(snapshot);
      const nextAges = new Map<string, number>();
      nextAlive.forEach((key) => nextAges.set(key, 1));
      deadCellsHistoryRef.current.clear();
      cellAgesRef.current = nextAges;
      aliveCellsRef.current = nextAlive;
      setAliveCells(nextAlive);
      setIsPlaying(false);
    }, []);

    const undo = useCallback(() => {
      if (historyRef.current.past.length === 0) return;
      historyRef.current = undoHistoryState(historyRef.current);
      applyGridSnapshot(historyRef.current.present);
      resetSimTimeline();
      emitHistoryState();
    }, [applyGridSnapshot, emitHistoryState, resetSimTimeline]);

    const redo = useCallback(() => {
      if (historyRef.current.future.length === 0) return;
      historyRef.current = redoHistoryState(historyRef.current);
      applyGridSnapshot(historyRef.current.present);
      resetSimTimeline();
      emitHistoryState();
    }, [applyGridSnapshot, emitHistoryState, resetSimTimeline]);

    useEffect(() => {
      viewModeRef.current = viewMode;
    }, [viewMode]);

    useEffect(() => {
      aliveCellsRef.current = aliveCells;
      generationRef.current = generation;
      onStatsChange(generation, aliveCells.size);
    }, [aliveCells, generation, onStatsChange]);

    useEffect(() => {
      isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    useEffect(() => {
      speedRef.current = speed;
    }, [speed]);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        const isTyping =
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable);

        if (!isTyping && (e.ctrlKey || e.metaKey)) {
          const key = e.key.toLowerCase();
          if (key === 'z' && !e.shiftKey) {
            e.preventDefault();
            undo();
            return;
          }
          if (key === 'y' || (key === 'z' && e.shiftKey)) {
            e.preventDefault();
            redo();
            return;
          }
        }

        if (e.code === 'Space' && isHoveredRef.current && !isTyping) {
          e.preventDefault();
          if (!isSpacePressedRef.current) {
            isSpacePressedRef.current = true;
            setIsSpacePressed(true);
          }
        }
      };

      const handleKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space') {
          isSpacePressedRef.current = false;
          setIsSpacePressed(false);
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
      };
    }, [undo, redo]);

    const notifyZoom = useCallback(
      (zoomValue: number) => {
        const rounded = Math.round(zoomValue);
        setDisplayZoom(rounded);
        onZoomChange?.(rounded);
      },
      [onZoomChange]
    );

    const loadPattern = useCallback(
      (pattern: Pattern) => {
        const newAlive = new Set<string>();
        const newAges = new Map<string, number>();
        pattern.cells.forEach(([cx, cy]) => {
          const key = toCellKey(cx, cy);
          newAlive.add(key);
          newAges.set(key, 1);
        });
        deadCellsHistoryRef.current.clear();
        cellAgesRef.current = newAges;
        aliveCellsRef.current = newAlive;
        historyRef.current = { past: [], present: new Set(newAlive), future: [] };
        simTimelineRef.current = { past: [], future: [] };
        emitHistoryState();
        emitStepHistoryState();
        setAliveCells(newAlive);
        setGeneration(0);
        setIsPlaying(false);
        const nextZoom = pattern.id === 'gosper-gun' || pattern.id === 'quest-2' ? 14 : 20;
        cameraRef.current.zoom = nextZoom;
        cameraRef.current.offsetX = 0;
        cameraRef.current.offsetY = 0;
        notifyZoom(nextZoom);
      },
      [notifyZoom, emitHistoryState, emitStepHistoryState]
    );

    const randomize = useCallback(() => {
      const newAlive = new Set<string>();
      const newAges = new Map<string, number>();
      for (let x = -22; x <= 22; x++) {
        for (let y = -16; y <= 16; y++) {
          if (Math.random() > 0.68) {
            const key = toCellKey(x, y);
            newAlive.add(key);
            newAges.set(key, 1);
          }
        }
      }
      deadCellsHistoryRef.current.clear();
      cellAgesRef.current = newAges;
      historyRef.current = pushHistoryState(historyRef.current, newAlive);
      simTimelineRef.current = { past: [], future: [] };
      emitHistoryState();
      emitStepHistoryState();
      aliveCellsRef.current = newAlive;
      setAliveCells(newAlive);
      setGeneration(0);
      setIsPlaying(false);
    }, [emitHistoryState, emitStepHistoryState]);

    const clear = useCallback(() => {
      const empty = new Set<string>();
      historyRef.current = pushHistoryState(historyRef.current, empty);
      simTimelineRef.current = { past: [], future: [] };
      emitHistoryState();
      emitStepHistoryState();
      aliveCellsRef.current = empty;
      setAliveCells(empty);
      cellAgesRef.current.clear();
      setGeneration(0);
      setIsPlaying(false);
      deadCellsHistoryRef.current.clear();
    }, [emitHistoryState, emitStepHistoryState]);

    const stepForward = useCallback(() => {
      const current = aliveCellsRef.current;
      const currentSnapshot = cloneSimSnapshot(current, cellAgesRef.current, generationRef.current);

      // Replay exact future snapshot when advancing after stepping backward
      if (simTimelineRef.current.future.length > 0) {
        const result = stepForwardSimTimeline(simTimelineRef.current, currentSnapshot);
        if (result) {
          simTimelineRef.current = result.timeline;
          deadCellsHistoryRef.current.clear();
          current.forEach((cellKey) => {
            if (!result.snapshot.cells.has(cellKey)) {
              deadCellsHistoryRef.current.set(cellKey, 0.85);
            }
          });
          cellAgesRef.current = result.snapshot.ages;
          aliveCellsRef.current = result.snapshot.cells;
          generationRef.current = result.snapshot.generation;
          setAliveCells(result.snapshot.cells);
          setGeneration(result.snapshot.generation);
          emitStepHistoryState();
          return;
        }
      }

      if (current.size === 0) return;

      simTimelineRef.current = pushSimSnapshot(simTimelineRef.current, currentSnapshot);

      const nextAlive = stepConway(current);
      const nextAges = new Map<string, number>();

      nextAlive.forEach((cellKey) => {
        const prevAge = cellAgesRef.current.get(cellKey) || 0;
        nextAges.set(cellKey, Math.min(prevAge + 1, 10));
      });
      cellAgesRef.current = nextAges;

      current.forEach((cellKey) => {
        if (!nextAlive.has(cellKey)) {
          deadCellsHistoryRef.current.set(cellKey, 1.0);
        }
      });

      for (const [cellKey, opacity] of deadCellsHistoryRef.current.entries()) {
        const nextOpacity = opacity - 0.14;
        if (nextOpacity <= 0) {
          deadCellsHistoryRef.current.delete(cellKey);
        } else {
          deadCellsHistoryRef.current.set(cellKey, nextOpacity);
        }
      }

      const nextGen = generationRef.current + 1;
      aliveCellsRef.current = nextAlive;
      generationRef.current = nextGen;
      setAliveCells(nextAlive);
      setGeneration(nextGen);
      emitStepHistoryState();
    }, [emitStepHistoryState]);

    const stepBackward = useCallback(() => {
      if (simTimelineRef.current.past.length === 0) return;
      const currentSnapshot = cloneSimSnapshot(
        aliveCellsRef.current,
        cellAgesRef.current,
        generationRef.current
      );
      const result = stepBackSimTimeline(simTimelineRef.current, currentSnapshot);
      if (!result) return;

      simTimelineRef.current = result.timeline;
      deadCellsHistoryRef.current.clear();
      cellAgesRef.current = result.snapshot.ages;
      aliveCellsRef.current = result.snapshot.cells;
      generationRef.current = result.snapshot.generation;
      setAliveCells(result.snapshot.cells);
      setGeneration(result.snapshot.generation);
      emitStepHistoryState();
    }, [emitStepHistoryState]);

    const setPlayState = useCallback((play: boolean) => {
      setIsPlaying(play);
    }, []);

    const draw = useCallback(
      (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
        const dpr = window.devicePixelRatio || 1;
        const width = canvas.width / dpr;
        const height = canvas.height / dpr;
        const camera = cameraRef.current;
        const zoom = camera.zoom;

        ctx.save();
        ctx.scale(dpr, dpr);

        if (viewModeRef.current === '3d') {
          // Soft luminous ivory stage for 3D isometric mode
          const grad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.44,
            30,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.62
          );
          grad.addColorStop(0, '#FCFBF7');
          grad.addColorStop(1, '#EDE8DE');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);

          const yaw = (orbitRef.current.rz * Math.PI) / 180;
          const pitch = (orbitRef.current.rx * Math.PI) / 180;
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);
          const cosP = Math.cos(pitch);
          const sinP = Math.sin(pitch);

          const project = (x: number, y: number, z: number): [number, number, number] => {
            const rx = x * cosY - y * sinY;
            const ry = x * sinY + y * cosY;
            return [width * 0.5 + rx, height * 0.56 + ry * cosP - z * sinP, ry];
          };

          // Vast architectural 3D floor grid (~5× wider / 25× area than before), expanding dynamically as cells travel
          let maxCellDist = 0;
          aliveCellsRef.current.forEach((key) => {
            const [cx, cy] = fromCellKey(key);
            const d = Math.max(Math.abs(cx), Math.abs(cy));
            if (d > maxCellDist) maxCellDist = d;
          });
          const baseHalf = 100;
          const gridHalf = Math.min(240, Math.max(baseHalf, Math.ceil((maxCellDist + 24) / 10) * 10));
          const plateSpan = gridHalf * zoom;

          // Smart line spacing keeps the vast grid sharp, airy, and silky-fast across every zoom
          const minorStep = gridHalf >= 180 ? 10 : gridHalf >= 130 ? 5 : 4;
          const majorStep = gridHalf >= 160 ? 20 : 10;

          // Subtle minor reference grid lines
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(35, 32, 36, 0.08)';
          ctx.lineWidth = 0.7;
          for (let g = -gridHalf; g <= gridHalf; g += minorStep) {
            if (g % majorStep === 0) continue;
            const a = project(g * zoom, -plateSpan, 0);
            const b = project(g * zoom, plateSpan, 0);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            const c = project(-plateSpan, g * zoom, 0);
            const d = project(plateSpan, g * zoom, 0);
            ctx.moveTo(c[0], c[1]);
            ctx.lineTo(d[0], d[1]);
          }
          ctx.stroke();

          // Architectural major grid lines
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(35, 32, 36, 0.145)';
          ctx.lineWidth = 0.85;
          for (let g = -gridHalf; g <= gridHalf; g += majorStep) {
            const a = project(g * zoom, -plateSpan, 0);
            const b = project(g * zoom, plateSpan, 0);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            const c = project(-plateSpan, g * zoom, 0);
            const d = project(plateSpan, g * zoom, 0);
            ctx.moveTo(c[0], c[1]);
            ctx.lineTo(d[0], d[1]);
          }
          ctx.stroke();

          // Outer perimeter hairline defining the expansive plane
          const c1 = project(-plateSpan, -plateSpan, 0);
          const c2 = project(plateSpan, -plateSpan, 0);
          const c3 = project(plateSpan, plateSpan, 0);
          const c4 = project(-plateSpan, plateSpan, 0);
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(35, 32, 36, 0.22)';
          ctx.lineWidth = 1.0;
          ctx.moveTo(c1[0], c1[1]);
          ctx.lineTo(c2[0], c2[1]);
          ctx.lineTo(c3[0], c3[1]);
          ctx.lineTo(c4[0], c4[1]);
          ctx.closePath();
          ctx.stroke();

          // Carmine origin crosshairs spanning the entire floor
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(155, 23, 54, 0.34)';
          ctx.lineWidth = 1.1;
          const x1 = project(-plateSpan, 0, 0);
          const x2 = project(plateSpan, 0, 0);
          const y1 = project(0, -plateSpan, 0);
          const y2 = project(0, plateSpan, 0);
          ctx.moveTo(x1[0], x1[1]);
          ctx.lineTo(x2[0], x2[1]);
          ctx.moveTo(y1[0], y1[1]);
          ctx.lineTo(y2[0], y2[1]);
          ctx.stroke();

          const fastFlatMode = aliveCellsRef.current.size > MAX_EXTRUDED_CELLS;

          // Fading dead cell afterglow tiles
          deadCellsHistoryRef.current.forEach((opacity, key) => {
            const [cx, cy] = fromCellKey(key);
            const s = zoom * 0.44;
            const p1 = project(cx * zoom - s, cy * zoom - s, 0);
            const p2 = project(cx * zoom + s, cy * zoom - s, 0);
            const p3 = project(cx * zoom + s, cy * zoom + s, 0);
            const p4 = project(cx * zoom - s, cy * zoom + s, 0);
            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
            ctx.lineTo(p3[0], p3[1]);
            ctx.lineTo(p4[0], p4[1]);
            ctx.closePath();
            ctx.fillStyle = `rgba(155, 23, 54, ${opacity * 0.24})`;
            ctx.fill();
          });

          // Sort living cells back-to-front by depth
          const sortedCells: Array<{ cx: number; cy: number; age: number; depth: number }> = [];
          aliveCellsRef.current.forEach((key) => {
            const [cx, cy] = fromCellKey(key);
            const age = cellAgesRef.current.get(key) || 1;
            const depth = project(cx * zoom, cy * zoom, 0)[2];
            sortedCells.push({ cx, cy, age, depth });
          });
          sortedCells.sort((a, b) => a.depth - b.depth);

          sortedCells.forEach(({ cx, cy, age }) => {
            const s = zoom * 0.44;
            const x = cx * zoom;
            const y = cy * zoom;
            const isNewborn = age <= 1;

            if (fastFlatMode) {
              const p1 = project(x - s, y - s, 2);
              const p2 = project(x + s, y - s, 2);
              const p3 = project(x + s, y + s, 2);
              const p4 = project(x - s, y + s, 2);
              ctx.beginPath();
              ctx.moveTo(p1[0], p1[1]);
              ctx.lineTo(p2[0], p2[1]);
              ctx.lineTo(p3[0], p3[1]);
              ctx.lineTo(p4[0], p4[1]);
              ctx.closePath();
              ctx.fillStyle = isNewborn ? '#9B1736' : '#2C262E';
              ctx.fill();
              return;
            }

            const heightZ = zoom * (0.45 + Math.min(age, 7) * 0.14);
            const b1 = project(x - s, y - s, 0);
            const b2 = project(x + s, y - s, 0);
            const b3 = project(x + s, y + s, 0);
            const b4 = project(x - s, y + s, 0);
            const t1 = project(x - s, y - s, heightZ);
            const t2 = project(x + s, y - s, heightZ);
            const t3 = project(x + s, y + s, heightZ);
            const t4 = project(x - s, y + s, heightZ);

            const faces = [
              { pts: [b1, b2, t2, t1], color: isNewborn ? '#7A112A' : '#211C22', depth: (b1[2] + b2[2]) * 0.5 },
              { pts: [b2, b3, t3, t2], color: isNewborn ? '#B52C4E' : '#4A424D', depth: (b2[2] + b3[2]) * 0.5 },
              { pts: [b3, b4, t4, t3], color: isNewborn ? '#7A112A' : '#211C22', depth: (b3[2] + b4[2]) * 0.5 },
              { pts: [b4, b1, t1, t4], color: isNewborn ? '#B52C4E' : '#4A424D', depth: (b4[2] + b1[2]) * 0.5 },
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
            ctx.fillStyle = isNewborn ? '#9B1736' : '#322C33';
            ctx.fill();
          });

          ctx.restore();
          return;
        }

        // === 2D Blueprint Mode — Brighter Drafting Paper & Crisper Grid ===
        ctx.fillStyle = theme === 'light' ? '#FBF9F4' : '#242024';
        ctx.fillRect(0, 0, width, height);

        const originX = width / 2 + camera.offsetX;
        const originY = height / 2 + camera.offsetY;

        if (zoom >= 8) {
          const minCx = Math.floor(-originX / zoom);
          const maxCx = Math.ceil((width - originX) / zoom);
          const minCy = Math.floor(-originY / zoom);
          const maxCy = Math.ceil((height - originY) / zoom);

          // Minor grid lines
          ctx.beginPath();
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = 'rgba(35, 32, 36, 0.115)';
          for (let cx = minCx; cx <= maxCx; cx++) {
            if (cx % 5 === 0) continue;
            const px = originX + cx * zoom;
            ctx.moveTo(px, 0);
            ctx.lineTo(px, height);
          }
          for (let cy = minCy; cy <= maxCy; cy++) {
            if (cy % 5 === 0) continue;
            const py = originY + cy * zoom;
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
          }
          ctx.stroke();

          // Major 5x5 drafting grid lines
          ctx.beginPath();
          ctx.lineWidth = 0.9;
          ctx.strokeStyle = 'rgba(35, 32, 36, 0.19)';
          for (let cx = Math.ceil(minCx / 5) * 5; cx <= maxCx; cx += 5) {
            const px = originX + cx * zoom;
            ctx.moveTo(px, 0);
            ctx.lineTo(px, height);
          }
          for (let cy = Math.ceil(minCy / 5) * 5; cy <= maxCy; cy += 5) {
            const py = originY + cy * zoom;
            ctx.moveTo(0, py);
            ctx.lineTo(width, py);
          }
          ctx.stroke();
        }

        // Major axes
        ctx.beginPath();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(155, 23, 54, 0.25)';
        ctx.moveTo(originX, 0);
        ctx.lineTo(originX, height);
        ctx.moveTo(0, originY);
        ctx.lineTo(width, originY);
        ctx.stroke();

        // Crisp larger axis numbers (12px)
        if (zoom >= 10) {
          ctx.fillStyle = 'rgba(72, 67, 73, 0.72)';
          ctx.font = '500 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const step = 5;
          const minCx = Math.floor(-originX / zoom);
          const maxCx = Math.ceil((width - originX) / zoom);
          const minCy = Math.floor(-originY / zoom);
          const maxCy = Math.ceil((height - originY) / zoom);

          const startX = Math.ceil(minCx / step) * step;
          for (let cx = startX; cx <= maxCx; cx += step) {
            if (cx === 0) continue;
            const px = originX + cx * zoom;
            ctx.beginPath();
            ctx.moveTo(px, originY - 3);
            ctx.lineTo(px, originY + 3);
            ctx.strokeStyle = 'rgba(72, 67, 73, 0.34)';
            ctx.stroke();
            ctx.fillText(cx.toString(), px, originY + 15);
          }

          ctx.textAlign = 'right';
          const startY = Math.ceil(minCy / step) * step;
          for (let cy = startY; cy <= maxCy; cy += step) {
            if (cy === 0) continue;
            const py = originY + cy * zoom;
            ctx.beginPath();
            ctx.moveTo(originX - 3, py);
            ctx.lineTo(originX + 3, py);
            ctx.stroke();
            ctx.fillText((-cy).toString(), originX - 9, py);
          }
        }

        // Fading dead cell afterglow
        deadCellsHistoryRef.current.forEach((opacity, key) => {
          const [cx, cy] = fromCellKey(key);
          const px = originX + cx * zoom;
          const py = originY + cy * zoom;
          if (px + zoom < 0 || px > width || py + zoom < 0 || py > height) return;

          ctx.fillStyle = `rgba(155, 23, 54, ${opacity * 0.22})`;
          ctx.beginPath();
          const r = Math.max(1.5, zoom * 0.22);
          ctx.roundRect(px + 1, py + 1, Math.max(1, zoom - 2), Math.max(1, zoom - 2), r);
          ctx.fill();
        });

        // Living cells
        aliveCellsRef.current.forEach((key) => {
          const [cx, cy] = fromCellKey(key);
          const px = originX + cx * zoom;
          const py = originY + cy * zoom;
          if (px + zoom < 0 || px > width || py + zoom < 0 || py > height) return;

          ctx.fillStyle = '#262126';
          ctx.beginPath();
          const r = Math.max(1.5, zoom * 0.22);
          ctx.roundRect(px + 0.75, py + 0.75, Math.max(1, zoom - 1.5), Math.max(1, zoom - 1.5), r);
          ctx.fill();

          if (zoom >= 14) {
            ctx.fillStyle = 'rgba(248, 245, 239, 0.14)';
            ctx.beginPath();
            ctx.roundRect(px + 2.5, py + 2.5, zoom * 0.28, zoom * 0.28, r * 0.5);
            ctx.fill();
          }
        });

        // Center compass target mark
        ctx.beginPath();
        ctx.arc(originX, originY, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#9B1736';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(originX, originY, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#9B1736';
        ctx.fill();

        ctx.restore();
      },
      [theme]
    );

    const requestRepaint = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (ctx) draw(canvas, ctx);
    }, [draw]);

    const setZoom = useCallback(
      (nextZoom: number) => {
        const clamped = Math.max(4, Math.min(64, nextZoom));
        cameraRef.current.zoom = clamped;
        notifyZoom(clamped);
        requestRepaint();
      },
      [notifyZoom, requestRepaint]
    );

    useImperativeHandle(ref, () => ({
      loadPattern,
      clear,
      randomize,
      stepForward,
      stepBackward,
      undo,
      redo,
      setPlayState,
      setSpeed,
      setZoom,
      getCurrentGrid: () => aliveCellsRef.current,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          const dpr = window.devicePixelRatio || 1;
          canvas.width = Math.max(1, Math.round(width * dpr));
          canvas.height = Math.max(1, Math.round(height * dpr));
          canvas.style.width = `${width}px`;
          canvas.style.height = `${height}px`;
          const ctx = canvas.getContext('2d');
          if (ctx) draw(canvas, ctx);
        }
      });

      resizeObserver.observe(container);
      return () => resizeObserver.disconnect();
    }, [draw]);

    useEffect(() => {
      requestRepaint();
    }, [aliveCells, generation, viewMode, requestRepaint]);

    useEffect(() => {
      if (!isPlaying) return;
      let animId: number;
      lastTickTimeRef.current = performance.now();

      const loop = (timestamp: number) => {
        const interval = 1000 / speedRef.current;
        if (timestamp - lastTickTimeRef.current >= interval) {
          stepForward();
          lastTickTimeRef.current = timestamp;
        }
        animId = requestAnimationFrame(loop);
      };

      animId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(animId);
    }, [isPlaying, stepForward]);

    const getGridCoords = (mx: number, my: number, canvas: HTMLCanvasElement) => {
      const camera = cameraRef.current;
      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.width / dpr;
      const cssH = canvas.height / dpr;
      const originX = cssW / 2 + camera.offsetX;
      const originY = cssH / 2 + camera.offsetY;
      return {
        cx: Math.floor((mx - originX) / camera.zoom),
        cy: Math.floor((my - originY) / camera.zoom),
      };
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (viewModeRef.current === '3d') {
        orbitRef.current = {
          ...orbitRef.current,
          isOrbiting: true,
          startX: mx,
          startY: my,
          startRx: orbitRef.current.rx,
          startRz: orbitRef.current.rz,
        };
        return;
      }

      if ((isSpacePressedRef.current && e.button === 0) || e.button === 1) {
        cameraRef.current.isPanning = true;
        cameraRef.current.startX = mx;
        cameraRef.current.startY = my;
        cameraRef.current.startOffsetX = cameraRef.current.offsetX;
        cameraRef.current.startOffsetY = cameraRef.current.offsetY;
        e.preventDefault();
        return;
      }

      if (e.button === 0 || e.button === 2) {
        const { cx, cy } = getGridCoords(mx, my, canvas);
        const cellKey = toCellKey(cx, cy);
        const mode = e.button === 0 ? 'birth' : 'death';

        const prevHad = aliveCellsRef.current.has(cellKey);
        const willChange = mode === 'birth' ? !prevHad : prevHad;

        drawStateRef.current = {
          isDrawing: true,
          mode,
          lastCellX: cx,
          lastCellY: cy,
          strokeChanged: willChange,
        };
        const nextAlive = new Set(aliveCellsRef.current);
        if (mode === 'birth') {
          nextAlive.add(cellKey);
          cellAgesRef.current.set(cellKey, 1);
        } else {
          nextAlive.delete(cellKey);
          cellAgesRef.current.delete(cellKey);
          deadCellsHistoryRef.current.set(cellKey, 1.0);
        }
        aliveCellsRef.current = nextAlive;
        setAliveCells(nextAlive);
      }
    };

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (viewModeRef.current === '3d' && orbitRef.current.isOrbiting) {
        const dx = mx - orbitRef.current.startX;
        const dy = my - orbitRef.current.startY;
        orbitRef.current.rx = Math.max(22, Math.min(80, orbitRef.current.startRx - dy * 0.28));
        orbitRef.current.rz = orbitRef.current.startRz + dx * 0.35;
        requestRepaint();
        return;
      }

      if (cameraRef.current.isPanning) {
        cameraRef.current.offsetX = cameraRef.current.startOffsetX + (mx - cameraRef.current.startX);
        cameraRef.current.offsetY = cameraRef.current.startOffsetY + (my - cameraRef.current.startY);
        requestRepaint();
        return;
      }

      const drawState = drawStateRef.current;
      if (drawState.isDrawing && drawState.mode) {
        const { cx, cy } = getGridCoords(mx, my, canvas);
        if (cx === drawState.lastCellX && cy === drawState.lastCellY) return;

        drawState.lastCellX = cx;
        drawState.lastCellY = cy;
        const cellKey = toCellKey(cx, cy);
        const nextAlive = new Set(aliveCellsRef.current);

        if (drawState.mode === 'birth') {
          if (!nextAlive.has(cellKey)) drawState.strokeChanged = true;
          nextAlive.add(cellKey);
          cellAgesRef.current.set(cellKey, 1);
        } else {
          if (nextAlive.has(cellKey)) drawState.strokeChanged = true;
          nextAlive.delete(cellKey);
          cellAgesRef.current.delete(cellKey);
          deadCellsHistoryRef.current.set(cellKey, 1.0);
        }
        aliveCellsRef.current = nextAlive;
        setAliveCells(nextAlive);
      }
    };

    const handleMouseUp = () => {
      if (drawStateRef.current.isDrawing && drawStateRef.current.strokeChanged) {
        historyRef.current = pushHistoryState(historyRef.current, aliveCellsRef.current);
        resetSimTimeline();
        emitHistoryState();
      }
      cameraRef.current.isPanning = false;
      orbitRef.current.isOrbiting = false;
      drawStateRef.current = {
        isDrawing: false,
        mode: null,
        lastCellX: null,
        lastCellY: null,
        strokeChanged: false,
      };
    };

    // Native non-passive wheel & Safari gesture listeners on the whole board container:
    // - Plain scroll (!ctrlKey && !altKey) passes straight through to scroll the webpage normally.
    // - Trackpad pinch (browsers emit wheel with ctrlKey=true) AND Ctrl/Alt+scroll prevent browser zoom
    //   and smoothly zoom the automaton board just like the Zoom slider.
    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const applyZoomAtPoint = (clientX: number, clientY: number, scaleFactor: number) => {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const cssW = canvas.width / dpr;
        const cssH = canvas.height / dpr;
        const mx = clientX - rect.left;
        const my = clientY - rect.top;

        const camera = cameraRef.current;
        const oldZoom = camera.zoom;
        const newZoom = Math.max(4, Math.min(oldZoom * scaleFactor, 64));

        if (viewModeRef.current === '2d') {
          const cxFrac = (mx - cssW / 2 - camera.offsetX) / oldZoom;
          const cyFrac = (my - cssH / 2 - camera.offsetY) / oldZoom;
          camera.offsetX = mx - cssW / 2 - cxFrac * newZoom;
          camera.offsetY = my - cssH / 2 - cyFrac * newZoom;
        }

        camera.zoom = newZoom;
        notifyZoom(newZoom);
        requestRepaint();
      };

      const onNativeWheel = (e: WheelEvent) => {
        // Only intercept trackpad pinch (ctrlKey) or explicit Ctrl/Alt + wheel
        if (!e.ctrlKey && !e.altKey) return;
        e.preventDefault();
        e.stopPropagation();

        // Smooth exponential zoom works cleanly for both fine trackpad pinch deltas and mouse wheel notches
        const clampedDelta = Math.max(-120, Math.min(120, e.deltaY));
        const sensitivity = e.ctrlKey ? 0.01 : 0.0045;
        const factor = Math.exp(-clampedDelta * sensitivity);
        applyZoomAtPoint(e.clientX, e.clientY, factor);
      };

      // Safari macOS proprietary gesture events for trackpad pinch
      let lastGestureScale = 1;
      const onGestureStart = (e: Event) => {
        e.preventDefault();
        lastGestureScale = 1;
      };
      const onGestureChange = (e: Event) => {
        e.preventDefault();
        const ge = e as Event & { scale?: number; clientX?: number; clientY?: number };
        const scale = ge.scale ?? 1;
        const ratio = scale / lastGestureScale;
        lastGestureScale = scale;
        const rect = canvas.getBoundingClientRect();
        applyZoomAtPoint(
          ge.clientX ?? rect.left + rect.width / 2,
          ge.clientY ?? rect.top + rect.height / 2,
          ratio
        );
      };
      const onGestureEnd = (e: Event) => {
        e.preventDefault();
        lastGestureScale = 1;
      };

      container.addEventListener('wheel', onNativeWheel, { passive: false });
      container.addEventListener('gesturestart', onGestureStart, { passive: false });
      container.addEventListener('gesturechange', onGestureChange, { passive: false });
      container.addEventListener('gestureend', onGestureEnd, { passive: false });
      return () => {
        container.removeEventListener('wheel', onNativeWheel);
        container.removeEventListener('gesturestart', onGestureStart);
        container.removeEventListener('gesturechange', onGestureChange);
        container.removeEventListener('gestureend', onGestureEnd);
      };
    }, [notifyZoom, requestRepaint]);

    return (
      <div
        ref={containerRef}
        id="canvas-container"
        className="relative w-full h-full select-none overflow-hidden"
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
          handleMouseUp();
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="automaton-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onContextMenu={(e) => e.preventDefault()}
          className={`absolute inset-0 block ${viewMode === '3d' ? 'touch-none' : 'touch-pan-y'}`}
          style={{
            cursor:
              viewMode === '3d' ? 'grab' : isSpacePressed ? 'grab' : 'crosshair',
          }}
        />

        {/* Top HUD row — flex-wrapped so mode readout and recenter never collide on mobile */}
        <div className="absolute top-4 sm:top-5 inset-x-4 sm:inset-x-6 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="font-mono text-[13px] sm:text-[14px] text-[#484349] bg-[#F8F5EF]/85 backdrop-blur-sm px-3 py-1 rounded max-w-full truncate">
            {viewMode === '3d'
              ? labels?.modeOrbit ?? '3D orbit — drag to rotate'
              : isSpacePressed
                ? labels?.modePan ?? 'Pan mode'
                : labels?.modeDraw ?? 'Draw mode'}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 font-mono text-[13px] sm:text-[14px] text-[#484349] bg-[#F8F5EF]/85 backdrop-blur-sm px-3 py-1 rounded pointer-events-auto shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => {
                cameraRef.current.zoom = 20;
                cameraRef.current.offsetX = 0;
                cameraRef.current.offsetY = 0;
                orbitRef.current.rx = 56;
                orbitRef.current.rz = -36;
                notifyZoom(20);
                requestRepaint();
              }}
              className="hover:text-[#9B1736] transition-colors cursor-pointer whitespace-nowrap"
            >
              {labels?.recenterBtn ?? 'Recenter'}
            </button>
            <span className="text-[#C9C2B3]" aria-hidden="true">·</span>
            <span className="tabular-nums">{displayZoom}px</span>
          </div>
        </div>
      </div>
    );
  }
);

GameCanvas.displayName = 'GameCanvas';
