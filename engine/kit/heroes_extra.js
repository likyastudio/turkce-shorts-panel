// engine/kit/heroes_extra.js — Extra 3D-Toon heroProp dioramas (same toonMat / tbox / tcyl language)
// Registered kinds:
//   halic_chain        — Golden Horn mouth: water, two towers, giant floating iron chain, blocked galley
//   ships_hill         — Galata hill with greased log slipway; galleys sliding up & over (oars rowing in the air!)
//   city_walls         — Theodosian land walls + towers + Hagia Sophia dome + Şahi great bronze cannon
//   golden_horn_fleet  — Ottoman galleys afloat INSIDE the Golden Horn in front of the sea walls
// Each builder receives { THREE, heroGroup, tbox, tcyl, toonMat } and returns animate(t).

function makeWater(THREE, toonMat, w, d, color = '#2f7fc1') {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), toonMat(color));
  m.receiveShadow = true;
  return m;
}

// Ottoman kadırga (galley): hull + prow + stern cabin + mast + red lateen-ish sail + crescent flag + oars
export function makeGalley(ctx, opts = {}) {
  const { THREE, tbox, tcyl, toonMat } = ctx;
  const g = new THREE.Group();
  const hullC = opts.hull || '#7a4a22';
  const sailC = opts.sail || '#d62828';
  g.add(tbox(3.0, 0.5, 0.8, hullC, 0, 0.25, 0));
  g.add(tbox(3.2, 0.12, 0.92, '#4e2c16', 0, 0.54, 0));
  const prow = tbox(0.9, 0.36, 0.5, hullC, 1.8, 0.42, 0);
  prow.rotation.z = 0.35;
  g.add(prow);
  g.add(tbox(0.7, 0.55, 0.78, '#9c6b3a', -1.25, 0.85, 0));
  g.add(tbox(0.78, 0.1, 0.86, '#ffd60a', -1.25, 1.14, 0));
  g.add(tcyl(0.06, 0.07, 2.6, 8, '#5c3a1a', 0.15, 1.85, 0));
  const yard = tbox(2.4, 0.08, 0.08, '#5c3a1a', 0.15, 2.9, 0);
  yard.rotation.z = -0.32;
  g.add(yard);
  const sail = tbox(1.9, 1.5, 0.05, sailC, 0.2, 2.1, 0.06);
  sail.rotation.z = -0.12;
  g.add(sail);
  // White crescent emblem on sail
  const cres = tcyl(0.34, 0.34, 0.07, 18, '#ffffff', 0.2, 2.15, 0.1);
  cres.rotation.x = Math.PI / 2;
  g.add(cres);
  const cresCut = tcyl(0.28, 0.28, 0.08, 18, sailC, 0.3, 2.19, 0.12);
  cresCut.rotation.x = Math.PI / 2;
  g.add(cresCut);
  const flag = tbox(0.5, 0.3, 0.03, '#c92a2a', 0.42, 3.35, 0);
  g.add(flag);
  const oars = [];
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(-0.9 + i * 0.42, 0.5, side * 0.46);
      const oar = tbox(0.06, 0.06, 1.1, '#c8a06a', 0, -0.15, side * 0.5);
      oar.rotation.x = side * 0.5;
      pivot.add(oar);
      g.add(pivot);
      oars.push({ pivot, side, i });
    }
  }
  return {
    group: g,
    flag,
    row(t, speed = 4.2) {
      for (const o of oars) o.pivot.rotation.y = Math.sin(t * speed + o.i * 0.15) * 0.45 * o.side;
      flag.rotation.y = Math.sin(t * 3.1) * 0.3;
    },
  };
}

function makeTower(ctx, x, z, h = 4.2, r = 0.9, color = '#c9b48a') {
  const { THREE, tbox, tcyl } = ctx;
  const g = new THREE.Group();
  g.add(tcyl(r, r * 1.08, h, 14, color, 0, h / 2, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(tbox(0.32, 0.36, 0.32, color, Math.cos(a) * r * 0.92, h + 0.16, Math.sin(a) * r * 0.92));
  }
  g.position.set(x, 0, z);
  return g;
}

function halicChain(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 22, 12, '#2f7fc1');
  water.position.set(0, 0.04, -0.6);
  heroGroup.add(water);
  heroGroup.add(makeTower(ctx, -6.4, -0.4, 5.0, 1.1));
  heroGroup.add(makeTower(ctx, 6.4, -0.4, 5.0, 1.1, '#bfa77a'));
  // Giant floating chain: alternating torus links between towers + wooden floats
  const linkMat = toonMat('#3a3f47');
  const links = [];
  const N = 26;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    const x = -5.6 + u * 11.2;
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 8, 14), linkMat);
    link.castShadow = true;
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    heroGroup.add(link);
    links.push({ link, x, u, i });
    if (i % 3 === 1) {
      const log = tcyl(0.22, 0.22, 1.1, 10, '#8b5a2b', x, 0.2, 1.0);
      log.rotation.x = Math.PI / 2;
      heroGroup.add(log);
      links.push({ log, x, u, i });
    }
  }
  // Ottoman galley stuck in front of the chain (outside)
  const gal = makeGalley(ctx);
  gal.group.position.set(0.5, 0.05, 3.2);
  gal.group.rotation.y = Math.PI / 2 + 0.2;
  gal.group.scale.setScalar(0.85);
  heroGroup.add(gal.group);
  return (t) => {
    for (const L of links) {
      const y = 0.55 - Math.sin(L.u * Math.PI) * 0.35 + Math.sin(t * 1.6 + L.u * 6) * 0.05;
      if (L.link) L.link.position.set(L.x, y, 1.0);
      if (L.log) L.log.position.y = 0.16 + Math.sin(t * 1.6 + L.u * 6) * 0.05;
    }
    gal.group.position.y = 0.05 + Math.sin(t * 1.8) * 0.06;
    gal.group.rotation.z = Math.sin(t * 1.3) * 0.04;
    gal.row(t, 2.4);
  };
}

function shipsHill(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Clean trapezoid hill (no protruding rectangular corners behind the slopes)
  const hillShape = new THREE.Shape();
  hillShape.moveTo(-7.8, 0);
  hillShape.lineTo(-1.75, 3.05);
  hillShape.lineTo(1.75, 3.05);
  hillShape.lineTo(7.8, 0);
  hillShape.closePath();
  const hillGeo = new THREE.ExtrudeGeometry(hillShape, { depth: 4.4, bevelEnabled: false });
  hillGeo.translate(0, 0, -2.2);
  const hillMesh = new THREE.Mesh(hillGeo, toonMat('#4d8d3b'));
  hillMesh.castShadow = true;
  hillMesh.receiveShadow = true;
  heroGroup.add(hillMesh);

  // Darker terraced grass ridge cap along the crest
  const capShape = new THREE.Shape();
  capShape.moveTo(-7.9, 0);
  capShape.lineTo(-1.75, 3.18);
  capShape.lineTo(1.75, 3.18);
  capShape.lineTo(7.9, 0);
  capShape.lineTo(7.4, 0);
  capShape.lineTo(1.65, 2.92);
  capShape.lineTo(-1.65, 2.92);
  capShape.lineTo(-7.4, 0);
  capShape.closePath();
  const capGeo = new THREE.ExtrudeGeometry(capShape, { depth: 4.6, bevelEnabled: false });
  capGeo.translate(0, 0, -2.3);
  const capMesh = new THREE.Mesh(capGeo, toonMat('#5da447'));
  capMesh.castShadow = true;
  heroGroup.add(capMesh);

  // Subtle glowing moon & stars high in the night sky behind the ridge
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff3bf })
  );
  moon.position.set(5.4, 6.2, -4.5);
  moon.userData.skipNd = true;
  heroGroup.add(moon);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
  for (const [sx, sy] of [[-5.2, 6.4], [-2.8, 6.9], [0.4, 7.1], [2.6, 6.6], [6.8, 5.4], [-6.8, 5.8], [3.9, 5.5]]) {
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), starMat);
    st.position.set(sx, sy, -5.0);
    st.userData.skipNd = true;
    heroGroup.add(st);
  }

  // Greased log slipway path (logs cleanly riding atop the trapezoid slopes)
  const path = [];
  const pts = [[-7.4, 0.15], [-1.7, 3.05], [1.7, 3.05], [7.4, 0.15]];
  const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const lens = [segLen(pts[0], pts[1]), segLen(pts[1], pts[2]), segLen(pts[2], pts[3])];
  const total = lens[0] + lens[1] + lens[2];
  function along(s) {
    let d = ((s % 1) + 1) % 1 * total;
    for (let k = 0; k < 3; k++) {
      if (d <= lens[k]) {
        const u = d / lens[k];
        const a = pts[k], b = pts[k + 1];
        return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
      }
      d -= lens[k];
    }
    return { x: pts[3][0], y: pts[3][1], ang: 0 };
  }
  const greaseLog = toonMat('#b07a3c');
  for (let i = 0; i <= 34; i++) {
    const p = along(i / 34.0001);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.6, 8), greaseLog);
    log.rotation.x = Math.PI / 2;
    log.position.set(p.x, p.y + 0.36, 1.2);
    log.castShadow = true;
    heroGroup.add(log);
    path.push(log);
  }
  // Galata tower on the left ridge
  const gt = new THREE.Group();
  gt.add(tcyl(0.75, 0.85, 4.8, 14, '#bfa77a', 0, 2.4, 0));
  gt.add(tbox(1.9, 0.18, 1.9, '#8b6b45', 0, 4.9, 0));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.6, 14), toonMat('#5c677d'));
  roof.position.set(0, 5.8, 0);
  roof.castShadow = true;
  gt.add(roof);
  gt.position.set(-6.8, 0, -2.6);
  heroGroup.add(gt);
  // 3 galleys travelling along the slipway (staggered)
  const ships = [0, 1, 2].map((k) => {
    const gal = makeGalley(ctx, { sail: k === 1 ? '#f8f9fa' : '#d62828' });
    gal.group.scale.setScalar(0.62);
    heroGroup.add(gal.group);
    return { gal, off: k / 3 };
  });
  return (t) => {
    for (const s of ships) {
      const p = along(t * 0.045 + s.off);
      s.gal.group.position.set(p.x, p.y + 0.5, 1.2);
      s.gal.group.rotation.set(0, 0, p.ang);
      s.gal.row(t, 5.0);
    }
  };
}

