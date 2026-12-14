"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createTurningLeafGeometries, gutterLift, updateTurningLeafCurl } from "@/lib/passport/pageCurl";
import { renderKeepsakeCardCanvas, renderSpreadPageCanvases } from "@/lib/passport/spreadCanvas";
import {
  createCanopyShadowTexture,
  createCuttingMatTextures,
  createEphemeraTextures,
  createLeatherBumpTexture,
  createPassportCoverTextures,
} from "@/lib/passport/textures";
import type { ProjectedBookRect, SpreadIndex } from "@/lib/passport/types";
import type { YearbookReportSnapshot } from "@/lib/reportTypes";

type Props = {
  spread: SpreadIndex;
  direction: 1 | -1;
  report: YearbookReportSnapshot | null;
  halftonePortraitUrl: string | null;
  reduceMotion: boolean;
  hideBook?: boolean;
  inspect3D?: boolean;
  onFlipStateChange: (flipping: boolean) => void;
  onRectChange: (rect: ProjectedBookRect) => void;
  onWebGLReadyChange?: (ready: boolean) => void;
};

const PAGE_W = 3.04;
const PAGE_H = 4.18;
const COVER_W = 3.16;
const COVER_H = 4.34;
const COVER_THICK = 0.055;
const STACK_THICK = 0.14;

/**
 * Generates a rounded rectangle Shape centered vertically, anchored at x = 0..w
 */
