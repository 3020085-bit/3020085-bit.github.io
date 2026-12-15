import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const POINTS_URL = '/portrait/me-3d-points.bin';

interface Me3DProps {
  className?: string;
  fallbackSrc: string;
}

function makeDotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.72, 'rgba(255,255,255,0.4)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeStageTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(255,255,255,0.82)');
    gradient.addColorStop(0.28, 'rgba(255,255,255,0.44)');
    gradient.addColorStop(0.64, 'rgba(255,255,255,0.12)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function srgbToLinear(value: number) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export default function Me3D({ className = '', fallbackSrc }: Me3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFailed(true);
      return;
    }

    let disposed = false;
    let lastFrameTime = performance.now();
    const disposables: Array<{ dispose: () => void }> = [];
    const controller = new AbortController();

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 0.05, 4.2);
    camera.lookAt(0, 0.02, 0);

    const figure = new THREE.Group();
    scene.add(figure);

    const stage = new THREE.Group();
    stage.position.y = -1.155;
    scene.add(stage);

    const stageTexture = makeStageTexture();
    disposables.push(stageTexture);
    const stageGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.9, 2.9),
      new THREE.MeshBasicMaterial({
        map: stageTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    stageGlow.rotation.x = -Math.PI / 2;
    stage.add(stageGlow);
    disposables.push(stageGlow.geometry, stageGlow.material as THREE.Material);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.56, 64),
      new THREE.MeshBasicMaterial({
        color: 0x1b0f0a,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    stage.add(shadow);
    disposables.push(shadow.geometry, shadow.material as THREE.Material);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerRingMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.724, 96), ringMaterial);
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 0.952, 96),
      outerRingMaterial,
    );
    [ring, outerRing].forEach((mesh) => {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.004;
      stage.add(mesh);
    });
    disposables.push(ring.geometry, outerRing.geometry, ringMaterial, outerRingMaterial);

    // Three little orbiting markers make the circular stage read as 3D.
    const markerMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
    });
    const markerGeometry = new THREE.SphereGeometry(0.012, 10, 10);
    const markers = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const marker = new THREE.Mesh(markerGeometry, markerMaterial);
      const angle = (i / 3) * Math.PI * 2;
      marker.position.set(Math.cos(angle) * 0.84, 0.008, Math.sin(angle) * 0.84);
      markers.add(marker);
    }
    stage.add(markers);
    disposables.push(markerGeometry, markerMaterial);

    // Load the baked point cloud produced from the figurine portrait. The
    // first `glowCount` points are the silhouette subset used for the glow.
    fetch(POINTS_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load 3D portrait (${response.status})`);
        return response.arrayBuffer();
      })
      .then((buffer) => {
        if (disposed) return;
        const view = new DataView(buffer);
        const count = view.getUint32(0, true);
        // Edge points come first in the baked cloud. The glow layer only draws
        // that prefix because interior glow is covered by the main points.
        const glowCount = view.getUint32(4, true);
        const headerBytes = 12;
        const colorOffset = headerBytes + count * 3 * Float32Array.BYTES_PER_ELEMENT;
        const positions = new Float32Array(buffer, headerBytes, count * 3);
        const colorBytes = new Uint8Array(buffer, colorOffset, count * 3);
        const colors = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i += 1) {
          colors[i] = srgbToLinear(colorBytes[i] / 255);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.computeBoundingSphere();
        const glowGeometry = new THREE.BufferGeometry();
        glowGeometry.setAttribute(
          'position',
          new THREE.BufferAttribute(positions.slice(0, glowCount * 3), 3),
        );
        glowGeometry.setAttribute(
          'color',
          new THREE.BufferAttribute(colors.slice(0, glowCount * 3), 3),
        );
        glowGeometry.computeBoundingSphere();
        const dotTexture = makeDotTexture();
        const mainMaterial = new THREE.PointsMaterial({
          size: 0.0165,
          map: dotTexture,
          vertexColors: true,
          transparent: false,
          opacity: 1,
          alphaTest: 0.14,
          depthWrite: true,
          sizeAttenuation: true,
        });
        const glowMaterial = new THREE.PointsMaterial({
          size: 0.04,
          map: dotTexture,
          vertexColors: true,
          transparent: true,
          opacity: 0.045,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          sizeAttenuation: true,
        });
        const points = new THREE.Points(geometry, mainMaterial);
        const glowPoints = new THREE.Points(glowGeometry, glowMaterial);
        glowPoints.renderOrder = -1;
        figure.add(glowPoints, points);
        disposables.push(geometry, glowGeometry, dotTexture, mainMaterial, glowMaterial);
        if (!disposed) setReady(true);
      })
      .catch((error: unknown) => {
        if (disposed || (error instanceof DOMException && error.name === 'AbortError')) return;
        setFailed(true);
      });

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    const target = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / window.innerWidth - 0.5) * 2;
      target.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let elapsed = 0;
    let animationFrameId = 0;
    let running = false;
    let inView = true;
    let pageVisible = document.visibilityState === 'visible';

    const frame = (now: number) => {
      if (disposed || !inView || !pageVisible) {
        running = false;
        return;
      }

      const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      elapsed += delta;

      pointer.x += (target.x - pointer.x) * 0.04;
      pointer.y += (target.y - pointer.y) * 0.04;

      figure.rotation.y = 0.1 + Math.sin(elapsed * 0.42) * 0.22 + pointer.x * 0.2;
      figure.rotation.x = Math.sin(elapsed * 0.33) * 0.018 + pointer.y * 0.075;
      figure.position.y = Math.sin(elapsed * 0.72) * 0.018;

      markers.rotation.y = elapsed * 0.18;
      stageGlow.material.opacity = 0.52 + Math.sin(elapsed * 1.2) * 0.06;
      renderer.render(scene, camera);
      animationFrameId = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (disposed || running || !inView || !pageVisible) return;
      running = true;
      lastFrameTime = performance.now();
      animationFrameId = window.requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      window.cancelAnimationFrame(animationFrameId);
    };

    const updateVisibility = () => {
      if (inView && pageVisible) start();
      else stop();
    };

    // Only spin the render loop while the 3D stage is actually on screen and
    // the tab is visible. Off-screen/hidden work is skipped entirely.
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        updateVisibility();
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(container);
    const onVisibilityChange = () => {
      pageVisible = document.visibilityState === 'visible';
      updateVisibility();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    start();

    return () => {
      disposed = true;
      controller.abort();
      window.cancelAnimationFrame(animationFrameId);
      observer.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      {failed ? (
        <img
          src={fallbackSrc}
          alt="3D-styled TOONHUB figurine of you"
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
        />
      ) : (
        <>
          <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />
          {!ready && (
            <div className="absolute inset-x-0 bottom-[14%] flex items-center justify-center">
              <span
                className="text-[9px] font-semibold uppercase text-white/70"
                style={{ letterSpacing: '0.2em' }}
              >
                Building 3D
              </span>
            </div>
          )}
        </>
      )}
      <span className="sr-only">
        A live, slowly rotating 3D point-cloud figurine of you. Move your pointer to turn it.
      </span>
    </div>
  );
}
