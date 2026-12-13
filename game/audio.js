"use strict";
/* audio.js — harbour sounds synthesized after the first input:
   filtered-noise splashes, reel ratchet clicks, the receipt bell. */

const SlipAudio = (() => {
  let ctx = null;
  let master = null;
  let lastClick = 0;
  let lastCreak = 0;

  function wakeAudio() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (err) {
      ctx = null;
    }
  }

  function noiseBurst(seconds, lowHz, highHz, gainValue) {
    if (!ctx || !master) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(highHz, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, lowHz), ctx.currentTime + seconds);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start();
  }

  function tone(freq, seconds, type, gainValue, when) {
    if (!ctx || !master) return;
    const start = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function splashSound(big) { noiseBurst(big ? 0.55 : 0.3, 300, big ? 1600 : 1100, big ? 0.5 : 0.3); }
  function castSound() { noiseBurst(0.22, 900, 2400, 0.12); }
  function tapSound() { tone(520, 0.07, "triangle", 0.08); }
  function strikeSound() { tone(880, 0.12, "square", 0.07); noiseBurst(0.18, 500, 1800, 0.2); }

  function ratchetClick(nowMs) {
    if (!ctx || nowMs - lastClick < 90) return;
    lastClick = nowMs;
    noiseBurst(0.03, 1800, 3200, 0.1);
  }

  /* throttled like the ratchet: one creak at a time, whatever the fps */
  function strainCreak(tension, nowMs) {
    if (!ctx || nowMs - lastCreak < 180) return;
    lastCreak = nowMs;
    tone(90 + tension * 1.6, 0.16, "sawtooth", 0.035);
  }

  function snapSound() {
    tone(1400, 0.08, "square", 0.1);
    tone(300, 0.3, "triangle", 0.12, 0.05);
  }

  function receiptBell() {
    tone(1175, 0.35, "sine", 0.16);
    tone(1568, 0.5, "sine", 0.14, 0.14);
    noiseBurst(0.08, 400, 900, 0.18);
  }

  function harbourBell() {
    tone(659, 0.7, "sine", 0.14);
    tone(659, 0.9, "sine", 0.12, 0.45);
  }

  function coinSound() {
    tone(988, 0.1, "square", 0.06);
    tone(1319, 0.22, "square", 0.06, 0.08);
  }

  return {
    wakeAudio, splashSound, castSound, tapSound, strikeSound,
    ratchetClick, strainCreak, snapSound, receiptBell, harbourBell, coinSound,
  };
})();