function cityWalls(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  const stone = '#c9b48a';
  heroGroup.add(tbox(20, 3.0, 1.0, stone, 0, 1.5, -1.0));
  for (let i = -9; i <= 9; i += 1.2) heroGroup.add(tbox(0.55, 0.45, 1.05, stone, i, 3.2, -1.0));
  for (const x of [-8, -4, 0, 4, 8]) {
    heroGroup.add(tbox(1.6, 4.4, 1.6, '#bfa77a', x, 2.2, -0.9));
    for (const dx of [-0.55, 0, 0.55]) heroGroup.add(tbox(0.4, 0.4, 1.65, '#bfa77a', x + dx, 4.6, -0.9));
  }
  // Hagia Sophia (no minarets in 1453): base + great dome + half domes
  const hs = new THREE.Group();
  hs.add(tbox(6.0, 3.0, 4.0, '#e8b4a0', 0, 1.5, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.0, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toonMat('#9aa5b1'));
  dome.position.set(0, 3.6, 0);
  dome.castShadow = true;
  hs.add(dome);
  hs.add(tcyl(2.1, 2.1, 0.7, 20, '#e8b4a0', 0, 3.3, 0));
  for (const sx of [-1, 1]) {
    const hd = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat('#9aa5b1'));
    hd.position.set(sx * 2.6, 3.0, 0);
    hs.add(hd);
  }
  hs.position.set(1.5, 0, -6.5);
  hs.scale.setScalar(1.15);
  heroGroup.add(hs);
  // Byzantine banner on center tower
  heroGroup.add(tcyl(0.05, 0.05, 1.8, 6, '#495057', 0, 5.7, -0.9));
  const ban = tbox(1.0, 0.62, 0.04, '#7b2cbf', 0.52, 6.25, -0.9);
  heroGroup.add(ban);
  heroGroup.add(tbox(0.36, 0.36, 0.05, '#ffd60a', 0.52, 6.25, -0.86));
  // Şahi great bronze cannon in the foreground (aimed at the walls)
  const cannon = new THREE.Group();
  const barrel = tcyl(0.55, 0.7, 4.2, 18, '#c08a2e', 0, 0, 0);
  barrel.rotation.z = Math.PI / 2;
  cannon.add(barrel);
  const mouth = tcyl(0.68, 0.68, 0.3, 18, '#a8741f', -2.1, 0, 0);
  mouth.rotation.z = Math.PI / 2;
  cannon.add(mouth);
  cannon.add(tbox(3.6, 0.5, 1.4, '#6f4518', 0.2, -0.75, 0));
  cannon.position.set(-3.6, 1.2, 4.6);
  cannon.rotation.y = -0.5;
  cannon.rotation.z = -0.08;
  heroGroup.add(cannon);
  const smokeMat = toonMat('#f1f3f5');
  const puffs = [0, 1, 2].map((i) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 10), smokeMat);
    heroGroup.add(p);
    return { p, i };
  });
  return (t) => {
    ban.rotation.y = Math.sin(t * 2.4) * 0.25;
    const cyc = (t % 4.0) / 4.0;
    for (const P of puffs) {
      const k = Math.max(0, cyc * 3 - P.i * 0.25);
      const vis = cyc < 0.55;
      P.p.visible = vis;
      const s = 0.4 + k * 0.9;
      P.p.scale.setScalar(s);
      P.p.position.set(-3.6 - 1.9 * Math.cos(0.5) - k * 1.2, 1.3 + k * 0.6 + P.i * 0.2, 4.6 + 1.9 * Math.sin(0.5) - k * 0.8);
    }
    cannon.position.x = -3.6 + (cyc < 0.08 ? (0.08 - cyc) * 3.0 : 0);
  };
}

function goldenHornFleet(ctx) {
  const { THREE, heroGroup, tbox, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 24, 10, '#3388cc');
  water.position.set(0, 0.04, 1.5);
  heroGroup.add(water);
  // Sea walls behind (lower) with towers
  const stone = '#c9b48a';
  heroGroup.add(tbox(22, 2.2, 0.8, stone, 0, 1.1, -3.6));
  for (let i = -10; i <= 10; i += 1.1) heroGroup.add(tbox(0.5, 0.4, 0.85, stone, i, 2.4, -3.6));
  for (const x of [-7.5, -2.5, 2.5, 7.5]) heroGroup.add(tbox(1.4, 3.4, 1.3, '#bfa77a', x, 1.7, -3.5));
  const ships = [];
  const spots = [[-5.2, 1.6], [-1.6, 3.0], [2.0, 1.4], [5.4, 2.8]];
  spots.forEach(([x, z], k) => {
    const gal = makeGalley(ctx, { sail: k % 2 ? '#f8f9fa' : '#d62828' });
    gal.group.position.set(x, 0.05, z);
    gal.group.rotation.y = 0.15 * (k % 2 ? 1 : -1);
    gal.group.scale.setScalar(0.78);
    heroGroup.add(gal.group);
    ships.push({ gal, k, x, z });
  });
  return (t) => {
    for (const s of ships) {
      s.gal.group.position.y = 0.05 + Math.sin(t * 1.7 + s.k) * 0.07;
      s.gal.group.rotation.z = Math.sin(t * 1.2 + s.k) * 0.05;
      s.gal.group.position.x = s.x + Math.sin(t * 0.4 + s.k) * 0.3;
      s.gal.row(t, 3.0);
    }
  };
}

// === 1915 ÇANAKKALE DIORAMAS ===
function makeNavalMine(ctx, scale = 1.0) {
  const { THREE, toonMat } = ctx;
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.38 * scale, 12, 10), toonMat('#2b303a'));
  body.castShadow = true;
  g.add(body);
  const hornMat = toonMat('#e63946');
  const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1],[0.7,0.7,0],[-0.7,0.7,0]];
  for (const [dx, dy, dz] of dirs) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.07 * scale, 0.28 * scale, 6), hornMat);
    h.position.set(dx * 0.42 * scale, dy * 0.42 * scale, dz * 0.42 * scale);
    h.lookAt(dx * 2, dy * 2, dz * 2);
    h.rotateX(Math.PI / 2);
    g.add(h);
  }
  return g;
}

function makeBattleship(ctx, opts = {}) {
  const { THREE, tbox, tcyl } = ctx;
  const g = new THREE.Group();
  const hull = opts.hull || '#5c677d';
  const deck = opts.deck || '#7c8798';
  g.add(tbox(5.6, 0.85, 1.45, hull, 0, 0.42, 0));
  g.add(tbox(5.8, 0.14, 1.55, deck, 0, 0.9, 0));
  g.add(tbox(2.2, 0.75, 1.15, deck, 0.2, 1.32, 0));
  // Bridge + twin smokestacks
  g.add(tbox(0.8, 0.95, 0.85, hull, 1.1, 2.0, 0));
  g.add(tcyl(0.24, 0.26, 1.6, 10, '#343a40', 0.25, 2.35, 0));
  g.add(tcyl(0.24, 0.26, 1.5, 10, '#343a40', -0.55, 2.3, 0));
  // Front & rear turrets
  g.add(tbox(0.8, 0.42, 0.72, '#495057', 2.0, 1.15, 0));
  g.add(tbox(1.3, 0.12, 0.12, '#212529', 2.75, 1.22, -0.14));
  g.add(tbox(1.3, 0.12, 0.12, '#212529', 2.75, 1.22, 0.14));
  g.add(tbox(0.8, 0.42, 0.72, '#495057', -1.85, 1.15, 0));
  g.add(tbox(1.2, 0.12, 0.12, '#212529', -2.55, 1.22, 0));
  // Mast
  g.add(tcyl(0.06, 0.08, 2.8, 8, '#343a40', 1.1, 3.2, 0));
  return g;
}

function nusratMines(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 28, 14, '#1b4965');
  water.position.set(0, 0.04, 0.5);
  heroGroup.add(water);
  // Distant strait cliffs flanking Erenköy Bay
  heroGroup.add(tbox(7.5, 2.4, 3.6, '#3d5a45', -9.2, 1.2, -3.5));
  heroGroup.add(tbox(7.5, 2.8, 3.6, '#354f3d', 9.2, 1.4, -3.5));
  // Moon + sweeping searchlight beam from shore
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3bf }));
  moon.position.set(-5.8, 6.2, -5.0);
  moon.userData.skipNd = true;
  heroGroup.add(moon);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 8.5, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  beam.position.set(6.5, 3.5, -2.2);
  beam.rotation.z = 0.85;
  beam.userData.skipNd = true;
  heroGroup.add(beam);

  // Small stealth minelayer ship Nusrat (black hull, white cabin, red-banded smokestack, Turkish flag)
  const nusrat = new THREE.Group();
  nusrat.add(tbox(3.4, 0.65, 1.05, '#2b303a', 0, 0.35, 0));
  nusrat.add(tbox(1.3, 0.65, 0.85, '#f1f3f5', 0.25, 0.95, 0));
  nusrat.add(tcyl(0.18, 0.2, 1.25, 10, '#212529', -0.2, 1.65, 0));
  nusrat.add(tcyl(0.19, 0.19, 0.25, 10, '#c92a2a', -0.2, 1.85, 0));
  nusrat.add(tcyl(0.04, 0.05, 1.8, 6, '#adb5bd', 0.75, 1.8, 0));
  nusrat.add(tbox(0.65, 0.4, 0.04, '#c92a2a', -1.55, 1.15, 0));
  nusrat.position.set(1.5, 0.05, 0.6);
  heroGroup.add(nusrat);

  // Line of 7 bobbing contact mines laid parallel to shore behind Nusrat
  const mines = [];
  for (let i = 0; i < 7; i++) {
    const m = makeNavalMine(ctx, 0.85);
    const mx = -6.2 + i * 1.45;
    const mz = 2.2 - (i % 2) * 0.45;
    m.position.set(mx, 0.22, mz);
    heroGroup.add(m);
    mines.push({ m, i, mx });
  }
  return (t) => {
    nusrat.position.x = 1.5 + Math.sin(t * 0.45) * 1.4;
    nusrat.position.y = 0.05 + Math.sin(t * 2.1) * 0.06;
    nusrat.rotation.z = Math.sin(t * 1.6) * 0.04;
    beam.rotation.z = 0.85 + Math.sin(t * 0.9) * 0.28;
    for (const mn of mines) {
      mn.m.position.y = 0.22 + Math.sin(t * 2.3 + mn.i * 0.9) * 0.09;
      mn.m.rotation.y = t * 0.6 + mn.i;
    }
  };
}

