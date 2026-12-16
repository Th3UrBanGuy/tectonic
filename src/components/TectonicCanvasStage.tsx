import { useEffect, useRef, useState } from 'react';
import { TechStackSpiral } from './TechStackSpiral';
import { HangingTiles } from './HangingTiles';
import { useSiteData } from '../context/SiteDataContext';
import { CustomButtonsBar } from './CustomButtonsBar';
import {
  computeGlyphPaperLift,
  computeWordBounds,
  stepInkSimulation,
  type CanvasMode,
  type GlyphMetric,
  type InkBlob,
  type InkDrip,
  type WordBounds,
} from '../utils/halftoneEngine';
import {
  computeDerivedThemeTokens,
  DEFAULT_THEME_CONFIG,
  hexToRgb,
  type DerivedThemeTokens,
} from '../utils/themeSystem';

const BRAND_WORD = 'TECT0NIC';

const VERTEX_SHADER = `
  attribute vec2 p;
  varying vec2 v;
  void main() {
    v = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v;
  uniform float t, dark;
  uniform vec2 res, m;
  uniform vec3 uBg;

  float h(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float n(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(h(i), h(i + vec2(1.0, 0.0)), f.x),
      mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 6; i++) {
      s += a * n(p);
      p = p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return s;
  }

  void main() {
    vec2 uv = v;
    uv.x *= res.x / res.y;
    vec2 mm = m;
    mm.x *= res.x / res.y;

    vec2 q = vec2(fbm(uv * 1.6 + vec2(t * 0.05, 0.0)), fbm(uv * 1.6 + vec2(5.2, 1.3) - t * 0.04));
    vec2 r = vec2(fbm(uv * 1.6 + 3.0 * q + vec2(1.7, 9.2) + t * 0.08), fbm(uv * 1.6 + 3.0 * q + vec2(8.3, 2.8) - t * 0.06));
    float f = fbm(uv * 1.6 + 3.5 * r + (uv - mm) * 0.4);
    float cur = exp(-length(uv - mm) * 2.2);

    vec3 c1 = vec3(1.0, 0.42, 0.08);
    vec3 c2 = vec3(0.95, 0.18, 0.45);
    vec3 c3 = vec3(0.45, 0.2, 0.85);
    vec3 c4 = vec3(0.15, 0.45, 1.0);

    vec3 col = mix(c1, c2, smoothstep(0.2, 0.6, q.x));
    col = mix(col, c3, smoothstep(0.3, 0.8, r.y));
    col = mix(col, c4, smoothstep(0.55, 0.95, f * q.y * 2.0));

    float dens = smoothstep(0.35, 0.85, f + cur * 0.35);
    vec3 base = mix(uBg, vec3(0.04), dark);
    gl_FragColor = vec4(mix(base, col * (1.1 - 0.2 * dark), dens * (0.75 + 0.25 * dark)), 1.0);
  }
`;

const FALLBACK_TOKENS = computeDerivedThemeTokens(DEFAULT_THEME_CONFIG);

