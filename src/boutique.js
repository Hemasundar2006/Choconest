import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { names } from "./catalog";
import { prices, oldPrices } from "./config";

export async function boutique(canvas) {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    [
      "ivory",
      "marble",
      "floor",
      "paper",
      "cocoa",
      "nut",
      "berry",
      "almond",
      "garden",
      "front",
      "studio",
    ].map(async (name) => {
      const t = await loader.loadAsync("/materials/" + name + ".webp");
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    }),
  );
  const [
    trav,
    green,
    stoneFloor,
    paper,
    choc,
    nut,
    berry,
    almond,
    garden,
    front,
    studio,
  ] = maps;
  studio.mapping = T.EquirectangularReflectionMapping;

  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.02, 75);
  scene.background = new T.Color(0xfff9ed);
  scene.fog = new T.FogExp2(0xe4dfcf, 0.008);
  scene.environment = studio;
  scene.environmentIntensity = 0.78;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const sun = new T.DirectionalLight(0xfff2dc, 2.55);
  sun.target.position.set(0, 0, -12);
  scene.add(sun.target);
  sun.position.set(10, 8, -6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -16,
    right: 16,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 38,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.004;
  sun.shadow.radius = 3;
  scene.add(sun, new T.HemisphereLight(0xfff8ee, 0xd2c9b9, 1.15));
  const mats = new Map(),
    batches = new Map(),
    textures = [...maps];
  function surface(color, roughness = 0.64, metalness = 0) {
    return new T.MeshStandardMaterial({ color, roughness, metalness });
  }
  function finish(map, roughness, bumpScale = 0.001) {
    return new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale,
      roughness,
    });
  }
  function texture(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    textures.push(t);
    return t;
  }
  stoneFloor.repeat.set(14, 18);
  const marble = finish(green, 0.22),
    wrapping = finish(paper, 0.63),
    hazel = finish(nut, 0.58, 0.009);
  const ivory = finish(trav, 0.54, 0.003),
    floor = finish(stoneFloor, 0.36),
    pine = 0x102f28,
    wine = 0x53162a,
    cream = 0xffedce,
    silver = surface(0xd8d5c8, 0.24, 0.87),
    gold = surface(0xc9a46e, 0.28, 0.75),
    glow = new T.MeshBasicMaterial({ color: 0xfff2cc });
  function group(x, y, z, angle = 0) {
    const g = new T.Group();
    scene.add(g);
    g.position.set(x, y, z);
    g.rotation.y = angle;
    return g;
  }
  function mesh(g, geo, m, x, y, z) {
    if (typeof m === "number") {
      if (!mats.has(m)) mats.set(m, surface(m));
      m = mats.get(m);
    }
    const obj = new T.Mesh(geo, m);
    obj.position.set(x, y, z);
    g.add(obj);
    return obj;
  }
  const box = (g, m, x, y, z, w, h, d, r = 0) =>
    mesh(
      g,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  const ball = (g, m, x, y, z, r) =>
    mesh(
      g,
      r < 0.03
        ? new T.IcosahedronGeometry(r, 0)
        : new T.SphereGeometry(r, 20, 14),
      m,
      x,
      y,
      z,
    );
  function sign(g, lines, x, y, z, w, h, bg = "#123028", fg = "#fff1da") {
    const t = texture(1024, Math.round((1024 * h) / w), (c, W, H) => {
      c.fillStyle = bg;
      if (lines.length > 1) c.fillRect(0, 0, W, H);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      if(lines[0]==="Special Offers"){
        c.font="bold 68px Georgia";
        c.fillText(lines[0],W/2,82);
        names.forEach((name,i)=>{
          const row=212+i*108;
          c.textAlign="left";c.fillStyle=fg;c.font="48px Georgia";
          c.fillText(name,40,row,535);
          c.textAlign="right";
          if(oldPrices[i]>prices[i]){
            c.font="42px Georgia";c.fillStyle="#796a62";
            const old="₹"+oldPrices[i];
            c.fillText(old,765,row);
            c.fillRect(760-c.measureText(old).width,row-2,c.measureText(old).width+10,4);
          }
          c.font="bold 53px Georgia";c.fillStyle="#762639";
          c.fillText("₹"+prices[i],976,row);
        });
        return;
      }
      c.font =
        Math.min(
          (H / lines.length) * 0.69,
          (W / Math.max(...lines.map((l) => l.length))) * 1.85,
        ) + "px Georgia";
      lines.forEach((l, i) =>
        c.fillText(l, W / 2, (H * (i + 0.5)) / lines.length, W * 0.93),
      );
    });
    return mesh(
      g,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: t, alphaTest: 0.35 }),
      x,
      y,
      z,
    );
  }
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(128, 128, (c) => {
      let a = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      a.addColorStop(0, "#160b04a8");
      a.addColorStop(1, "#180e0400");
      c.fillStyle = a;
      c.fillRect(0, 0, 128, 128);
    }),
  });
  function shadow(g, x, y, z, w, d) {
    mesh(g, new T.PlaneGeometry(w, d), shade, x, y, z).rotation.x =
      -Math.PI / 2;
  }
  box(scene, floor, 0, -0.08, -10, 40, 0.16, 49);
  for (let j = -28; j < 10; j++)
    box(scene, 0xa49d91, 0, 0.001, j, 32, 0.001, 0.005);
  for (let j = -9; j <= 9; j++)
    box(scene, 0xa49d91, j, 0.001, -10, 0.005, 0.001, 40);
  box(scene, ivory, 0, 4.6, -13, 10, 0.2, 26);
  box(scene, pine, 0, 2.3, -26, 12, 5, 0.2);
  box(scene, ivory, 0, 4.06, 0, 32, 1.52, 0.55);
  box(scene, pine, 0, 3.23, 0, 4.9, 0.16, 0.65);
  // Three separate stone faces, leaving the centre open for the camera.
  const pillar = ivory.clone();
  const facade = new T.MeshBasicMaterial({ map: front });
  function face(x1, y1, x2, y2) {
    const geo = new T.PlaneGeometry((x2 - x1) * 0.0152, (y2 - y1) * 0.0152);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (x1 + (x2 - x1) * uv.getX(i)) / 670,
        1 - (y2 - (y2 - y1) * uv.getY(i)) / 377,
      );
    mesh(
      scene,
      geo,
      facade,
      ((x1 + x2) / 2 - 338) * 0.0152,
      (317 - (y1 + y2) / 2) * 0.0152,
      0.37,
    );
  }
  face(0, 0, 670, 100);
  face(0, 100, 146, 317);
  face(530, 100, 670, 317);
  // Recessed portal and stone parapet above the sign on tall displays.
  box(scene, ivory, 0, 7.85, 0, 32, 6.06, 0.55);
  for (let y = 4.83; y < 10; y += 1.18)
    box(scene, pine, 0, y, 0.28, 25, 0.013, 0.02);
  for (const x of [-2.48, 2.48]) box(scene, pine, x, 1.65, 0, 0.88, 3.3, 0.73);
  box(scene, pine, 0, 3.234, 0, 5.81, 0.14, 0.73);
  const outdoors = new T.MeshBasicMaterial({ map: garden });
  for (let j = 0; j < 3; j++)
    mesh(
      scene,
      new T.PlaneGeometry(16, 9),
      outdoors,
      7,
      3,
      -5 - 16 * j,
    ).rotation.y = -Math.PI / 2;
  for (let j = 0; j < 13; j++) {
    box(scene, pine, 4.54, 2.25, -j * 2, 0.08, 4.5, 0.055);
    box(scene, silver, 4.54, 0.18, -j * 2 - 1, 0.09, 0.05, 2);
  }
  for (const side of [-1, 1]) {
    box(scene, ivory, side * 9, 1.65, 0, 13.6, 3.3, 0.55);
    box(scene, pine, side * 2.21, 1.63, 0, 0.24, 3.26, 0.7);
    const door = group(side * 2.12, 0, 0.25, -side * 1.39);
    box(
      door,
      new T.MeshStandardMaterial({
        roughness: 0.08,
        metalness: 0.7,
        color: 0xabdbd3,
        transparent: true,
        opacity: 0.24,
      }),
      -side * 0.94,
      1.57,
      0,
      1.88,
      3.14,
      0.03,
    );
    for (const x of [0, -side * 1.88])
      box(door, silver, x, 1.57, 0, 0.04, 3.14, 0.06);
    for (const y of [0.04, 3.12])
      box(door, silver, -side * 0.94, y, 0, 1.88, 0.04, 0.06);
    box(door, silver, -side * 1.7, 1.4, 0.09, 0.04, 1.28, 0.04);
    for (let j = 0; j < 13; j++) {
      const z = -1 - 2 * j;
      box(
        scene,
        side === 1
          ? new T.MeshBasicMaterial({
              transparent: true,
              opacity: 0.035,
              depthWrite: false,
            })
          : pine,
        4.6 * side,
        2.26,
        z,
        0.12,
        4.52,
        2,
      );
      box(scene, pillar, 4.4 * side, 2.26, z - 1, 0.4, 4.52, 0.15);
      box(scene, glow, side * 1.85, 4.485, z, 0.08, 0.03, 0.08);
      if (side < 0)
        for (let k = 0; k < 3; k++) {
          const y = 0.75 + k * 0.88;
          box(scene, 0x382b22, -4.27, y, z, 0.56, 0.06, 1.85);
          box(scene, glow, -3.98, y, z, 0.02, 0.018, 1.84);
          for (let q = -1; q <= 1; q++) {
            box(
              scene,
              (j + k + q) % 2 ? wine : cream,
              -4.19,
              y + 0.16,
              z + q * 0.46,
              0.32,
              0.26,
              0.39,
            );
            box(scene, gold, -4.02, y + 0.16, z + q * 0.46, 0.015, 0.27, 0.04);
          }
        }
    }
  }
  for (let j = 0; j < 4; j++) {
    const loop = mesh(
      scene,
      new T.TorusGeometry(1.24, 0.037, 10, 80),
      silver,
      0,
      3.18,
      -24,
    );
    loop.rotation.set(1.23 + j * 0.18, 0.18, j * 0.7);
    loop.rotateY(j * 0.16);
  }
  sign(scene, ["Choco Nest"], 0, 2.12, -25.87, 3, 0.68);
  const products = await Promise.all(
    names.map(async (_, i) => {
      const map = await loader.loadAsync("/collection/" + i + ".webp");
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      textures.push(map);
      return map;
    }),
  );
  function display(i, g) {
    const isGift = [1, 4, 5, 6, 7].includes(i);
    const square = i === 5;
    const width = square ? 0.72 : isGift ? 1.02 : 0.79;
    const depth = isGift && !square ? 0.55 : width;
    const tint = i === 1 ? 0xe9949f : square ? 0xe9dbca : 0x99cfcb;
    const edge = isGift ? surface(tint, 0.42) : wrapping;
    shadow(g, 0, 0.004, 0, 2.7, 2.3);
    box(g, pine, 0, 0.08, 0, 1.12, 0.16, 0.86);
    box(g, ivory, 0, 0.59, 0, 1.28, 0.92, 1, 0.012);
    box(g, gold, 0, 1.048, 0, 1.26, 0.008, 0.986);
    shadow(g, 0, 1.058, 0, 1.64, 1.27);
    // Display on a sloped stone stand, with physically separate lid and rim.
    const tray = new T.Group();
    g.add(tray);
    tray.rotation.x = isGift ? 0.47 : 0.68;
    tray.position.set(
      0,
      1.08 + depth * 0.5 * Math.sin(tray.rotation.x) + 0.075,
      0,
    );
    box(g, marble, 0, 1.16, -0.145, width * 0.67, 0.21, 0.18, 0.015);
    box(tray, edge, 0, 0, 0, width, 0.125, depth, 0.009);
    box(tray, gold, 0, 0.034, 0, width + 0.004, 0.005, depth + 0.004, 0.001);
    box(tray, edge, 0, 0.059, 0, width + 0.007, 0.042, depth + 0.007, 0.005);
    const map = products[i];
    const face = new T.MeshStandardMaterial({
      map,
      color: 0xdcdcdc,
      roughness: isGift ? 0.52 : 0.64,
      bumpMap: map,
      bumpScale: 0.0008,
      emissiveMap: map,
      emissive: 0x686868,
    });
    if (!isGift)
      for (const side of [-1, 1]) {
        box(
          tray,
          wrapping,
          side * (width / 2 + 0.014),
          0.055,
          0,
          0.033,
          0.092,
          depth + 0.06,
          0.006,
        );
        box(
          tray,
          wrapping,
          0,
          0.055,
          side * (depth / 2 + 0.014),
          width,
          0.092,
          0.033,
          0.006,
        );
      }
    const top = mesh(
      tray,
      new T.PlaneGeometry(width, depth),
      face,
      0,
      0.081,
      0,
    );
    top.rotation.x = -Math.PI / 2;
    if (isGift) {
      const cover = new T.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.065,
        metalness: 0.65,
        roughness: 0.12,
        depthWrite: false,
      });
      const glass = mesh(
        tray,
        new T.PlaneGeometry(
          width * (square ? 0.97 : 0.74),
          depth * (square ? 0.96 : 0.56),
        ),
        cover,
        0,
        0.083,
        0,
      );
      glass.rotation.x = -Math.PI / 2;
    }
    // Inset brass edging and an engraved product caption on the plinth.
    for (const side of [-1, 1]) {
      box(
        tray,
        gold,
        side * (width / 2 + 0.002),
        0.081,
        0,
        0.004,
        0.004,
        depth,
      );
      box(
        tray,
        gold,
        0,
        0.081,
        side * (depth / 2 + 0.002),
        width,
        0.004,
        0.004,
      );
    }
    box(g, pine, 0, 0.897, 0.503, 0.93, 0.18, 0.012, 0.004);
    sign(g, [names[i]], 0, 0.9, 0.511, 0.84, 0.114);
  }
  names.forEach((_, i) =>
    display(
      i,
      group(i % 2 ? 1.52 : -1.52, 0, -3 - i * 2.55, i % 2 ? -0.56 : 0.56),
    ),
  );
  box(scene, marble, 0, 0.56, -24, 4, 1.12, 1.3, 0.035);
  box(scene, silver, 0, 0.08, -24, 4.01, 0.04, 1.31);
  shadow(scene, 0, 0.005, -24, 7, 3);
  sign(
    scene,
    ["Special Offers", ...names],
    -0.65,
    1.69,
    -23.7,
    1.04,
    1.12,
    "#f9f1e0",
    "#202e23",
  );
  sign(
    scene,
    ["Build your box", "Size  ·  Flavours", "Your message"],
    0.76,
    1.46,
    -23.68,
    1.03,
    0.68,
  );
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse((o) => {
    if (o.isMesh && o.visible) {
      if (!batches.has(o.material)) batches.set(o.material, []);
      const geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.applyMatrix4(o.matrixWorld);
      batches.get(o.material).push(geo);
      parts.push(o);
    }
  });
  parts.forEach((o) => {
    o.removeFromParent();
    o.geometry.dispose();
  });
  batches.forEach((geos, m) => {
    const geo = mergeGeometries(geos);
    const batch = new T.Mesh(geo, m);
    batch.receiveShadow = true;
    batch.castShadow =
      !m.transparent &&
      !m.isMeshBasicMaterial &&
      m !== floor &&
      m.color.getHex() !== 0xeadbc5 &&
      m !== ivory;
    scene.add(batch);
    geos.forEach((g) => g.dispose());
  });
  batches.clear();
  let path, look, width, height, fov;
  function size() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const phone = camera.aspect < 0.85;
    fov = phone ? 69 : 49;
    const eye = [
        [0, 1.65, phone ? 8.2 : 6.1],
        [0, 1.68, 0.45],
      ],
      aim = [
        [0, 2.29, 0],
        [0, 1.54, -1.2],
      ];
    names.forEach((_, i) => {
      const s = i % 2 ? 1 : -1,
        z = -3 - i * 2.55;
      eye.push([
        s * (phone ? 0.72 : 0.84),
        phone ? 2.27 : 2.02,
        z + (phone ? 1.32 : 1.03),
      ]);
      aim.push([s * 1.52, phone ? 1.12 : 1.23, z]);
    });
    eye.push(
      [-0.65, 1.74, phone ? -21.94 : -21.78],
      [0.76, 1.7, phone ? -21.95 : -22.33],
    );
    aim.push([-0.65, phone ? 1.49 : 1.54, -23.7], [0.76, 1.39, -23.68]);
    const curve = (arr) =>
      new T.CatmullRomCurve3(
        arr.map((v) => new T.Vector3(...v)),
        false,
        "catmullrom",
        0.62,
      );
    path = curve(eye);
    look = curve(
      aim.map((point, i) =>
        new T.Vector3(...point)
          .sub(new T.Vector3(...eye[i]))
          .normalize()
          .toArray(),
      ),
    );
  }
  let prev = -1;
  function render(t) {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) {
      size();
      prev = -1;
    }
    const n = Math.floor(t),
      v = T.MathUtils.clamp((t - n - 0.075) / 0.85, 0, 1);
    const p = (n + v * v * v * (10 + v * (-15 + 6 * v))) / 11;
    if (prev === p) return;
    prev = p;
    camera.position.copy(path.getPoint(p));
    camera.lookAt(look.getPoint(p).normalize().add(camera.position));
    camera.fov = fov;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return {
    render,
    dispose() {
      scene.traverse((o) => {
        if (o.isMesh) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}