function dardanellesFleet(ctx) {
  const { THREE, heroGroup, tbox, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 28, 14, '#2b7bb9');
  water.position.set(0, 0.04, 0.6);
  heroGroup.add(water);
  // 2 giant dreadnought battleships + explosion fire/smoke on the left ship (Bouvet/Ocean!)
  const shipL = makeBattleship(ctx, { hull: '#4a5568', deck: '#718096' });
  shipL.position.set(-3.4, 0.05, -0.4);
  shipL.rotation.y = 0.22;
  heroGroup.add(shipL);

  const shipR = makeBattleship(ctx, { hull: '#5c677d', deck: '#8d99ae' });
  shipR.position.set(3.6, 0.05, 0.8);
  shipR.rotation.y = -0.18;
  shipR.scale.setScalar(0.92);
  heroGroup.add(shipR);

  // Glowing cartoon explosion fireball + dark smoke plumes above hit battleship
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff922b });
  const fire = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), fireMat);
  fire.position.set(-2.9, 2.0, -0.1);
  heroGroup.add(fire);
  const smokes = [0, 1, 2].map((i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.75 + i * 0.2, 12, 10), toonMat('#343a40'));
    heroGroup.add(s);
    return { s, i };
  });
  // Mines floating in foreground
  const m1 = makeNavalMine(ctx, 0.9);
  m1.position.set(0.3, 0.22, 3.1);
  const m2 = makeNavalMine(ctx, 0.85);
  m2.position.set(-4.6, 0.22, 2.8);
  heroGroup.add(m1, m2);

  return (t) => {
    shipL.rotation.z = -0.18 - Math.sin(t * 1.4) * 0.05;
    shipL.position.y = -0.15 + Math.sin(t * 1.5) * 0.05;
    shipR.position.y = 0.05 + Math.sin(t * 1.8 + 1) * 0.06;
    const pulse = 0.85 + 0.25 * Math.sin(t * 9.0);
    fire.scale.setScalar(pulse);
    for (const sm of smokes) {
      const cyc = ((t * 0.55 + sm.i * 0.33) % 1);
      sm.s.position.set(-2.9 + cyc * 0.9, 2.4 + cyc * 2.8, -0.1);
      sm.s.scale.setScalar(0.55 + cyc * 0.9);
    }
    m1.position.y = 0.22 + Math.sin(t * 2.2) * 0.08;
    m2.position.y = 0.22 + Math.cos(t * 2.0) * 0.08;
  };
}

function mecidiyeBastion(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Rumeli Mecidiye Tabyası stone bastion + sandbags + 240mm Krupp coastal gun + broken crane + brass shells
  heroGroup.add(tbox(18, 2.2, 2.6, '#a69478', 0, 1.1, -1.6));
  heroGroup.add(tbox(18, 0.45, 2.8, '#8d7d64', 0, 2.35, -1.6));
  // Sandbag rows on parapet
  for (let i = -7; i <= 7; i += 1.2) {
    heroGroup.add(tbox(0.95, 0.42, 0.72, '#c9b48a', i, 2.75, -0.6));
  }
  // Giant 240mm coastal artillery cannon aiming toward the strait
  const gun = new THREE.Group();
  gun.add(tbox(2.6, 1.25, 1.8, '#495057', 0, 0.65, 0));
  const barrel = tcyl(0.38, 0.52, 5.2, 18, '#343a40', 1.4, 1.65, 0);
  barrel.rotation.z = Math.PI / 2 - 0.18;
  gun.add(barrel);
  gun.position.set(-1.6, 2.2, -1.4);
  heroGroup.add(gun);

  // Broken hoist crane arm dangling beside the cannon
  heroGroup.add(tcyl(0.14, 0.16, 3.6, 10, '#6c757d', -4.8, 3.9, -1.2));
  const brokenArm = tbox(2.2, 0.18, 0.18, '#495057', -3.9, 5.1, -1.2);
  brokenArm.rotation.z = -0.58;
  heroGroup.add(brokenArm);

  // Stacked gleaming 215kg brass shells on right bastion platform
  for (const sx of [3.4, 4.3, 5.2]) {
    heroGroup.add(tcyl(0.28, 0.30, 1.25, 14, '#d4a017', sx, 3.05, -1.3));
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 14), toonMat('#b85d19'));
    tip.position.set(sx, 3.92, -1.3);
    heroGroup.add(tip);
  }
  // Turkish flag flying behind bastion
  heroGroup.add(tcyl(0.06, 0.07, 4.2, 8, '#dee2e6', 6.8, 4.2, -2.4));
  const flag = tbox(1.5, 0.92, 0.05, '#c92a2a', 7.58, 5.75, -2.4);
  heroGroup.add(flag);

  // Cannon firing flash + smoke puff
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd43b }));
  const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), toonMat('#f1f3f5'));
  heroGroup.add(flash, puff);

  return (t) => {
    flag.rotation.y = Math.sin(t * 3.0) * 0.25;
    const cyc = (t % 3.5) / 3.5;
    gun.position.x = -1.6 - (cyc < 0.1 ? (0.1 - cyc) * 4.5 : 0);
    flash.visible = cyc < 0.14;
    flash.position.set(2.7, 4.35, -1.4);
    flash.scale.setScalar(0.8 + cyc * 4.5);
    puff.visible = cyc < 0.55;
    puff.position.set(2.9 + cyc * 3.6, 4.5 + cyc * 1.4, -1.4);
    puff.scale.setScalar(0.5 + cyc * 1.5);
  };
}

function canakkaleMonument(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 28, 9, '#2b7bb9');
  water.position.set(0, 0.04, 2.2);
  heroGroup.add(water);
  // Golden-hour hill + iconic 4-pillar Çanakkale Şehitler Abidesi
  heroGroup.add(tbox(18, 1.5, 5.5, '#5b8c42', 0, 0.75, -2.4));
  const stone = '#e9e2d0';
  for (const [px, pz] of [[-1.35, -1.6], [1.35, -1.6], [-1.35, -3.4], [1.35, -3.4]]) {
    heroGroup.add(tbox(0.82, 4.6, 0.82, stone, px, 3.8, pz));
  }
  heroGroup.add(tbox(4.2, 0.85, 3.2, stone, 0, 6.25, -2.5));
  // Large Turkish flag waving proudly beside monument
  heroGroup.add(tcyl(0.07, 0.08, 6.2, 8, '#f8f9fa', -5.6, 4.5, -2.2));
  const flag = tbox(2.1, 1.3, 0.06, '#c92a2a', -4.52, 6.85, -2.2);
  heroGroup.add(flag);
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  sunOrb.position.set(5.8, 5.2, -6.5);
  sunOrb.userData.skipNd = true;
  heroGroup.add(sunOrb);
  return (t) => {
    flag.rotation.y = Math.sin(t * 2.6) * 0.28;
    sunOrb.position.y = 5.2 + Math.sin(t * 0.7) * 0.15;
  };
}

// === 1630'LAR HEZÂRFEN & LAGÂRİ DIORAMAS ===
function galataFlight(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Bosphorus water + iconic Galata Tower on left + Uskudar hill on right + soaring winged glider!
  const water = makeWater(THREE, toonMat, 28, 12, '#2d82c4');
  water.position.set(0, 0.04, 1.0);
  heroGroup.add(water);
  // Galata shore + Tower on left
  heroGroup.add(tbox(6.5, 1.2, 5.2, '#6b8e4e', -6.8, 0.6, -1.8));
  heroGroup.add(tcyl(1.15, 1.3, 5.8, 16, '#c9b48a', -5.8, 4.0, -1.5));
  heroGroup.add(tcyl(1.42, 1.38, 0.35, 16, '#8b6b45', -5.8, 6.95, -1.5));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.38, 2.2, 16), toonMat('#5c677d'));
  roof.position.set(-5.8, 8.2, -1.5);
  roof.castShadow = true;
  heroGroup.add(roof);
  // Uskudar hillside + mosque silhouette on right
  heroGroup.add(tbox(7.2, 1.6, 5.2, '#5b9445', 7.2, 0.8, -2.0));
  heroGroup.add(tbox(2.4, 1.5, 1.8, '#e9e2d0', 6.8, 2.3, -2.2));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat('#8d99ae'));
  dome.position.set(6.8, 3.05, -2.2);
  heroGroup.add(dome);
  // Soaring 3D Hezarfen glider moving across the Bosphorus
  const flyer = new THREE.Group();
  flyer.add(tbox(0.55, 0.35, 1.2, '#9b111e', 0, 0, 0));
  const wingL = tbox(2.0, 0.08, 0.85, '#a66b38', -1.2, 0.05, 0);
  const wingR = tbox(2.0, 0.08, 0.85, '#a66b38', 1.2, 0.05, 0);
  flyer.add(wingL, wingR);
  heroGroup.add(flyer);
  return (t) => {
    const u = (t * 0.11) % 1;
    flyer.position.set(-4.6 + u * 10.6, 6.6 - u * 3.4 + Math.sin(t * 3.5) * 0.22, -0.2);
    flyer.rotation.z = -0.15 + Math.sin(t * 2.8) * 0.08;
    wingL.rotation.z = Math.sin(t * 5.0) * 0.16;
    wingR.rotation.z = -Math.sin(t * 5.0) * 0.16;
  };
}