export function TectonicCanvasStage({
  themeTokens = FALLBACK_TOKENS,
}: {
  themeTokens?: DerivedThemeTokens;
}) {
  const { hero, themeDefaults, source } = useSiteData();
  const stageRef = useRef<HTMLElement | null>(null);
  const smokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const typeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const repaintPaperRef = useRef<(() => void) | null>(null);

  const [mode, setMode] = useState<CanvasMode>(themeDefaults.defaultHeroMode);

  useEffect(() => {
    if (source === 'database') {
      setMode(themeDefaults.defaultHeroMode);
    }
  }, [source, themeDefaults.defaultHeroMode]);
  const [bounds, setBounds] = useState<WordBounds | null>(null);
  const [stageSize, setStageSize] = useState({ width: 1440, height: 836 });
  const modeRef = useRef<CanvasMode>(mode);
  const themeRef = useRef<DerivedThemeTokens>(themeTokens);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    themeRef.current = themeTokens;
    repaintPaperRef.current?.();
  }, [themeTokens]);

  const stateRef = useRef({
    W: 1440,
    H: 860,
    FS: 160,
    baseY: 460,
    glyphs: [] as GlyphMetric[],
    pointer: { x: -999, y: -999, sx: 0.5, sy: 0.5, inside: false },
    trail: [] as InkBlob[],
    drips: [] as InkDrip[],
    dark: 0,
  });

  useEffect(() => {
    stateRef.current.trail = [];
    stateRef.current.drips = [];
  }, [mode]);

  useEffect(() => {
    const stage = stageRef.current;
    const sc = smokeCanvasRef.current;
    const tc = typeCanvasRef.current;
    if (!stage || !sc || !tc) return;

    const ctx = tc.getContext('2d');
    if (!ctx) return;

    const paperCanvas = document.createElement('canvas');
    const pc = paperCanvas.getContext('2d');
    const inkCanvas = document.createElement('canvas');
    const ic = inkCanvas.getContext('2d');
    if (!pc || !ic) return;

    let gl: WebGLRenderingContext | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uDark: WebGLUniformLocation | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uMouse: WebGLUniformLocation | null = null;
    let uBg: WebGLUniformLocation | null = null;

    try {
      gl = sc.getContext('webgl', { premultipliedAlpha: false, antialias: false });
      if (gl) {
        const compile = (type: number, src: string) => {
          const shader = gl!.createShader(type);
          if (!shader) return null;
          gl!.shaderSource(shader, src);
          gl!.compileShader(shader);
          if (!gl!.getShaderParameter(shader, gl!.COMPILE_STATUS)) return null;
          return shader;
        };
        const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
        const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
        const program = gl.createProgram();
        if (vs && fs && program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
            gl.useProgram(program);
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(
              gl.ARRAY_BUFFER,
              new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
              gl.STATIC_DRAW,
            );
            const loc = gl.getAttribLocation(program, 'p');
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
            uTime = gl.getUniformLocation(program, 't');
            uDark = gl.getUniformLocation(program, 'dark');
            uRes = gl.getUniformLocation(program, 'res');
            uMouse = gl.getUniformLocation(program, 'm');
            uBg = gl.getUniformLocation(program, 'uBg');
          } else {
            gl = null;
          }
        } else {
          gl = null;
        }
      }
    } catch {
      gl = null;
    }

    const smokeFallback2d = !gl ? sc.getContext('2d') : null;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const paintPaperMask = () => {
      const st = stateRef.current;
      pc.clearRect(0, 0, st.W, st.H);
      pc.fillStyle = themeRef.current.bg;
      pc.fillRect(0, 0, st.W, st.H);
      pc.globalCompositeOperation = 'destination-out';
      pc.font = `400 ${st.FS}px "Michroma", sans-serif`;
      pc.lineWidth = Math.max(1.5, st.FS * 0.082);
      pc.lineJoin = 'round';
      pc.textBaseline = 'alphabetic';
      for (const g of st.glyphs) {
        pc.fillText(g.ch, g.x, st.baseY);
        pc.strokeText(g.ch, g.x, st.baseY);
      }
      pc.globalCompositeOperation = 'source-over';
    };

    repaintPaperRef.current = paintPaperMask;

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = stage.clientWidth || window.innerWidth;
      const H = stage.clientHeight || window.innerHeight;
      stateRef.current.W = W;
      stateRef.current.H = H;

      [tc, paperCanvas, inkCanvas].forEach((canvas) => {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      });
      [ctx, pc, ic].forEach((context) => {
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
      });

      const smokeScale = gl ? 0.42 : 1;
      sc.width = Math.max(1, Math.round(W * dpr * smokeScale));
      sc.height = Math.max(1, Math.round(H * dpr * smokeScale));
      if (gl) {
        gl.viewport(0, 0, sc.width, sc.height);
      }

      ctx.font = '400 100px "Michroma", sans-serif';
      const trackedAdvanceAt100 = 5.5;
      const widthAt100 =
        ctx.measureText(BRAND_WORD).width + trackedAdvanceAt100 * Math.max(0, BRAND_WORD.length - 1);
      const nextBounds = computeWordBounds(W, H, widthAt100);

      stateRef.current.FS = nextBounds.fontSize;
      stateRef.current.baseY = nextBounds.baseY;

      ctx.font = `400 ${nextBounds.fontSize}px "Michroma", sans-serif`;
      const glyphGap = (trackedAdvanceAt100 / 100) * nextBounds.fontSize;
      let cursorX = nextBounds.startX;
      const nextGlyphs: GlyphMetric[] = [];
      for (const ch of BRAND_WORD) {
        const w = ctx.measureText(ch).width;
        nextGlyphs.push({ ch, x: cursorX, w, lift: 0, rot: 0 });
        cursorX += w + glyphGap;
      }
      stateRef.current.glyphs = nextGlyphs;

      paintPaperMask();

      setStageSize({ width: W, height: H });
      setBounds(nextBounds);
    };

    layout();
    window.addEventListener('resize', layout);
    if (document.fonts) {
      document.fonts.load('400 100px "Michroma"').then(layout).catch(() => {});
      document.fonts.ready.then(layout);
    }

    const handlePointerMove = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const nx = event.clientX - rect.left;
      const ny = event.clientY - rect.top;
      const insideStage = nx >= 0 && nx <= rect.width && ny >= 0 && ny <= rect.height;

      const st = stateRef.current;
      if (!insideStage) {
        st.pointer.inside = false;
        return;
      }

      if (st.pointer.inside && modeRef.current === 0) {
        const dist = Math.hypot(nx - st.pointer.x, ny - st.pointer.y);
        const steps = Math.max(1, Math.min(20, Math.ceil(dist / 6)));
        for (let k = 1; k <= steps; k++) {
          st.trail.push({
            x: st.pointer.x + ((nx - st.pointer.x) * k) / steps,
            y: st.pointer.y + ((ny - st.pointer.y) * k) / steps,
            age: 0,
            r: 22 + Math.min(30, dist * 0.6),
          });
        }
        if (Math.random() < 0.25) {
          st.drips.push({
            x: nx + (Math.random() - 0.5) * 30,
            y: ny + 10,
            vy: 0,
            r: 3 + Math.random() * 6,
            age: 0,
          });
        }
      }
      st.pointer.x = nx;
      st.pointer.y = ny;
      st.pointer.inside = true;
    };

    const handleMouseLeave = () => {
      stateRef.current.pointer.inside = false;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (event.key === '1') setMode(0);
      if (event.key === '2') setMode(1);
      if (event.key === '3') setMode(2);
    };

    window.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('keydown', handleKeyDown);

    let last = performance.now();
    let rafId = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const st = stateRef.current;
      const activeMode = modeRef.current;

      const targetSx = st.pointer.inside
        ? st.pointer.x / Math.max(1, st.W)
        : 0.5 + (prefersReducedMotion ? 0 : Math.sin(now / 3000) * 0.25);
      const targetSy = st.pointer.inside ? 1 - st.pointer.y / Math.max(1, st.H) : 0.5;

      st.pointer.sx += (targetSx - st.pointer.sx) * 0.05;
      st.pointer.sy += (targetSy - st.pointer.sy) * 0.05;
      st.dark += ((activeMode === 1 ? 1 : 0) - st.dark) * 0.1;

      const activeTheme = themeRef.current;

      if (activeMode > 0) {
        if (gl) {
          const rgb = hexToRgb(activeTheme.bg);
          gl.uniform1f(uTime, prefersReducedMotion ? 0 : now / 1000);
          gl.uniform1f(uDark, st.dark);
          gl.uniform2f(uRes, sc.width, sc.height);
          gl.uniform2f(uMouse, st.pointer.sx, st.pointer.sy);
          if (uBg) {
            gl.uniform3f(uBg, rgb.r / 255, rgb.g / 255, rgb.b / 255);
          }
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } else if (smokeFallback2d) {
          const sw = sc.width;
          const sh = sc.height;
          smokeFallback2d.fillStyle = activeMode === 1 ? '#0A0A0C' : activeTheme.bg;
          smokeFallback2d.fillRect(0, 0, sw, sh);
          const grad = smokeFallback2d.createRadialGradient(
            st.pointer.sx * sw,
            (1 - st.pointer.sy) * sh,
            sw * 0.04,
            sw * 0.5,
            sh * 0.5,
            sw * 0.75,
          );
          grad.addColorStop(0, 'rgba(255, 107, 20, 0.92)');
          grad.addColorStop(0.35, 'rgba(242, 46, 115, 0.88)');
          grad.addColorStop(0.7, 'rgba(115, 51, 217, 0.82)');
          grad.addColorStop(1, 'rgba(38, 115, 255, 0.75)');
          smokeFallback2d.fillStyle = grad;
          smokeFallback2d.fillRect(0, 0, sw, sh);
        }
      }

      ctx.clearRect(0, 0, st.W, st.H);
      ctx.font = `400 ${st.FS}px "Michroma", sans-serif`;
      ctx.lineWidth = Math.max(1.5, st.FS * 0.082);
      ctx.lineJoin = 'round';
      ctx.textBaseline = 'alphabetic';

      if (activeMode === 0) {
        ctx.fillStyle = activeTheme.bg;
        ctx.fillRect(0, 0, st.W, st.H);
        ctx.fillStyle = activeTheme.ink;
        ctx.strokeStyle = activeTheme.ink;
        for (const g of st.glyphs) {
          ctx.fillText(g.ch, g.x, st.baseY);
          ctx.strokeText(g.ch, g.x, st.baseY);
        }

        const stepped = stepInkSimulation(st.trail, st.drips, dt);
        st.trail = stepped.trail;
        st.drips = stepped.drips;

        ic.clearRect(0, 0, st.W, st.H);
        ic.fillStyle = activeTheme.ink;

        for (const blob of st.trail) {
          const k = Math.max(0, 1 - blob.age / 1.6);
          if (k <= 0) continue;
          ic.beginPath();
          ic.arc(blob.x, blob.y, blob.r * Math.pow(k, 0.6), 0, Math.PI * 2);
          ic.fill();
        }

        for (const drip of st.drips) {
          ic.beginPath();
          ic.ellipse(drip.x, drip.y, drip.r, drip.r * 1.3, 0, 0, Math.PI * 2);
          ic.fill();
        }

        if (st.pointer.inside) {
          ic.beginPath();
          ic.arc(st.pointer.x, st.pointer.y, 20, 0, Math.PI * 2);
          ic.fill();
        }

        ic.globalCompositeOperation = 'source-atop';
        ic.fillStyle = activeTheme.bg;
        ic.strokeStyle = activeTheme.bg;
        ic.lineWidth = Math.max(1.5, st.FS * 0.082);
        ic.lineJoin = 'round';
        ic.font = ctx.font;
        ic.textBaseline = 'alphabetic';
        for (const g of st.glyphs) {
          ic.fillText(g.ch, g.x, st.baseY);
          ic.strokeText(g.ch, g.x, st.baseY);
        }
        ic.globalCompositeOperation = 'source-over';

        ctx.drawImage(inkCanvas, 0, 0, st.W, st.H);
      } else {
        ctx.drawImage(paperCanvas, 0, 0, st.W, st.H);

        if (activeMode === 2) {
          for (const g of st.glyphs) {
            const updated = computeGlyphPaperLift(
              g,
              st.baseY,
              st.FS,
              st.W,
              st.pointer.x,
              st.pointer.y,
              st.pointer.inside,
            );
            g.lift = updated.lift;
            g.rot = updated.rot;
            const L = g.lift;

            const cx = g.x + g.w / 2;
            const cy = st.baseY - st.FS * 0.35;

            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((g.rot * Math.PI) / 180);
            ctx.translate(-cx, -cy);
            ctx.shadowColor = `rgba(0,0,0,${0.12 + L * 0.25})`;
            ctx.shadowBlur = 6 + L * 30;
            ctx.shadowOffsetX = L * 10;
            ctx.shadowOffsetY = 4 + L * 26;
            ctx.fillStyle = activeTheme.surface;
            ctx.strokeStyle = activeTheme.surface;
            ctx.lineWidth = Math.max(1.5, st.FS * 0.082);
            ctx.fillText(g.ch, g.x - L * st.FS * 0.05, st.baseY - L * st.FS * 0.12);
            ctx.strokeText(g.ch, g.x - L * st.FS * 0.05, st.baseY - L * st.FS * 0.12);
            ctx.shadowColor = 'transparent';
            ctx.strokeStyle = activeTheme.border;
            ctx.lineWidth = 1;
            ctx.strokeText(g.ch, g.x - L * st.FS * 0.05, st.baseY - L * st.FS * 0.12);
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', layout);
      window.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const propositionTop = bounds
    ? Math.min((stageSize.height || 760) - 165, Math.round(bounds.botY + 46))
    : 460;

  return (
    <section
      ref={stageRef}
      id="top"
      className="relative h-[100svh] min-h-[580px] w-full overflow-hidden border-b border-[var(--tc-border)] bg-[var(--tc-bg)]"
    >
      <h1 className="sr-only">
        Tect0nic — Distributed systems, real-time data pipelines, and resilient software engineering
      </h1>

      <canvas
        ref={smokeCanvasRef}
        id="smoke"
        aria-hidden="true"
        className="absolute inset-0 z-0 h-full w-full block"
      />
      <canvas
        ref={typeCanvasRef}
        id="type"
        data-testid="tectonic-type-canvas"
        data-mode={mode}
        aria-hidden="true"
        className="absolute inset-0 z-[1] h-full w-full block cursor-crosshair"
      />

      <HangingTiles avoidBounds={bounds} />

      <TechStackSpiral
        bounds={bounds}
        stageWidth={stageSize.width}
        stageHeight={stageSize.height}
        propositionTop={propositionTop}
      />

      {/* Four Corner Coordinate Labels around TECT0NIC */}
      {bounds && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
          <div
            className="absolute font-mono text-[10px] tracking-[0.12em] text-[var(--tc-muted)] whitespace-nowrap"
            style={{
              left: Math.max(24, bounds.startX),
              top: Math.max(24, bounds.topY - 24),
            }}
          >
            01 · ARCHITECTING TOMORROW
          </div>
          <div
            className="absolute font-mono text-[10px] tracking-[0.12em] text-[var(--tc-muted)] whitespace-nowrap"
            style={{
              right: Math.max(24, bounds.startX),
              top: Math.max(24, bounds.topY - 24),
            }}
          >
            <span className="sm:hidden">CTG · BD</span>
            <span className="hidden sm:inline">CHATTOGRAM, BANGLADESH</span>
          </div>
          <div
            className="absolute hidden font-mono text-[10px] tracking-[0.12em] text-[var(--tc-muted)] whitespace-nowrap sm:block"
            style={{
              left: Math.max(24, bounds.startX),
              top: bounds.botY + 14,
            }}
          >
            SOFTWARE · ROBOTICS · IOT
          </div>
          <div
            className="absolute hidden font-mono text-[10px] tracking-[0.12em] text-[var(--tc-muted)] whitespace-nowrap sm:block"
            style={{
              right: Math.max(24, bounds.startX),
              top: bounds.botY + 14,
            }}
          >
            EST. 2025
          </div>
        </div>
      )}

      {/* Company Proposition & Scroll Action */}
      <div
        className="pointer-events-none absolute inset-x-6 z-10 flex flex-col items-center text-center"
        style={{ top: `${propositionTop}px` }}
      >
        <p className="max-w-lg text-sm leading-relaxed font-medium text-[var(--tc-ink)] opacity-80 sm:text-[15px]">
          {hero.description}
        </p>
        {hero.customButtons && hero.customButtons.length > 0 && (
          <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <CustomButtonsBar buttons={hero.customButtons} compact />
          </div>
        )}
      </div>

      {/* Bottom Studio Manifesto + Clean Explore Projects Cue */}
      <div className="pointer-events-none absolute inset-x-5 bottom-5 z-10 flex items-end justify-between gap-6 sm:inset-x-7">
        <p className="hidden max-w-[320px] text-[11px] leading-[1.5] text-[var(--tc-muted)] md:block">
          We bridge human potential and machine intelligence — delivering powerful web solutions,
          smart POS systems, custom IoT projects, and automated bots.
        </p>

        <button
          type="button"
          onClick={() => document.querySelector('#projects')?.scrollIntoView({ behavior: 'smooth' })}
          className="pointer-events-auto mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)]/90 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.06em] text-[var(--tc-ink)] shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:text-[var(--tc-accent)] md:mx-0 md:mr-28 cursor-pointer"
        >
          <span>Explore Our Work</span>
          <span aria-hidden="true" className="text-xs leading-none">
            ↓
          </span>
        </button>
      </div>
    </section>
  );
}
