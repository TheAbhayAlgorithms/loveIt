'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LANGUAGES } from '@/data/languages';

export const TOTAL_STRANDS = 22000;
const STEM_STRANDS = 900;
const LEAF_STRANDS = 800;

const GLSL_SHAPE = `
uniform float uBloom;
vec3 shape(float kind, vec4 P, float u, float v){
  if(kind<.5){
    float a=P.x, k=P.y, len=P.z, half_=P.w;
    float o=smoothstep(0.,1.,clamp(uBloom*1.5-(1.-k)*.5,0.,1.));
    float t0=mix(.55+.3*k, .12+1.05*k*k+.15*k, o);
    float t1=mix(-.65, -.55+2.5*k*k, o);
    float vv=v*(1.-.2*u*u*u*u);
    float d=t1-t0; if(abs(d)<.001) d=.001;
    float r=.08+len*(cos(t0)-cos(t0+d*vv))/d;
    float y=len*(sin(t0+d*vv)-sin(t0))/d;
    float w=half_*(.25+.75*sin(min(vv*1.25,1.)*1.5708));
    float ang=a+u*w;
    y+=u*u*vv*.16 + sin(u*5.+a*3.)*.05*vv*vv*o;
    r+=u*.07*vv;
    return vec3(cos(ang)*r, y+(1.-k)*.3, sin(ang)*r);
  }
  if(kind<1.5){
    float ang=u*3.14159, y=-v*4.4;
    return vec3(cos(ang)*.085+sin(v*3.)*.12, y+.03, sin(ang)*.085);
  }
  float a=P.x, w=sin(v*3.14159)*(1.-v*.35)*.48;
  float r=v*1.6, side=u*w;
  return vec3(cos(a)*r-sin(a)*side+sin((-P.y/4.4)*3.)*.12,
              P.y+v*.85-v*v*.45+abs(u)*w*.35,
              sin(a)*r+cos(a)*side);
}`;

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function shapeJS(
  kind: number,
  P: ArrayLike<number>,
  u: number,
  v: number,
  uBloom: number,
  out: THREE.Vector3
) {
  if (kind === 0) {
    const a = P[0];
    const k = P[1];
    const len = P[2];
    const half = P[3];
    let o = clamp(uBloom * 1.5 - (1 - k) * 0.5);
    o = o * o * (3 - 2 * o);
    const mix = (x: number, y: number) => x + (y - x) * o;
    const t0 = mix(0.55 + 0.3 * k, 0.12 + 1.05 * k * k + 0.15 * k);
    const d = mix(-0.65, -0.55 + 2.5 * k * k) - t0 || 0.001;
    const vv = v * (1 - 0.2 * u ** 4);
    const r =
      0.08 +
      (len * (Math.cos(t0) - Math.cos(t0 + d * vv))) / d +
      u * 0.07 * vv;
    const y =
      (len * (Math.sin(t0 + d * vv) - Math.sin(t0))) / d +
      u * u * vv * 0.16 +
      Math.sin(u * 5 + a * 3) * 0.05 * vv * vv * o;
    const ang =
      a + u * half * (0.25 + 0.75 * Math.sin(Math.min(vv * 1.25, 1) * 1.5708));
    return out.set(Math.cos(ang) * r, y + (1 - k) * 0.3, Math.sin(ang) * r);
  }
  if (kind === 1) {
    return out.set(
      Math.cos(u * Math.PI) * 0.085 + Math.sin(v * 3) * 0.12,
      -v * 4.4 + 0.03,
      Math.sin(u * Math.PI) * 0.085
    );
  }
  const a = P[0];
  const h = P[1];
  const w = Math.sin(v * Math.PI) * (1 - v * 0.35) * 0.48;
  const r = v * 1.6;
  const s = u * w;
  return out.set(
    Math.cos(a) * r - Math.sin(a) * s + Math.sin((-h / 4.4) * 3) * 0.12,
    h + v * 0.85 - v * v * 0.45 + Math.abs(u) * w * 0.35,
    Math.sin(a) * r + Math.cos(a) * s
  );
}

export interface RoseCanvasProps {
  bloom: number;
  isManualBloom: boolean;
  autoRotate: boolean;
  selectedLanguage: number;
  replayTrigger: number;
  onTapLanguage: (index: number) => void;
  onProgress: (count: number, bloom: number) => void;
}