function okmeydaniTest(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Okmeydanı windy training ground + wooden launch minber/ramp + flapping wind pennants
  heroGroup.add(tbox(18, 0.5, 7, '#5b9445', 0, 0.25, -2.0));
  heroGroup.add(tbox(3.4, 2.6, 2.4, '#8b5a2b', -3.6, 1.5, -1.8));
  heroGroup.add(tbox(2.8, 0.22, 2.6, '#a66b38', -3.6, 2.9, -1.8));
  // Wind poles with red banners streaming in the lodos wind
  const flags = [];
  for (const fx of [-6.4, -0.5, 4.8]) {
    heroGroup.add(tcyl(0.08, 0.09, 4.8, 8, '#5c3a1a', fx, 2.5, -2.4));
    const fl = tbox(1.7, 0.55, 0.05, '#e63946', fx + 0.88, 4.5, -2.4);
    heroGroup.add(fl);
    flags.push({ fl, fx });
  }
  // Test wing frame perched on wooden stand
  const testWing = new THREE.Group();
  testWing.position.set(1.8, 2.4, -1.2);
  testWing.add(tbox(3.6, 0.12, 1.1, '#a66b38', 0, 0, 0));
  testWing.add(tbox(0.22, 2.0, 0.22, '#6f4518', 0, -1.0, 0));
  heroGroup.add(testWing);
  return (t) => {
    for (const f of flags) f.fl.rotation.y = 0.2 + Math.sin(t * 5.2 + f.fx) * 0.28;
    testWing.rotation.z = Math.sin(t * 3.1) * 0.18;
    testWing.rotation.x = Math.cos(t * 2.3) * 0.12;
  };
}

function lagariRocket(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Sarayburnu night sea + wooden pier + 7-nozzle conical Ottoman gunpowder rocket blasting skyward!
  const water = makeWater(THREE, toonMat, 28, 12, '#1b4965');
  water.position.set(0, 0.04, 1.0);
  heroGroup.add(water);
  heroGroup.add(tbox(7.5, 0.6, 3.2, '#6f4518', 0, 0.35, -1.2));
  // Sarayburnu palace pavilion on right
  heroGroup.add(tbox(4.6, 2.6, 2.6, '#d8c39e', 6.4, 1.4, -2.2));
  const pavDome = new THREE.Mesh(new THREE.SphereGeometry(1.7, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toonMat('#5c677d'));
  pavDome.position.set(6.4, 2.75, -2.2);
  heroGroup.add(pavDome);
  // Moon & festival sparks
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3bf }));
  moon.position.set(-6.0, 6.2, -5.0);
  moon.userData.skipNd = true;
  heroGroup.add(moon);
  // 7-nozzle conical gunpowder rocket
  const rocket = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.85, 2.6, 14), toonMat('#c92a2a'));
  body.castShadow = true;
  rocket.add(body);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.95, 14), toonMat('#ffd60a'));
  cone.position.set(0, 1.75, 0);
  rocket.add(cone);
  // 7 small booster nozzles around base
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    rocket.add(tcyl(0.14, 0.18, 0.65, 8, '#8b5a2b', Math.cos(a) * 0.72, -1.25, Math.sin(a) * 0.72));
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 12), new THREE.MeshBasicMaterial({ color: 0xff922b }));
  flame.rotation.x = Math.PI;
  flame.position.set(0, -2.35, 0);
  rocket.add(flame);
  rocket.position.set(-0.5, 2.2, -1.0);
  heroGroup.add(rocket);

  const puffs = [0, 1, 2, 3].map((i) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), toonMat('#f1f3f5'));
    heroGroup.add(p);
    return { p, i };
  });
  return (t) => {
    const cyc = (t * 0.24) % 1;
    const alt = 1.8 + cyc * cyc * 6.8;
    rocket.position.set(-0.5 + Math.sin(t * 14) * 0.05, alt, -1.0);
    rocket.rotation.z = -0.14 * cyc;
    flame.scale.set(1, 0.8 + 0.35 * Math.sin(t * 24), 1);
    for (const P of puffs) {
      const k = (t * 0.9 + P.i * 0.25) % 1;
      P.p.position.set(-0.5 + (P.i - 1.5) * 0.55 * k, Math.max(0.5, alt - 2.0 - k * 2.2), -1.0);
      P.p.scale.setScalar(0.5 + k * 1.1);
    }
  };
}

function bosphorusPhysics(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Cross-section diagram: Galata 128m (left) -> 3,358m Bosphorus -> Uskudar 45m (right) + dotted glide arc!
  const water = makeWater(THREE, toonMat, 26, 10, '#2b7bb9');
  water.position.set(0, 0.04, 1.0);
  heroGroup.add(water);
  // Left Galata pillar (tall: 128m scale)
  heroGroup.add(tbox(3.2, 2.2, 2.6, '#6b8e4e', -6.4, 1.1, -1.6));
  heroGroup.add(tcyl(0.85, 0.95, 3.6, 14, '#c9b48a', -6.4, 4.0, -1.6));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.4, 14), toonMat('#5c677d'));
  roof.position.set(-6.4, 6.45, -1.6);
  heroGroup.add(roof);
  // Right Uskudar hill (45m scale)
  heroGroup.add(tbox(4.6, 1.8, 2.6, '#5b9445', 6.4, 0.9, -1.6));
  // 14 golden/red trajectory orbs comparing 41:1 legendary glide vs 15:1 modern delta wing!
  const orbs = [];
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd60a }));
    o.position.set(-5.4 + u * 10.8, 5.8 - u * 3.6 + Math.sin(u * Math.PI) * 0.45, -1.2);
    heroGroup.add(o);
    orbs.push({ o, i });
  }
  // Steep red 15:1 physics drop line splashing mid-strait
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const r = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xe63946 }));
    r.position.set(-5.4 + u * 5.2, 5.6 - u * 5.2, -0.7);
    heroGroup.add(r);
  }
  return (t) => {
    for (const O of orbs) {
      const s = 0.75 + 0.35 * Math.sin(t * 4.5 - O.i * 0.55);
      O.o.scale.setScalar(s);
    }
  };
}

// === SÜLÜN OSMAN — 1950'LER GALATA KÖPRÜSÜ & TRAMVAY DIORAMASI ===
function galataBridge(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  const water = makeWater(THREE, toonMat, 26, 12, '#2b82c4');
  water.position.set(0, 0.04, 1.0);
  heroGroup.add(water);

  // Iconic Galata Tower rising behind on the left bank
  heroGroup.add(tcyl(0.95, 1.08, 5.2, 16, '#c9b48a', -3.6, 2.7, -3.2));
  heroGroup.add(tcyl(1.22, 1.18, 0.32, 16, '#8b6b45', -3.6, 5.35, -3.2));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.18, 1.9, 16), toonMat('#5c677d'));
  roof.position.set(-3.6, 6.45, -3.2);
  roof.castShadow = true;
  heroGroup.add(roof);

  // Classic Galata Bridge deck & steel pontoon arches spanning across the Golden Horn
  heroGroup.add(tbox(14.5, 0.48, 2.0, '#6c757d', 0, 2.05, -0.4));
  heroGroup.add(tbox(14.5, 0.22, 0.14, '#e63946', 0, 2.55, 0.56)); // red bridge railing
  for (const px of [-5.2, -2.6, 0, 2.6, 5.2]) {
    heroGroup.add(tbox(0.65, 2.0, 2.1, '#495057', px, 1.0, -0.4));
  }
  // Vintage bridge street lamps
  for (const lx of [-4.2, -1.4, 1.4, 4.2]) {
    heroGroup.add(tcyl(0.05, 0.06, 1.35, 8, '#212529', lx, 3.1, 0.45));
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    bulb.position.set(lx, 3.82, 0.45);
    heroGroup.add(bulb);
  }

  // Moving red vintage Istanbul tram crossing Galata Bridge!
  const tram = new THREE.Group();
  tram.add(tbox(2.5, 1.15, 0.92, '#d62828', 0, 0.65, 0));
  tram.add(tbox(2.6, 0.16, 0.98, '#f8f9fa', 0, 1.28, 0));
  for (const wx of [-0.78, -0.26, 0.26, 0.78]) {
    tram.add(tbox(0.36, 0.42, 0.96, '#ffe8a3', wx, 0.82, 0));
  }
  tram.add(tcyl(0.04, 0.04, 0.75, 6, '#343a40', 0, 1.72, 0));
  tram.position.set(0, 2.3, -0.25);
  heroGroup.add(tram);

  // Classic white Istanbul Şehir Hatları ferry gliding in the foreground water
  const ferry = new THREE.Group();
  ferry.add(tbox(2.8, 0.45, 0.85, '#f8f9fa', 0, 0.25, 0));
  ferry.add(tbox(1.6, 0.55, 0.72, '#f1f3f5', 0, 0.72, 0));
  ferry.add(tcyl(0.16, 0.18, 0.95, 10, '#ffd60a', 0.1, 1.38, 0));
  ferry.add(tcyl(0.17, 0.17, 0.22, 10, '#212529', 0.1, 1.78, 0));
  ferry.position.set(2.2, 0.06, 2.3);
  heroGroup.add(ferry);

  return (t) => {
    tram.position.x = Math.sin(t * 0.55) * 4.2;
    ferry.position.x = -Math.sin(t * 0.38) * 3.6;
    ferry.position.y = 0.06 + Math.sin(t * 2.2) * 0.06;
    ferry.rotation.z = Math.sin(t * 1.7) * 0.04;
  };
}

