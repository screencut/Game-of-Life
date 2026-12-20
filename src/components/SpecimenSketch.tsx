import { useMemo } from 'react';
import { Pattern } from '../types';

interface SpecimenSketchProps {
  pattern: Pattern;
}

/**
 * Generates a generous, delicate hand-drawn isometric perspective SVG sketch
 * directly from the pattern's real cell coordinates, peeking gracefully from
 * the top-right corner of each archive specimen entry.
 */
export function SpecimenSketch({ pattern }: SpecimenSketchProps) {
  const geometry = useMemo(() => {
    const cells = pattern.cells;
    if (!cells.length) return null;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const [x, y] of cells) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const spanX = Math.max(4, maxX - minX + 2);
    const spanY = Math.max(4, maxY - minY + 2);
    const span = Math.max(spanX, spanY);

    const yaw = -0.64; // ~ -37 deg
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const tilt = 0.52;

    // Substantially enlarged scale so each pattern reads clearly in the background
    const scale = Math.min(28, 205 / span);
    const originX = 215;
    const originY = 128;

    const project = (gx: number, gy: number, gz = 0): [number, number] => {
      const dx = (gx - cx) * scale;
      const dy = (gy - cy) * scale;
      const rx = dx * cosY - dy * sinY;
      const ry = dx * sinY + dy * cosY;
      return [originX + rx, originY + ry * tilt - gz];
    };

    const pad = Math.min(3.5, span * 0.22);
    const gx0 = minX - pad;
    const gx1 = maxX + pad;
    const gy0 = minY - pad;
    const gy1 = maxY + pad;

    const gridLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const step = span > 18 ? 4 : span > 10 ? 2 : 1;
    for (let x = Math.floor(gx0); x <= Math.ceil(gx1); x += step) {
      const [x1, y1] = project(x, gy0, 0);
      const [x2, y2] = project(x, gy1, 0);
      gridLines.push({ x1, y1, x2, y2 });
    }
    for (let y = Math.floor(gy0); y <= Math.ceil(gy1); y += step) {
      const [x1, y1] = project(gx0, y, 0);
      const [x2, y2] = project(gx1, y, 0);
      gridLines.push({ x1, y1, x2, y2 });
    }

    const sorted = cells
      .map(([gx, gy], idx) => {
        const dx = (gx - cx) * scale;
        const dy = (gy - cy) * scale;
        const depth = dx * sinY + dy * cosY;
        return { gx, gy, depth, idx };
      })
      .sort((a, b) => a.depth - b.depth);

    const hCube = Math.max(6.5, scale * 0.56);
    const s = 0.42;

    const cubes = sorted.map(({ gx, gy, idx }) => {
      const b1 = project(gx - s, gy - s, 0);
      const b2 = project(gx + s, gy - s, 0);
      const b3 = project(gx + s, gy + s, 0);
      const b4 = project(gx - s, gy + s, 0);
      const t1 = project(gx - s, gy - s, hCube);
      const t2 = project(gx + s, gy - s, hCube);
      const t3 = project(gx + s, gy + s, hCube);
      const t4 = project(gx - s, gy + s, hCube);

      const pts = (list: [number, number][]) =>
        list.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');

      const isAccent = idx % 7 === 0 || (cells.length <= 7 && idx === 0);

      return {
        key: `${gx},${gy}`,
        top: pts([t1, t2, t3, t4]),
        left: pts([b4, b3, t3, t4]),
        right: pts([b3, b2, t2, t3]),
        isAccent,
      };
    });

    const [ax1, ay1] = project(gx0 - 2.2, cy, 0);
    const [ax2, ay2] = project(gx1 + 2.2, cy, 0);
    const [ayx1, ayy1] = project(cx, gy0 - 2.2, 0);
    const [ayx2, ayy2] = project(cx, gy1 + 2.2, 0);

    return {
      gridLines,
      cubes,
      axisX: { x1: ax1, y1: ay1, x2: ax2, y2: ay2 },
      axisY: { x1: ayx1, y1: ayy1, x2: ayx2, y2: ayy2 },
    };
  }, [pattern.cells]);

  if (!geometry) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-2 -right-4 w-[310px] h-[225px] sm:w-[355px] sm:h-[255px] overflow-hidden"
      style={{
        maskImage:
          'linear-gradient(220deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.40) 48%, rgba(0,0,0,0.10) 78%, transparent 95%)',
        WebkitMaskImage:
          'linear-gradient(220deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.40) 48%, rgba(0,0,0,0.10) 78%, transparent 95%)',
      }}
    >
      <svg
        viewBox="0 0 360 250"
        fill="none"
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle perspective drafting grid */}
        <g stroke="#2B252C" strokeOpacity="0.16" strokeWidth="0.7" strokeDasharray="3 4">
          {geometry.gridLines.map((ln, i) => (
            <line
              key={i}
              x1={ln.x1.toFixed(1)}
              y1={ln.y1.toFixed(1)}
              x2={ln.x2.toFixed(1)}
              y2={ln.y2.toFixed(1)}
            />
          ))}
        </g>

        {/* Extended Renaissance construction axes */}
        <g stroke="#9B1736" strokeOpacity="0.30" strokeWidth="0.8">
          <line
            x1={geometry.axisX.x1.toFixed(1)}
            y1={geometry.axisX.y1.toFixed(1)}
            x2={geometry.axisX.x2.toFixed(1)}
            y2={geometry.axisX.y2.toFixed(1)}
          />
          <line
            x1={geometry.axisY.x1.toFixed(1)}
            y1={geometry.axisY.y1.toFixed(1)}
            x2={geometry.axisY.x2.toFixed(1)}
            y2={geometry.axisY.y2.toFixed(1)}
          />
        </g>

        {/* Perspective hand-inked cell prisms */}
        <g strokeLinejoin="round">
          {geometry.cubes.map((c) => (
            <g key={c.key}>
              <polygon
                points={c.left}
                fill={c.isAccent ? '#9B1736' : '#352E36'}
                fillOpacity={c.isAccent ? 0.14 : 0.09}
                stroke={c.isAccent ? '#9B1736' : '#2B252C'}
                strokeOpacity={c.isAccent ? 0.44 : 0.28}
                strokeWidth="0.85"
              />
              <polygon
                points={c.right}
                fill={c.isAccent ? '#9B1736' : '#352E36'}
                fillOpacity={c.isAccent ? 0.22 : 0.14}
                stroke={c.isAccent ? '#9B1736' : '#2B252C'}
                strokeOpacity={c.isAccent ? 0.48 : 0.30}
                strokeWidth="0.85"
              />
              <polygon
                points={c.top}
                fill={c.isAccent ? '#9B1736' : '#F4F1EA'}
                fillOpacity={c.isAccent ? 0.18 : 0.72}
                stroke={c.isAccent ? '#9B1736' : '#2B252C'}
                strokeOpacity={c.isAccent ? 0.58 : 0.40}
                strokeWidth="0.95"
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
