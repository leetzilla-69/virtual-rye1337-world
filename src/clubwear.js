// What the club staff wear, and glasses for the bar. Grown-up evening dresses; the band dresses as it likes.
import { defaultLook } from './logic.js';
import { BAR } from './clubsim.js';
import { Builder } from './build.js';
import * as THREE from 'three';

const L = o => ({ ...defaultLook(), ...o });
export const WAITRESS = ['Mira', 'Liyana', 'Jasmine', 'Priya'];
/** The first serves the tables, the others are on the floor and at the bar. */
export const GLAM = [L({ body: 1, skin: 2, hair: 3, hairColor: 0, dress: '#b3122f', height: 1.02 }), L({ body: 1, skin: 1, hair: 4, hairColor: 1, dress: '#15151c', height: 1.0 }), L({ body: 1, skin: 3, hair: 3, hairColor: 0, dress: '#0f5c52', height: 1.01 }), L({ body: 1, skin: 4, hair: 4, hairColor: 0, dress: '#5a2a86', height: .99 })];
export const PLAYERS = [['Suri', 'sing', L({ body: 1, skin: 2, hair: 4, hairColor: 0, dress: '#d9a520' })], ['Ravi', 'guitar', L({ skin: 4, hair: 2, beard: 1, top: 1, topColor: 1, bottomColor: 5 })], ['Ken Lee', 'keys', L({ skin: 1, hair: 1, top: 0, topColor: 1, bottomColor: 5 })], ['Danial', 'sitdrum', L({ skin: 2, hair: 0, top: 0, topColor: 5, bottomColor: 5 })]];
const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .05 });
/** A drink in a tall glass, or a small plate. */
export function barMesh(id) {
  const q = BAR[id], c = new THREE.MeshStandardMaterial({ color: q.color, roughness: .35, ...(q.drink ? { emissive: q.color, emissiveIntensity: .35 } : {}) }), b = new Builder(); if (q.drink) return b.cyl(c, 0, .008, 0, .024, .03, .1, 20).cyl(glass, 0, 0, 0, .028, .035, .14, 20).cyl('white', .012, .02, 0, .003, .003, .17, 6).ball(c, .03, .142, .006, .014).group();
  b.cyl('ceramic', 0, 0, 0, .08, .13, .02, 26); if (id === 'satayplate') for (let i = 0; i < 5; i++) b.box(c, -.06 + i * .03, .022, -.01, .018, .016, .13).box('oak', -.06 + i * .03, .027, .075, .004, .004, .08); else if (id === 'chips') for (let i = 0; i < 14; i++) b.box(c, Math.sin(i * 2.4) * .045, .02 + (i % 4) * .012, Math.cos(i * 2.4) * .045, .014, .014, .07, i * 1.3); else for (let i = 0; i < 6; i++) b.ball(c, Math.sin(i * 1.05) * .05, .034, Math.cos(i * 1.05) * .05, .02, .7); return b.group();
}