// === 1974 İSVEÇ – KUZEY KORE: 1.000 VOLVO 144 LİMAN DİORAMASI ===
function makeVolvo144(ctx, color = '#2f7a4d') {
  const { THREE, tbox, tcyl } = ctx;
  const g = new THREE.Group();
  // Classic boxy 1974 Volvo 144 sedan silhouette
  g.add(tbox(2.35, 0.56, 1.08, color, 0, 0.44, 0));
  g.add(tbox(1.32, 0.48, 0.98, color, -0.05, 0.92, 0));
  g.add(tbox(1.18, 0.34, 1.02, '#a8dadc', -0.05, 0.92, 0)); // windows
  g.add(tbox(0.08, 0.24, 0.92, '#dee2e6', 1.18, 0.48, 0));  // chrome grille
  g.add(tbox(2.44, 0.12, 1.14, '#adb5bd', 0, 0.22, 0));     // bumpers
  // Yellow headlights
  g.add(tbox(0.08, 0.14, 0.18, '#ffd60a', 1.2, 0.52, -0.34));
  g.add(tbox(0.08, 0.14, 0.18, '#ffd60a', 1.2, 0.52, 0.34));
  // 4 chunky cartoon wheels
  for (const [wx, wz] of [[-0.72, 0.56], [0.72, 0.56], [-0.72, -0.56], [0.72, -0.56]]) {
    const w = tcyl(0.24, 0.24, 0.18, 12, '#212529', wx, 0.24, wz);
    w.rotation.x = Math.PI / 2;
    g.add(w);
  }
  return g;
}

function volvoHarbor(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Sea water + concrete harbor pier
  const water = makeWater(THREE, toonMat, 26, 12, '#2678b8');
  water.position.set(0, 0.04, -1.5);
  heroGroup.add(water);
  heroGroup.add(tbox(16, 0.55, 3.6, '#adb5bd', 0, 0.28, 1.6));

  // Cargo freighter docked behind pier + harbor crane
  heroGroup.add(tbox(9.5, 1.8, 2.6, '#c92a2a', -0.6, 0.95, -2.6));
  heroGroup.add(tbox(9.6, 0.45, 2.7, '#212529', -0.6, 2.0, -2.6));
  heroGroup.add(tbox(2.4, 2.1, 2.2, '#f8f9fa', 2.4, 3.1, -2.6));
  heroGroup.add(tcyl(0.32, 0.36, 1.4, 12, '#ffd60a', 2.4, 4.7, -2.6));
  // Shipping containers on deck
  heroGroup.add(tbox(2.2, 1.0, 1.4, '#1d3557', -3.2, 2.7, -2.6));
  heroGroup.add(tbox(2.2, 1.0, 1.4, '#2f7a4d', -0.7, 2.7, -2.6));

  // Harbor crane swinging on left
  heroGroup.add(tbox(0.5, 5.2, 0.5, '#ffd60a', -4.2, 2.8, -0.4));
  const jib = tbox(4.8, 0.32, 0.32, '#ffd60a', -2.2, 5.3, -0.4);
  jib.rotation.z = 0.14;
  heroGroup.add(jib);

  // 3 classic green 1974 Volvo 144 sedans rolling off the pier!
  const cars = [];
  const colors = ['#2f7a4d', '#3a8f5c', '#26633e'];
  for (let i = 0; i < 3; i++) {
    const car = makeVolvo144(ctx, colors[i]);
    car.position.set(-4.2 + i * 3.8, 0.56, 1.8);
    car.scale.setScalar(0.86);
    heroGroup.add(car);
    cars.push({ car, i });
  }

  // Floating unpaid invoice sheets drifting upward in the air
  const bills = [];
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group();
    b.add(tbox(0.68, 0.88, 0.04, '#fff9db', 0, 0, 0));
    b.add(tbox(0.52, 0.16, 0.06, '#e63946', 0, 0.14, 0.02));
    heroGroup.add(b);
    bills.push({ b, i });
  }

  return (t) => {
    for (const c of cars) {
      const x = (((t * 1.15 + c.i * 3.8) % 11.4) - 5.7);
      c.car.position.x = x;
      c.car.position.y = 0.56 + Math.abs(Math.sin(t * 7 + c.i)) * 0.04;
    }
    for (const B of bills) {
      const cyc = (t * 0.35 + B.i * 0.25) % 1;
      B.b.position.set(-2.4 + B.i * 1.6 + Math.sin(t * 2.5 + B.i) * 0.3, 2.8 + cyc * 3.8, 0.4);
      B.b.rotation.z = Math.sin(t * 3.2 + B.i) * 0.28;
    }
  };
}

// ── AI dioramas (long04) ─────────────────────────────────────────────
function aiBrain(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Dark tech floor + glowing back wall
  heroGroup.add(tbox(18, 0.3, 9, '#1b2340', 0, 0.12, -1.5));
  heroGroup.add(tbox(18, 5.6, 0.3, '#121a33', 0, 3.0, -4.6));
  for (let i = 0; i < 9; i++) heroGroup.add(tbox(0.06, 5.2, 0.06, '#1f6feb', -7.2 + i * 1.8, 3.0, -4.42));
  // Neural network: 4 layers of glowing nodes + links
  const layers = [3, 4, 4, 3], nodes = [];
  layers.forEach((n, li) => {
    for (let j = 0; j < n; j++) {
      const x = -3.6 + li * 2.4, y = 2.0 + (j - (n - 1) / 2) * 1.0;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), toonMat(li % 2 ? '#ffd23f' : '#4dabf7'));
      m.position.set(x, y + 0.9, -2.6);
      heroGroup.add(m);
      nodes.push({ m, li, j });
    }
  });
  for (let li = 0; li < 3; li++) {
    for (let a = 0; a < layers[li]; a++) for (let b = 0; b < layers[li + 1]; b++) {
      const x1 = -3.6 + li * 2.4, y1 = 2.9 + (a - (layers[li] - 1) / 2) * 1.0;
      const x2 = x1 + 2.4, y2 = 2.9 + (b - (layers[li + 1] - 1) / 2) * 1.0;
      const len = Math.hypot(x2 - x1, y2 - y1);
      const l = tbox(len, 0.03, 0.03, '#5c7cfa', (x1 + x2) / 2, (y1 + y2) / 2, -2.65);
      l.rotation.z = Math.atan2(y2 - y1, x2 - x1);
      heroGroup.add(l);
    }
  }
  // Server racks on sides
  for (const sx of [-6.4, 6.4]) {
    heroGroup.add(tbox(1.5, 3.6, 1.2, '#343a40', sx, 2.0, -2.2));
    for (let k = 0; k < 5; k++) heroGroup.add(tbox(1.2, 0.12, 0.1, k % 2 ? '#51cf66' : '#ff6b6b', sx, 0.9 + k * 0.6, -1.55));
  }
  return (t) => {
    for (const n of nodes) {
      const k = 1 + 0.25 * Math.sin(t * 4 - n.li * 1.3 + n.j);
      n.m.scale.setScalar(k);
    }
  };
}

function aiTokens(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  heroGroup.add(tbox(18, 0.3, 9, '#233252', 0, 0.12, -1.5));
  heroGroup.add(tbox(18, 5.6, 0.3, '#16213e', 0, 3.0, -4.6));
  // Conveyor belt of word-token blocks
  heroGroup.add(tbox(11, 0.3, 1.3, '#495057', -1.2, 0.5, -2.2));
  const cols = ['#ff6b6b', '#ffd23f', '#51cf66', '#4dabf7', '#c77dff', '#ff922b'];
  const blocks = [];
  for (let i = 0; i < 7; i++) {
    const b = tbox(1.0 + (i % 3) * 0.25, 0.7, 0.9, cols[i % 6], 0, 1.1, -2.2);
    heroGroup.add(b);
    blocks.push({ b, i });
  }
  // Probability bar chart on the right: which token next?
  const bars = [];
  const hs = [2.8, 1.5, 0.8, 0.4];
  hs.forEach((h, i) => {
    const bar = tbox(0.7, 1, 0.7, i === 0 ? '#ffd23f' : '#74c0fc', 4.6 + i * 1.0, 0.6, -2.0);
    heroGroup.add(bar);
    bars.push({ bar, h, i });
  });
  // Magnifier ring
  const ring = tcyl(0.9, 0.9, 0.12, 24, '#ffd23f', -4.6, 3.3, -2.4);
  ring.rotation.x = Math.PI / 2;
  heroGroup.add(ring);
  return (t) => {
    for (const B of blocks) {
      const x = (((t * 1.2 + B.i * 1.7) % 12) - 7.2);
      B.b.position.x = x;
      B.b.position.y = 1.1 + Math.abs(Math.sin(t * 3 + B.i)) * 0.05;
    }
    for (const R of bars) {
      const k = R.h * (0.85 + 0.15 * Math.sin(t * 3 + R.i * 1.7));
      R.bar.scale.y = k;
      R.bar.position.y = 0.35 + k / 2;
    }
    ring.position.x = -4.6 + Math.sin(t * 1.2) * 0.5;
  };
}

