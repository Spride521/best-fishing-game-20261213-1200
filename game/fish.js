"use strict";
/* fish.js — the survey table: spots, species, rarity rolls and dock prices.
   Everything the printer stamps is decided here, never in the drawing code. */

const SlipFish = (() => {
  const SPOTS = [
    { id: "pilings", name: "Pilings", x: 348, depth: 2.0, note: "shade of the gauge house" },
    { id: "eelgrass", name: "Eelgrass", x: 572, depth: 3.0, note: "rings over the bed" },
    { id: "channel", name: "Channel", x: 812, depth: 4.5, note: "long runs, dear fish" },
  ];

  /* One row per spot: common / uncommon / rare, base price in dock dollars. */
  const TABLE = {
    pilings: [
      { name: "Nailhead Sprat", price: 3, ink: "#3d6079", belly: "#c8d6d2", shape: "sprat", mark: "dots" },
      { name: "Copper Perch", price: 7, ink: "#a85b2a", belly: "#e8c39a", shape: "perch", mark: "bars" },
      { name: "Sealstamp Bream", price: 15, ink: "#274b63", belly: "#d9c98f", shape: "bream", mark: "seal" },
    ],
    eelgrass: [
      { name: "Ribbon Goby", price: 4, ink: "#4a6b4f", belly: "#cfd8b4", shape: "ribbon", mark: "stripe" },
      { name: "Needle Wrasse", price: 9, ink: "#2e6f73", belly: "#bfe0d8", shape: "needle", mark: "chevrons" },
      { name: "Inkfin Sole", price: 18, ink: "#233246", belly: "#e3ddc8", shape: "sole", mark: "inkblots" },
    ],
    channel: [
      { name: "Slate Mackerel", price: 5, ink: "#33506e", belly: "#c3d2dc", shape: "mackerel", mark: "waves" },
      { name: "Bell Pollock", price: 12, ink: "#5b4a72", belly: "#d8cbe4", shape: "pollock", mark: "bells" },
      { name: "Lantern Ray", price: 26, ink: "#7a3b2e", belly: "#f0d9a8", shape: "ray", mark: "lanterns" },
    ],
  };

  const RARITY = [
    { key: "common", label: "COMMON", refKg: 0.4, runPull: 0.85 },
    { key: "uncommon", label: "UNCOMMON", refKg: 1.2, runPull: 1.0 },
    { key: "rare", label: "RARE", refKg: 3.0, runPull: 1.22 },
  ];

  const BAITS = [
    { id: "ragworm", name: "Ragworm", note: "honest odds" },
    { id: "spoon", name: "Tin Spoon", note: "+10 uncommon" },
  ];

  const UPGRADES = [
    { id: "grip", name: "Cork Grip", price: 24, note: "overload grace 1.1s" },
    { id: "reel", name: "Brass Reel", price: 38, note: "retrieve 2.2 m/s" },
  ];

  /* Rarity odds shift with bait and light: the spoon trades common for
     uncommon; dusk trades common for the rare feed. */
  function rarityOdds(baitId, phase) {
    let common = 65, uncommon = 28, rare = 7;
    if (baitId === "spoon") { common -= 10; uncommon += 10; }
    if (phase === "Dusk") { common -= 5; rare += 5; }
    return [common, uncommon, rare];
  }

  function rollSpecies(spotId, baitId, phase, rand) {
    const odds = rarityOdds(baitId, phase);
    const roll = (rand || Math.random)() * 100;
    let tier = 0;
    if (roll >= odds[0] + odds[1]) tier = 2;
    else if (roll >= odds[0]) tier = 1;
    const row = TABLE[spotId][tier];
    return {
      spotId, tier,
      name: row.name, basePrice: row.price,
      ink: row.ink, belly: row.belly, shape: row.shape, mark: row.mark,
      rarity: RARITY[tier].label, refKg: RARITY[tier].refKg,
      runPull: RARITY[tier].runPull,
    };
  }

  /* Weight lands at 80–120% of the reference; pay follows the ratio. */
  function priceCatch(species, rand) {
    const ratio = 0.8 + (rand || Math.random)() * 0.4;
    const kg = Math.round(species.refKg * ratio * 100) / 100;
    const dollars = Math.max(1, Math.round(species.basePrice * ratio));
    return { kg, dollars, ratio };
  }

  function nearestSpot(x) {
    let best = SPOTS[0], bestGap = Infinity;
    for (const spot of SPOTS) {
      const gap = Math.abs(spot.x - x);
      if (gap < bestGap) { bestGap = gap; best = spot; }
    }
    return best;
  }

  function allSpecies() {
    const out = [];
    for (const spot of SPOTS) {
      TABLE[spot.id].forEach((row, tier) => {
        out.push({
          spotId: spot.id, spotName: spot.name, tier,
          name: row.name, basePrice: row.price, ink: row.ink,
          belly: row.belly, shape: row.shape, mark: row.mark,
          rarity: RARITY[tier].label, refKg: RARITY[tier].refKg,
        });
      });
    }
    return out;
  }

  return { SPOTS, TABLE, RARITY, BAITS, UPGRADES, rarityOdds, rollSpecies, priceCatch, nearestSpot, allSpecies };
})();
