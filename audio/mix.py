#!/usr/bin/env python3
"""
Event-synced 3-stem audio mixer (vo, fx, amb) for Cara Kerja Penangkal Petir.
Combines real CC0 recordings (assets/sfx/*.wav) with custom physical-modeling DSP.
"""
import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("tools/cinecode"))
from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    room,
    samples,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
    time_axis,
    trim_silence,
)

ev_data = json.load(open("audio/events.json"))
DUR, EV = float(ev_data["dur"]), ev_data["ev"]
LEAD_IN = 0.35  # matches --offset-sec passed to vtt.mjs
rng = make_rng(2026)

vo, fx, amb = bus(DUR), bus(DUR), bus(DUR)

# 1. Narration Stem
narr = compress(load_wav("audio/narration.wav", mono=True), threshold=0.28, ratio=3.0)
add(vo, narr, at_sec=LEAD_IN, gain=0.95, pan=0.0)


def loop_to_dur(sig: np.ndarray, dur: float, fi: float = 0.35, fo: float = 0.35) -> np.ndarray:
    n = samples(dur)
    if len(sig) == 0:
        return np.zeros((n, 2), dtype=np.float64)
    reps = int(np.ceil(n / len(sig))) + 1
    tiled = np.tile(sig, (reps, 1)) if sig.ndim == 2 else np.tile(sig, reps)
    out = tiled[:n].copy()
    return fade(out, fi, fo)


# Preload CC0 recordings
SFX = {}
for name in ["wind_trees", "calm_birds", "heavy_rain", "thunder_distant", "thunder_close", "electric_zap", "electric_arc"]:
    p = f"assets/sfx/{name}.wav"
    if os.path.exists(p):
        SFX[name] = load_wav(p, mono=False)


def build_ambience_segment(e, rng):
    tp = e["type"]
    dur = float(e.get("d", 5.0))
    if tp == "amb_calm_breeze":
        base = SFX.get("wind_trees")
        sig = hp(base, 75.0) if base is not None else stereo_wide(lp(pink(dur, rng), 900.0), 14.0)
        return norm(loop_to_dur(sig, dur, 0.3, 0.45), 0.75)
    if tp == "amb_rain_heavy":
        base = SFX.get("heavy_rain")
        sig = hp(base, 95.0) if base is not None else stereo_wide(bp(pink(dur, rng), 350.0, 5200.0), 11.0)
        return norm(loop_to_dur(sig, dur, 0.25, 0.25), 0.85)
    if tp == "amb_clearing":
        base = SFX.get("calm_birds")
        sig = lp(hp(base, 110.0), 7000.0) if base is not None else stereo_wide(lp(pink(dur, rng), 1400.0), 16.0)
        return norm(loop_to_dur(sig, dur, 0.5, 0.8), 0.70)
    return None


