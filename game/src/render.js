// Tumbleworks — the renderer: everything the player sees, drawn on one
// canvas. Materials carry their own look: wood is warm planks, steel is cold
// and bright, a beam under strain glows red before it snaps, ropes sag,
// wheels spin. The toolbar, the HUD and the challenge list are drawn here
// too, so a screenshot always shows the whole game.

import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  GROUND_Y,
  TOOLBAR_HEIGHT,
  TOWER_STAR,
  BASKET,
  TARGET,
  CHASM,
  PALETTE,
  TOOLS,
} from './config.js';
import { snapPoint } from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.62, PALETTE.skyBottom);
  g.addColorStop(1, '#c9d6c2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // A low sun on the right, above the Keep, so the wide sky never reads
  // empty. It sits clear of the title, the toggles line and the star.
  const sunG = ctx.createRadialGradient(880, 250, 8, 880, 250, 90);
  sunG.addColorStop(0, 'rgba(255, 217, 74, 0.95)');
  sunG.addColorStop(0.35, 'rgba(255, 217, 74, 0.45)');
  sunG.addColorStop(1, 'rgba(255, 217, 74, 0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(780, 150, 200, 200);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(880, 250, 26, 0, Math.PI * 2);
  ctx.fill();
  // Three birds, fixed so a screenshot scene is stable.
  ctx.strokeStyle = 'rgba(29, 43, 74, 0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const b of [
    { x: 420, y: 150 },
    { x: 470, y: 128 },
    { x: 760, y: 130 },
  ]) {
    ctx.beginPath();
    ctx.moveTo(b.x - 10, b.y);
    ctx.quadraticCurveTo(b.x - 3, b.y - 7, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 3, b.y - 7, b.x + 10, b.y);
    ctx.stroke();
  }
  // Drifting clouds, fixed so a screenshot scene is stable.
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  const clouds = [
    { x: 140, y: 210, s: 1.2 },
    { x: 520, y: 170, s: 0.9 },
    { x: 900, y: 230, s: 1.4 },
    { x: 1120, y: 180, s: 0.8 },
  ];
  for (const c of clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 70 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 40 * c.s, c.y + 6, 46 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills for depth.
  ctx.fillStyle = 'rgba(70, 110, 80, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(320, 520, 640, GROUND_Y);
  ctx.quadraticCurveTo(960, 560, WORLD_WIDTH, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  for (const seg of world.ground) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(seg.x0, seg.y, seg.x1 - seg.x0, WORLD_HEIGHT - seg.y);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(seg.x0, seg.y, seg.x1 - seg.x0, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = seg.x0 + 14; x < seg.x1; x += 46) {
      ctx.fillRect(x, seg.y + 22, 22, 4);
    }
    // Grass tufts along the top edge and dirt speckles below it.
    ctx.strokeStyle = '#5d7a3f';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let x = seg.x0 + 26; x < seg.x1 - 10; x += 74) {
      ctx.beginPath();
      ctx.moveTo(x, seg.y + 2);
      ctx.lineTo(x - 4, seg.y - 9);
      ctx.moveTo(x + 3, seg.y + 2);
      ctx.lineTo(x + 3, seg.y - 11);
      ctx.moveTo(x + 6, seg.y + 2);
      ctx.lineTo(x + 10, seg.y - 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let x = seg.x0 + 34; x < seg.x1 - 10; x += 58) {
      ctx.beginPath();
      ctx.arc(x, seg.y + 44, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The chasm: dark water far below, so the gap reads as danger.
  ctx.fillStyle = '#274b63';
  ctx.fillRect(CHASM.x0, GROUND_Y, CHASM.x1 - CHASM.x0, WORLD_HEIGHT - GROUND_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(CHASM.x0, GROUND_Y + 26, CHASM.x1 - CHASM.x0, 3);
  ctx.fillRect(CHASM.x0 + 20, GROUND_Y + 52, CHASM.x1 - CHASM.x0 - 40, 2);
}

function drawStar(ctx, world) {
  const s = TOWER_STAR;
  const pulse = world.challenges.tower.done ? 1 : 0.85 + 0.15 * Math.sin(world.time / 24);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.star;
  ctx.shadowColor = PALETTE.star;
  ctx.shadowBlur = 22;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? s.radius : s.radius * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOWER', s.x, s.y + s.radius + 18);
}

function drawBasket(ctx, world) {
  const b = BASKET;
  ctx.save();
  ctx.strokeStyle = '#e4572e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - b.width / 2, b.y);
  ctx.lineTo(b.x - b.width / 2, b.y + b.height);
  ctx.lineTo(b.x + b.width / 2, b.y + b.height);
  ctx.lineTo(b.x + b.width / 2, b.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(228, 87, 46, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const x = b.x - b.width / 2 + (b.width / 4) * i;
    ctx.beginPath();
    ctx.moveTo(x, b.y + 4);
    ctx.lineTo(x, b.y + b.height - 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BASKET', b.x, b.y + b.height + 18);
}

function drawTarget(ctx, world) {
  const t = TARGET;
  // The rope from the pin above down to the ring.
  ctx.strokeStyle = PALETTE.rope;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(t.x, t.y - 90);
  ctx.lineTo(t.x, t.y - t.radius);
  ctx.stroke();
  // Concentric rings: red, white, red bullseye.
  const rings = [
    { r: t.radius, color: PALETTE.targetRed },
    { r: t.radius * 0.66, color: PALETTE.targetWhite },
    { r: t.radius * 0.33, color: PALETTE.targetRed },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(t.x, t.y, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET', t.x, t.y + t.radius + 18);
  void world;
}

function beamColor(link) {
  if (link.kind === 'steel') return link.strain > 0.55 ? '#ff6a4d' : PALETTE.steel;
  if (link.kind === 'wood') return link.strain > 0.55 ? '#ff5340' : PALETTE.wood;
  return PALETTE.rope;
}

function drawParts(ctx, world) {
  // Ropes and beams first (under the circles), so joints read cleanly.
  for (const link of world.links) {
    if (link.broken) continue;
    const { a, b } = link;
    ctx.strokeStyle = beamColor(link);
    ctx.lineWidth = link.kind === 'rope' ? 2.5 : link.kind === 'steel' ? 7 : 9;
    ctx.lineCap = 'round';
    if (link.strain > 0.45) {
      ctx.shadowColor = '#ff2e1a';
      ctx.shadowBlur = 12 * link.strain;
    }
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // A wood beam carries a grain line down its middle, so the material
    // reads as planks rather than a flat bar.
    if (link.kind === 'wood') {
      ctx.strokeStyle = 'rgba(125, 84, 38, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    // Hot strain ticks along a beam about to snap.
    if (link.strain > 0.7) {
      ctx.fillStyle = '#ff2e1a';
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.beginPath();
      ctx.arc(mx, my, 4 + link.strain * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Joints.
  for (const p of world.points) {
    if (p.invMass === 0) {
      ctx.fillStyle = PALETTE.pin;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a8f98';
      ctx.lineWidth = 2;
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = 'rgba(40, 28, 16, 0.85)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Circles: wheels, balls, bombs.
  for (const c of world.circles) {
    if (c.gone) continue;
    if (c.kind === 'wheel') {
      ctx.fillStyle = PALETTE.wheel;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.wheelHub;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.strokeStyle = PALETTE.wheelHub;
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (c.radius - 4), Math.sin(a) * (c.radius - 4));
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = PALETTE.wheelHub;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (c.kind === 'ball') {
      const g = ctx.createRadialGradient(c.x - 5, c.y - 6, 2, c.x, c.y, c.radius);
      g.addColorStop(0, '#ff8a5c');
      g.addColorStop(1, PALETTE.ball);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius - 2, Math.PI * 0.9, Math.PI * 1.5);
      ctx.stroke();
    } else if (c.kind === 'bomb') {
      ctx.fillStyle = PALETTE.bomb;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#555a66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius - 2, 0, Math.PI * 2);
      ctx.stroke();
      // Fuse spark while lit.
      if (c.lit) {
        const flicker = 3 + Math.random() * 4;
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath();
        ctx.arc(c.x + 10, c.y - c.radius - 2, flicker, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.bombFuse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x + 8, c.y - c.radius + 2);
        ctx.quadraticCurveTo(c.x + 16, c.y - c.radius - 10, c.x + 22, c.y - c.radius - 6);
        ctx.stroke();
      }
    }
  }
  // Particles: splinters and explosion embers.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawGhost(ctx, ui) {
  if (!ui.dragging || ui.dragStart === null) return;
  const tool = ui.tool;
  ctx.save();
  ctx.strokeStyle = PALETTE.ghost;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  if (tool.kind === 'beam' || tool.kind === 'rope') {
    // The ghost shows the snapped endpoint, so what you see is what you get.
    const end = snapPoint(ui.dragStart, ui.mouse, ui.shiftHeld);
    ctx.beginPath();
    ctx.moveTo(ui.dragStart.x, ui.dragStart.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ui.dragStart.x, ui.dragStart.y, 6, 0, Math.PI * 2);
    ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.kind === 'wheel' || tool.kind === 'ball' || tool.kind === 'bomb') {
    const r = tool.kind === 'wheel' ? 22 : tool.kind === 'ball' ? 15 : 16;
    ctx.beginPath();
    ctx.arc(ui.mouse.x, ui.mouse.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  } else if (tool.kind === 'crate') {
    ctx.strokeRect(ui.mouse.x - 23, ui.mouse.y - 23, 46, 46);
    ctx.fillRect(ui.mouse.x - 23, ui.mouse.y - 23, 46, 46);
  }
  ctx.restore();
}

function drawToolbar(ctx, ui) {
  ctx.fillStyle = 'rgba(16, 22, 36, 0.92)';
  ctx.fillRect(0, 0, WORLD_WIDTH, TOOLBAR_HEIGHT);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, TOOLBAR_HEIGHT - 2, WORLD_WIDTH, 2);
  const slotW = 104;
  const startX = 12;
  TOOLS.forEach((tool, i) => {
    const x = startX + i * slotW;
    const y = 6;
    const w = 96;
    const h = 52;
    const selected = ui.tool.id === tool.id;
    ctx.fillStyle = selected ? '#ffd94a' : 'rgba(255,255,255,0.10)';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, w, h, 8);
      ctx.stroke();
    }
    // Tiny drawn icon for the tool.
    const cx = x + 20;
    const cy = y + 26;
    ctx.strokeStyle = selected ? '#1d2b4a' : '#f4f1e6';
    ctx.fillStyle = selected ? '#1d2b4a' : '#f4f1e6';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    if (tool.kind === 'beam') {
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 6);
      ctx.lineTo(cx + 10, cy - 6);
      ctx.stroke();
    } else if (tool.kind === 'rope') {
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 8);
      ctx.quadraticCurveTo(cx, cy + 12, cx + 10, cy - 8);
      ctx.stroke();
    } else if (tool.kind === 'wheel') {
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool.kind === 'ball') {
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (tool.kind === 'crate') {
      ctx.strokeRect(cx - 9, cy - 9, 18, 18);
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.moveTo(cx + 9, cy - 9);
      ctx.lineTo(cx - 9, cy + 9);
      ctx.stroke();
    } else if (tool.kind === 'bomb') {
      ctx.beginPath();
      ctx.arc(cx, cy + 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 5, cy - 5);
      ctx.lineTo(cx + 10, cy - 10);
      ctx.stroke();
    } else if (tool.kind === 'pin') {
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 12);
      ctx.lineTo(cx, cy + 12);
      ctx.stroke();
    } else if (tool.kind === 'grab') {
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 8);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - 8);
      ctx.lineTo(cx + 2, cy - 8);
      ctx.moveTo(cx + 8, cy - 8);
      ctx.lineTo(cx + 8, cy - 2);
      ctx.stroke();
    } else if (tool.kind === 'erase') {
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 8, cy + 8);
      ctx.moveTo(cx + 8, cy - 8);
      ctx.lineTo(cx - 8, cy + 8);
      ctx.stroke();
    }
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = selected ? '#1d2b4a' : PALETTE.text;
    ctx.fillText(tool.label, x + 38, y + 22);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = selected ? 'rgba(29,43,74,0.75)' : PALETTE.textDim;
    ctx.fillText(`[${tool.key}]`, x + 38, y + 40);
  });
  // Mode + run button on the right.
  const bx = WORLD_WIDTH - 132;
  ctx.fillStyle = ui.world.mode === 'run' ? '#e4572e' : '#57a773';
  roundRect(ctx, bx, 8, 120, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.world.mode === 'run' ? '■ STOP' : '▶ RUN', bx + 60, 38);
}

function drawHud(ctx, world, ui) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 4;
  ctx.fillText('TUMBLEWORKS', 16, TOOLBAR_HEIGHT + 28);
  ctx.font = '14px sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Score ${world.score}   Parts ${world.partsBuilt}`, 16, TOOLBAR_HEIGHT + 50);
  ctx.shadowBlur = 0;

  // Challenge list, top right.
  const panelX = WORLD_WIDTH - 268;
  const panelY = TOOLBAR_HEIGHT + 12;
  ctx.fillStyle = 'rgba(16, 22, 36, 0.78)';
  roundRect(ctx, panelX, panelY, 252, 136, 10);
  ctx.fill();
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('CHALLENGES', panelX + 14, panelY + 20);
  const entries = Object.entries(world.challenges);
  entries.forEach(([key, c], i) => {
    const y = panelY + 42 + i * 20;
    ctx.font = '13px sans-serif';
    ctx.fillStyle = c.done ? '#8fe388' : PALETTE.textDim;
    ctx.fillText(c.done ? '✓' : '○', panelX + 14, y);
    ctx.fillStyle = c.done ? '#d8ffd2' : PALETTE.text;
    ctx.fillText(`${c.name} — ${c.hint}`, panelX + 32, y);
    void key;
  });

  // Toggles line under the title.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  const toggles = [
    `Gravity ${world.gravityOn ? 'ON' : 'OFF'} [G]`,
    `Wind ${world.windOn ? 'ON' : 'OFF'} [W]`,
    `Space: Run/Build`,
    `R: Reset  C: Clear`,
  ].join('    ');
  ctx.fillText(toggles, 16, TOOLBAR_HEIGHT + 72);

  // Current tool hint at the bottom.
  ctx.textAlign = 'center';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(244, 241, 230, 0.85)';
  ctx.fillText(ui.tool.hint, WORLD_WIDTH / 2, WORLD_HEIGHT - 12);

  // Banner for a finished challenge.
  if (world.banner && world.time < world.bannerUntil) {
    const alpha = Math.min(1, (world.bannerUntil - world.time) / 30);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = PALETTE.banner;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.fillText(world.banner, WORLD_WIDTH / 2, 210);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  // Build-mode watermark so the mode is obvious in every screenshot.
  if (world.mode === 'build') {
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = 'rgba(244, 241, 230, 0.6)';
    ctx.fillText('BUILD MODE — press Space to run', WORLD_WIDTH - 16, WORLD_HEIGHT - 12);
  }
}

export function render(ctx, world, ui) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawGround(ctx, world);
  drawStar(ctx, world);
  drawBasket(ctx, world);
  drawTarget(ctx, world);
  drawParts(ctx, world);
  drawGhost(ctx, ui);
  ctx.restore();
  drawToolbar(ctx, ui);
  drawHud(ctx, world, ui);
}
