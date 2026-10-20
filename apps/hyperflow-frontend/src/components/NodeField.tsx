import { useEffect, useRef } from "react";

type Vertex3D = {
  x: number;
  y: number;
  z: number;
};

type Triangle = [number, number, number];

/**
 * Static 3D Low-Poly Architectural Shaded Facets Background
 * Fixed (non-moving), subtle 3D low-poly landscape with multi-tone delicate grayscale facet shades:
 * pure white, very light gray, medium light gray, and slightly deeper soft gray, plus clean light outlines.
 */
export function NodeField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderStaticMesh = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Deterministic pseudo-random seed so facets stay consistently beautiful
      let seed = 108;
      const pseudoRandom = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };

      const facetSize = Math.max(90, Math.min(w, h) / 7);
      const cols = Math.ceil((w * 1.6) / facetSize) + 3;
      const rows = Math.ceil((h * 1.6) / facetSize) + 3;

      const startX = -((cols - 1) * facetSize) / 2;
      const startY = -((rows - 1) * facetSize) / 2;

      const vertices: Vertex3D[] = [];
      const triangles: Triangle[] = [];

      // 1. Generate fixed 3D topographical vertices with natural geometric hills & valleys
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jitterX = (pseudoRandom() - 0.5) * (facetSize * 0.48);
          const jitterY = (pseudoRandom() - 0.5) * (facetSize * 0.48);

          // Natural 3D topographical elevation wave
          const wave1 = Math.sin((c / cols) * Math.PI * 2.5) * 80;
          const wave2 = Math.cos((r / rows) * Math.PI * 2) * 75;
          const jitterZ = wave1 + wave2 + (pseudoRandom() - 0.5) * 90;

          vertices.push({
            x: startX + c * facetSize + jitterX,
            y: startY + r * facetSize + jitterY,
            z: jitterZ,
          });
        }
      }

      // 2. Generate triangular facets
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const i1 = r * cols + c;
          const i2 = r * cols + (c + 1);
          const i3 = (r + 1) * cols + c;
          const i4 = (r + 1) * cols + (c + 1);

          if ((r + c) % 2 === 0) {
            triangles.push([i1, i2, i4]);
            triangles.push([i1, i4, i3]);
          } else {
            triangles.push([i1, i2, i3]);
            triangles.push([i2, i4, i3]);
          }
        }
      }

      const isDark = document.documentElement.classList.contains("dark");
      const fov = 580; // More zoom in
      const halfW = w / 2;
      const halfH = h / 2;

      // Simulated directional light vector from top-left (classic 3D architectural lighting)
      const lightDir = { x: 0.5, y: -0.6, z: 0.65 };
      const lightLen = Math.hypot(lightDir.x, lightDir.y, lightDir.z);
      lightDir.x /= lightLen;
      lightDir.y /= lightLen;
      lightDir.z /= lightLen;

      // Project vertices to 2D
      const projected = vertices.map((v) => {
        const curZ = v.z + 220; // More zoom in
        const perspective = fov / (fov + curZ);
        const px = halfW + v.x * perspective;
        const py = halfH + v.y * perspective;
        return { px, py, z: curZ, perspective, raw: v };
      });

      // Calculate triangle normals and surface brightness
      const renderedTriangles = triangles.map(([a, b, c]) => {
        const p1 = projected[a]!;
        const p2 = projected[b]!;
        const p3 = projected[c]!;

        // 3D vector cross product for face normal
        const ux = p2.raw.x - p1.raw.x;
        const uy = p2.raw.y - p1.raw.y;
        const uz = p2.raw.z - p1.raw.z;

        const vx = p3.raw.x - p1.raw.x;
        const vy = p3.raw.y - p1.raw.y;
        const vz = p3.raw.z - p1.raw.z;

        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const normLen = Math.hypot(nx, ny, nz) || 1;
        nx /= normLen;
        ny /= normLen;
        nz /= normLen;

        // Dot product with directional light -> diffuse brightness (0.0 to 1.0)
        const dot = Math.max(0, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z);
        const avgZ = (p1.z + p2.z + p3.z) / 3;

        return { p1, p2, p3, dot, avgZ };
      });

      // Sort triangles back-to-front for proper 3D layering
      renderedTriangles.sort((t1, t2) => t2.avgZ - t1.avgZ);

      ctx.lineJoin = "round";

      for (const { p1, p2, p3, dot } of renderedTriangles) {
        const minX = Math.min(p1.px, p2.px, p3.px);
        const maxX = Math.max(p1.px, p2.px, p3.px);
        const minY = Math.min(p1.py, p2.py, p3.py);
        const maxY = Math.max(p1.py, p2.py, p3.py);

        if (maxX < -60 || minX > w + 60 || maxY < -60 || minY > h + 60) {
          continue;
        }

        /**
         * Multi-tone grayscale shades as requested:
         * - Pure white highlights (dot > 0.75)
         * - Very light gray (dot > 0.50)
         * - Medium light gray (dot > 0.28)
         * - Subtle soft deeper gray (shadow facets)
         */
        let fillColor: string;
        let outlineColor: string;

        if (isDark) {
          // Dark theme shades - darker tones
          if (dot > 0.72) {
            // Pure white soft highlight
            fillColor = "rgba(255, 255, 255, 0.08)";
            outlineColor = "rgba(255, 255, 255, 0.22)";
          } else if (dot > 0.48) {
            // Very light gray
            fillColor = "rgba(235, 240, 248, 0.055)";
            outlineColor = "rgba(220, 230, 242, 0.16)";
          } else if (dot > 0.25) {
            // Thoda more light gray
            fillColor = "rgba(180, 195, 215, 0.038)";
            outlineColor = "rgba(180, 195, 215, 0.12)";
          } else {
            // Thoda dark gray (light me hi)
            fillColor = "rgba(120, 135, 155, 0.025)";
            outlineColor = "rgba(140, 155, 175, 0.09)";
          }
        } else {
          // Light theme shades - darker tones
          if (dot > 0.72) {
            // Pure white facet highlight
            fillColor = "rgba(245, 245, 250, 0.70)";
            outlineColor = "rgba(120, 130, 145, 0.28)";
          } else if (dot > 0.48) {
            // Very light gray
            fillColor = "rgba(228, 232, 238, 0.55)";
            outlineColor = "rgba(100, 112, 128, 0.24)";
          } else if (dot > 0.25) {
            // Thoda more dark gray
            fillColor = "rgba(210, 216, 225, 0.45)";
            outlineColor = "rgba(85, 100, 120, 0.20)";
          } else {
            // Dark gray
            fillColor = "rgba(195, 202, 212, 0.38)";
            outlineColor = "rgba(70, 85, 105, 0.18)";
          }
        }

        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        ctx.lineTo(p2.px, p2.py);
        ctx.lineTo(p3.px, p3.py);
        ctx.closePath();

        // 1. Shaded facet fill
        ctx.fillStyle = fillColor;
        ctx.fill();

        // 2. Delicate light outline stroke
        ctx.lineWidth = 0.65;
        ctx.strokeStyle = outlineColor;
        ctx.stroke();
      }
    };

    renderStaticMesh();

    const handleResize = () => {
      renderStaticMesh();
    };

    // Responsive re-render on dark/light mode toggle
    const observer = new MutationObserver(() => {
      renderStaticMesh();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10" />;
}