def build_event_sound(e, rng):
    tp = e["type"]
    dur = float(e.get("d", 1.0))
    pitch = float(rng.uniform(0.94, 1.06))

    if tp == "thunder_distant":
        if "thunder_distant" in SFX:
            raw = trim_silence(load_wav("assets/sfx/thunder_distant.wav", mono=True, pitch=pitch))
            sig = lp(hp(raw, 35.0), 520.0)
            return fade(norm(sig[: samples(dur)], 0.9), 0.05, 0.9)
        t = time_axis(dur)
        return fade(norm(lp(brown(dur, rng), 190.0) * env_ar(dur, 0.12, dur * 0.75), 0.85), 0.04, 0.5)

    if tp == "corona_crackle":
        # High-voltage ionization hiss + subtle 100Hz hum
        t = time_axis(dur)
        hiss = bp(noise(dur, rng), 2600.0, 8800.0) * (0.4 + 0.6 * np.sin(2 * np.pi * 11.0 * t) ** 2)
        hum = np.sin(2 * np.pi * 100.0 * t) * 0.14
        return fade(norm(hiss + hum, 0.55), 0.35, 0.35)

    if tp in ("label_ping", "summary_chime"):
        # Clean editorial modal chime
        exc = hp(noise(0.015, rng), 1800.0) * env_exp(0.015, 0.003)
        freqs = [(1046.5, 0.22, 0.7), (1567.98, 0.18, 0.45)] if tp == "summary_chime" else [(1318.5, 0.16, 0.75), (1975.5, 0.12, 0.35)]
        sig = modal(exc, freqs, tail_sec=dur)
        return fade(norm(sig[: samples(dur)], 0.48), 0.002, 0.08)

    if tp == "stepped_leader":
        # Crisp stepped spark transient + short downward ionized whip
        n_sig = hp(noise(dur, rng), 1600.0) * env_exp(dur, 0.012)
        t = time_axis(dur)
        whip = sweep(np.linspace(1450.0 * pitch, 340.0, len(t))) * env_exp(dur, 0.035) * 0.65
        if "electric_zap" in SFX:
            zap = trim_silence(load_wav("assets/sfx/electric_zap.wav", mono=True, pitch=pitch))
            m_len = min(len(n_sig), len(zap))
            n_sig[:m_len] += norm(zap[:m_len], 0.6)
        return fade(norm(n_sig + whip, 0.8), 0.001, 0.04)

    if tp == "upward_streamer":
        # Rising pitch ionization tension leading to strike
        t = time_axis(dur)
        f_curve = np.linspace(240.0, 1180.0, len(t))
        air = swept_bp(pink(dur, rng), f_curve, bw_ratio=0.35) * env_ar(dur, dur * 0.65, 0.12)
        arc = bp(noise(dur, rng), 3000.0, 7500.0) * env_ar(dur, dur * 0.75, 0.1) * 0.45
        return fade(norm(air + arc, 0.65), 0.2, 0.05)

    if tp == "strike_impact":
        # Layer 1: CC0 close lightning crack
        crack = np.zeros(samples(dur), dtype=np.float64)
        if "thunder_close" in SFX:
            raw = trim_silence(load_wav("assets/sfx/thunder_close.wav", mono=True, pitch=1.0))
            m_len = min(len(crack), len(raw))
            crack[:m_len] = norm(raw[:m_len], 0.95)
        # Layer 2: Physical DSP shockwave + sub-bass drop
        t = time_axis(dur)
        snap = hp(noise(0.18, rng), 900.0) * env_exp(0.18, 0.018)
        sub = sweep(np.linspace(125.0, 28.0, samples(1.4))) * env_exp(1.4, 0.26)
        rumble = lp(brown(dur, rng), 210.0) * env_exp(dur, 1.85)
        dsp_layer = np.zeros(samples(dur), dtype=np.float64)
        dsp_layer[: len(snap)] += snap * 0.9
        dsp_layer[: len(sub)] += saturate(sub, 1.8) * 0.85
        dsp_layer += rumble * 0.65
        return fade(norm(crack * 0.8 + dsp_layer * 0.75, 0.98), 0.001, 0.85)

    if tp in ("conductor_surge", "ground_rod_surge"):
        # Metallic copper rod resonance + flowing high-current electric hum
        exc = hp(noise(0.06, rng), 1200.0) * env_exp(0.06, 0.008)
        copper_ring = modal(exc, [(440.0, 0.45, 0.6), (885.0, 0.35, 0.4), (1760.0, 0.22, 0.25)], tail_sec=1.2)
        t = time_axis(dur)
        hum = (
            np.sin(2 * np.pi * 100.0 * t) * 0.38
            + np.sin(2 * np.pi * 200.0 * t) * 0.22
            + swept_bp(pink(dur, rng), np.linspace(1400.0, 520.0, len(t)), bw_ratio=0.4) * 0.55
        )
        if "electric_arc" in SFX:
            arc = loop_to_dur(hp(SFX["electric_arc"][:, 0], 400.0), dur, 0.1, 0.3)
            hum += norm(arc, 0.35)
        out = norm(hum, 0.72) * env_ar(dur, 0.08, 0.65)
        m_len = min(len(out), len(copper_ring))
        out[:m_len] += norm(copper_ring[:m_len], 0.38)
        return fade(norm(out, 0.78), 0.02, 0.3)

    if tp == "pit_clamp_zap":
        if "electric_zap" in SFX:
            raw = trim_silence(load_wav("assets/sfx/electric_zap.wav", mono=True, pitch=1.08))
            return fade(norm(raw[: samples(dur)], 0.85), 0.002, 0.05)
        return fade(norm(hp(noise(dur, rng), 1500.0) * env_exp(dur, 0.02), 0.8), 0.001, 0.04)

    if tp == "earth_dissipation":
        # Deep muffled subterranean dispersion rumble
        t = time_axis(dur)
        f_curve = np.linspace(260.0, 55.0, len(t))
        sub_disp = swept_bp(brown(dur, rng), f_curve, bw_ratio=0.55) * env_ar(dur, 0.4, dur * 0.65)
        drone = sweep(np.linspace(88.0, 42.0, len(t))) * env_ar(dur, 0.3, dur * 0.7) * 0.35
        return fade(norm(lp(sub_disp + drone, 320.0), 0.82), 0.15, 0.9)

    return None


matched = 0
for e in EV:
    if str(e["type"]).startswith("amb_"):
        bed = build_ambience_segment(e, rng)
        if bed is not None:
            matched += 1
            add(amb, bed, at_sec=e["t"], gain=e.get("v", 1.0) * 0.24)
        continue
    sig = build_event_sound(e, rng)
    if sig is not None:
        matched += 1
        add(fx, sig, at_sec=e["t"], gain=e.get("v", 1.0) * 0.62, pan=e.get("pan", 0.0))

fx = room(fx, size=0.45, mix=0.22, damp=0.55)
amb = duck(amb, vo, amount=0.52, threshold=0.02, hold=0.22, smooth=0.18)

mix = limit(vo + fx + amb, ceiling=0.94)
save_wav("audio/mix.wav", mix, SR)

db = lambda b: 20 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)
print(f"events {matched}/{len(EV)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")
assert matched == len(EV), f"Unmatched events: {len(EV) - matched}"