export default function RoseCanvas({
  bloom,
  isManualBloom,
  autoRotate,
  selectedLanguage,
  replayTrigger,
  onTapLanguage,
  onProgress,
}: RoseCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    bloom,
    isManualBloom,
    autoRotate,
    selectedLanguage,
    onTapLanguage,
    onProgress,
  });
  stateRef.current = {
    bloom,
    isManualBloom,
    autoRotate,
    selectedLanguage,
    onTapLanguage,
    onProgress,
  };

  const sceneActionsRef = useRef<{
    replay: () => void;
    setBloom: (v: number) => void;
    setSelected: (v: number) => void;
    setAutoRotate: (v: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ---------- text atlas ----------
    const CW = 1024;
    const CH = 64;
    const COLS = 2;
    const ROWS = Math.ceil(LANGUAGES.length / COLS);
    const atlas = document.createElement('canvas');
    atlas.width = CW * COLS;
    atlas.height = CH * ROWS;
    const g = atlas.getContext('2d');
    const widths: number[] = [];

    if (g) {
      g.font = '600 42px system-ui, "Noto Sans", sans-serif';
      g.fillStyle = '#ffffff';
      g.textBaseline = 'middle';
      LANGUAGES.forEach((l, i) => {
        const x = (i % COLS) * CW;
        const y = Math.floor(i / COLS) * CH;
        g.fillText(l[1], x + 4, y + CH / 2, CW - 8);
        widths.push(Math.min(CW, g.measureText(l[1]).width + 16));
      });
    } else {
      LANGUAGES.forEach(() => widths.push(CW * 0.5));
    }

    const tex = new THREE.CanvasTexture(atlas);
    tex.anisotropy = 8;

    // ---------- scene ----------
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070205');

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = stateRef.current.autoRotate;
    controls.autoRotateSpeed = 0.8;
    controls.minDistance = 0.6;
    controls.maxDistance = 25;
    controls.zoomToCursor = true;

    const home = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = Math.max(0.4, w / h);
      const d = Math.max(9.2, 6.8 / aspect);
      // Slight downward target lifts the rose above the bottom HUD bar
      controls.target.set(0, -1.15, 0);
      camera.position.set(0, -1.15 + d * 0.52, d * 0.85);
      controls.update();
    };

    const resize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    window.addEventListener('resize', resize);
    resize();
    home();

    // ---------- petals ----------
    const petals: [number, number, number, number][] = [];
    [3, 3, 4, 5, 5, 6, 7].forEach((n, k) => {
      const t = k / 6;
      for (let i = 0; i < n; i++) {
        petals.push([
          (i / n) * Math.PI * 2 + k * 2.4,
          t,
          0.8 + t * 1.15,
          (Math.PI / n) * (1.3 - 0.1 * t),
        ]);
      }
    });

    // ---------- 22,000 strands ----------
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const aP = new Float32Array(TOTAL_STRANDS * 4);
    const aS = new Float32Array(TOTAL_STRANDS * 4);
    const aM = new Float32Array(TOTAL_STRANDS * 4);
    const H = 0.038;
    const area = petals.map((p) => p[2] * p[2] * p[3]);
    const sum = area.reduce((a, b) => a + b, 0);
    const nPetal = TOTAL_STRANDS - STEM_STRANDS - LEAF_STRANDS * 2;
    let n = 0;

    const add = (
      kind: number,
      P: [number, number, number, number],
      count: number,
      len: number,
      hu: number
    ) => {
      for (let i = 0; i < count; i++, n++) {
        const lang = n % LANGUAGES.length;
        const world = (H * widths[lang]) / CH;
        const dv = Math.min(0.6, world / len);
        const u = ((i * 0.618034) % 1) * 2 - 1;
        const v = ((i + 0.5) / count) * (1.02 - dv * 0.6) + (rnd() - 0.5) * 0.1;
        aP.set(P, n * 4);
        aS.set([u, Math.max(0, Math.min(1 - dv, v)), dv, hu], n * 4);
        aM.set([lang, kind, rnd(), widths[lang] / CW], n * 4);
      }
    };

    let used = 0;
    petals.forEach((p, i) => {
      const c =
        i === petals.length - 1
          ? nPetal - used
          : Math.round((nPetal * area[i]) / sum);
      used += c;
      add(0, p, c, p[2], H / (p[2] * p[3] * 0.7));
    });
    add(1, [0, 0, 0, 0], STEM_STRANDS, 4.4, 0.12);
    const leaves: [number, number, number, number][] = [
      [0.4, -2.6, 0, 0],
      [3.4, -3.1, 0, 0],
    ];
    leaves.forEach((p) => add(2, p, LEAF_STRANDS, 1.7, 0.07));

    const geo = new THREE.InstancedBufferGeometry();
    const plane = new THREE.PlaneGeometry(1, 1, 8, 1);
    plane.translate(0.5, 0, 0);
    geo.index = plane.index;
    geo.setAttribute('position', plane.attributes.position);
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4));
    geo.setAttribute('aS', new THREE.InstancedBufferAttribute(aS, 4));
    geo.setAttribute('aM', new THREE.InstancedBufferAttribute(aM, 4));
    geo.instanceCount = TOTAL_STRANDS;

    const uniforms = {
      uBloom: { value: 0 },
      uIn: { value: 0 },
      uSel: { value: stateRef.current.selectedLanguage },
      uTime: { value: 0 },
      uMap: { value: tex },
      uGrid: { value: new THREE.Vector2(COLS, ROWS) },
    };

    const textMaterial = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      transparent: true,
      vertexShader: `
        attribute vec4 aP,aS,aM; uniform float uIn,uTime,uSel; uniform vec2 uGrid;
        varying vec2 vUv; varying vec3 vCol;
        ${GLSL_SHAPE}
        void main(){
          float x=position.x;
          float u=clamp(aS.x+position.y*aS.w,-1.,1.);
          vec3 p=shape(aM.y,aP,u,aS.y+x*aS.z);

          // Staggered botanical assembly: stem & leaves frame first, then petals weave in
          float order = aM.y < .5 ? (.18 + (1. - aP.y) * .32 + aM.z * .35) : (aM.z * .42);
          float t = clamp(uIn * 1.85 - order, 0., 1.);
          float tx = clamp(t * 1.18 - x * .18, 0., 1.);
          tx = tx * tx * (3. - 2. * tx);

          // Opposing paired spirals so adjacent words curve in and merge to frame the rose
          float pairSign = mod(floor(aM.x), 2.) * 2. - 1.;
          float inv = 1. - tx;
          float swirl = inv * inv * (3.2 * pairSign + sin(aM.z * 23.7 + uTime * .8) * 1.1);
          float cs = cos(swirl), sn = sin(swirl);

          float radialExpand = 1. + inv * inv * (2.2 + aM.z * 2.4);
          vec3 q = vec3(p.x * radialExpand, p.y, p.z * radialExpand);
          vec3 spiraled = vec3(q.x * cs - q.z * sn,
                               q.y + inv * inv * (aM.y < .5 ? (1.5 - aM.z * 2.8) : (-1.6 + aM.z * 1.8)),
                               q.x * sn + q.z * cs);
          // Subtle ribbon wave along each phrase as it weaves into place
          spiraled.y += sin(x * 3.14159 + aM.z * 12. + uTime * 2.5) * inv * .28;
          p = mix(spiraled, p, tx);

          float col=mod(aM.x,uGrid.x), row=floor(aM.x/uGrid.x);
          vUv=vec2((col+x*aM.w)/uGrid.x, 1.-(row+.5-position.y)/uGrid.y);
          vec3 base = aM.y<.5 ? mix(vec3(.86,.24,.52),vec3(1.,.72,.85),aS.y*.8+aM.z*.3)
                              : mix(vec3(.12,.42,.28),vec3(.45,.78,.55),aM.z);
          // Soft warm shimmer as pairs merge into the rose
          float mergeGlow = sin(tx * 3.14159) * (1. - tx * .35);
          base = mix(base, vec3(1., .86, .92), mergeGlow * .55);
          if(uSel>-.5) base = abs(aM.x-uSel)<.5 ? vec3(1.,.93,.6) : base*.18;
          vCol=base;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `
        uniform sampler2D uMap; varying vec2 vUv; varying vec3 vCol;
        void main(){
          float a=texture2D(uMap,vUv).a;
          if(a<.2) discard;
          gl_FragColor=vec4(vCol,a);
        }`,
    });

    const text = new THREE.Mesh(geo, textMaterial);
    text.frustumCulled = false;
    scene.add(text);

    const backingMeshes: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>[] = [];
    const addBacking = (
      kind: number,
      P: [number, number, number, number],
      color: string
    ) => {
      const bGeo = new THREE.PlaneGeometry(1, 1, 24, 24);
      const bMat = new THREE.ShaderMaterial({
        uniforms: {
          uBloom: uniforms.uBloom,
          uIn: uniforms.uIn,
          uP: { value: new THREE.Vector4(...P) },
          uC: { value: new THREE.Color(color) },
        },
        side: THREE.DoubleSide,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: 2,
        polygonOffsetUnits: 4,
        vertexShader: `uniform vec4 uP; varying float vV,vU; ${GLSL_SHAPE}
          void main(){ vV=position.y+.5; vU=position.x*2.;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(shape(${kind}.,uP,position.x*2.,vV),1.); }`,
        fragmentShader: `uniform vec3 uC; uniform float uIn; varying float vV,vU;
          void main(){ float rim=max(smoothstep(.86,1.,vV),smoothstep(.88,1.,abs(vU))*vV);
            vec3 c=mix(uC*(.35+1.1*vV*vV), ${kind}.<1. ? vec3(.95,.45,.66) : uC*2.5, rim*.8);
            gl_FragColor=vec4(c, smoothstep(.68,1.,uIn)*.96); }`,
      });
      const mesh = new THREE.Mesh(bGeo, bMat);
      mesh.frustumCulled = false;
      mesh.renderOrder = -1;
      scene.add(mesh);
      backingMeshes.push(mesh);
    };

    petals.forEach((p) => addBacking(0, p, '#46081f'));
    addBacking(1, [0, 0, 0, 0], '#0d2a1b');
    leaves.forEach((p) => addBacking(2, p, '#0d2a1b'));

    // ---------- tap to read ----------
    let down: [number, number] | null = null;
    const el = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      down = e.isPrimary ? [e.clientX, e.clientY] : null;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) {
        return;
      }
      const rect = el.getBoundingClientRect();
      const q = new THREE.Vector3();
      let best = -1;
      let depth = 2;
      let near = 14;
      const curBloom = uniforms.uBloom.value;

      for (let i = 0; i < TOTAL_STRANDS; i++) {
        shapeJS(
          aM[i * 4 + 1],
          aP.subarray(i * 4, i * 4 + 4),
          aS[i * 4],
          aS[i * 4 + 1] + aS[i * 4 + 2] / 2,
          curBloom,
          q
        ).project(camera);

        const sx = rect.left + ((q.x + 1) / 2) * rect.width;
        const sy = rect.top + ((1 - q.y) / 2) * rect.height;
        const d = Math.hypot(sx - e.clientX, sy - e.clientY);

        if (
          q.z < 1 &&
          d < 14 &&
          (q.z < depth - 0.0015 || (q.z < depth + 0.0015 && d < near))
        ) {
          best = i;
          depth = q.z;
          near = d;
        }
      }

      if (best >= 0) {
        stateRef.current.onTapLanguage(aM[best * 4]);
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointerup', onPointerUp);

    // ---------- animation loop ----------
    let start = performance.now();
    let lastReportedCount = -1;
    let lastReportedBloom = -1;

    sceneActionsRef.current = {
      replay: () => {
        start = performance.now();
        lastReportedCount = -1;
        lastReportedBloom = -1;
        home();
      },
      setBloom: (v: number) => {
        uniforms.uBloom.value = v;
      },
      setSelected: (v: number) => {
        uniforms.uSel.value = v;
      },
      setAutoRotate: (v: boolean) => {
        controls.autoRotate = v;
      },
    };

    renderer.setAnimationLoop((now) => {
      const t = Math.max(0, (now - start) / 1000);
      uniforms.uTime.value = t;
      const inVal = clamp(t / 5.0);
      uniforms.uIn.value = inVal;

      let bloomVal = uniforms.uBloom.value;
      if (!stateRef.current.isManualBloom) {
        bloomVal = clamp((t - 5.0) / 4.5);
        uniforms.uBloom.value = bloomVal;
      }

      const countVal = Math.floor(TOTAL_STRANDS * inVal);
      if (
        countVal !== lastReportedCount ||
        Math.abs(bloomVal - lastReportedBloom) > 0.002
      ) {
        lastReportedCount = countVal;
        lastReportedBloom = bloomVal;
        stateRef.current.onProgress(countVal, bloomVal);
      }

      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      sceneActionsRef.current = null;
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', resize);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      plane.dispose();
      geo.dispose();
      textMaterial.dispose();
      tex.dispose();
      backingMeshes.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      if (el.parentNode === container) {
        container.removeChild(el);
      }
    };
  }, []);

  useEffect(() => {
    if (isManualBloom) {
      sceneActionsRef.current?.setBloom(bloom);
    }
  }, [bloom, isManualBloom]);

  useEffect(() => {
    sceneActionsRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  useEffect(() => {
    sceneActionsRef.current?.setSelected(selectedLanguage);
  }, [selectedLanguage]);

  useEffect(() => {
    if (replayTrigger > 0) {
      sceneActionsRef.current?.replay();
    }
  }, [replayTrigger]);

  return <div ref={containerRef} className="rose-canvas-container" />;
}