function aiHallu(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  heroGroup.add(tbox(18, 0.3, 9, '#2b2540', 0, 0.12, -1.5));
  heroGroup.add(tbox(18, 5.6, 0.3, '#1d1830', 0, 3.0, -4.6));
  // Courthouse: steps, columns, pediment
  heroGroup.add(tbox(6.6, 0.4, 2.6, '#ced4da', -3.2, 0.45, -2.6));
  for (let i = 0; i < 5; i++) heroGroup.add(tcyl(0.22, 0.24, 2.6, 12, '#f1f3f5', -5.6 + i * 1.2, 1.95, -2.6));
  heroGroup.add(tbox(6.2, 0.35, 2.2, '#dee2e6', -3.2, 3.4, -2.6));
  const ped = tbox(3.4, 0.8, 1.8, '#e9ecef', -3.2, 3.95, -2.6);
  heroGroup.add(ped);
  // Floating fake case papers with red ? stamps
  const papers = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    g.add(tbox(0.7, 0.92, 0.04, '#fff9db', 0, 0, 0));
    g.add(tbox(0.42, 0.1, 0.06, '#868e96', 0, 0.2, 0.02));
    g.add(tbox(0.42, 0.1, 0.06, '#868e96', 0, 0.02, 0.02));
    g.add(tbox(0.24, 0.24, 0.07, '#e63946', 0.0, -0.26, 0.03));
    heroGroup.add(g);
    papers.push({ g, i });
  }
  // Red falling stock arrow (Bard / -100 milyar $)
  heroGroup.add(tbox(0.14, 3.6, 0.14, '#adb5bd', 3.2, 2.3, -2.6));
  heroGroup.add(tbox(4.0, 0.14, 0.14, '#adb5bd', 5.1, 0.55, -2.6));
  const seg = [];
  [[3.8, 3.5], [4.6, 3.0], [5.2, 3.2], [5.9, 1.9], [6.6, 1.3]].forEach((p, i, a) => {
    if (i === 0) return;
    const q = a[i - 1], len = Math.hypot(p[0] - q[0], p[1] - q[1]);
    const l = tbox(len, 0.16, 0.16, '#e63946', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.2, -2.55);
    l.rotation.z = Math.atan2(p[1] - q[1], p[0] - q[0]);
    heroGroup.add(l); seg.push(l);
  });
  return (t) => {
    for (const P of papers) {
      const c = (t * 0.25 + P.i / 6) % 1;
      P.g.position.set(-5.2 + P.i * 0.95 + Math.sin(t * 2 + P.i) * 0.2, 1.4 + c * 3.4, -0.6);
      P.g.rotation.z = Math.sin(t * 3 + P.i) * 0.3;
    }
    seg.forEach((l, i) => { l.scale.y = 1 + 0.2 * Math.sin(t * 5 + i); });
  };
}

// ── Hans Island Whisky War diorama (v30) ─────────────────────────────
function hansIsland(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Arctic ocean + floating ice floes
  const water = makeWater(THREE, toonMat, 28, 14, '#1b6ca8');
  water.position.set(0, 0.04, -1.2);
  heroGroup.add(water);

  const floes = [];
  const floeSpecs = [
    [-4.6, -1.8, 2.4, 0.35, 1.8],
    [4.5, -2.0, 2.6, 0.40, 1.9],
    [-3.4, 1.4, 1.9, 0.28, 1.3],
    [3.5, 1.3, 2.0, 0.28, 1.4],
  ];
  for (let i = 0; i < floeSpecs.length; i++) {
    const [fx, fz, w, h, d] = floeSpecs[i];
    const m = tbox(w, h, d, '#e6f4fb', fx, h / 2 + 0.04, fz);
    heroGroup.add(m);
    floes.push({ m, fx, fz, i });
  }

  // Central rocky Hans Island with snow cap
  heroGroup.add(tcyl(2.9, 3.6, 1.3, 10, '#5c677d', 0, 0.65, -0.8));
  heroGroup.add(tcyl(2.2, 2.8, 0.9, 10, '#6c757d', 0, 1.65, -0.8));
  heroGroup.add(tcyl(2.25, 2.35, 0.32, 10, '#f8fafc', 0, 2.15, -0.8));

  // Tall flagpole on island summit
  heroGroup.add(tcyl(0.08, 0.1, 3.6, 10, '#dee2e6', 0, 3.9, -0.8));
  heroGroup.add(tcyl(0.18, 0.18, 0.22, 12, '#ffd60a', 0, 5.72, -0.8));

  // Flag 1: Canadian red-white-red flag
  const caFlag = new THREE.Group();
  caFlag.add(tbox(0.55, 1.05, 0.06, '#d90429', 0.32, 0, 0));
  caFlag.add(tbox(0.85, 1.05, 0.06, '#ffffff', 1.02, 0, 0));
  caFlag.add(tbox(0.32, 0.42, 0.08, '#d90429', 1.02, 0, 0.01)); // maple leaf emblem
  caFlag.add(tbox(0.55, 1.05, 0.06, '#d90429', 1.72, 0, 0));
  caFlag.position.set(0.05, 4.95, -0.8);
  heroGroup.add(caFlag);

  // Flag 2: Danish red flag with white Nordic cross
  const dkFlag = new THREE.Group();
  dkFlag.add(tbox(1.95, 1.05, 0.06, '#c8102e', 1.02, 0, 0));
  dkFlag.add(tbox(1.98, 0.22, 0.08, '#ffffff', 1.02, 0, 0.01));
  dkFlag.add(tbox(0.22, 1.08, 0.08, '#ffffff', 0.68, 0, 0.01));
  dkFlag.position.set(0.05, 3.1, -0.8);
  heroGroup.add(dkFlag);

  // Giant cartoon bottles at the base of the flagpole (amber Whisky + green Schnapps)
  const makeBottle = (bodyC, labelC, capC) => {
    const g = new THREE.Group();
    g.add(tcyl(0.36, 0.38, 1.05, 12, bodyC, 0, 0.52, 0));
    g.add(tcyl(0.14, 0.34, 0.32, 12, bodyC, 0, 1.18, 0));
    g.add(tcyl(0.14, 0.14, 0.36, 10, bodyC, 0, 1.50, 0));
    g.add(tcyl(0.16, 0.16, 0.14, 10, capC, 0, 1.72, 0));
    g.add(tbox(0.54, 0.44, 0.42, labelC, 0, 0.54, 0.14));
    return g;
  };
  const whisky = makeBottle('#b5651d', '#fff3bf', '#ffd60a');
  whisky.position.set(-1.35, 2.25, -0.2);
  heroGroup.add(whisky);

  const schnapps = makeBottle('#2b9348', '#f8f9fa', '#e63946');
  schnapps.position.set(1.35, 2.25, -0.2);
  heroGroup.add(schnapps);

  // Cute Arctic patrol boat sailing behind the island
  const boat = new THREE.Group();
  boat.add(tbox(2.5, 0.55, 0.9, '#2b2d42', 0, 0.3, 0));
  boat.add(tbox(1.1, 0.65, 0.72, '#edf2f4', -0.2, 0.85, 0));
  boat.add(tcyl(0.14, 0.16, 0.55, 10, '#e63946', -0.2, 1.38, 0));
  boat.position.set(-3.2, 0.12, -3.5);
  heroGroup.add(boat);

  return (t) => {
    // Smoothly swap Canadian and Danish flags up/down the pole!
    const s = Math.sin(t * 1.1);
    const caUp = s >= 0 ? 1 : 0;
    const blend = 0.5 + 0.5 * Math.tanh(s * 3.5);
    caFlag.position.y = 2.75 + blend * 2.25;
    caFlag.scale.setScalar(0.35 + blend * 0.65);
    caFlag.rotation.y = Math.sin(t * 4.5) * 0.14;

    const dkBlend = 1 - blend;
    dkFlag.position.y = 2.75 + dkBlend * 2.25;
    dkFlag.scale.setScalar(0.35 + dkBlend * 0.65);
    dkFlag.rotation.y = Math.sin(t * 4.5 + 1.2) * 0.14;

    whisky.position.y = 2.28 + Math.abs(Math.sin(t * 2.6)) * 0.18 * (caUp ? 1.2 : 0.4);
    whisky.rotation.z = Math.sin(t * 2.2) * 0.08;
    schnapps.position.y = 2.28 + Math.abs(Math.sin(t * 2.6 + 1.5)) * 0.18 * (caUp ? 0.4 : 1.2);
    schnapps.rotation.z = -Math.sin(t * 2.2) * 0.08;

    boat.position.x = Math.sin(t * 0.45) * 4.0;
    boat.rotation.y = Math.cos(t * 0.45) >= 0 ? 0 : Math.PI;
    boat.position.y = 0.12 + Math.sin(t * 3.0) * 0.06;

    for (const f of floes) {
      f.m.position.y = 0.22 + Math.sin(t * 1.8 + f.i * 1.4) * 0.05;
    }
  };
}

