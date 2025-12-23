import { useParams } from "react-router";
import { useEffect, useRef, useState } from "react";

export default function Detail() {
  const { id } = useParams();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stats, setStats] = useState({ fps: 0, particles: 0, timers: 0 });
  const animationRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Resize canvas to fill container
    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Particle system for GPU stress
    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      life: number;
      maxLife: number;
    }

    const particles: Particle[] = [];
    const PARTICLE_COUNT = 500;
    const colors = ["#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#ffeaa7", "#dfe6e9", "#fd79a8", "#a29bfe"];

    // Initialize particles
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        radius: Math.random() * 8 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: Math.random() * 100,
        maxLife: 100 + Math.random() * 100,
      });
    }

    // Create multiple timers to simulate timer stress
    const TIMER_COUNT = 50;
    for (let i = 0; i < TIMER_COUNT; i++) {
      const timerId = window.setInterval(() => {
        // Simulate some computation
        let sum = 0;
        for (let j = 0; j < 1000; j++) {
          sum += Math.sin(j) * Math.cos(j);
        }
      }, 10 + Math.random() * 50);
      timersRef.current.push(timerId);
    }

    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTime = 0;
    let currentFps = 0;

    // Animation loop with heavy GPU work
    const animate = (time: number) => {
      const deltaTime = time - lastTime;
      lastTime = time;
      frameCount++;
      fpsTime += deltaTime;

      if (fpsTime >= 1000) {
        currentFps = Math.round((frameCount * 1000) / fpsTime);
        frameCount = 0;
        fpsTime = 0;
        setStats({ fps: currentFps, particles: particles.length, timers: TIMER_COUNT });
      }

      const width = canvas.offsetWidth;
      const height = canvas.offsetHeight;

      // Clear with gradient (GPU intensive)
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, `hsl(${(time * 0.02) % 360}, 70%, 20%)`);
      gradient.addColorStop(0.5, `hsl(${(time * 0.02 + 120) % 360}, 70%, 15%)`);
      gradient.addColorStop(1, `hsl(${(time * 0.02 + 240) % 360}, 70%, 20%)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Update and draw particles with blur effect (GPU intensive)
      ctx.shadowBlur = 15;
      for (const p of particles) {
        // Update position
        p.x += p.vx;
        p.y += p.vy;
        p.life++;

        // Bounce off walls
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        // Reset if life exceeded
        if (p.life > p.maxLife) {
          p.x = Math.random() * width;
          p.y = Math.random() * height;
          p.life = 0;
        }

        // Draw with glow effect
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Draw connecting lines to nearby particles (very GPU intensive)
        ctx.shadowBlur = 0;
        for (const other of particles) {
          const dx = p.x - other.x;
          const dy = p.y - other.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 80 && dist > 0) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(other.x, other.y);
            ctx.strokeStyle = `rgba(255,255,255,${0.15 * (1 - dist / 80)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
        ctx.shadowBlur = 15;
      }

      // Draw some rotating shapes (additional GPU load)
      ctx.shadowBlur = 20;
      for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.translate(width / 2, height / 2);
        ctx.rotate((time * 0.001 * (i + 1)) + (i * Math.PI / 5));
        ctx.shadowColor = colors[i % colors.length];
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.3;
        ctx.fillRect(-100 - i * 20, -10, 200 + i * 40, 20);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Heavy computation in the render loop
      let heavyCalc = 0;
      for (let i = 0; i < 5000; i++) {
        heavyCalc += Math.sin(i * time * 0.0001) * Math.cos(i * 0.001);
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationRef.current);
      timersRef.current.forEach((id) => clearInterval(id));
      timersRef.current = [];
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  const viewportStyles: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    background: "var(--app-bg, #f6f6f6)",
  };

  const paperStyles: React.CSSProperties = {
    width: "100%",
    height: "100%",
    borderRadius: 0,
    overflow: "hidden",
    background: "#000",
    boxShadow: "none",
    position: "relative",
  };

  const statsStyles: React.CSSProperties = {
    position: "absolute",
    top: 16,
    left: 16,
    background: "rgba(0,0,0,0.7)",
    color: "#fff",
    padding: "12px 16px",
    borderRadius: 8,
    fontSize: 14,
    fontFamily: "monospace",
    zIndex: 10,
  };

  return (
    <div style={viewportStyles}>
      <div style={paperStyles}>
        <div style={statsStyles}>
          <div style={{ marginBottom: 8, fontWeight: "bold", color: "#4ecdc4" }}>
            🔥 Heavy Load Simulation
          </div>
          <div>ID: {id}</div>
          <div>FPS: {stats.fps}</div>
          <div>Particles: {stats.particles}</div>
          <div>Active Timers: {stats.timers}</div>
        </div>
        <canvas
          ref={canvasRef}
          style={{
            width: "100%",
            height: "100%",
            display: "block",
          }}
        />
      </div>
    </div>
  );
}


