import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  color: string;
  opacity: number;
  fadeSpeed: number;
}

export function FloatingParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: Particle[] = [];
    const colors = [
      'rgba(0, 229, 255, ',   // Neon Cyan prefix
      'rgba(124, 77, 255, ',  // Deep Violet prefix
      'rgba(62, 240, 162, ',  // Success Green prefix
    ];

    const createParticle = (yPos = height + 10): Particle => {
      const colorPrefix = colors[Math.floor(Math.random() * colors.length)];
      const opacity = Math.random() * 0.4 + 0.1;
      return {
        x: Math.random() * width,
        y: yPos,
        size: Math.random() * 4 + 1.5,
        speedY: -(Math.random() * 1.5 + 0.5),
        speedX: (Math.random() - 0.5) * 0.5,
        color: colorPrefix,
        opacity: opacity,
        fadeSpeed: (Math.random() - 0.5) * 0.005,
      };
    };

    // Initialize particles
    for (let i = 0; i < 35; i++) {
      particles.push(createParticle(Math.random() * height));
    }

    let animationId: number;
    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speedY;
        p.x += p.speedX;

        // Apply a slight oscillation
        p.x += Math.sin(p.y * 0.01) * 0.2;

        // Slowly drift opacity
        p.opacity += p.fadeSpeed;
        if (p.opacity > 0.6 || p.opacity < 0.1) {
          p.fadeSpeed = -p.fadeSpeed;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${Math.max(0, Math.min(1, p.opacity))})`;
        ctx.shadowBlur = p.size * 2;
        ctx.shadowColor = p.color.includes('124') ? '#7C4DFF' : p.color.includes('229') ? '#00E5FF' : '#3ef0a2';
        ctx.fill();

        // Reset particle if it goes off top or sides
        if (p.y < -10 || p.x < -10 || p.x > width + 10) {
          particles[i] = createParticle();
        }
      }

      ctx.shadowBlur = 0; // reset shadow
      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="particles-canvas" />;
}