function createBoardGeometry(w: number, h: number, depth: number, radius = 0.11): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const y0 = -h / 2;
  shape.moveTo(0, y0);
  shape.lineTo(w - radius, y0);
  shape.quadraticCurveTo(w, y0, w, y0 + radius);
  shape.lineTo(w, y0 + h - radius);
  shape.quadraticCurveTo(w, y0 + h, w - radius, y0 + h);
  shape.lineTo(0, y0 + h);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });

  // Normalize UVs onto [0,1] across front/back faces
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / w, (y + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Gently arched open book page geometry anchored at spine x = 0..PAGE_W.
 */
function createOpenPageGeometry(side: "left" | "right"): THREE.PlaneGeometry {
  const segX = 24;
  const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, segX, 1);
  geo.translate(side === "right" ? PAGE_W / 2 : -PAGE_W / 2, 0, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const u = Math.min(1, Math.abs(x) / PAGE_W);
    pos.setZ(i, gutterLift(u));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export default function PassportDeskCanvas({
  spread,
  direction,
  report,
  halftonePortraitUrl,
  reduceMotion,
  hideBook = false,
  inspect3D = false,
  onFlipStateChange,
  onRectChange,
  onWebGLReadyChange,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  // Refs synced to animation loop without re-creating WebGL context
  const targetSpreadRef = useRef<SpreadIndex>(spread);
  const currentSpreadRef = useRef<SpreadIndex>(spread);
  const directionRef = useRef<1 | -1>(direction);
  const reduceMotionRef = useRef(reduceMotion);
  const hideBookRef = useRef(hideBook);
  const inspect3DRef = useRef(inspect3D);
  const reportRef = useRef(report);
  const portraitImgRef = useRef<HTMLImageElement | null>(null);
  const callbacksRef = useRef({ onFlipStateChange, onRectChange, onWebGLReadyChange });
  const dirtyTexturesRef = useRef(true);

  useEffect(() => {
    callbacksRef.current = { onFlipStateChange, onRectChange, onWebGLReadyChange };
  }, [onFlipStateChange, onRectChange, onWebGLReadyChange]);

  useEffect(() => {
    reduceMotionRef.current = reduceMotion;
  }, [reduceMotion]);

  useEffect(() => {
    hideBookRef.current = hideBook;
  }, [hideBook]);

  useEffect(() => {
    inspect3DRef.current = inspect3D;
  }, [inspect3D]);

  useEffect(() => {
    reportRef.current = report;
    dirtyTexturesRef.current = true;
  }, [report]);

  useEffect(() => {
    if (!halftonePortraitUrl) {
      portraitImgRef.current = null;
      dirtyTexturesRef.current = true;
      return;
    }
    const img = new Image();
    img.onload = () => {
      portraitImgRef.current = img;
      dirtyTexturesRef.current = true;
    };
    img.src = halftonePortraitUrl;
  }, [halftonePortraitUrl]);

  useEffect(() => {
    targetSpreadRef.current = spread;
    directionRef.current = direction;
  }, [spread, direction]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x11141a);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
    camera.position.set(0, -0.35, 9.4);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      callbacksRef.current.onWebGLReadyChange?.(false);
      return;
    }
    callbacksRef.current.onWebGLReadyChange?.(true);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);

    // 1. Studio Lighting Rig + Pit-Garage Gantry Spotlight
    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x161922, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e2, 0.55);
    keyLight.position.set(-4.6, 5.4, 7.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 3.2;
    scene.add(keyLight);

    const canopyGoboTex = createCanopyShadowTexture();
    const canopySpot = new THREE.SpotLight(0xfff7e6, 1.95, 34, Math.PI / 4.5, 0.28, 0);
    canopySpot.position.set(-1.1, 1.4, 11.2);
    canopySpot.target.position.set(0, 0, 0);
    canopySpot.map = canopyGoboTex;
    scene.add(canopySpot);
    scene.add(canopySpot.target);

    const rimLight = new THREE.DirectionalLight(0xb2cef8, 0.42);
    rimLight.position.set(4.5, -2.5, 4.2);
    scene.add(rimLight);

    // 2. Cutting Mat Desk Plane
    const { map: matMap, roughnessMap: matRoughness } = createCuttingMatTextures();
    const deskGeo = new THREE.PlaneGeometry(18.5, 18.5);
    const deskMat = new THREE.MeshStandardMaterial({
      map: matMap,
      roughnessMap: matRoughness,
      roughness: 0.86,
      metalness: 0.02,
    });
    const deskMesh = new THREE.Mesh(deskGeo, deskMat);
    deskMesh.receiveShadow = true;
    deskMesh.position.z = 0;
    scene.add(deskMesh);

    // 4. Passport Book Hierarchy
    const bookRoot = new THREE.Group();
    bookRoot.position.set(-COVER_W / 2, 0, 0.03);
    scene.add(bookRoot);

    const leatherBump = createLeatherBumpTexture();
    const { frontMap, frontRoughnessMap, backMap, insideLeftMap } = createPassportCoverTextures(
      reportRef.current ? new Date(reportRef.current.retrievedAt).getUTCFullYear() : 2026,
    );

    const boardGeo = createBoardGeometry(COVER_W, COVER_H, COVER_THICK);
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontMap,
      roughnessMap: frontRoughnessMap,
      bumpMap: leatherBump,
      bumpScale: 0.016,
      roughness: 0.72,
      metalness: 0.14,
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: backMap,
      bumpMap: leatherBump,
      bumpScale: 0.016,
      roughness: 0.76,
      metalness: 0.08,
    });
    const insideCoverMat = new THREE.MeshStandardMaterial({
      map: insideLeftMap,
      roughness: 0.88,
      metalness: 0.02,
    });
    const leatherEdgeMat = new THREE.MeshStandardMaterial({
      color: 0x181d28,
      bumpMap: leatherBump,
      bumpScale: 0.01,
      roughness: 0.78,
    });

    // Right (back) cover board: anchored at spine x = 0..COVER_W
    const backBoardMesh = new THREE.Mesh(boardGeo, [leatherEdgeMat, leatherEdgeMat]);
    backBoardMesh.castShadow = true;
    backBoardMesh.receiveShadow = true;
    bookRoot.add(backBoardMesh);

    // Back cover facing plane (visible when spread === 6 and book rotates 180 deg)
    const coverPlateGeo = new THREE.PlaneGeometry(COVER_W - 0.02, COVER_H - 0.02);
    coverPlateGeo.translate(COVER_W / 2, 0, 0);
    const backPlate = new THREE.Mesh(coverPlateGeo, backMat);
    backPlate.position.z = -0.015;
    backPlate.rotation.y = Math.PI;
    backPlate.position.x = COVER_W;
    backPlate.castShadow = true;
    backPlate.receiveShadow = true;
    bookRoot.add(backPlate);

    // Cream Paper Stacks
    const stackGeo = new THREE.BoxGeometry(PAGE_W, PAGE_H, STACK_THICK);
    const stackMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.9 });
    const rightStack = new THREE.Mesh(stackGeo, stackMat);
    rightStack.position.set(PAGE_W / 2 + 0.02, 0, COVER_THICK + STACK_THICK / 2);
    rightStack.castShadow = true;
    rightStack.receiveShadow = true;
    bookRoot.add(rightStack);

    // Left stack (visible when book is open spread 1..5)
    const leftStack = new THREE.Mesh(stackGeo, stackMat);
    leftStack.position.set(-PAGE_W / 2 - 0.02, 0, COVER_THICK + STACK_THICK / 2);
    leftStack.castShadow = true;
    leftStack.receiveShadow = true;
    leftStack.visible = false;
    bookRoot.add(leftStack);

    // Spine Cylinder
    const spineGeo = new THREE.CylinderGeometry(0.11, 0.11, COVER_H, 16, 1, false, Math.PI * 0.5, Math.PI);
    const spineMesh = new THREE.Mesh(spineGeo, leatherEdgeMat);
    spineMesh.position.set(0, 0, COVER_THICK + STACK_THICK * 0.45);
    spineMesh.castShadow = true;
    bookRoot.add(spineMesh);

    // Front Cover Pivot at spine x = 0
    const frontCoverPivot = new THREE.Group();
    frontCoverPivot.position.set(0, 0, COVER_THICK + STACK_THICK + 0.01);
    bookRoot.add(frontCoverPivot);

    const frontBoardMesh = new THREE.Mesh(boardGeo, [leatherEdgeMat, leatherEdgeMat]);
    frontBoardMesh.castShadow = true;
    frontBoardMesh.receiveShadow = true;
    frontCoverPivot.add(frontBoardMesh);

    const frontOutsidePlate = new THREE.Mesh(coverPlateGeo, frontMat);
    frontOutsidePlate.position.z = COVER_THICK + 0.014;
    frontOutsidePlate.castShadow = true;
    frontOutsidePlate.receiveShadow = true;
    frontCoverPivot.add(frontOutsidePlate);

    const frontInsidePlate = new THREE.Mesh(coverPlateGeo, insideCoverMat);
    frontInsidePlate.position.z = -0.014;
    frontInsidePlate.rotation.y = Math.PI;
    frontInsidePlate.position.x = COVER_W;
    frontInsidePlate.receiveShadow = true;
    frontCoverPivot.add(frontInsidePlate);

    // Brushed Titanium Corner Protectors on front cover outer corners
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd6d9e0,
      metalness: 0.88,
      roughness: 0.26,
    });
    const cornerShape = new THREE.Shape();
    cornerShape.moveTo(0, 0);
    cornerShape.lineTo(0.28, 0);
    cornerShape.lineTo(0.28, 0.28);
    cornerShape.lineTo(0.22, 0.28);
    cornerShape.lineTo(0.22, 0.06);
    cornerShape.lineTo(0, 0.06);
    cornerShape.closePath();
    const cornerGeo = new THREE.ExtrudeGeometry(cornerShape, {
      depth: COVER_THICK + 0.02,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    const topRightBrass = new THREE.Mesh(cornerGeo, brassMat);
    topRightBrass.position.set(COVER_W - 0.27, COVER_H / 2 - 0.01, -0.005);
    topRightBrass.rotation.z = -Math.PI * 0.5;
    topRightBrass.castShadow = true;
    const botRightBrass = new THREE.Mesh(cornerGeo, brassMat);
    botRightBrass.position.set(COVER_W - 0.27, -COVER_H / 2 + 0.01, -0.005);
    botRightBrass.castShadow = true;
    frontCoverPivot.add(topRightBrass, botRightBrass);

    // Woven Rosso Corsa Bookmark Ribbon extending cleanly from bottom spine
    const ribbonShape = new THREE.Shape();
    ribbonShape.moveTo(-0.07, 0);
    ribbonShape.lineTo(0.07, 0);
    ribbonShape.lineTo(0.07, -0.62);
    ribbonShape.lineTo(0, -0.52);
    ribbonShape.lineTo(-0.07, -0.62);
    ribbonShape.closePath();
    const ribbonGeo = new THREE.ShapeGeometry(ribbonShape);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xd92b2b,
      roughness: 0.68,
      side: THREE.DoubleSide,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.position.set(0.32, -COVER_H / 2 + 0.06, COVER_THICK + 0.03);
    ribbonMesh.rotation.z = 0.09;
    ribbonMesh.castShadow = true;
    bookRoot.add(ribbonMesh);

    // Championship Gold Paddock Token Prop resting on upper-left timing mat
    const tokenGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe5bc38,
      metalness: 0.86,
      roughness: 0.28,
    });
    const coinGroup = new THREE.Group();
    const coinDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.045, 36), tokenGoldMat);
    coinDisk.rotation.x = Math.PI * 0.5;
    coinDisk.castShadow = true;
    coinDisk.receiveShadow = true;
    const coinRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 12, 36), tokenGoldMat);
    coinRing.position.z = 0.025;
    coinGroup.add(coinDisk, coinRing);
    coinGroup.position.set(-4.35, 2.05, 0.024);
    scene.add(coinGroup);

    // Physical Peeking Ephemera Tabs around Passport Edges (non-mirrored back faces)
    const { postcardTex, barcodeTicketTex, stickerTabTex } = createEphemeraTextures();
    const ephemeraBackMat = new THREE.MeshStandardMaterial({ color: 0xefe9db, roughness: 0.88 });

    const postcardGeo = new THREE.PlaneGeometry(1.42, 0.9);
    const postcardGroup = new THREE.Group();
    postcardGroup.position.set(1.1, COVER_H / 2 + 0.2, COVER_THICK + 0.02);
    postcardGroup.rotation.z = -0.04;
    const postcardFront = new THREE.Mesh(
      postcardGeo,
      new THREE.MeshStandardMaterial({ map: postcardTex, roughness: 0.85 }),
    );
    postcardFront.castShadow = true;
    const postcardBack = new THREE.Mesh(postcardGeo, ephemeraBackMat);
    postcardBack.rotation.y = Math.PI;
    postcardBack.position.z = -0.004;
    postcardGroup.add(postcardFront, postcardBack);
    bookRoot.add(postcardGroup);

    const barcodeGeo = new THREE.PlaneGeometry(1.38, 0.72);
    const barcodeGroup = new THREE.Group();
    barcodeGroup.position.set(1.92, -COVER_H / 2 - 0.14, COVER_THICK + 0.02);
    barcodeGroup.rotation.z = 0.025;
    const barcodeFront = new THREE.Mesh(
      barcodeGeo,
      new THREE.MeshStandardMaterial({ map: barcodeTicketTex, roughness: 0.85 }),
    );
    barcodeFront.castShadow = true;
    const barcodeBack = new THREE.Mesh(barcodeGeo, ephemeraBackMat);
    barcodeBack.rotation.y = Math.PI;
    barcodeBack.position.z = -0.004;
    barcodeGroup.add(barcodeFront, barcodeBack);
    bookRoot.add(barcodeGroup);

    const stickerGeo = new THREE.PlaneGeometry(0.62, 0.92);
    const stickerGroup = new THREE.Group();
    stickerGroup.position.set(COVER_W + 0.12, -0.58, COVER_THICK + 0.04);
    stickerGroup.rotation.z = 0.07;
    const stickerFront = new THREE.Mesh(
      stickerGeo,
      new THREE.MeshStandardMaterial({ map: stickerTabTex, roughness: 0.65 }),
    );
    stickerFront.castShadow = true;
    const stickerBack = new THREE.Mesh(stickerGeo, ephemeraBackMat);
    stickerBack.rotation.y = Math.PI;
    stickerBack.position.z = -0.004;
    stickerGroup.add(stickerFront, stickerBack);
    bookRoot.add(stickerGroup);

    // 5. Flat Open Pages (Left & Right) + Dynamic Curling Page Mesh
    const pageSurfaceZ = COVER_THICK + STACK_THICK + 0.014;
    const leftPageGeo = createOpenPageGeometry("left");
    const rightPageGeo = createOpenPageGeometry("right");

    const dummyCanvas = document.createElement("canvas");
    dummyCanvas.width = 64;
    dummyCanvas.height = 64;
    const makePageTex = (canvas: HTMLCanvasElement) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    };

    const leftPageMat = new THREE.MeshStandardMaterial({
      map: makePageTex(dummyCanvas),
      roughness: 0.88,
      metalness: 0.01,
    });
    const rightPageMat = new THREE.MeshStandardMaterial({
      map: makePageTex(dummyCanvas),
      roughness: 0.88,
      metalness: 0.01,
    });

    const leftPageMesh = new THREE.Mesh(leftPageGeo, leftPageMat);
    leftPageMesh.position.set(-0.02, 0, pageSurfaceZ);
    leftPageMesh.receiveShadow = true;
    leftPageMesh.visible = false;
    bookRoot.add(leftPageMesh);

    const rightPageMesh = new THREE.Mesh(rightPageGeo, rightPageMat);
    rightPageMesh.position.set(0.02, 0, pageSurfaceZ);
    rightPageMesh.receiveShadow = true;
    rightPageMesh.visible = false;
    bookRoot.add(rightPageMesh);

    // Turning Curl Leaf
    const { frontGeo: turnFrontGeo, backGeo: turnBackGeo } = createTurningLeafGeometries(PAGE_W, PAGE_H);
    const turnFrontMat = new THREE.MeshStandardMaterial({
      map: makePageTex(dummyCanvas),
      roughness: 0.86,
      metalness: 0.01,
    });
    const turnBackMat = new THREE.MeshStandardMaterial({
      map: makePageTex(dummyCanvas),
      roughness: 0.86,
      metalness: 0.01,
    });
    const turnGroup = new THREE.Group();
    turnGroup.position.set(0, 0, pageSurfaceZ + 0.01);
    turnGroup.visible = false;
    const turnFrontMesh = new THREE.Mesh(turnFrontGeo, turnFrontMat);
    const turnBackMesh = new THREE.Mesh(turnBackGeo, turnBackMat);
    turnFrontMesh.castShadow = true;
    turnFrontMesh.receiveShadow = true;
    turnBackMesh.castShadow = true;
    turnBackMesh.receiveShadow = true;
    turnGroup.add(turnFrontMesh, turnBackMesh);
    bookRoot.add(turnGroup);

    // 6. Perforated Keepsake Card (Spread 6)
    const keepsakeCardGeo = new THREE.BoxGeometry(2.74, 3.82, 0.036);
    const keepsakeTex = makePageTex(renderKeepsakeCardCanvas(reportRef.current));
    const keepsakeSideMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.88 });
    const keepsakeFrontMat = new THREE.MeshStandardMaterial({ map: keepsakeTex, roughness: 0.85 });
    const keepsakeMesh = new THREE.Mesh(keepsakeCardGeo, [
      keepsakeSideMat,
      keepsakeSideMat,
      keepsakeSideMat,
      keepsakeSideMat,
      keepsakeFrontMat,
      keepsakeSideMat,
    ]);
    keepsakeMesh.position.set(1.85, 0, 0.04);
    keepsakeMesh.castShadow = true;
    keepsakeMesh.receiveShadow = true;
    keepsakeMesh.visible = false;
    scene.add(keepsakeMesh);

    // Spread Texture Cache
    const spreadTextureCache = new Map<
      SpreadIndex,
      { left: THREE.CanvasTexture; right: THREE.CanvasTexture }
    >();

    const getSpreadTextures = (idx: SpreadIndex) => {
      let cached = spreadTextureCache.get(idx);
      if (!cached) {
        const { leftCanvas, rightCanvas } = renderSpreadPageCanvases(
          idx,
          reportRef.current,
          portraitImgRef.current,
        );
        cached = {
          left: makePageTex(leftCanvas),
          right: makePageTex(rightCanvas),
        };
        spreadTextureCache.set(idx, cached);
      }
      return cached;
    };

    const rebuildTextures = () => {
      spreadTextureCache.forEach((entry) => {
        entry.left.dispose();
        entry.right.dispose();
      });
      spreadTextureCache.clear();
      canopyGoboTex.dispose();
      const activeTex = getSpreadTextures(currentSpreadRef.current);
      leftPageMat.map = activeTex.left;
      leftPageMat.needsUpdate = true;
      rightPageMat.map = activeTex.right;
      rightPageMat.needsUpdate = true;

      if (keepsakeFrontMat.map) keepsakeFrontMat.map.dispose();
      keepsakeFrontMat.map = makePageTex(renderKeepsakeCardCanvas(reportRef.current));
      keepsakeFrontMat.needsUpdate = true;
      dirtyTexturesRef.current = false;
    };

    rebuildTextures();

    // Pointer Parallax State
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // Resize Handling
    const onResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Flip Animation State
    let isFlipping = false;
    let lastAnimatingState = false;
    let flipProgress = 0;
    let flipTo: SpreadIndex = currentSpreadRef.current;
    let flipDir: 1 | -1 = 1;

    // Smooth book pose state initialized from ref so WebGL scene mounts once
    const initialSpread = targetSpreadRef.current;
    let coverAngle = initialSpread === 0 || initialSpread === 6 ? 0 : -Math.PI;
    let bookPosX = initialSpread === 0 ? -COVER_W / 2 : initialSpread === 6 ? -0.22 : 0;
    let bookRotY = initialSpread === 6 ? Math.PI : 0;
    let keepsakeX = 2.4;
    let cameraLookY = initialSpread === 0 ? -0.62 : 0.08;

    const clock = new THREE.Clock();
    const scratchVec = new THREE.Vector3();
    let lastRectSig = "";

    const projectSpreadRect = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const s = currentSpreadRef.current;

      const projectWorldBox = (minX: number, maxX: number, minY: number, maxY: number, z: number) => {
        const corners = [
          [minX, maxY, z],
          [maxX, maxY, z],
          [minX, minY, z],
          [maxX, minY, z],
        ];
        let left = Infinity;
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        for (const [cx, cy, cz] of corners) {
          scratchVec.set(cx, cy, cz).project(camera);
          const px = (scratchVec.x * 0.5 + 0.5) * w;
          const py = (-scratchVec.y * 0.5 + 0.5) * h;
          left = Math.min(left, px);
          right = Math.max(right, px);
          top = Math.min(top, py);
          bottom = Math.max(bottom, py);
        }
        return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
      };

      const zPlane = 0.03 + pageSurfaceZ + 0.05;
      const spreadBox =
        s === 0
          ? projectWorldBox(-COVER_W / 2, COVER_W / 2, -COVER_H / 2, COVER_H / 2, zPlane)
          : s === 6
            ? projectWorldBox(-0.22 - COVER_W, -0.22, -COVER_H / 2, COVER_H / 2, 0.31)
            : projectWorldBox(-PAGE_W, PAGE_W, -PAGE_H / 2, PAGE_H / 2, zPlane);

      const keepsakeBox = projectWorldBox(1.85 - 1.37, 1.85 + 1.37, -1.91, 1.91, 0.06);

      const sig = `${Math.round(spreadBox.left)},${Math.round(spreadBox.top)},${Math.round(spreadBox.width)},${Math.round(keepsakeBox.left)},${s}`;
      if (sig !== lastRectSig) {
        lastRectSig = sig;
        callbacksRef.current.onRectChange({
          ready: true,
          left: spreadBox.left,
          top: spreadBox.top,
          width: spreadBox.width,
          height: spreadBox.height,
          keepsakeLeft: keepsakeBox.left,
          keepsakeTop: keepsakeBox.top,
          keepsakeWidth: keepsakeBox.width,
          keepsakeHeight: keepsakeBox.height,
        });
      }
    };

    const startFlip = (from: SpreadIndex, to: SpreadIndex) => {
      if (reduceMotionRef.current || from === 0 || to === 0 || from === 6 || to === 6) {
        currentSpreadRef.current = to;
        const tex = getSpreadTextures(to);
        leftPageMat.map = tex.left;
        leftPageMat.needsUpdate = true;
        rightPageMat.map = tex.right;
        rightPageMat.needsUpdate = true;
        isFlipping = false;
        turnGroup.visible = false;
        return;
      }

      flipTo = to;
      flipDir = to > from ? 1 : -1;
      flipProgress = 0;
      isFlipping = true;

      const fromTex = getSpreadTextures(from);
      const toTex = getSpreadTextures(to);

      if (flipDir === 1) {
        leftPageMat.map = fromTex.left;
        rightPageMat.map = toTex.right;
        turnFrontMat.map = fromTex.right;
        turnBackMat.map = toTex.left;
      } else {
        leftPageMat.map = toTex.left;
        rightPageMat.map = fromTex.right;
        turnFrontMat.map = toTex.right;
        turnBackMat.map = fromTex.left;
      }
      leftPageMat.needsUpdate = true;
      rightPageMat.needsUpdate = true;
      turnFrontMat.needsUpdate = true;
      turnBackMat.needsUpdate = true;
      turnGroup.visible = true;
    };

    renderer.setAnimationLoop(() => {
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (dirtyTexturesRef.current) {
        rebuildTextures();
      }

      if (targetSpreadRef.current !== currentSpreadRef.current && !isFlipping) {
        startFlip(currentSpreadRef.current, targetSpreadRef.current);
      }

      // Advance active page curl
      if (isFlipping) {
        flipProgress += delta / 0.68;
        if (flipProgress >= 1) {
          flipProgress = 1;
          isFlipping = false;
          turnGroup.visible = false;
          currentSpreadRef.current = flipTo;
          const finalTex = getSpreadTextures(flipTo);
          leftPageMat.map = finalTex.left;
          rightPageMat.map = finalTex.right;
          leftPageMat.needsUpdate = true;
          rightPageMat.needsUpdate = true;
        } else {
          const eased = 1 - Math.pow(1 - flipProgress, 3);
          const curlVal = flipDir === 1 ? eased : 1 - eased;
          updateTurningLeafCurl(turnFrontGeo, turnBackGeo, PAGE_W, PAGE_H, curlVal, flipDir);
        }
      }

      const active = targetSpreadRef.current;
      const isOpen = active >= 1 && active <= 5;
      const isKeepsake = active === 6;

      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const isSplitCoverDesktop = active === 0 && !reportRef.current && w >= 960;

      // Book cover & root pose targets
      const targetCoverAngle = isOpen ? -Math.PI : 0;
      const targetBookX = isOpen
        ? 0
        : isKeepsake
          ? -0.22
          : isSplitCoverDesktop
            ? -COVER_W / 2 - 1.55
            : -COVER_W / 2;
      const targetBookRotY = isKeepsake ? Math.PI : 0;
      const targetKeepsakeX = isKeepsake ? 1.85 : 3.6;

      const damp = reduceMotionRef.current ? 1 : Math.min(1, delta * 7.8);
      coverAngle += (targetCoverAngle - coverAngle) * damp;
      bookPosX += (targetBookX - bookPosX) * damp;
      bookRotY += (targetBookRotY - bookRotY) * damp;
      keepsakeX += (targetKeepsakeX - keepsakeX) * damp;

      const isTransitioning =
        isFlipping ||
        Math.abs(targetCoverAngle - coverAngle) > 0.08 ||
        Math.abs(targetBookRotY - bookRotY) > 0.08 ||
        Math.abs(targetBookX - bookPosX) > 0.06;
      if (isTransitioning !== lastAnimatingState) {
        lastAnimatingState = isTransitioning;
        callbacksRef.current.onFlipStateChange(isTransitioning);
      }

      frontCoverPivot.rotation.y = coverAngle;
      bookRoot.position.x = bookPosX;
      bookRoot.rotation.y = bookRotY;
      // Lift book during 180-deg flip so back cover faces upward cleanly on the mat
      const rotProgress = bookRotY / Math.PI;
      bookRoot.position.z = 0.03 + rotProgress * 0.26 + Math.sin(bookRotY) * 0.45;

      const showPages = coverAngle < -1.15 && !isKeepsake;
      leftPageMesh.visible = showPages;
      rightPageMesh.visible = showPages;
      leftStack.visible = showPages;

      bookRoot.visible = !hideBookRef.current;
      coinGroup.visible = !hideBookRef.current && w >= 1024;
      keepsakeMesh.visible = !hideBookRef.current && (isKeepsake || keepsakeX < 3.4);
      keepsakeMesh.position.x = keepsakeX;

      // Subtle canopy leaf gobo sway
      if (!reduceMotionRef.current) {
        canopySpot.target.position.x = Math.sin(elapsed * 0.42) * 0.28;
        canopySpot.target.position.y = Math.cos(elapsed * 0.34) * 0.22;
      }

      // Camera responsive framing + subtle pointer parallax + 3D Inspect Tilt mode
      pointer.x += (pointer.targetX - pointer.x) * (reduceMotionRef.current ? 0 : Math.min(1, delta * 4));
      pointer.y += (pointer.targetY - pointer.y) * (reduceMotionRef.current ? 0 : Math.min(1, delta * 4));

      const aspect = Math.max(0.55, w / Math.max(1, h));
      const neededHalfWidth = active === 0 ? (isSplitCoverDesktop ? 3.55 : 2.55) : 3.9;
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(17));
      const fitDistW = neededHalfWidth / (tanHalfFov * aspect);
      const fitDistH = (active === 0 ? (isSplitCoverDesktop ? 2.95 : 3.55) : 2.85) / tanHalfFov;
      const baseZ = Math.max(8.6, fitDistW, fitDistH) * (inspect3DRef.current ? 0.96 : 1);

      const targetLookY = active === 0 ? (isSplitCoverDesktop ? 0.06 : -0.45) : 0.08;
      cameraLookY += (targetLookY - cameraLookY) * Math.min(1, delta * 6);

      const tiltOffsetY = inspect3DRef.current ? -2.35 : -0.32;
      const parallaxScale = inspect3DRef.current ? 1.55 : 0.28;
      const targetCamX = pointer.x * parallaxScale;
      const targetCamY = cameraLookY + tiltOffsetY - pointer.y * (inspect3DRef.current ? 0.95 : 0.2);

      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, delta * 6);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, delta * 6);
      camera.position.z += (baseZ - camera.position.z) * Math.min(1, delta * 6);
      camera.lookAt(0, cameraLookY, 0.1);

      renderer.render(scene, camera);
      projectSpreadRect();
    });

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);

      spreadTextureCache.forEach((entry) => {
        entry.left.dispose();
        entry.right.dispose();
      });
      spreadTextureCache.clear();
      canopyGoboTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (!m) continue;
            for (const key of Object.keys(m)) {
              const val = (m as unknown as Record<string, unknown>)[key];
              if (val && typeof val === "object" && "isTexture" in val) {
                (val as THREE.Texture).dispose();
              }
            }
            m.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="passport-webgl-stage" aria-hidden="true" />;
}
