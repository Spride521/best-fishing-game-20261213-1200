"use strict";
/* play.js — the four-minute day: cast to a marked depth, read the float,
   strike on the sink, then fight the run with tension and lean.
   The slip in draw.js only reports what this file decides. */

(() => {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const DAY_SECONDS = 240;
  const PHASES = ["Dawn", "Morning", "Noon", "Dusk"];

  /* ---------- persistent wallet, upgrades, codex ---------- */
  const store = {
    load() {
      try {
        const raw = localStorage.getItem("sounding-slip-7");
        if (raw) return JSON.parse(raw);
      } catch (err) { /* private mode: play without saving */ }
      return null;
    },
    save(state) {
      try {
        localStorage.setItem("sounding-slip-7", JSON.stringify({
          wallet: state.wallet, upgrades: state.upgrades, codex: state.codex,
        }));
      } catch (err) { /* ignore */ }
    },
  };
  const saved = store.load() || {};

  const state = {
    mode: "title",
    phase: "Dawn",
    clockLeft: DAY_SECONDS,
    landed: 4,
    dayValue: 32,
    wallet: typeof saved.wallet === "number" ? saved.wallet : 0,
    upgrades: saved.upgrades || { grip: false, reel: false },
    codex: saved.codex || {},
    catches: [
      { name: "Nailhead Sprat", kg: 0.4, dollars: 3, rarity: "COMMON" },
      { name: "Needle Wrasse", kg: 1.2, dollars: 9, rarity: "UNCOMMON" },
      { name: "Bell Pollock", kg: 1.2, dollars: 12, rarity: "UNCOMMON" },
      { name: "Copper Perch", kg: 1.28, dollars: 8, rarity: "UNCOMMON" },
    ],
    bait: "ragworm",
    aimX: SlipFish.SPOTS[0].x,
    spot: SlipFish.SPOTS[0],
    depth: 1,
    chargeT: 0,
    floatX: 348,
    floatDepth: 2,
    tapSide: 0,
    pendingFish: null,
    landedFish: null,
    landedT: 0,
    fight: null,
    message: "",
    messageT: 0,
    codexOpen: false,
    settled: false,
    bellRung: false,
    mouseX: 348,
    mouseInWater: false,
    keys: {},
    /* pointer and Space are tracked separately: releasing the control
       that did not begin a charge must never cast */
    heldPointer: false,
    heldSpace: false,
    pointerId: null,
    chargeSource: null,
  };

  /* timers for the wait/bite/fight beats, all in seconds */
  let waitT = 0, biteAt = 0, tap1At = 0, tap2At = 0, biteWindowT = 0;
  let lastNow = performance.now();

  function say(text) {
    state.message = text;
    state.messageT = 2.6;
  }

  /* Drop every latched input; a charge interrupted this way is cancelled
     back to aim, never cast by a later release. */
  function clearHeldInputs() {
    state.keys = {};
    state.heldPointer = false;
    state.heldSpace = false;
    state.pointerId = null;
    state.mouseInWater = false;
    if (state.fight) {
      state.fight.lean = 0;
      state.fight.reeling = false;
    }
    if (state.mode === "charge") state.mode = "aim";
    state.chargeSource = null;
  }

  function phaseFor(clockLeft) {
    const elapsed = DAY_SECONDS - clockLeft;
    return PHASES[Math.min(3, Math.floor(elapsed / 60))];
  }

  function startDay() {
    clearHeldInputs();
    state.mode = "aim";
    state.clockLeft = DAY_SECONDS;
    state.phase = "Dawn";
    state.landed = 0;
    state.dayValue = 0;
    state.catches = [];
    state.settled = false;
    state.bellRung = false;
    state.aimX = SlipFish.SPOTS[0].x;
    state.spot = SlipFish.SPOTS[0];
    state.fight = null;
    state.pendingFish = null;
    say("DAWN — FIRST CAST");
  }

  function settleDay() {
    if (state.settled) return;
    state.settled = true;
    clearHeldInputs();
    state.mode = "settle";
    state.wallet += state.dayValue;
    store.save(state);
    SlipAudio.harbourBell();
    SlipAudio.receiptBell();
    say("SETTLED $" + state.dayValue);
  }

  /* ---------- cast, bite, strike ---------- */

  function beginCharge(source) {
    if (state.mode !== "aim") return;
    state.mode = "charge";
    state.chargeSource = source;
    state.chargeT = 0;
    state.depth = 1;
  }

  function releaseCast() {
    if (state.mode !== "charge") return;
    state.chargeSource = null;
    state.floatX = state.aimX;
    state.floatDepth = Math.round(state.depth * 10) / 10;
    state.spot = SlipFish.nearestSpot(state.aimX);
    state.pendingFish = SlipFish.rollSpecies(state.spot.id, state.bait, state.phase);
    const onMark = Math.abs(state.floatDepth - state.spot.depth) <= 0.5;
    biteAt = onMark ? 2 + Math.random() * 2 : 5 + Math.random() * 3;
    tap1At = biteAt * 0.42;
    tap2At = biteAt * 0.74;
    waitT = 0;
    state.tapSide = 0;
    state.mode = "wait";
    SlipAudio.castSound();
    setTimeout(() => SlipAudio.splashSound(false), 160);
    say(onMark ? "ON THE MARK" : "OFF THE MARK");
  }

  function signalBite() {
    state.mode = "bite";
    biteWindowT = 0.85;
    state.tapSide = 0;
    SlipAudio.splashSound(false);
  }

  function strike() {
    if (state.mode === "wait") {
      /* early strike spooks the fish and returns the rig */
      state.mode = "aim";
      state.pendingFish = null;
      state.tapSide = 0;
      SlipAudio.splashSound(true);
      say("SPOOKED IT!");
      return;
    }
    if (state.mode !== "bite") return;
    const channel = state.spot.id === "channel";
    state.fight = {
      species: state.pendingFish,
      dist: channel ? 18 : 12,
      startDist: channel ? 18 : 12,
      tension: 45,
      runDir: Math.random() < 0.5 ? -1 : 1,
      runPhase: "slack",
      runT: 1.1,
      lean: 0,
      reeling: false,
      overloadT: 0,
      slackT: 0,
    };
    state.mode = "fight";
    SlipAudio.strikeSound();
    say("HOOKED!");
  }

  function missBite() {
    state.mode = "aim";
    state.pendingFish = null;
    say("TOO SLOW…");
  }

  /* ---------- the fight ---------- */

  function stepTension(dt) {
    const f = state.fight;
    if (!f) return;
    /* run cycle: telegraph 0.6s, run 2s, slacken 1.5s */
    f.runT -= dt;
    if (f.runT <= 0) {
      if (f.runPhase === "slack") {
        f.runPhase = "warn";
        f.runT = 0.6;
        f.runDir = Math.random() < 0.5 ? -1 : 1;
      } else if (f.runPhase === "warn") {
        f.runPhase = "run";
        f.runT = 2.0;
        SlipAudio.splashSound(false);
      } else {
        f.runPhase = "slack";
        f.runT = 1.5;
      }
    }
    /* lean: arrow keys, or mouse held to one side of the fish */
    let lean = 0;
    if (state.keys.ArrowLeft) lean = -1;
    if (state.keys.ArrowRight) lean = 1;
    if (lean === 0 && state.mouseInWater) {
      const fishX = Math.min(884, 318 + f.dist * 30);
      if (state.mouseX < fishX - 70) lean = -1;
      else if (state.mouseX > fishX + 70) lean = 1;
    }
    f.lean = lean;
    f.reeling = state.heldPointer || state.heldSpace;

    const pull = f.species.runPull;
    if (f.reeling) {
      const rate = state.upgrades.reel ? 2.2 : 1.8;
      f.dist -= rate * dt;
      let rise = (f.runPhase === "run" ? 24 * pull : 5) * dt;
      /* the directional lean multiplier belongs to the run itself;
         slack and the warning telegraph are anticipation only */
      if (f.runPhase === "run" && lean !== 0 && lean === -f.runDir) rise *= 0.5;
      else if (f.runPhase === "run" && lean !== 0 && lean === f.runDir) rise *= 1.3;
      f.tension += rise;
      SlipAudio.ratchetClick(performance.now());
      if (f.tension > 78) SlipAudio.strainCreak(f.tension, performance.now());
    } else {
      f.tension -= 18 * dt;
      f.dist = Math.min(f.startDist + 4, f.dist + 0.4 * dt * (f.runPhase === "run" ? 2.2 : 1));
    }
    f.tension = Math.max(0, Math.min(112, f.tension));

    const grace = state.upgrades.grip ? 1.1 : 0.7;
    f.overloadT = f.tension > 90 ? f.overloadT + dt : 0;
    f.slackT = f.tension < 15 ? f.slackT + dt : 0;
    if (f.overloadT > grace) return loseFish("LINE SNAPPED!");
    if (f.slackT > 1.5) return loseFish("HOOK THROWN!");
    if (f.dist <= 0) landFish();
  }

  function loseFish(text) {
    state.fight = null;
    state.pendingFish = null;
    state.mode = "aim";
    SlipAudio.snapSound();
    SlipAudio.splashSound(true);
    say(text);
    if (state.clockLeft <= 0) settleDay();
  }

  function landFish() {
    const species = state.fight.species;
    const priced = SlipFish.priceCatch(species);
    const catchRow = {
      name: species.name, kg: priced.kg, dollars: priced.dollars,
      rarity: species.rarity,
    };
    state.catches.push(catchRow);
    state.landed += 1;
    state.dayValue += priced.dollars;
    state.landedFish = {
      species, kg: priced.kg, dollars: priced.dollars, spotName: state.spot.name,
    };
    const prev = state.codex[species.name];
    if (!prev || priced.kg > prev.kg) {
      state.codex[species.name] = { kg: priced.kg, spot: state.spot.name };
    }
    store.save(state);
    state.fight = null;
    state.pendingFish = null;
    state.mode = "landed";
    state.landedT = 0;
    SlipAudio.splashSound(true);
    SlipAudio.receiptBell();
    say("+$" + priced.dollars + " STAMPED");
  }

  /* ---------- shop and bait ---------- */

  function buyUpgrade(id) {
    const item = SlipFish.UPGRADES.find((u) => u.id === id);
    if (!item || state.upgrades[id]) return;
    if (state.wallet < item.price) {
      say("WALLET SHORT");
      return;
    }
    state.wallet -= item.price;
    state.upgrades[id] = true;
    store.save(state);
    SlipAudio.coinSound();
    say(item.name.toUpperCase() + " FITTED");
  }

  function toggleBait() {
    state.bait = state.bait === "ragworm" ? "spoon" : "ragworm";
    say(state.bait === "spoon" ? "TIN SPOON ON" : "RAGWORM ON");
  }

  /* ---------- main step ---------- */

  function step(dt) {
    if (state.messageT > 0) state.messageT -= dt;
    if (state.mode === "title" || state.mode === "settle" || state.codexOpen) return;

    /* clamped at zero: a final fight or landing may resolve past the
       bell, but the clock itself never reads negative */
    state.clockLeft = Math.max(0, state.clockLeft - dt);
    const newPhase = phaseFor(state.clockLeft);
    if (newPhase !== state.phase) {
      state.phase = newPhase;
      say(newPhase === "Dusk" ? "DUSK — RARE FISH FEED" : newPhase.toUpperCase());
      if (newPhase === "Dusk") SlipAudio.harbourBell();
    }
    if (!state.bellRung && state.clockLeft <= 20) {
      state.bellRung = true;
      SlipAudio.harbourBell();
      say("LAST CASTS!");
    }
    if (state.clockLeft <= 0 && state.mode !== "fight" && state.mode !== "landed") {
      settleDay();
      return;
    }

    if (state.mode === "aim") {
      if (state.keys.ArrowLeft) state.aimX -= 320 * dt;
      if (state.keys.ArrowRight) state.aimX += 320 * dt;
      state.aimX = Math.max(312, Math.min(900, state.aimX));
      state.spot = SlipFish.nearestSpot(state.aimX);
    } else if (state.mode === "charge") {
      state.chargeT += dt;
      /* depth marker sweeps 1–5 m and back every 1.6 seconds */
      const cycle = (state.chargeT % 1.6) / 1.6;
      const tri = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2;
      state.depth = 1 + tri * 4;
    } else if (state.mode === "wait") {
      waitT += dt;
      const wasTap = state.tapSide;
      state.tapSide = 0;
      if (waitT >= tap1At && waitT < tap1At + 0.28) state.tapSide = -1;
      if (waitT >= tap2At && waitT < tap2At + 0.28) state.tapSide = 1;
      if (state.tapSide && !wasTap) SlipAudio.tapSound();
      if (waitT >= biteAt) signalBite();
    } else if (state.mode === "bite") {
      biteWindowT -= dt;
      if (biteWindowT <= 0) missBite();
    } else if (state.mode === "fight") {
      stepTension(dt);
    } else if (state.mode === "landed") {
      state.landedT += dt;
      if (state.landedT > 2.4) {
        state.mode = "aim";
        if (state.clockLeft <= 0) settleDay();
      }
    }
  }

  function frame(now) {
    /* advance by real elapsed time in bounded substeps, so the 850 ms
       strike window and the four-minute day keep their length even at
       low frame rates; the 1 s cap only bites after a hidden tab */
    let remaining = Math.min(1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    while (remaining > 0) {
      const dt = Math.min(remaining, 1 / 60);
      step(dt);
      remaining -= dt;
    }
    SlipDraw.drawScene(ctx, state, now / 1000);
    requestAnimationFrame(frame);
  }

  /* ---------- input: mouse and keyboard, same verbs ---------- */

  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (SlipDraw.W / rect.width),
      y: (event.clientY - rect.top) * (SlipDraw.H / rect.height),
    };
  }

  function inside(point, rect) {
    return point.x >= rect.x && point.x <= rect.x + rect.w &&
      point.y >= rect.y && point.y <= rect.y + rect.h;
  }

  /* the water playfield: left of the sales slip, between header and footer.
     Presses on the slip (outside its shop buttons), header or footer are
     never fishing verbs — they cannot cast, spook, strike or reel. */
  function inPlayfield(point) {
    return point.x < SlipDraw.WATER_W &&
      point.y > SlipDraw.HEADER && point.y < SlipDraw.FOOTER;
  }

  function aimAt(point) {
    state.mouseX = point.x;
    state.mouseInWater = inPlayfield(point);
    if ((state.mode === "aim" || state.mode === "charge") && inPlayfield(point)) {
      state.aimX = Math.max(312, Math.min(900, point.x));
      state.spot = SlipFish.nearestSpot(state.aimX);
    }
  }

  function pressDown(point, pointerId) {
    SlipAudio.wakeAudio();
    canvas.focus();
    if (state.codexOpen) {
      state.codexOpen = false;
      clearHeldInputs();
      return;
    }
    if (inside(point, SlipDraw.BUTTONS.grip)) return buyUpgrade("grip");
    if (inside(point, SlipDraw.BUTTONS.reel)) return buyUpgrade("reel");
    if (state.mode === "title" || state.mode === "settle") {
      if (inside(point, SlipDraw.BUTTONS.start)) startDay();
      return;
    }
    if (!inPlayfield(point) || state.heldPointer) return;
    /* aim from the press itself, before charging: a first tap with no
       preceding move lands where it was tapped */
    aimAt(point);
    state.heldPointer = true;
    state.pointerId = pointerId;
    if (state.mode === "aim") beginCharge("pointer");
    else if (state.mode === "wait" || state.mode === "bite") strike();
  }

  /* only the control that began the charge can release it into a cast */
  function pressUp(source, pointerId) {
    if (source === "pointer") {
      if (!state.heldPointer) return;
      if (pointerId !== undefined && state.pointerId !== null &&
          pointerId !== state.pointerId) return;
      state.heldPointer = false;
      state.pointerId = null;
    } else {
      if (!state.heldSpace) return;
      state.heldSpace = false;
    }
    if (state.mode === "charge" && state.chargeSource === source) releaseCast();
  }

  canvas.addEventListener("pointermove", (event) => {
    aimAt(toStage(event));
  });
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    pressDown(toStage(event), event.pointerId);
  });
  window.addEventListener("pointerup", (event) => {
    pressUp("pointer", event.pointerId);
  });
  canvas.addEventListener("pointerleave", () => { state.mouseInWater = false; });
  /* focus loss or a cancelled pointer drops every held input and lean */
  window.addEventListener("pointercancel", clearHeldInputs);
  window.addEventListener("blur", clearHeldInputs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearHeldInputs();
  });

  window.addEventListener("keydown", (event) => {
    if (["Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    SlipAudio.wakeAudio();
    /* while the codex is open, only dismissal works; Space, E, B and the
       arrows must not act on the paused game behind it */
    if (state.codexOpen) {
      if (event.code === "KeyC" || event.code === "Escape") {
        state.codexOpen = false;
        clearHeldInputs();
      }
      return;
    }
    state.keys[event.code] = true;
    if (event.code === "KeyB") toggleBait();
    if (event.code === "KeyC") {
      state.codexOpen = true;
      clearHeldInputs();
    }
    if (event.code === "KeyE" && state.mode !== "title" && state.mode !== "settle") settleDay();
    if (event.code === "Enter" && (state.mode === "title" || state.mode === "settle")) startDay();
    if (event.code === "Space") {
      if (state.mode === "title" || state.mode === "settle") startDay();
      else {
        state.heldSpace = true;
        if (state.mode === "aim") beginCharge("space");
        else if (state.mode === "wait" || state.mode === "bite") strike();
      }
    }
  });
  window.addEventListener("keyup", (event) => {
    state.keys[event.code] = false;
    /* cleanup always runs, but a release behind the codex never casts
       (opening it already cancelled any charge) */
    if (event.code === "Space") pressUp("space");
  });

  /* read-only window for playtest scripts; the game needs none of it */
  window.SoundingSlip = {
    get mode() { return state.mode; },
    get depth() { return state.depth; },
    get spotDepth() { return state.spot.depth; },
    get landed() { return state.landed; },
    get dayValue() { return state.dayValue; },
    get tension() { return state.fight ? state.fight.tension : 0; },
    get dist() { return state.fight ? state.fight.dist : 0; },
    get runDir() { return state.fight ? state.fight.runDir : 0; },
    get runPhase() { return state.fight ? state.fight.runPhase : ""; },
    get clockLeft() { return state.clockLeft; },
    get phase() { return state.phase; },
    get aimX() { return state.aimX; },
    get codexOpen() { return state.codexOpen; },
  };

  requestAnimationFrame(frame);
})();
