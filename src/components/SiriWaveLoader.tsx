import { useEffect, useRef } from 'react';
import { useSiriWave } from '../hooks/useSiriWave';
import { FloatingParticles } from './FloatingParticles';
import type { ViewState } from '../types';

interface SiriWaveLoaderProps {
  readonly viewState: ViewState;
  readonly activeStage: number;
}

const stageLabels: readonly string[] = [
  'Parsing Resume Structure',
  'Extracting Skill Taxonomy',
  'Evaluating ATS Compatibility',
  'Analyzing Experience Narrative',
  'Synthesizing Recommendations',
];

export function SiriWaveLoader({ viewState, activeStage }: SiriWaveLoaderProps) {
  const { canvasRef, start, stop } = useSiriWave();
  const prevViewRef = useRef<ViewState>('empty');
  const shaderCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (viewState === 'loading' && prevViewRef.current !== 'loading') {
      start();
    } else if (viewState !== 'loading') {
      stop();
    }
    prevViewRef.current = viewState;
  }, [viewState, start, stop]);

  useEffect(() => {
    const canvas = shaderCanvasRef.current;
    if (!canvas) return;

    let width = canvas.clientWidth || 1280;
    let height = canvas.clientHeight || 720;

    const syncSize = () => {
      const w = canvas.clientWidth || 1280;
      const h = canvas.clientHeight || 720;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        width = w;
        height = h;
      }
    };

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(canvas);
    }
    syncSize();

    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return;

    const vsSource = `
      attribute vec2 a_position;
      varying vec2 v_texCoord;
      void main() {
        v_texCoord = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      varying vec2 v_texCoord;
      uniform float u_time;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;

      void main() {
          vec2 uv = v_texCoord;
          vec2 mouse = u_mouse / u_resolution;
          
          vec3 color = vec3(0.005, 0.015, 0.01); 
          
          float pulse = (sin(u_time * 0.5) * 0.5 + 0.5);
          vec2 p1 = vec2(0.2, 0.8) + vec2(cos(u_time * 0.2), sin(u_time * 0.3)) * 0.1;
          vec2 p2 = vec2(0.8, 0.2) + vec2(sin(u_time * 0.4), cos(u_time * 0.1)) * 0.1;
          
          float d1 = 1.0 - smoothstep(0.0, 0.8, distance(uv, p1));
          float d2 = 1.0 - smoothstep(0.0, 0.8, distance(uv, p2));
          
          float mGlow = 1.0 - smoothstep(0.0, 0.4, distance(uv, mouse));
          
          vec3 emerald = vec3(0.06, 0.72, 0.51);
          
          color += emerald * (d1 * 0.15 + d2 * 0.12 + mGlow * 0.08);
          
          float scanline = sin(uv.y * 400.0) * 0.02;
          color -= scanline;
          
          gl_FragColor = vec4(color, 1.0);
      }
    `;

    const compileShader = (source: string, type: number) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const program = gl.createProgram();
    const vs = compileShader(vsSource, gl.VERTEX_SHADER);
    const fs = compileShader(fsSource, gl.FRAGMENT_SHADER);
    if (!program || !vs || !fs) return;

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const positionLocation = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const uTimeLocation = gl.getUniformLocation(program, 'u_time');
    const uResolutionLocation = gl.getUniformLocation(program, 'u_resolution');
    const uMouseLocation = gl.getUniformLocation(program, 'u_mouse');

    let mouseX = width / 2;
    let mouseY = height / 2;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1.0 - (event.clientY - rect.top) / rect.height;
        mouseX = nx * width;
        mouseY = ny * height;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);

    let animationId: number;
    const render = (time: number) => {
      syncSize();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);

      if (uTimeLocation) gl.uniform1f(uTimeLocation, time * 0.001);
      if (uResolutionLocation) gl.uniform2f(uResolutionLocation, canvas.width, canvas.height);
      if (uMouseLocation) gl.uniform2f(uMouseLocation, mouseX, mouseY);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('mousemove', handleMouseMove);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, []);

  const getStageIcon = (index: number) => {
    if (index < activeStage) return 'check_circle';
    if (index === activeStage) return 'sync';
    return 'pending';
  };

  const getStageClass = (index: number) => {
    if (index < activeStage) return 'stage-item completed';
    if (index === activeStage) return 'stage-item active';
    return 'stage-item';
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/85 backdrop-blur-md" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {/* Background WebGL Shader Canvas */}
      <canvas ref={shaderCanvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0, opacity: 0.8, pointerEvents: 'none' }} />

      {/* Background Floating Particles */}
      <FloatingParticles />

      {/* Loader Glass Card */}
      <div className="glass-panel" style={{ zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '420px', padding: '40px', borderRadius: '16px', border: '1px solid rgba(78, 222, 163, 0.2)', boxShadow: '0 0 50px rgba(78, 222, 163, 0.15)', textAlign: 'center' }}>
        <div className="dual-spinner-container" style={{ position: 'relative', width: '64px', height: '64px', marginBottom: '24px' }}>
          <div className="spinner-ring-outer" />
          <div className="spinner-ring-inner" />
          <span className="material-symbols-outlined text-primary" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', fontSize: '28px' }}>memory</span>
        </div>

        <h3 className="loading-title" style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-headline)', color: 'var(--text-primary)' }}>Processing Resume...</h3>
        <p style={{ margin: '0 0 32px 0', fontSize: '13px', color: 'var(--text-muted)', maxWidth: '340px', lineHeight: 1.5 }}>
          Analyzing formatting, ATS compatibility, and extracting technical narrative.
        </p>

        {/* Animated Progress Bar */}
        <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--surface-container-high)', borderRadius: '3px', overflow: 'hidden', border: '1px solid var(--border-ghost)', marginBottom: '32px' }}>
          <div style={{ width: `${Math.min(100, (activeStage + 1) * 20)}%`, height: '100%', backgroundColor: 'var(--primary)', borderRadius: '3px', transition: 'width 0.6s ease-in-out', boxShadow: '0 0 10px rgba(78, 222, 163, 0.8)' }} />
        </div>

        {/* Siri wave canvas */}
        <div className="siri-wave-container" style={{ width: '100%', height: '80px', marginBottom: '32px', backgroundColor: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-default)', border: '1px solid var(--border-ghost)', position: 'relative', overflow: 'hidden' }}>
          <canvas ref={canvasRef} id="siri-canvas" style={{ width: '100%', height: '100%' }} />
          <div className="scanning-glow" />
        </div>

        {/* Stages Timeline */}
        <div className="analysis-stages" style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', paddingLeft: '8px' }}>
          {stageLabels.map((label, i) => (
            <div key={i} className={getStageClass(i)} id={`stage-${i}`}>
              <span className="stage-icon material-symbols-outlined">{getStageIcon(i)}</span>
              <span className="stage-label">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
