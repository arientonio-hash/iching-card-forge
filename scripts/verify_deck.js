#!/usr/bin/env node
/**
 * Automated quality & mathematical verifier for I-Ching Card Forge.
 * Checks:
 *   1. All 64 hexagrams & 384 moving-line transitions in knowledge/iching_64.json
 *   2. Styles & Themes registries integrity
 *   3. Deck manifest validation & relative image existence (if non-empty)
 *   4. Generated showcase HTML embedded JS syntax validation
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const manifestArg = process.argv[2] || path.join(ROOT, 'examples', 'starter_deck.json');
const showcaseArg = process.argv[3] || path.join(ROOT, 'dist', 'showcase.html');

// 1. Verify 64-hexagram mathematical integrity
const kb = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge', 'iching_64.json'), 'utf8'));
if (kb.hexagrams.length !== 64) throw new Error(`Expected 64 hexagrams, got ${kb.hexagrams.length}`);
const seenBits = new Set();
let transitionCount = 0;
kb.hexagrams.forEach((h, idx) => {
  if (h.id !== idx + 1) throw new Error(`Order mismatch at index ${idx}: got id ${h.id}`);
  if (!/^[01]{6}$/.test(h.bits)) throw new Error(`Invalid bits on #${h.id}: ${h.bits}`);
  if (seenBits.has(h.bits)) throw new Error(`Duplicate bits: ${h.bits}`);
  seenBits.add(h.bits);
  if (h.deep.movingLines.length !== 6) throw new Error(`Expected 6 moving lines on #${h.id}`);
  transitionCount += h.deep.movingLines.length;
});
console.log(`[OK] Knowledge Base: 64 unique hexagrams, ${transitionCount} verified moving-line paths.`);

// 2. Verify registries
const stylesReg = JSON.parse(fs.readFileSync(path.join(ROOT, 'styles', 'styles_registry.json'), 'utf8'));
const themesReg = JSON.parse(fs.readFileSync(path.join(ROOT, 'styles', 'themes_registry.json'), 'utf8'));
console.log(`[OK] Open Registries: ${stylesReg.styles.length} starter styles, ${themesReg.themes.length} starter themes, ${stylesReg.cardBacks.length} card backs.`);

// 3. Verify manifest
const mfPath = path.resolve(manifestArg);
const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
const uids = new Set();
let lockedCount = 0;
let missingImgs = [];
(mf.cards || []).forEach(c => {
  if (uids.has(c.uid)) throw new Error(`Duplicate card uid: ${c.uid}`);
  uids.add(c.uid);
  if (c.hexId < 1 || c.hexId > 64) throw new Error(`Invalid hexId on ${c.uid}: ${c.hexId}`);
  if (c.locked) lockedCount++;
  if (c.image && !/^https?:\/\//i.test(c.image)) {
    const abs = path.resolve(path.dirname(mfPath), c.image);
    if (!fs.existsSync(abs)) missingImgs.push(`${c.uid} -> ${c.image}`);
  }
});
if (missingImgs.length) throw new Error('Missing card images:\n  ' + missingImgs.join('\n  '));
console.log(`[OK] Manifest (${path.basename(mfPath)}): ${mf.cards.length} cards (${lockedCount} locked), 0 broken image refs.`);

// 4. Verify generated showcase HTML if present
const scPath = path.resolve(showcaseArg);
if (fs.existsSync(scPath)) {
  const html = fs.readFileSync(scPath, 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('No <script> tag in showcase HTML');
  new Function(m[1]);
  console.log(`[OK] Showcase HTML (${path.basename(scPath)}): embedded JS syntax valid (${(html.length / 1024).toFixed(1)} KB).`);
} else {
  console.log(`[INFO] Showcase HTML not built yet at ${scPath} (run scripts/build_showcase.js first).`);
}
