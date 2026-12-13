"use strict";
/* draw.js — a three-ink harbour survey on cream stock.
   Navy soundings under a scalloped waterline, vermilion gauge needles,
   engraved fish, square-cut paper shadows. The only bright red in the
   water is the float, so a bite reads immediately. */

const SlipDraw = (() => {
  const W = 1280, H = 720;
  const HEADER = 64, WATER_W = 928, SURFACE = 274, FOOTER = 620;
  const INK = "#16324f", DEEP = "#0f2740", STAMP = "#c93a22";
  const CREAM = "#f3ead6", PAPER = "#fbf6e9", COPPER = "#a85b2a";
  const SERIF = "Georgia, 'Times New Roman', serif";
  const MONO = "'Courier New', monospace";

  const BUTTONS = {
    start: { x: 330, y: 642, w: 240, h: 52 },
    nextDay: { x: 330, y: 642, w: 240, h: 52 },
    grip: { x: 962, y: 486, w: 284, h: 44 },
    reel: { x: 962, y: 538, w: 284, h: 44 },
    bait: { x: 962, y: 592, w: 138, h: 0 },
    codex: { x: 1112, y: 592, w: 134, h: 0 },
  };

  function depthY(depth) { return SURFACE + depth * 62; }
  function rodTip(state) {
    if (state.mode === "title") return { x: 225, y: 135 };
    const bend = state.mode === "fight" ? state.fight.tension * 0.22 : 6;
    const lean = state.mode === "fight" ? state.fight.lean * 14 : 0;
    return { x: 252 + lean, y: 128 + bend };
  }

  function paperShadow(ctx, x, y, w, h) {
    ctx.fillStyle = "rgba(22,50,79,0.22)";
    ctx.fillRect(x + 7, y + 7, w, h);
  }

  function stampText(ctx, text, x, y, size, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle || -0.06);
    ctx.font = "bold " + size + "px " + SERIF;
    const w = ctx.measureText(text).width + 26;
    ctx.strokeStyle = STAMP;
    ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2, -size * 0.78, w, size * 1.35);
    ctx.fillStyle = STAMP;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, 2);
    ctx.restore();
  }

  /* ---------- sky, station, water ---------- */

  const SKY = { Dawn: "#f0d3ac", Morning: "#f3ead6", Noon: "#eef0d6", Dusk: "#e9b58c" };

  function drawSky(ctx, state, t) {
    ctx.fillStyle = SKY[state.phase] || CREAM;
    ctx.fillRect(0, HEADER, WATER_W, SURFACE - HEADER);
    /* engraved sun, travelling with the day */
    const dayFrac = 1 - state.clockLeft / 240;
    const sunX = 120 + dayFrac * 700;
    const sunY = 210 - Math.sin(dayFrac * Math.PI) * 95;
    ctx.strokeStyle = COPPER;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(sunX, sunY, 19, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.02;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 31, sunY + Math.sin(a) * 31);
      ctx.lineTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40);
      ctx.stroke();
    }
    /* far shore: hatched headland and a lighthouse tick */
    ctx.fillStyle = "rgba(22,50,79,0.16)";
    ctx.beginPath();
    ctx.moveTo(430, SURFACE);
    ctx.quadraticCurveTo(600, 218, 760, 244);
    ctx.quadraticCurveTo(860, 258, WATER_W, SURFACE);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(22,50,79,0.45)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(500 + i * 46, 262 - Math.sin(i) * 8);
      ctx.lineTo(528 + i * 46, 252 - Math.sin(i) * 8);
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.fillRect(858, 196, 10, 52);
    ctx.fillStyle = STAMP;
    ctx.fillRect(856, 188, 14, 9);
    /* survey grid ticks */
    ctx.strokeStyle = "rgba(22,50,79,0.14)";
    ctx.lineWidth = 1;
    for (let x = 80; x < WATER_W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, HEADER + 8); ctx.lineTo(x, SURFACE); ctx.stroke();
    }
  }

  function drawStation(ctx, state, t) {
    /* gauge house */
    paperShadow(ctx, 26, 108, 118, 132);
    ctx.fillStyle = PAPER;
    ctx.fillRect(26, 108, 118, 132);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.strokeRect(26, 108, 118, 132);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(16, 110); ctx.lineTo(85, 72); ctx.lineTo(154, 110); ctx.closePath(); ctx.fill();
    ctx.fillStyle = STAMP;
    ctx.fillRect(80, 60, 10, 16);
    /* window with the day's light in it */
    ctx.fillStyle = state.phase === "Dusk" ? "#f2c14e" : "#bcd0d8";
    ctx.fillRect(44, 128, 34, 40);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.strokeRect(44, 128, 34, 40);
    ctx.beginPath(); ctx.moveTo(61, 128); ctx.lineTo(61, 168); ctx.stroke();
    /* tide board: ruler, numerals, vermilion needle */
    ctx.fillStyle = "#fffdf4";
    ctx.fillRect(94, 122, 36, 104);
    ctx.strokeRect(94, 122, 36, 104);
    ctx.fillStyle = INK;
    ctx.font = "11px " + MONO;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (let m = 1; m <= 5; m++) {
      const y = 132 + (m - 1) * 21;
      ctx.fillRect(94, y, m % 2 ? 14 : 9, 2);
      ctx.fillText(String(m), 114, y + 1);
    }
    const needleY = 132 + (2.6 + Math.sin(t * 0.5) * 0.5 - 1) * 21;
    ctx.fillStyle = STAMP;
    ctx.beginPath();
    ctx.moveTo(90, needleY); ctx.lineTo(104, needleY - 5); ctx.lineTo(104, needleY + 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "bold 12px " + SERIF;
    ctx.textAlign = "center";
    ctx.fillText("TIDE GAUGE", 85, 196);
    ctx.font = "11px " + SERIF;
    ctx.fillText("station No. 7", 85, 212);
    /* pier deck and pilings */
    ctx.fillStyle = "#8a6844";
    ctx.fillRect(0, 240, 308, 14);
    ctx.strokeStyle = "rgba(22,50,79,0.55)"; ctx.lineWidth = 1.5;
    for (let x = 8; x < 308; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 240); ctx.lineTo(x, 254); ctx.stroke();
    }
    ctx.fillStyle = "#6e5236";
    for (const px of [36, 128, 220, 292]) ctx.fillRect(px, 254, 15, 250);
    ctx.strokeStyle = "rgba(22,50,79,0.35)";
    for (const px of [36, 128, 220, 292]) {
      for (let y = 300; y < 490; y += 34) {
        ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px + 15, y + 8); ctx.stroke();
      }
    }
    /* crates and a coiled rope */
    ctx.fillStyle = "#a87f52";
    ctx.fillRect(150, 212, 34, 28);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.strokeRect(150, 212, 34, 28);
    ctx.beginPath(); ctx.moveTo(150, 212); ctx.lineTo(184, 240);
    ctx.moveTo(184, 212); ctx.lineTo(150, 240); ctx.stroke();
    ctx.strokeStyle = COPPER; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(206, 232, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(206, 232, 6, 0, Math.PI * 2); ctx.stroke();
  }

  function drawWaterline(ctx, t) {
    /* scalloped surface: the survey's signature line */
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= WATER_W; x += 4) {
      const y = SURFACE + Math.sin(x * 0.055 + t * 2.2) * 2.6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(22,50,79,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= WATER_W; x += 4) {
      const y = SURFACE + 9 + Math.sin(x * 0.045 + t * 1.7 + 2) * 2.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawUnderwater(ctx, state, t) {
    const grad = ctx.createLinearGradient(0, SURFACE, 0, FOOTER);
    grad.addColorStop(0, "#7fa8b8");
    grad.addColorStop(0.45, "#4d7d99");
    grad.addColorStop(1, "#274b63");
    ctx.fillStyle = grad;
    ctx.fillRect(0, SURFACE, WATER_W, FOOTER - SURFACE);
    /* sounding contours */
    ctx.strokeStyle = "rgba(243,234,214,0.20)";
    ctx.lineWidth = 1.5;
    for (let d = 1; d <= 5; d++) {
      ctx.beginPath();
      for (let x = 300; x <= WATER_W; x += 8) {
        const y = depthY(d) + Math.sin(x * 0.012 + d * 1.7) * 7;
        if (x === 300) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(243,234,214,0.75)";
      ctx.font = "bold 15px " + MONO;
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      ctx.fillText(d + "m", WATER_W - 10, depthY(d) - 12);
    }
    /* harbour floor */
    ctx.fillStyle = "#1d3a52";
    ctx.beginPath();
    ctx.moveTo(0, FOOTER);
    ctx.lineTo(0, 596);
    ctx.quadraticCurveTo(320, 572, 560, 594);
    ctx.quadraticCurveTo(760, 610, WATER_W, 590);
    ctx.lineTo(WATER_W, FOOTER);
    ctx.closePath(); ctx.fill();
    /* eelgrass bed */
    ctx.strokeStyle = "#3f7a5c";
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const gx = 486 + i * 7.5;
      const sway = Math.sin(t * 1.4 + i * 0.8) * 7;
      ctx.beginPath();
      ctx.moveTo(gx, 600);
      ctx.quadraticCurveTo(gx + sway * 0.4, 545, gx + sway, 498 - (i % 5) * 9);
      ctx.stroke();
    }
    /* channel buoy chain */
    ctx.strokeStyle = "rgba(243,234,214,0.5)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(812, SURFACE + 6); ctx.quadraticCurveTo(828, 440, 806, 592); ctx.stroke();
    ctx.setLineDash([]);
    /* light shafts */
    ctx.fillStyle = "rgba(243,234,214,0.07)";
    for (let i = 0; i < 4; i++) {
      const sx = 360 + i * 150 + Math.sin(t * 0.3 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(sx, SURFACE); ctx.lineTo(sx + 44, SURFACE);
      ctx.lineTo(sx + 96, FOOTER); ctx.lineTo(sx + 30, FOOTER);
      ctx.closePath(); ctx.fill();
    }
  }

  /* ---------- fish ---------- */

  function drawFishShape(ctx, x, y, len, dir, species, flop, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.rotate(flop || 0);
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    const h = len * (species.shape === "bream" || species.shape === "sole" ? 0.52
      : species.shape === "ribbon" || species.shape === "needle" ? 0.2
      : species.shape === "ray" ? 0.34 : 0.36);
    /* tail */
    ctx.fillStyle = species.ink;
    ctx.beginPath();
    if (species.shape === "ray") {
      ctx.moveTo(-len * 0.42, 0);
      ctx.quadraticCurveTo(-len * 0.85, len * 0.1, -len * 1.05, len * 0.34);
      ctx.quadraticCurveTo(-len * 0.7, len * 0.05, -len * 0.42, len * 0.12);
    } else {
      ctx.moveTo(-len * 0.4, 0);
      ctx.lineTo(-len * 0.68, -h * 0.62);
      ctx.lineTo(-len * 0.6, 0);
      ctx.lineTo(-len * 0.68, h * 0.62);
    }
    ctx.closePath(); ctx.fill();
    /* body */
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, species.ink);
    grad.addColorStop(0.62, species.ink);
    grad.addColorStop(1, species.belly);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.18, -h * 0.62, -len * 0.18, -h * 0.4);
    ctx.quadraticCurveTo(-len * 0.44, -h * 0.16, -len * 0.44, 0);
    ctx.quadraticCurveTo(-len * 0.44, h * 0.16, -len * 0.18, h * 0.4);
    ctx.quadraticCurveTo(len * 0.18, h * 0.62, len * 0.5, 0);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = DEEP; ctx.lineWidth = 2; ctx.stroke();
    /* dorsal + pectoral fins */
    ctx.fillStyle = species.ink;
    ctx.beginPath();
    ctx.moveTo(-len * 0.05, -h * 0.46);
    ctx.quadraticCurveTo(len * 0.08, -h * 0.85, len * 0.2, -h * 0.44);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(len * 0.12, h * 0.18);
    ctx.quadraticCurveTo(len * 0.02, h * 0.55, -len * 0.1, h * 0.42);
    ctx.closePath(); ctx.fill();
    /* engraved marks, one pattern per species */
    ctx.strokeStyle = "rgba(251,246,233,0.8)";
    ctx.fillStyle = "rgba(251,246,233,0.85)";
    ctx.lineWidth = 2;
    const mark = species.mark;
    if (mark === "bars" || mark === "waves" || mark === "chevrons") {
      for (let i = 0; i < 4; i++) {
        const mx = len * (0.22 - i * 0.16);
        ctx.beginPath();
        if (mark === "bars") { ctx.moveTo(mx, -h * 0.36); ctx.lineTo(mx - 3, h * 0.36); }
        else if (mark === "waves") {
          ctx.moveTo(mx, -h * 0.34);
          ctx.quadraticCurveTo(mx + 7, 0, mx, h * 0.34);
        } else {
          ctx.moveTo(mx + 6, -h * 0.3); ctx.lineTo(mx - 4, 0); ctx.lineTo(mx + 6, h * 0.3);
        }
        ctx.stroke();
      }
    } else if (mark === "stripe") {
      ctx.beginPath(); ctx.moveTo(len * 0.42, 0); ctx.lineTo(-len * 0.4, 0); ctx.stroke();
    } else if (mark === "seal") {
      ctx.strokeStyle = STAMP; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, h * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = STAMP;
      ctx.font = "bold " + Math.round(h * 0.42) + "px " + SERIF;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("7", 0, 1);
    } else {
      const spots = mark === "lanterns" ? 5 : 7;
      for (let i = 0; i < spots; i++) {
        const sx = len * (0.3 - (i % 4) * 0.2);
        const sy = (i % 2 ? -1 : 1) * h * (0.12 + (i % 3) * 0.09);
        ctx.beginPath();
        ctx.arc(sx, sy, mark === "inkblots" ? 5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mark === "lanterns") {
        ctx.strokeStyle = "#f2c14e";
        ctx.beginPath(); ctx.moveTo(len * 0.4, -h * 0.2);
        ctx.quadraticCurveTo(len * 0.62, -h * 0.7, len * 0.72, -h * 0.45); ctx.stroke();
        ctx.fillStyle = "#f2c14e";
        ctx.beginPath(); ctx.arc(len * 0.72, -h * 0.42, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    /* gill + eye + lip */
    ctx.strokeStyle = "rgba(15,39,64,0.65)"; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -h * 0.34);
    ctx.quadraticCurveTo(len * 0.22, 0, len * 0.3, h * 0.34);
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.beginPath(); ctx.arc(len * 0.38, -h * 0.14, Math.max(3, len * 0.045), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = DEEP;
    ctx.beginPath(); ctx.arc(len * 0.39, -h * 0.14, Math.max(1.6, len * 0.024), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAmbientFish(ctx, t) {
    const pool = SlipFish.allSpecies();
    for (let i = 0; i < 7; i++) {
      const sp = pool[(i * 3 + 1) % pool.length];
      const lane = depthY(1.6 + (i % 4) * 0.95);
      const span = 560;
      const drift = ((t * (14 + i * 4) + i * 173) % (span * 2));
      const dir = drift < span ? 1 : -1;
      const x = 330 + (dir > 0 ? drift : span * 2 - drift);
      const y = lane + Math.sin(t * 1.3 + i * 2.1) * 9;
      drawFishShape(ctx, x, y, 44 + (i % 3) * 12, dir, sp, Math.sin(t * 6 + i) * 0.05, 0.4);
    }
  }

  /* ---------- angler, rod, rig ---------- */

  function drawAngler(ctx, state, t) {
    const tip = rodTip(state);
    const hand = { x: 196, y: 196 };
    /* legs, coat, head, sou'wester hat */
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(172, 240); ctx.lineTo(168, 206); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(186, 240); ctx.lineTo(184, 206); ctx.stroke();
    ctx.fillStyle = "#274b63";
    ctx.beginPath();
    ctx.moveTo(158, 208); ctx.lineTo(196, 208); ctx.lineTo(190, 158); ctx.lineTo(164, 158);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = STAMP;
    ctx.fillRect(160, 196, 34, 6);
    ctx.fillStyle = "#e3b98d";
    ctx.beginPath(); ctx.arc(178, 146, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c9973f";
    ctx.beginPath();
    ctx.moveTo(158, 140); ctx.quadraticCurveTo(178, 122, 200, 140);
    ctx.lineTo(206, 144); ctx.lineTo(152, 144); ctx.closePath(); ctx.fill();
    /* arms to the rod */
    ctx.strokeStyle = "#274b63"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(186, 168); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(182, 176); ctx.lineTo(188, 204); ctx.stroke();
    /* cane rod, bending with tension */
    ctx.strokeStyle = "#7a5a34"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(178, 214);
    ctx.quadraticCurveTo(216, 168, tip.x, tip.y);
    ctx.stroke();
    /* reel drum */
    ctx.fillStyle = state.upgrades.reel ? "#c9973f" : "#5b4632";
    ctx.beginPath(); ctx.arc(190, 206, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
    return tip;
  }

  function drawLine(ctx, from, to, sag, tension) {
    ctx.strokeStyle = DEEP;
    ctx.lineWidth = tension > 75 ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2 + (sag || 0);
    const shiver = tension > 60 ? Math.sin(performance.now() * 0.09) * (tension - 60) * 0.03 : 0;
    ctx.quadraticCurveTo(midX, midY + shiver, to.x, to.y);
    ctx.stroke();
  }

  function drawFloat(ctx, x, y, submerged) {
    if (!submerged) {
      ctx.fillStyle = PAPER;
      ctx.fillRect(x - 5, y - 16, 10, 9);           /* white collar */
      ctx.fillStyle = STAMP;
      ctx.beginPath(); ctx.arc(x, y - 2, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillRect(x - 1.5, y - 30, 3, 15);
      ctx.fillStyle = STAMP;
      ctx.beginPath(); ctx.arc(x, y - 32, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = STAMP; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y + 14, 9, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawSpotMarkers(ctx, state, t) {
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (const spot of SlipFish.SPOTS) {
      const active = state.spot && state.spot.id === spot.id &&
        (state.mode === "aim" || state.mode === "charge");
      ctx.strokeStyle = active ? STAMP : "rgba(22,50,79,0.4)";
      ctx.lineWidth = active ? 2.5 : 1.5;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.moveTo(spot.x, SURFACE + 14);
      ctx.lineTo(spot.x, depthY(spot.depth));
      ctx.stroke();
      ctx.setLineDash([]);
      /* marked-depth tick */
      ctx.fillStyle = active ? STAMP : "rgba(22,50,79,0.55)";
      ctx.fillRect(spot.x - 16, depthY(spot.depth) - 2, 32, 4);
      /* surface label on a paper tag */
      const label = spot.name.toUpperCase() + " " + spot.depth.toFixed(1) + "m";
      ctx.font = "bold 14px " + SERIF;
      const w = ctx.measureText(label).width + 16;
      /* eelgrass tag sits right of its marker so the cover fish, frozen
         on the line over the spot, never hides the label */
      const labelX = spot.id === "pilings" ? spot.x + 26
        : spot.id === "eelgrass" ? spot.x + 96 : spot.x;
      ctx.fillStyle = active ? "#fff3d6" : "rgba(251,246,233,0.88)";
      ctx.fillRect(labelX - w / 2, SURFACE - 34, w, 22);
      ctx.strokeStyle = active ? STAMP : "rgba(22,50,79,0.5)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(labelX - w / 2, SURFACE - 34, w, 22);
      ctx.fillStyle = INK;
      ctx.fillText(label, labelX, SURFACE - 22);
      /* rising rings over the eelgrass */
      if (spot.id === "eelgrass") {
        ctx.strokeStyle = "rgba(22,50,79,0.4)";
        for (let i = 0; i < 3; i++) {
          const r = ((t * 16 + i * 22) % 66);
          ctx.globalAlpha = 1 - r / 66;
          ctx.beginPath();
          ctx.ellipse(spot.x + 40, SURFACE + 4, r, r * 0.24, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    /* channel buoy */
    ctx.fillStyle = STAMP;
    ctx.beginPath();
    ctx.moveTo(800, SURFACE - 2); ctx.lineTo(824, SURFACE - 2); ctx.lineTo(812, SURFACE - 30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function drawRig(ctx, state, tip, t) {
    const mode = state.mode;
    if (mode === "title") {
      /* cover pose: the fourth catch frozen on the line, tail brushing water */
      const perch = SlipFish.TABLE.pilings[1];
      const lip = { x: 580, y: 234 };
      drawLine(ctx, tip, lip, 4, 55);
      drawFishShape(ctx, 512, 248, 150, 1, perch, -0.32);
      drawSplash(ctx, 452, SURFACE, t, 1);
      drawSplash(ctx, 540, SURFACE + 2, t + 0.4, 0.7);
      return;
    }
    if (mode === "aim" || mode === "charge") {
      const aim = { x: state.aimX, y: SURFACE };
      ctx.fillStyle = STAMP;
      ctx.beginPath();
      ctx.moveTo(aim.x - 11, SURFACE - 52 + Math.sin(t * 4) * 3);
      ctx.lineTo(aim.x + 11, SURFACE - 52 + Math.sin(t * 4) * 3);
      ctx.lineTo(aim.x, SURFACE - 36 + Math.sin(t * 4) * 3);
      ctx.closePath(); ctx.fill();
      drawLine(ctx, tip, { x: aim.x, y: SURFACE - 44 }, 26, 10);
      drawFloat(ctx, aim.x, SURFACE - 40, false);
      if (mode === "charge") {
        const y = depthY(state.depth);
        ctx.strokeStyle = STAMP; ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(aim.x - 90, y); ctx.lineTo(aim.x + 90, y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = STAMP;
        ctx.font = "bold 21px " + MONO;
        ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(state.depth.toFixed(1) + "m", aim.x + 98, y);
        const good = Math.abs(state.depth - state.spot.depth) <= 0.5;
        ctx.font = "bold 15px " + SERIF;
        ctx.fillStyle = good ? "#2e6b3e" : INK;
        ctx.fillText(good ? "ON THE MARK" : "spot wants " + state.spot.depth.toFixed(1) + "m",
          aim.x + 98, y + 24);
      }
      return;
    }
    if (mode === "wait" || mode === "bite") {
      const bob = Math.sin(t * 3.1) * 2.4;
      const tapX = state.tapSide * 9;
      const fx = state.floatX + tapX;
      const fy = SURFACE + bob + (mode === "bite" ? 17 : state.tapSide ? 5 : 0);
      drawLine(ctx, tip, { x: fx, y: fy - 26 }, 34, 12);
      drawFloat(ctx, fx, fy, mode === "bite");
      /* line down to the bait at cast depth */
      ctx.strokeStyle = "rgba(15,39,64,0.8)"; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 4);
      ctx.quadraticCurveTo(fx + 8, (fy + depthY(state.floatDepth)) / 2, fx + 3, depthY(state.floatDepth));
      ctx.stroke();
      /* bait: ragworm curl or tin spoon flash */
      if (state.bait === "spoon") {
        ctx.fillStyle = "#d9dee2";
        ctx.beginPath();
        ctx.ellipse(fx + 3, depthY(state.floatDepth), 6, 11, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
      } else {
        ctx.strokeStyle = "#8a4a3a"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(fx - 4, depthY(state.floatDepth) - 7);
        ctx.quadraticCurveTo(fx + 9, depthY(state.floatDepth), fx - 3, depthY(state.floatDepth) + 8);
        ctx.stroke();
      }
      /* the interested fish, nosing the bait */
      if (state.pendingFish) {
        const nose = mode === "bite" ? 26 : 58 + Math.sin(t * 2) * 10;
        drawFishShape(ctx, fx + 3 + nose + 40, depthY(state.floatDepth) + 4,
          86, -1, state.pendingFish, Math.sin(t * 7) * 0.06, 0.92);
      }
      if (mode === "bite") {
        drawSplash(ctx, fx, SURFACE, t, 0.8);
        stampText(ctx, "STRIKE!", fx, SURFACE - 74, 30, -0.05);
      } else if (state.tapSide) {
        ctx.fillStyle = INK;
        ctx.font = "italic bold 16px " + SERIF;
        ctx.textAlign = "center";
        ctx.fillText("tap…", fx, SURFACE - 58);
      }
      return;
    }
    if (mode === "fight") {
      const f = state.fight;
      const fx = Math.min(884, 318 + f.dist * 30);
      const fy = depthY(state.floatDepth) + Math.sin(t * 5) * 7;
      const lip = { x: fx - 52, y: fy - 4 };
      drawLine(ctx, tip, lip, 0, f.tension);
      const dir = f.runDir || -1;
      drawFishShape(ctx, fx, fy, 118, dir, f.species, Math.sin(t * 11) * 0.14);
      drawSplash(ctx, fx - 40, SURFACE, t, f.tension > 70 ? 1 : 0.45);
      /* run telegraph: nose points, arrow flashes before the run */
      if (f.runPhase === "warn" || f.runPhase === "run") {
        const ax = fx + dir * 92, ay = fy - 58;
        ctx.fillStyle = STAMP;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.moveTo(26, 0); ctx.lineTo(2, -13); ctx.lineTo(2, -5);
        ctx.lineTo(-24, -5); ctx.lineTo(-24, 5); ctx.lineTo(2, 5); ctx.lineTo(2, 13);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.font = "bold 15px " + SERIF;
        ctx.textAlign = "center";
        ctx.fillText(f.runPhase === "warn" ? "IT WILL RUN" : "RUNNING — LEAN " + (dir > 0 ? "LEFT" : "RIGHT"),
          fx, ay - 26);
      }
      return;
    }
    if (mode === "landed" && state.landedFish) {
      const k = Math.min(1, state.landedT / 0.9);
      const hx = 560 - k * 210;
      const hy = SURFACE - 26 - Math.sin(k * Math.PI) * 92;
      drawLine(ctx, tip, { x: hx + 58, y: hy - 8 }, 2, 48);
      drawFishShape(ctx, hx, hy, 132, 1, state.landedFish.species,
        Math.sin(t * 16) * 0.22 * (1 - k * 0.5));
      drawSplash(ctx, 560 - k * 120, SURFACE, t, 1.1 - k * 0.5);
      /* the stamped receipt card, clear of the fish's arc */
      const cardX = 548, cardY = 84;
      paperShadow(ctx, cardX, cardY, 330, 104);
      ctx.fillStyle = PAPER;
      ctx.fillRect(cardX, cardY, 330, 104);
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.strokeRect(cardX, cardY, 330, 104);
      ctx.fillStyle = INK;
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.font = "bold 25px " + SERIF;
      ctx.fillText(state.landedFish.species.name, cardX + 18, cardY + 36);
      ctx.font = "17px " + MONO;
      ctx.fillText(state.landedFish.kg.toFixed(2) + " kg · " + state.landedFish.species.rarity +
        " · " + state.landedFish.spotName, cardX + 18, cardY + 64);
      ctx.font = "bold 24px " + MONO;
      ctx.fillStyle = STAMP;
      ctx.fillText("+$" + state.landedFish.dollars, cardX + 18, cardY + 94);
      stampText(ctx, "LANDED", cardX + 262, cardY + 52, 19, -0.14);
      return;
    }
  }

  function drawSplash(ctx, x, y, t, scale) {
    ctx.strokeStyle = "rgba(251,246,233,0.9)";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const r = (((t * 46 + i * 17) % 52) + 8) * scale;
      ctx.globalAlpha = Math.max(0, 0.85 - r / 70);
      ctx.beginPath();
      ctx.ellipse(x, y + 3, r, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(251,246,233,0.95)";
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.15 + (i % 5) * 0.17);
      const d = (14 + ((t * 60 + i * 13) % 30)) * scale;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- header, slip, footer ---------- */

  function clockText(left) {
    const s = Math.max(0, Math.ceil(left));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function drawHeader(ctx, state) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, HEADER);
    ctx.fillStyle = CREAM;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = "bold 27px " + SERIF;
    ctx.fillText("SOUNDING SLIP No. 7", 22, 27);
    ctx.font = "italic 14px " + SERIF;
    ctx.fillStyle = "#c8d6d2";
    ctx.fillText("the tide-gauge station fishes its own survey", 23, 50);
    /* phase + clock */
    ctx.textAlign = "center";
    ctx.fillStyle = CREAM;
    ctx.font = "bold 23px " + SERIF;
    ctx.fillText(state.mode === "title" ? "DAWN" : state.phase.toUpperCase(), 512, 25);
    ctx.font = "16px " + MONO;
    ctx.fillStyle = state.clockLeft <= 20 && state.mode !== "title" ? "#f2c14e" : "#c8d6d2";
    ctx.fillText(state.mode === "title" ? "a four-minute day" : clockText(state.clockLeft) + " of light left", 512, 49);
    /* the count that matters */
    ctx.textAlign = "right";
    ctx.fillStyle = "#f2c14e";
    ctx.font = "bold 34px " + MONO;
    ctx.fillText("LANDED " + String(state.landed).padStart(2, "0"), 906, 33);
    ctx.fillStyle = CREAM;
    ctx.font = "bold 15px " + SERIF;
    ctx.fillText("WALLET $" + state.wallet, 1258, 22);
    ctx.font = "13px " + SERIF;
    ctx.fillStyle = "#c8d6d2";
    ctx.font = "12.5px " + SERIF;
    ctx.fillText((state.upgrades.grip ? "cork grip ✓" : "cane grip") + " · " +
      (state.upgrades.reel ? "brass reel ✓" : "wooden reel"), 1258, 47);
  }

  function drawSalesSlip(ctx, state) {
    const x = WATER_W, w = W - WATER_W;
    ctx.fillStyle = "#e2d3ae";
    ctx.fillRect(x, HEADER, w, FOOTER - HEADER);
    /* printer mouth */
    ctx.fillStyle = INK;
    ctx.fillRect(x + 18, HEADER + 12, w - 36, 30);
    ctx.fillStyle = CREAM;
    ctx.font = "bold 15px " + MONO;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("· SALES SLIP ·", x + w / 2, HEADER + 27);
    ctx.fillStyle = STAMP;
    ctx.beginPath(); ctx.arc(x + w - 34, HEADER + 27, 5, 0, Math.PI * 2); ctx.fill();
    /* the paper */
    const px = x + 26, pw = w - 52;
    paperShadow(ctx, px, HEADER + 42, pw, 368);
    ctx.fillStyle = PAPER;
    ctx.fillRect(px, HEADER + 42, pw, 368);
    ctx.strokeStyle = "rgba(22,50,79,0.5)"; ctx.lineWidth = 1.5;
    ctx.strokeRect(px, HEADER + 42, pw, 368);
    /* perforation */
    ctx.fillStyle = "#e2d3ae";
    for (let y = HEADER + 56; y < HEADER + 402; y += 16) {
      ctx.beginPath(); ctx.arc(px + 7, y, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + pw - 7, y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.font = "bold 16px " + MONO;
    ctx.fillText("No.7  " + (state.mode === "title" ? "DAWN" : state.phase.toUpperCase()) +
      "  " + clockText(state.clockLeft), px + 22, HEADER + 64);
    ctx.strokeStyle = "rgba(22,50,79,0.4)";
    ctx.beginPath(); ctx.moveTo(px + 18, HEADER + 78); ctx.lineTo(px + pw - 18, HEADER + 78); ctx.stroke();
    /* itemised catches, newest stamped last */
    const rows = state.catches.slice(-6);
    let ry = HEADER + 100;
    if (rows.length === 0) {
      ctx.font = "italic 16px " + SERIF;
      ctx.fillStyle = "rgba(22,50,79,0.6)";
      ctx.fillText("nothing landed yet —", px + 22, ry);
      ctx.fillText("the slip is patient.", px + 22, ry + 22);
      ry += 48;
    }
    for (const c of rows) {
      ctx.fillStyle = INK;
      ctx.font = "16px " + MONO;
      ctx.textAlign = "left";
      ctx.fillText(c.name, px + 22, ry);
      ctx.textAlign = "right";
      ctx.fillText("$" + c.dollars, px + pw - 20, ry);
      ctx.font = "12.5px " + MONO;
      ctx.fillStyle = "rgba(22,50,79,0.62)";
      ctx.textAlign = "left";
      ctx.fillText("  " + c.kg.toFixed(2) + "kg " + c.rarity.toLowerCase(), px + 22, ry + 15);
      ry += 34;
    }
    /* printed footer: the survey's odds, always on the slip */
    ctx.font = "11.5px " + MONO;
    ctx.fillStyle = "rgba(22,50,79,0.55)";
    ctx.textAlign = "left";
    ctx.fillText("spots 2m / 3m / 4.5m · cast on the mark", px + 22, HEADER + 316);
    ctx.fillText("spoon +uncommon · dusk +rare · B · C", px + 22, HEADER + 334);
    /* day value, ruled off like a real receipt */
    const vy = HEADER + 392 - 14;
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 18, vy - 30); ctx.lineTo(px + pw - 18, vy - 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 18, vy - 25); ctx.lineTo(px + pw - 18, vy - 25); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.font = "bold 19px " + SERIF;
    ctx.fillText("DAY VALUE", px + 22, vy + 2);
    ctx.textAlign = "right";
    ctx.font = "bold 38px " + MONO;
    ctx.fillStyle = STAMP;
    ctx.fillText("$" + state.dayValue, px + pw - 18, vy + 4);
    ctx.font = "12.5px " + MONO;
    ctx.fillStyle = "rgba(22,50,79,0.62)";
    ctx.textAlign = "left";
    ctx.fillText(state.settled ? "settled to wallet ✓" : "settles at dusk bell", px + 22, vy + 26);
    /* shop: two upgrades, always on the slip */
    drawShopButton(ctx, BUTTONS.grip, "Cork Grip  $24", "overload grace 1.1s",
      state.upgrades.grip, state.wallet >= 24);
    drawShopButton(ctx, BUTTONS.reel, "Brass Reel  $38", "retrieve 2.2 m/s",
      state.upgrades.reel, state.wallet >= 38);
  }

  function drawShopButton(ctx, r, title, note, owned, afford) {
    paperShadow(ctx, r.x, r.y, r.w, r.h);
    ctx.fillStyle = owned ? "#dfe6cf" : afford ? PAPER : "rgba(251,246,233,0.72)";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = owned ? "#2e6b3e" : INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = INK;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = "bold 17px " + SERIF;
    ctx.fillText((owned ? "✓ " : "BUY  ") + title, r.x + 14, r.y + 16);
    ctx.font = "13px " + SERIF;
    ctx.fillStyle = "rgba(22,50,79,0.7)";
    ctx.fillText(owned ? "fitted to the cane" : note + (afford ? "" : "  ·  wallet short"), r.x + 14, r.y + 34);
  }

  function drawFooter(ctx, state, t) {
    ctx.fillStyle = "#e7dbc0";
    ctx.fillRect(0, FOOTER, W, H - FOOTER);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, FOOTER); ctx.lineTo(W, FOOTER); ctx.stroke();
    ctx.textBaseline = "middle";
    if (state.mode === "title" || state.mode === "settle") {
      const r = BUTTONS.start;
      paperShadow(ctx, r.x, r.y, r.w, r.h);
      ctx.fillStyle = STAMP;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = DEEP; ctx.lineWidth = 2.5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = PAPER;
      ctx.font = "bold 24px " + SERIF;
      ctx.textAlign = "center";
      ctx.fillText(state.mode === "title" ? "Start day" : "Next day", r.x + r.w / 2, r.y + r.h / 2 + 1);
      ctx.fillStyle = INK;
      ctx.textAlign = "left";
      ctx.font = "16px " + SERIF;
      ctx.fillText("Mouse aims · hold to swing depth · release to cast", 596, FOOTER + 30);
      ctx.fillText("Strike when the float sinks · hold to reel · lean against the run · B bait · C codex", 596, FOOTER + 56);
      ctx.font = "italic 15px " + SERIF;
      ctx.fillText("three spots, nine species, one paper slip", 596, FOOTER + 82);
      return;
    }
    /* tension gauge */
    const gx = 30, gw = 430, gy = FOOTER + 34;
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.font = "bold 15px " + SERIF;
    ctx.fillText("LINE TENSION", gx, FOOTER + 18);
    ctx.font = "13px " + SERIF;
    ctx.fillText("slack throws the hook · red snaps it", gx + 150, FOOTER + 18);
    ctx.fillStyle = "#d8c9a4";
    ctx.fillRect(gx, gy, gw, 20);
    ctx.fillStyle = "#7fae7a";
    ctx.fillRect(gx + gw * 0.3, gy, gw * 0.45, 20);
    ctx.fillStyle = "#e0a458";
    ctx.fillRect(gx + gw * 0.75, gy, gw * 0.15, 20);
    ctx.fillStyle = STAMP;
    ctx.fillRect(gx + gw * 0.9, gy, gw * 0.1, 20);
    ctx.fillStyle = "rgba(201,58,34,0.55)";
    ctx.fillRect(gx, gy, gw * 0.15, 20);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, gw, 20);
    const tension = state.mode === "fight" ? state.fight.tension : 0;
    const nx = gx + gw * Math.min(1, Math.max(0, tension / 100));
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(nx - 7, gy - 8); ctx.lineTo(nx + 7, gy - 8); ctx.lineTo(nx, gy + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 2, gy, 4, 20);
    ctx.font = "bold 13px " + MONO;
    ctx.textAlign = "center";
    ctx.fillText("15", gx + gw * 0.15, gy + 34);
    ctx.fillText("30–75 SAFE", gx + gw * 0.525, gy + 34);
    ctx.fillText("90", gx + gw * 0.9, gy + 34);
    /* distance + lean */
    ctx.textAlign = "left";
    ctx.fillStyle = INK;
    ctx.font = "bold 19px " + MONO;
    if (state.mode === "fight") {
      ctx.fillText(state.fight.dist.toFixed(1) + " m out", 492, FOOTER + 30);
      ctx.font = "15px " + SERIF;
      const lean = state.fight.lean;
      ctx.fillText(lean < 0 ? "◀ leaning left" : lean > 0 ? "leaning right ▶" : "lean: ← → or mouse side",
        492, FOOTER + 56);
      ctx.fillText(state.fight.reeling ? "REELING…" : "hold Space / mouse to reel", 492, FOOTER + 80);
    } else {
      ctx.font = "16px " + SERIF;
      const hints = {
        aim: "Aim a spot — hold Space / mouse to swing the depth marker",
        charge: "Release on the spot's marked depth for a quick bite",
        wait: "Watch the float — two taps, then it sinks. Don't strike early!",
        bite: "STRIKE NOW — Space or click!",
        landed: "Stamped and itemised. Cast again.",
      };
      ctx.fillText(hints[state.mode] || "", 492, FOOTER + 34);
      ctx.font = "15px " + SERIF;
      ctx.fillText("B bait: " + (state.bait === "spoon" ? "Tin Spoon (+uncommon)" : "Ragworm") +
        "   ·   C codex   ·   E settle day", 492, FOOTER + 62);
    }
    /* message stamp */
    if (state.message && state.messageT > 0) {
      stampText(ctx, state.message, 1090, FOOTER + 48, 21, -0.05);
    }
  }

  /* ---------- overlays ---------- */

  function drawCodex(ctx, state) {
    ctx.fillStyle = "rgba(22,50,79,0.55)";
    ctx.fillRect(0, HEADER, WATER_W, FOOTER - HEADER);
    const px = 92, py = 96, pw = 744, ph = 492;
    paperShadow(ctx, px, py, pw, ph);
    ctx.fillStyle = PAPER;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = INK;
    ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = "bold 26px " + SERIF;
    ctx.fillText("CODEX OF SOUNDINGS — nine stamps", px + 26, py + 34);
    ctx.font = "italic 15px " + SERIF;
    ctx.fillText("C or click to close · spoon finds uncommon · dusk finds rare", px + 26, py + 60);
    const all = SlipFish.allSpecies();
    all.forEach((sp, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const cx = px + 26 + col * 238, cy = py + 84 + row * 132;
      const got = state.codex[sp.name];
      ctx.strokeStyle = got ? STAMP : "rgba(22,50,79,0.35)";
      ctx.lineWidth = got ? 2.5 : 1.5;
      ctx.strokeRect(cx, cy, 224, 118);
      if (got) {
        drawFishShape(ctx, cx + 112, cy + 40, 118, 1, sp, 0);
        ctx.fillStyle = INK;
        ctx.textAlign = "center";
        ctx.font = "bold 16px " + SERIF;
        ctx.fillText(sp.name, cx + 112, cy + 82);
        ctx.font = "13px " + MONO;
        ctx.fillText("best " + got.kg.toFixed(2) + "kg · " + got.spot, cx + 112, cy + 102);
      } else {
        ctx.fillStyle = "rgba(22,50,79,0.35)";
        ctx.font = "bold 34px " + SERIF;
        ctx.textAlign = "center";
        ctx.fillText("?", cx + 112, cy + 44);
        ctx.font = "14px " + SERIF;
        ctx.fillText(sp.spotName + " · " + sp.rarity.toLowerCase(), cx + 112, cy + 84);
        ctx.font = "12.5px " + MONO;
        ctx.fillText("base $" + sp.basePrice, cx + 112, cy + 102);
      }
    });
  }

  function drawSettle(ctx, state) {
    const px = 196, py = 150, pw = 536, ph = 300;
    paperShadow(ctx, px, py, pw, ph);
    ctx.fillStyle = PAPER;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = INK;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "bold 30px " + SERIF;
    ctx.fillText("THE DAY IS SETTLED", px + pw / 2, py + 48);
    ctx.font = "17px " + SERIF;
    ctx.fillText(state.landed + " fish landed · the slip transfers to your wallet once", px + pw / 2, py + 84);
    ctx.font = "bold 54px " + MONO;
    ctx.fillStyle = STAMP;
    ctx.fillText("$" + state.dayValue, px + pw / 2, py + 140);
    ctx.fillStyle = INK;
    ctx.font = "17px " + SERIF;
    ctx.fillText("wallet now $" + state.wallet + " — spend it on the slip's shop, then fish tomorrow", px + pw / 2, py + 188);
    ctx.font = "italic 15px " + SERIF;
    const missing = 9 - Object.keys(state.codex).length;
    ctx.fillText(missing > 0 ? missing + " codex stamps still blank" : "codex complete — every sounding stamped",
      px + pw / 2, py + 220);
    stampText(ctx, "PAID", px + pw - 92, py + 66, 24, -0.16);
  }

  function drawTitleCard(ctx, state) {
    ctx.fillStyle = INK;
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.font = "italic bold 19px " + SERIF;
    ctx.fillText("a retired tide-gauge station, fishing its own survey", 330, 112);
    ctx.font = "16px " + SERIF;
    ctx.fillText("Cast to the marked depth. Read the float. Lean against the run.", 330, 138);
    ctx.fillText("Every landing is stamped, priced, and added to the day.", 330, 160);
  }

  function drawScene(ctx, state, t) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = CREAM;
    ctx.fillRect(0, 0, W, H);
    drawSky(ctx, state, t);
    drawUnderwater(ctx, state, t);
    drawAmbientFish(ctx, t);
    drawSpotMarkers(ctx, state, t);
    drawStation(ctx, state, t);
    const tip = drawAngler(ctx, state, t);
    drawRig(ctx, state, tip, t);
    drawWaterline(ctx, t);
    if (state.mode === "title") drawTitleCard(ctx, state);
    if (state.mode === "settle") drawSettle(ctx, state);
    drawHeader(ctx, state);
    drawSalesSlip(ctx, state);
    drawFooter(ctx, state, t);
    if (state.codexOpen) drawCodex(ctx, state);
    /* dusk vignette */
    if (state.phase === "Dusk" && state.mode !== "title") {
      ctx.fillStyle = "rgba(122,59,46,0.10)";
      ctx.fillRect(0, HEADER, WATER_W, FOOTER - HEADER);
    }
  }

  return { W, H, HEADER, WATER_W, SURFACE, FOOTER, BUTTONS, depthY, drawScene, drawFishShape, stampText };
})();
