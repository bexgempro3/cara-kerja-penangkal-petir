import { clamp, smoothstep } from './prng.js';

export const DUR = 108.0;

export const SHOTS = [
  { id: 'S1', start: 0.0, end: 14.1, name: 'Establishing Myth vs Reality' },
  { id: 'S2', start: 14.1, end: 27.2, name: 'Cloud Charge Separation' },
  { id: 'S3', start: 27.2, end: 39.5, name: 'Induced Positive & Finial' },
  { id: 'S4', start: 39.5, end: 51.8, name: 'Stepped Leader & Upward Streamer' },
  { id: 'S5', start: 51.8, end: 64.3, name: 'Return Stroke & Finial Capture' },
  { id: 'S6', start: 64.3, end: 78.5, name: 'Down Conductor vs Safe Interior' },
  { id: 'S7', start: 78.5, end: 85.8, name: 'Inspection Pit & Ground Rod' },
  { id: 'S8', start: 85.8, end: 93.6, name: 'Radial Earth Dissipation' },
  { id: 'S9', start: 93.6, end: 108.0, name: 'Golden Clearing & 3-Part Summary' },
];

// Shared physics milestones (seconds)
export const T_LEADER_START = 43.35;
export const T_STREAMER_START = 48.20;
export const T_STRIKE = 52.85;
export const T_CONDUCTOR_END = 77.80;
export const T_PIT_ZAP = 79.60;
export const T_ROD_SURGE_END = 85.40;
export const T_DISSIPATION_START = 85.20;
export const T_DISSIPATION_END = 93.40;

// Stepped leader discrete steps (shared between renderer and audio/mix.py)
export const LEADER_STEPS = [
  { t: 43.40, frac: 0.14 },
  { t: 44.35, frac: 0.27 },
  { t: 45.30, frac: 0.41 },
  { t: 46.25, frac: 0.55 },
  { t: 47.20, frac: 0.69 },
  { t: 48.20, frac: 0.80 },
  { t: 49.30, frac: 0.90 },
  { t: 50.45, frac: 0.97 },
];

