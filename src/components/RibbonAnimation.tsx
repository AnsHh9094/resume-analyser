import { useEffect, useRef } from 'react';

interface RibbonNode {
  x: number;
  y: number;
  z: number;
  color: string;
}

export function RibbonAnimation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = canvas.clientWidth || 800);
    let height = (canvas.height = canvas.clientHeight || 300);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.clientWidth || 800;
      height = canvas.height = canvas.clientHeight || 300;
    };
    window.addEventListener('resize', handleResize);

    const particlesCount = 200;
    const particles: RibbonNode[] = [];

    // Seed particles along a Catmull-Rom or sine-like curve path
    for (let i = 0; i < particlesCount; i++) {
      const progress = i / particlesCount;
      // Map x across screen width
      const x = progress * width;
      // Map z between -100 and 100 for 3D simulation
      const z = (Math.random() - 0.5) * 150;
      // Alternating cyan/violet
      const color = i % 2 === 0 ? 'rgba(0, 229, 255, ' : 'rgba(124, 77, 255, ';

      particles.push({
        x,
        y: height / 2,
        z,
        color,
      });
    }

    let animationId: number;
    let time = 0;

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'screen';
      time += 0.012;

      // Draw secondary tube background lines (3 wave lines)
      ctx.lineWidth = 1;
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        const phaseOffset = j * Math.PI * 0.4;
        const amplitude = height * 0.25 - j * 10;
        
        ctx.strokeStyle = j === 0 ? 'rgba(0, 229, 255, 0.08)' : j === 1 ? 'rgba(124, 77, 255, 0.08)' : 'rgba(62, 240, 162, 0.05)';

        for (let x = 0; x < width; x += 5) {
          const progress = x / width;
          const y = height / 2 + Math.sin(progress * Math.PI * 2.5 + time + phaseOffset) * amplitude * Math.sin(progress * Math.PI);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Render the flowing particle dots with depth perspective
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Shift nodes
        const progress = p.x / width;
        // Oscillate y value based on sine functions over time
        p.y = height / 2 + Math.sin(progress * Math.PI * 2 + time + p.z * 0.005) * (height * 0.22) * Math.sin(progress * Math.PI);
        // Slowly drift Z depth
        p.z = p.z + Math.sin(time + i) * 0.5;

        // 3D perspective projection factor
        // Farther particles (negative Z) are smaller/dimmer, closer ones are larger/brighter
        const scale = (p.z + 200) / 200; // project factor
        const drawSize = Math.max(0.5, 2 * scale);
        const opacity = Math.max(0.1, Math.min(0.8, 0.45 * scale));

        ctx.beginPath();
        ctx.arc(p.x, p.y, drawSize, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${opacity})`;
        
        // Add subtle bloom to large particles
        if (drawSize > 2.2) {
          ctx.shadowBlur = drawSize * 1.5;
          ctx.shadowColor = p.color.includes('124') ? '#7C4DFF' : '#00E5FF';
        }
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ribbon-canvas" />;
}