// ── Paris Charles de Gaulle Terminal 1 diorama (v31) ─────────────────
function parisTerminal(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Terminal polished floor + tall back glass facade
  heroGroup.add(tbox(18, 0.25, 10, '#cfd8dc', 0, 0.12, -1.2));
  heroGroup.add(tbox(18, 5.8, 0.28, '#2b4c7e', 0, 3.0, -4.6));
  // Glass mullions (vertical architectural steel beams)
  for (let i = -3; i <= 3; i++) {
    heroGroup.add(tbox(0.18, 5.6, 0.34, '#37474f', i * 2.2, 3.0, -4.45));
  }
  heroGroup.add(tbox(18, 0.28, 0.38, '#37474f', 0, 5.6, -4.4));

  // Big split-flap DEPARTURES board high on the back wall
  heroGroup.add(tbox(5.4, 1.85, 0.25, '#1b263b', 0, 4.35, -3.9));
  heroGroup.add(tbox(5.1, 0.28, 0.28, '#ffd60a', 0, 5.0, -3.85));
  const rows = [];
  for (let r = 0; r < 4; r++) {
    const bar = tbox(4.4, 0.18, 0.28, r % 2 === 0 ? '#ffd60a' : '#51cf66', 0, 4.55 - r * 0.32, -3.85);
    heroGroup.add(bar);
    rows.push({ bar, r });
  }

  // Iconic red plastic airport bench (Terminal 1!)
  heroGroup.add(tbox(4.2, 0.22, 1.05, '#e63946', 0, 0.95, -1.6));
  heroGroup.add(tbox(4.2, 0.85, 0.18, '#e63946', 0, 1.48, -2.05));
  for (const lx of [-1.75, 0, 1.75]) {
    heroGroup.add(tbox(0.16, 0.85, 0.85, '#343a40', lx, 0.52, -1.6));
  }

  // Stacked vintage suitcases & diary beside the red bench
  heroGroup.add(tbox(1.15, 0.82, 0.55, '#8d5524', -2.85, 0.65, -1.35));
  heroGroup.add(tbox(1.20, 0.12, 0.58, '#ffd60a', -2.85, 0.65, -1.35));
  heroGroup.add(tbox(0.95, 0.65, 0.48, '#1d3557', -2.80, 1.38, -1.35));
  heroGroup.add(tbox(1.05, 0.72, 0.52, '#6c757d', 2.85, 0.60, -1.35));
  heroGroup.add(tbox(0.75, 0.16, 0.55, '#fff9db', 2.85, 1.05, -1.35)); // diary stack

  // Animated cartoon passenger jet gliding across the window outside!
  const plane = new THREE.Group();
  const fuse = tcyl(0.28, 0.24, 2.6, 12, '#f8f9fa', 0, 0, 0);
  fuse.rotation.z = Math.PI / 2;
  plane.add(fuse);
  plane.add(tbox(0.65, 0.08, 2.4, '#adb5bd', 0.1, -0.05, 0));
  plane.add(tbox(0.55, 0.75, 0.1, '#e63946', -1.1, 0.42, 0));
  plane.add(tbox(0.45, 0.18, 0.32, '#4dabf7', 0.95, 0.14, 0));
  plane.position.set(-4.5, 2.75, -3.5);
  heroGroup.add(plane);

  // Floating missing passport icon with red X stamp
  const pass = new THREE.Group();
  pass.add(tbox(0.72, 0.96, 0.08, '#9b111e', 0, 0, 0));
  pass.add(tbox(0.44, 0.12, 0.1, '#ffd60a', 0, 0.22, 0.02));
  const x1 = tbox(0.55, 0.11, 0.12, '#ff6b6b', 0, -0.14, 0.04);
  x1.rotation.z = 0.78;
  const x2 = tbox(0.55, 0.11, 0.12, '#ff6b6b', 0, -0.14, 0.04);
  x2.rotation.z = -0.78;
  pass.add(x1, x2);
  pass.position.set(2.35, 2.75, -1.2);
  heroGroup.add(pass);

  return (t) => {
    const px = (((t * 1.45) % 12.0) - 6.0);
    plane.position.x = px;
    plane.position.y = 2.65 + Math.sin(t * 1.8) * 0.22;
    plane.rotation.z = Math.cos(t * 1.8) * 0.05;

    pass.position.y = 2.55 + Math.sin(t * 2.4) * 0.25;
    pass.rotation.y = Math.sin(t * 1.6) * 0.35;

    for (const R of rows) {
      R.bar.scale.x = 0.72 + 0.28 * Math.abs(Math.sin(t * 2.2 + R.r * 1.3));
    }
  };
}

// ── 1939 Erzincan Earthquake Prison Gate diorama (v32) ───────────────
function erzincanPrison(ctx) {
  const { THREE, heroGroup, tbox, tcyl } = ctx;
  // Snowy ground + stone prison walls with dramatic crack
  heroGroup.add(tbox(18, 0.28, 12, '#dde7f0', 0, 0.12, -1.5));
  // Left & right prison stone towers
  heroGroup.add(tbox(3.2, 4.4, 2.2, '#6c757d', -3.6, 2.2, -3.2));
  heroGroup.add(tbox(3.2, 4.4, 2.2, '#6c757d', 3.6, 2.2, -3.2));
  heroGroup.add(tbox(3.5, 0.35, 2.4, '#f8fafc', -3.6, 4.55, -3.2)); // snow cap
  heroGroup.add(tbox(3.5, 0.35, 2.4, '#f8fafc', 3.6, 4.55, -3.2));
  // Top stone arch beam
  heroGroup.add(tbox(4.6, 0.9, 1.8, '#5c677d', 0, 4.0, -3.2));
  heroGroup.add(tbox(4.8, 0.28, 1.9, '#f8fafc', 0, 4.58, -3.2));

  // Two swinging iron-bar prison gates opening wide!
  const makeGate = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.95, 0.2, -3.0);
    const dir = -side;
    pivot.add(tbox(1.85, 0.14, 0.12, '#212529', dir * 0.92, 3.25, 0));
    pivot.add(tbox(1.85, 0.14, 0.12, '#212529', dir * 0.92, 0.35, 0));
    for (let i = 0; i < 5; i++) {
      pivot.add(tcyl(0.055, 0.055, 3.0, 8, '#343a40', dir * (0.2 + i * 0.36), 1.8, 0));
    }
    heroGroup.add(pivot);
    return pivot;
  };
  const gateL = makeGate(-1);
  const gateR = makeGate(1);

  // Rubble blocks on sides + glowing warm rescue lanterns
  heroGroup.add(tbox(1.1, 0.65, 0.85, '#868e96', -4.2, 0.5, -1.2));
  heroGroup.add(tbox(0.85, 0.5, 0.75, '#adb5bd', 4.1, 0.42, -1.0));
  const lanterns = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.add(tcyl(0.22, 0.22, 0.48, 10, '#ffd60a', 0, 0, 0));
    g.add(tcyl(0.28, 0.12, 0.18, 10, '#212529', 0, 0.32, 0));
    g.position.set(-2.2 + i * 2.2, 1.8, -1.6);
    heroGroup.add(g);
    lanterns.push({ g, i });
  }

  return (t) => {
    // Gates swing open warmly
    const open = 0.65 + 0.35 * Math.sin(t * 0.9);
    gateL.rotation.y = -open * 1.15;
    gateR.rotation.y = open * 1.15;
    for (const L of lanterns) {
      L.g.position.y = 1.85 + Math.sin(t * 2.4 + L.i * 1.7) * 0.18;
      L.g.rotation.z = Math.sin(t * 2.0 + L.i) * 0.12;
    }
  };
}

// ── 1944 Rhodes Turkish Consulate diorama (v33) ──────────────────────
function rhodesConsulate(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Aegean sea + Mediterranean stone quay
  const water = makeWater(THREE, toonMat, 28, 12, '#1c7ed6');
  water.position.set(0, 0.04, -3.5);
  heroGroup.add(water);
  heroGroup.add(tbox(18, 0.45, 5.5, '#e9d8a6', 0, 0.22, -0.4));

  // Classic warm limestone Turkish Consulate building
  heroGroup.add(tbox(6.8, 3.6, 2.6, '#f4e3c1', 0, 2.2, -3.4));
  heroGroup.add(tbox(7.2, 0.35, 2.9, '#c85a32', 0, 4.15, -3.4)); // terracotta roof trim
  // Arched dark doorway & windows
  heroGroup.add(tbox(1.2, 2.0, 0.18, '#5c3a21', 0, 1.4, -2.06));
  for (const wx of [-2.2, 2.2]) {
    heroGroup.add(tbox(1.1, 1.1, 0.16, '#1d3557', wx, 2.55, -2.06));
    heroGroup.add(tbox(1.22, 0.14, 0.22, '#dee2e6', wx, 1.98, -2.04));
  }

  // Tall flagpole with waving Turkish red flag + white crescent
  heroGroup.add(tcyl(0.07, 0.09, 2.8, 10, '#dee2e6', 0, 5.5, -2.4));
  const flag = new THREE.Group();
  flag.add(tbox(2.0, 1.15, 0.06, '#e30a17', 1.0, 0, 0));
  const c1 = tcyl(0.32, 0.32, 0.08, 18, '#ffffff', 0.72, 0, 0.02);
  c1.rotation.x = Math.PI / 2;
  const c2 = tcyl(0.25, 0.25, 0.09, 18, '#e30a17', 0.82, 0, 0.03);
  c2.rotation.x = Math.PI / 2;
  flag.add(c1, c2, tbox(0.18, 0.18, 0.08, '#ffffff', 1.18, 0, 0.02));
  flag.position.set(0.04, 6.2, -2.4);
  heroGroup.add(flag);

  // Floating Turkish passport documents saving 42 people
  const docs = [];
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Group();
    d.add(tbox(0.62, 0.82, 0.06, '#c92a2a', 0, 0, 0));
    d.add(tbox(0.36, 0.1, 0.08, '#ffd60a', 0, 0.18, 0.02));
    d.add(tbox(0.26, 0.26, 0.08, '#ffd60a', 0, -0.1, 0.02));
    heroGroup.add(d);
    docs.push({ d, i });
  }

  return (t) => {
    flag.rotation.y = Math.sin(t * 4.2) * 0.18;
    for (const D of docs) {
      const cyc = (t * 0.32 + D.i * 0.25) % 1;
      D.d.position.set(-2.4 + D.i * 1.6, 1.8 + cyc * 2.8, -1.2);
      D.d.rotation.z = Math.sin(t * 2.6 + D.i) * 0.22;
    }
  };
}