export function getShot(t) {
  for (const s of SHOTS) {
    if (t >= s.start && t < s.end) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

/**
 * Compute deterministic physical state at time t (seconds).
 */
export function evaluateState(t) {
  const stormBuild = smoothstep(2.0, 26.0, t);
  const clearAmt = smoothstep(93.8, 102.5, t);
  const stormAmt = clamp(stormBuild * (1.0 - clearAmt * 0.92), 0, 1);

  const rainAmount =
    smoothstep(8.0, 24.0, t) * (1.0 - smoothstep(82.0, 95.5, t));

  // Intentional hush window right before stepped leader starts
  const hushFactor =
    1.0 - 0.72 * smoothstep(42.3, 42.65, t) * (1.0 - smoothstep(43.2, 43.55, t));

  // Wind intensity
  const windAmt =
    (0.28 + 0.72 * stormAmt) * (0.35 + 0.65 * hushFactor);

  // Roof wetness persists slightly after rain stops
  const wetness = smoothstep(10.0, 32.0, t) * (1.0 - smoothstep(98.0, 107.0, t) * 0.5);

  // Distant flashes in S1 & S2
  const flash1 = Math.exp(-Math.pow((t - 5.4) / 0.18, 2)) * 0.65;
  const flash2 = Math.exp(-Math.pow((t - 18.2) / 0.22, 2)) * 0.85;
  const flash3 = Math.exp(-Math.pow((t - 24.5) / 0.16, 2)) * 0.75;

  // Stepped leader progress (0..1)
  let leaderProg = 0;
  if (t >= T_LEADER_START && t <= T_STRIKE + 0.5) {
    for (let i = 0; i < LEADER_STEPS.length; i++) {
      const st = LEADER_STEPS[i];
      const prevFrac = i === 0 ? 0 : LEADER_STEPS[i - 1].frac;
      if (t >= st.t) {
        const local = smoothstep(st.t, st.t + 0.24, t);
        leaderProg = Math.max(leaderProg, prevFrac + (st.frac - prevFrac) * local);
      }
    }
    if (t > 51.4) {
      leaderProg = Math.max(leaderProg, smoothstep(51.4, T_STRIKE, t));
    }
  }

  // Upward streamer progress (0..1)
  const streamerProg =
    t >= T_STREAMER_START && t <= T_STRIKE + 0.5
      ? smoothstep(T_STREAMER_START, T_STRIKE, t)
      : 0;

  // Main return stroke flash + fade
  let strikeFlash = 0;
  let strikeCore = 0;
  if (t >= T_STRIKE && t < T_STRIKE + 1.4) {
    const dt = t - T_STRIKE;
    // Double-stroke flicker realistic to real lightning
    const pulse1 = Math.exp(-dt / 0.14);
    const pulse2 = dt > 0.16 ? 0.65 * Math.exp(-(dt - 0.16) / 0.16) : 0;
    strikeFlash = clamp(pulse1 + pulse2, 0, 1.35);
    strikeCore = clamp(Math.exp(-dt / 0.22) + (dt > 0.16 ? 0.7 * Math.exp(-(dt - 0.16) / 0.24) : 0), 0, 1);
  }

  // Current surge traveling along copper system (0 = tip, 1 = bottom of ground rod)
  // Fast initial flash down entire path in S5, then sustained visible flow through S6-S7
  let surgeHead = -1;
  let surgeIntensity = 0;
  if (t >= T_STRIKE && t <= T_ROD_SURGE_END + 0.8) {
    const fastWave = smoothstep(T_STRIKE, T_STRIKE + 1.1, t) * 0.35;
    const trackWave = smoothstep(T_STRIKE + 1.0, T_ROD_SURGE_END, t) * 0.65;
    surgeHead = clamp(fastWave + trackWave, 0, 1);
    const fadeOut = 1.0 - smoothstep(T_ROD_SURGE_END - 0.8, T_ROD_SURGE_END + 0.6, t);
    surgeIntensity = clamp(smoothstep(T_STRIKE, T_STRIKE + 0.12, t) * fadeOut, 0, 1);
  }

  // Earth radial dissipation (0..1)
  const dissipationProg =
    t >= T_DISSIPATION_START && t <= T_DISSIPATION_END + 1.2
      ? smoothstep(T_DISSIPATION_START, T_DISSIPATION_END, t)
      : 0;
  const dissipationAlpha =
    t >= T_DISSIPATION_START && t <= T_DISSIPATION_END + 1.2
      ? smoothstep(T_DISSIPATION_START, T_DISSIPATION_START + 0.6, t) *
        (1.0 - smoothstep(T_DISSIPATION_END - 0.8, T_DISSIPATION_END + 1.0, t))
      : 0;

  // Corona glow at finial tip during induction & before strike
  const coronaIntensity =
    smoothstep(28.0, 36.0, t) * (1.0 - smoothstep(T_STRIKE + 0.2, T_STRIKE + 1.2, t));

  // Camera micro-shake on strike impact
  const shakeAmt =
    t >= T_STRIKE && t < T_STRIKE + 0.65
      ? Math.exp(-(t - T_STRIKE) / 0.16) * 0.085
      : 0;

  return {
    t,
    shot: getShot(t),
    stormAmt,
    clearAmt,
    rainAmount,
    hushFactor,
    windAmt,
    wetness,
    distantFlash: Math.max(flash1, flash2, flash3),
    leaderProg,
    streamerProg,
    strikeFlash,
    strikeCore,
    surgeHead,
    surgeIntensity,
    dissipationProg,
    dissipationAlpha,
    coronaIntensity,
    shakeAmt,
  };
}

/**
 * Deterministic timeline events exported to audio/events.json via window.EV.
 */
export function buildEvents() {
  const ev = [
    // Scene-locked ambience beds with 0.35s J/L-cut crossfades
    { t: 0.0, d: 15.0, type: 'amb_calm_breeze', v: 0.9, pan: 0.0 },
    { t: 13.8, d: 28.9, type: 'amb_rain_heavy', v: 0.95, pan: 0.0 },
    // Intentional hush gap 42.65..43.30s -> rain resumes at 43.30s
    { t: 43.3, d: 43.0, type: 'amb_rain_heavy', v: 1.0, pan: 0.0 },
    { t: 85.0, d: 23.0, type: 'amb_clearing', v: 0.85, pan: 0.0 },

    // Distant cloud thunder in S1 & S2
    { t: 5.4, d: 5.5, type: 'thunder_distant', v: 0.65, pan: -0.25 },
    { t: 18.2, d: 6.0, type: 'thunder_distant', v: 0.85, pan: 0.18 },
    { t: 24.5, d: 5.0, type: 'thunder_distant', v: 0.78, pan: -0.15 },

    // Induced corona crackle on finial (S3)
    { t: 33.5, d: 5.5, type: 'corona_crackle', v: 0.55, pan: 0.05 },

    // Callout label pings
    { t: 35.6, d: 0.35, type: 'label_ping', v: 0.5, pan: 0.1 },
    { t: 66.2, d: 0.35, type: 'label_ping', v: 0.5, pan: 0.28 },
    { t: 81.0, d: 0.35, type: 'label_ping', v: 0.5, pan: 0.15 },
    { t: 98.2, d: 0.45, type: 'summary_chime', v: 0.55, pan: 0.0 },
  ];

  // Exact stepped leader step sparks
  for (const st of LEADER_STEPS) {
    ev.push({
      t: st.t,
      d: 0.25,
      type: 'stepped_leader',
      v: 0.45 + 0.45 * st.frac,
      pan: 0.05,
    });
  }

  // Upward streamer rising from finial
  ev.push({ t: T_STREAMER_START, d: 4.5, type: 'upward_streamer', v: 0.75, pan: 0.05 });

  // Peak Return Stroke impact & thunder crack
  ev.push({ t: T_STRIKE, d: 7.5, type: 'strike_impact', v: 1.0, pan: 0.0 });

  // Down-conductor surge along outer wall
  ev.push({ t: T_STRIKE + 0.8, d: 23.0, type: 'conductor_surge', v: 0.82, pan: 0.32 });

  // Inspection pit clamp zap & ground rod surge
  ev.push({ t: T_PIT_ZAP, d: 0.45, type: 'pit_clamp_zap', v: 0.72, pan: 0.2 });
  ev.push({ t: T_PIT_ZAP + 0.2, d: 5.5, type: 'ground_rod_surge', v: 0.8, pan: 0.15 });

  // Subterranean earth dissipation
  ev.push({ t: T_DISSIPATION_START, d: 8.2, type: 'earth_dissipation', v: 0.88, pan: 0.0 });

  return ev.sort((a, b) => a.t - b.t);
}
