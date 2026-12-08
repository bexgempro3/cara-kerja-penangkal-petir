import * as THREE from 'three';
import { clamp, lerp } from './prng.js';

export const PALETTE = {
  skyPre: '#B9CAD8',
  skyPreHorizon: '#D4B898',
  skyStorm: '#182230',
  skyStormHorizon: '#2D3C4E',
  skyClear: '#DCE7F0',
  skyClearHorizon: '#F2CFA1',

  darkAnchor: '#131A24',
  plaster: '#DDD3C4',
  plasterCut: '#C5B9A7',
  brickCut: '#9B4C38',
  terracotta: '#A85338',
  concrete: '#8F918E',
  woodWarm: '#7A5236',
  glassTint: '#8EB5CC',

  grass: '#4B6A37',
  humus: '#4A3525',
  clay: '#8E5D3B',
  gravel: '#394854',

  copper: '#D67B45',
  ceramic: '#ECE6DA',

  negCharge: '#38D9FF',
  posCharge: '#FF784F',
  boltCore: '#FFFFFF',
  boltHalo: '#93AEFF',
  interiorLamp: '#FFBE6B',

  typePrimary: '#F4F7FB',
  typeMuted: '#B8C6D9',
  typeBg: 'rgba(14, 20, 30, 0.72)',
};

const _cA = new THREE.Color();
const _cB = new THREE.Color();

export function sampleWeatherColors(stormAmt, clearAmt, out) {
  // stormAmt: 0..1 (peak storm), clearAmt: 0..1 (post-rain golden clearing)
  _cA.set(PALETTE.skyPre).lerp(_cB.set(PALETTE.skyStorm), clamp(stormAmt, 0, 1));
  _cA.lerp(_cB.set(PALETTE.skyClear), clamp(clearAmt, 0, 1));
  out.skyTop.copy(_cA);

  _cA.set(PALETTE.skyPreHorizon).lerp(_cB.set(PALETTE.skyStormHorizon), clamp(stormAmt, 0, 1));
  _cA.lerp(_cB.set(PALETTE.skyClearHorizon), clamp(clearAmt, 0, 1));
  out.skyHorizon.copy(_cA);

  // Sun key color: warm pre-storm -> cool slate storm -> golden clearing
  _cA.set('#FFE4C4').lerp(_cB.set('#9DB5D4'), clamp(stormAmt, 0, 1));
  _cA.lerp(_cB.set('#FFD49C'), clamp(clearAmt, 0, 1));
  out.keyColor.copy(_cA);

  out.keyIntensity = lerp(lerp(2.3, 1.05, stormAmt), 2.55, clearAmt);
  out.hemiIntensity = lerp(lerp(0.62, 0.38, stormAmt), 0.65, clearAmt);
  out.fogDensity = lerp(lerp(0.0085, 0.0155, stormAmt), 0.007, clearAmt);
}