// ── 1983 Stanislav Petrov Nuclear Bunker diorama (v34) ───────────────
function petrovBunker(ctx) {
  const { THREE, heroGroup, tbox, tcyl, toonMat } = ctx;
  // Dark Cold War command room
  heroGroup.add(tbox(18, 0.25, 10, '#1f2937', 0, 0.12, -1.5));
  heroGroup.add(tbox(18, 5.8, 0.3, '#111827', 0, 3.0, -4.6));

  // Giant glowing Soviet early-warning radar screen
  heroGroup.add(tbox(6.8, 3.2, 0.28, '#0b132b', 0, 3.4, -4.1));
  heroGroup.add(tbox(6.4, 2.8, 0.3, '#1b4332', 0, 3.4, -4.02));
  // Grid lines on radar
  for (let i = -2; i <= 2; i++) heroGroup.add(tbox(0.05, 2.7, 0.32, '#40916c', i * 1.2, 3.4, -3.98));
  for (let j = -1; j <= 1; j++) heroGroup.add(tbox(6.3, 0.05, 0.32, '#40916c', 0, 3.4 + j * 0.8, -3.98));

  // 5 blinking red missile blips on radar
  const blips = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), toonMat('#ff2a2a'));
    b.position.set(-2.1 + i * 1.05, 2.7 + (i % 2) * 0.6, -3.82);
    heroGroup.add(b);
    blips.push({ b, i });
  }

  // Dramatic red launch button console in center foreground
  heroGroup.add(tbox(2.2, 1.35, 1.2, '#374151', 0, 0.72, -2.2));
  const btn = tcyl(0.45, 0.48, 0.28, 16, '#e63946', 0, 1.52, -2.2);
  heroGroup.add(btn);

  // Two flashing red warning siren beacons on top corners
  const sirens = [];
  for (const sx of [-3.9, 3.9]) {
    heroGroup.add(tcyl(0.28, 0.32, 0.22, 12, '#495057', sx, 4.95, -3.8));
    const s = tcyl(0.22, 0.25, 0.42, 12, '#ff2a2a', sx, 5.25, -3.8);
    heroGroup.add(s);
    sirens.push(s);
  }

  return (t) => {
    for (const B of blips) {
      const p = 0.65 + 0.55 * Math.abs(Math.sin(t * 5.0 + B.i * 0.9));
      B.b.scale.setScalar(p);
      B.b.position.y = 2.6 + ((t * 0.45 + B.i * 0.18) % 1) * 1.4;
    }
    btn.position.y = 1.52 + Math.sin(t * 4.0) * 0.04;
    sirens.forEach((s, i) => {
      s.scale.setScalar(0.9 + 0.25 * Math.abs(Math.sin(t * 6.5 + i * 1.5)));
    });
  };
}

// ── 1943 Franz Stigler & Charlie Brown Sky Escort diorama (v35) ──────
function skyEscort(ctx) {
  const { THREE, heroGroup, tbox, tcyl } = ctx;
  // Fluffy stylized cloud deck below
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.add(tbox(2.4, 0.65, 1.4, '#f8fafc', 0, 0, 0));
    c.add(tbox(1.5, 0.55, 1.1, '#ffffff', 0.3, 0.4, 0));
    c.position.set(-5.0 + i * 2.1, 0.7 + (i % 2) * 0.35, -3.2 - (i % 3) * 0.8);
    heroGroup.add(c);
    clouds.push({ c, i });
  }

  // Damaged American B-17 bomber (big olive-gray 4-engine plane with smoke trail)
  const b17 = new THREE.Group();
  const bFuse = tcyl(0.32, 0.26, 3.0, 12, '#6c757d', 0, 0, 0);
  bFuse.rotation.z = Math.PI / 2;
  b17.add(bFuse);
  b17.add(tbox(0.85, 0.1, 3.2, '#868e96', 0.2, 0.02, 0)); // wide wings
  b17.add(tbox(0.65, 0.75, 0.12, '#495057', -1.25, 0.42, 0)); // tail fin
  b17.add(tbox(0.55, 0.22, 0.34, '#74c0fc', 1.05, 0.18, 0)); // cockpit
  b17.position.set(-1.1, 3.2, -2.5);
  heroGroup.add(b17);

  // German Bf-109 fighter flying protectively alongside!
  const bf = new THREE.Group();
  const fFuse = tcyl(0.2, 0.15, 2.0, 12, '#4a5568', 0, 0, 0);
  fFuse.rotation.z = Math.PI / 2;
  bf.add(fFuse);
  bf.add(tbox(0.55, 0.08, 2.1, '#718096', 0.15, -0.02, 0));
  bf.add(tbox(0.38, 0.52, 0.08, '#ffd60a', -0.82, 0.28, 0)); // yellow tail marking
  bf.add(tbox(0.35, 0.18, 0.22, '#90e0ef', 0.45, 0.14, 0));
  bf.position.set(1.65, 2.85, -1.8);
  heroGroup.add(bf);

  // Smoke puffs trailing behind damaged B-17 engine
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const p = tbox(0.45, 0.45, 0.45, '#ced4da', -2.8 - i * 0.6, 3.1, -2.5);
    heroGroup.add(p);
    puffs.push({ p, i });
  }

  return (t) => {
    b17.position.y = 3.25 + Math.sin(t * 1.9) * 0.22;
    b17.rotation.x = Math.sin(t * 1.5) * 0.08;
    bf.position.y = 2.95 + Math.sin(t * 1.9 + 0.5) * 0.22;
    bf.rotation.x = Math.sin(t * 2.6) * 0.24; // friendly wing-waggle!
    for (const C of clouds) {
      C.c.position.x = (((t * 1.3 + C.i * 2.2) % 13.2) - 6.6);
    }
    for (const P of puffs) {
      const c = (t * 0.8 + P.i * 0.25) % 1;
      P.p.position.set(-2.2 - c * 3.0, 3.2 + c * 0.5, -2.5);
      P.p.scale.setScalar(0.5 + c * 0.9);
    }
  };
}

// ── 1923 $1 Insulin Patent Lab diorama (v36) ─────────────────────────
function insulinLab(ctx) {
  const { THREE, heroGroup, tbox, tcyl } = ctx;
  // Lab floor & vintage tiled wall
  heroGroup.add(tbox(18, 0.25, 10, '#dce4ec', 0, 0.12, -1.5));
  heroGroup.add(tbox(18, 5.8, 0.3, '#264653', 0, 3.0, -4.6));

  // Wooden lab workbench
  heroGroup.add(tbox(7.2, 1.35, 1.8, '#8d5524', 0, 0.72, -2.6));
  heroGroup.add(tbox(7.5, 0.18, 2.0, '#e9ecef', 0, 1.45, -2.6));

  // 3 glowing glass insulin vials on the bench
  const vials = [];
  const vCols = ['#4dabf7', '#51cf66', '#74c0fc'];
  for (let i = 0; i < 3; i++) {
    const v = new THREE.Group();
    v.add(tcyl(0.36, 0.36, 1.05, 14, vCols[i], 0, 0.52, 0));
    v.add(tcyl(0.24, 0.24, 0.22, 12, '#dee2e6', 0, 1.16, 0));
    v.add(tcyl(0.28, 0.28, 0.14, 12, '#e63946', 0, 1.32, 0));
    v.add(tbox(0.55, 0.42, 0.42, '#ffffff', 0, 0.54, 0.15));
    v.position.set(-2.2 + i * 1.1, 1.54, -2.5);
    heroGroup.add(v);
    vials.push({ v, i });
  }

  // Giant spinning $1 gold coin on the left-top
  const coin = new THREE.Group();
  const disc = tcyl(0.85, 0.85, 0.18, 20, '#ffd60a', 0, 0, 0);
  disc.rotation.x = Math.PI / 2;
  coin.add(disc);
  coin.add(tbox(0.22, 0.95, 0.24, '#b5651d', 0, 0, 0)); // bold "1" pillar
  coin.position.set(-1.3, 3.75, -2.3);
  heroGroup.add(coin);

  // Skyrocketing red price bars on the right ($1 -> $300!)
  const bars = [];
  const heights = [0.6, 1.3, 2.1, 3.1];
  for (let i = 0; i < 4; i++) {
    const b = tbox(0.55, heights[i], 0.55, i === 0 ? '#51cf66' : '#e63946', 1.1 + i * 0.72, 1.54 + heights[i] / 2, -2.5);
    heroGroup.add(b);
    bars.push({ b, h: heights[i], i });
  }

  return (t) => {
    coin.rotation.y = t * 2.2;
    coin.position.y = 3.75 + Math.sin(t * 2.5) * 0.18;
    for (const V of vials) {
      V.v.position.y = 1.54 + Math.abs(Math.sin(t * 2.4 + V.i * 1.1)) * 0.14;
    }
    for (const B of bars) {
      const k = 0.88 + 0.14 * Math.sin(t * 3.2 + B.i * 0.9);
      B.b.scale.y = k;
      B.b.position.y = 1.54 + (B.h * k) / 2;
    }
  };
}

export const EXTRA_HEROES = {
  ai_brain: aiBrain,
  ai_tokens: aiTokens,
  ai_hallu: aiHallu,
  hans_island: hansIsland,
  paris_terminal: parisTerminal,
  erzincan_prison: erzincanPrison,
  rhodes_consulate: rhodesConsulate,
  petrov_bunker: petrovBunker,
  sky_escort: skyEscort,
  insulin_lab: insulinLab,
  halic_chain: halicChain,
  ships_hill: shipsHill,
  city_walls: cityWalls,
  golden_horn_fleet: goldenHornFleet,
  nusrat_mines: nusratMines,
  dardanelles_fleet: dardanellesFleet,
  mecidiye_bastion: mecidiyeBastion,
  canakkale_monument: canakkaleMonument,
  galata_flight: galataFlight,
  okmeydani_test: okmeydaniTest,
  lagari_rocket: lagariRocket,
  bosphorus_physics: bosphorusPhysics,
  galata_bridge: galataBridge,
  volvo_harbor: volvoHarbor,
};
