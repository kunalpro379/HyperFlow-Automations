import React, { useEffect, useRef } from "react";

/**
 * 3D Low-Poly Architectural Shaded Facets Background (from Hyperflow website)
 * Renders an elegant, subtle 3D low-poly faceted landscape across the background
 * behind welcome views, auth modals, and dashboards.
 */
export default function LowPolyBackground({ isDark = false, className = "", style = {} }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderStaticMesh = () => {
      const parent = canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Deterministic pseudo-random seed
      let seed = 108;
      const pseudoRandom = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
      };

      const facetSize = Math.max(130, Math.min(w, h) / 4.6);
      const cols = Math.ceil((w * 1.35) / facetSize) + 2;
      const rows = Math.ceil((h * 1.35) / facetSize) + 2;

      const startX = -((cols - 1) * facetSize) / 2;
      const startY = -((rows - 1) * facetSize) / 2;

      const vertices = [];
      const triangles = [];

      // 1. Generate fixed 3D topographical vertices
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const jitterX = (pseudoRandom() - 0.5) * (facetSize * 0.48);
          const jitterY = (pseudoRandom() - 0.5) * (facetSize * 0.48);

          // 3D elevation wave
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

      const fov = 750;
      const halfW = w / 2;
      const halfH = h / 2;

      // Simulated directional light vector (classic 3D architectural top-left illumination)
      const lightDir = { x: 0.5, y: -0.6, z: 0.65 };
      const lightLen = Math.hypot(lightDir.x, lightDir.y, lightDir.z);
      lightDir.x /= lightLen;
      lightDir.y /= lightLen;
      lightDir.z /= lightLen;

      // Project vertices to 2D
      const projected = vertices.map((v) => {
        const curZ = v.z + 260;
        const perspective = fov / (fov + curZ);
        const px = halfW + v.x * perspective;
        const py = halfH + v.y * perspective;
        return { px, py, z: curZ, perspective, raw: v };
      });

      // Calculate triangle normals and surface brightness
      const renderedTriangles = triangles.map(([a, b, c]) => {
        const p1 = projected[a];
        const p2 = projected[b];
        const p3 = projected[c];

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

        const dot = Math.max(0, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z);
        const avgZ = (p1.z + p2.z + p3.z) / 3;

        return { p1, p2, p3, dot, avgZ };
      });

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

        let fillColor;
        let outlineColor;

        if (isDark) {
          if (dot > 0.72) {
            fillColor = "rgba(255, 255, 255, 0.055)";
            outlineColor = "rgba(255, 255, 255, 0.16)";
          } else if (dot > 0.48) {
            fillColor = "rgba(235, 240, 248, 0.038)";
            outlineColor = "rgba(220, 230, 242, 0.12)";
          } else if (dot > 0.25) {
            fillColor = "rgba(180, 195, 215, 0.024)";
            outlineColor = "rgba(180, 195, 215, 0.09)";
          } else {
            fillColor = "rgba(120, 135, 155, 0.015)";
            outlineColor = "rgba(140, 155, 175, 0.07)";
          }
        } else {
          // Precise light theme architectural facet shades
          if (dot > 0.72) {
            fillColor = "rgba(255, 255, 255, 0.92)";
            outlineColor = "rgba(160, 175, 195, 0.32)";
          } else if (dot > 0.48) {
            fillColor = "rgba(244, 247, 250, 0.78)";
            outlineColor = "rgba(140, 155, 175, 0.28)";
          } else if (dot > 0.25) {
            fillColor = "rgba(232, 238, 245, 0.68)";
            outlineColor = "rgba(120, 138, 160, 0.22)";
          } else {
            fillColor = "rgba(220, 228, 238, 0.58)";
            outlineColor = "rgba(100, 120, 145, 0.18)";
          }
        }

        ctx.beginPath();
        ctx.moveTo(p1.px, p1.py);
        ctx.lineTo(p2.px, p2.py);
        ctx.lineTo(p3.px, p3.py);
        ctx.closePath();

        ctx.fillStyle = fillColor;
        ctx.fill();

        ctx.lineWidth = 0.75;
        ctx.strokeStyle = outlineColor;
        ctx.stroke();
      }
    };

    renderStaticMesh();

    const handleResize = () => {
      renderStaticMesh();
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isDark]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={className}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
        ...style,
      }}
    />
  );
}
