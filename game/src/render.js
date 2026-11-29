// Tumbleworks — everything drawn on the canvas: the dusk yard, the terrain, every part
// with strain colours that show force, splinters and smoke, the toolbar, the HUD and
// the challenge banners. Screenshots are judged, so every frame must read at a glance.

import { CHALLENGES, FIELD, MATERIALS, PALETTE, TOOLBAR } from './config.js';
import { BASKET, GROUND_Y, PIT, STAR } from './world.js';
import { challengeTabs, controlButtons, toolbarButtons } from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strainColor(stick) {
  // Calm wood is warm brown; as strain nears the snap point it burns red.
  const ratio = Math.min(1, Math.abs(stick.strain) / stick.breakStrain);
  if (ratio < 0.45) return null;
  const hot = Math.floor(120 + ratio * 135);
  return `rgb(${hot}, ${Math.floor(90 - ratio * 55)}, 40)`;
}

export function drawSky(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Distant hills and a low moon give the yard depth.
  ctx.fillStyle = 'rgba(20, 32, 48, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(220, 420, 480, 510);
  ctx.quadraticCurveTo(760, 600, 1080, 480);
  ctx.quadraticCurveTo(1220, 430, 1280, 470);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(242, 234, 216, 0.85)';
  ctx.beginPath();
  ctx.arc(1120, 90, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(242, 234, 216, 0.25)';
  ctx.beginPath();
  ctx.arc(1120, 90, 38, 0, Math.PI * 2);
  ctx.fill();
}

export function drawTerrain(ctx, game) {
  // Ground: two slabs with a pit between them, plus the pit floor far below.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, PIT.x1, FIELD.height - GROUND_Y);
  ctx.fillRect(PIT.x2, GROUND_Y, FIELD.width - PIT.x2, FIELD.height - GROUND_Y);
  ctx.fillRect(PIT.x1, 700, PIT.x2 - PIT.x1, 20);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, PIT.x1, 8);
  ctx.fillRect(PIT.x2, GROUND_Y, FIELD.width - PIT.x2, 8);
  // The pit is a dark drop: warn the player.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(PIT.x1, GROUND_Y, PIT.x2 - PIT.x1, 88);
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE PIT — mind the gap', (PIT.x1 + PIT.x2) / 2, GROUND_Y + 28);
  // Launch ramp and shelf on the right; step platform on the left.
  ctx.fillStyle = PALETTE.platform;
  ctx.beginPath();
  ctx.moveTo(880, GROUND_Y); ctx.lineTo(1010, 520); ctx.lineTo(1120, 520); ctx.lineTo(1120, 540);
  ctx.lineTo(1010, 540); ctx.lineTo(900, GROUND_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.platformTop;
  ctx.fillRect(1010, 520, 110, 6);
  ctx.fillStyle = PALETTE.platform;
  ctx.fillRect(120, 520, 120, GROUND_Y - 520);
  ctx.fillStyle = PALETTE.platformTop;
  ctx.fillRect(120, 520, 120, 6);
  // The star: five-pointed, gently pulsing.
  const pulse = 1 + Math.sin(game.time * 2.2) * 0.07;
  ctx.save();
  ctx.translate(STAR.x, STAR.y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.star;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? STAR.r : STAR.r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TOUCH THE STAR', STAR.x, STAR.y + 46);
  // The basket: a red hoop on the shelf.
  ctx.strokeStyle = PALETTE.basket;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(BASKET.x - BASKET.w / 2, BASKET.y);
  ctx.lineTo(BASKET.x - BASKET.w / 2, BASKET.y + BASKET.h);
  ctx.lineTo(BASKET.x + BASKET.w / 2, BASKET.y + BASKET.h);
  ctx.lineTo(BASKET.x + BASKET.w / 2, BASKET.y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.basket;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('BASKET', BASKET.x, BASKET.y - 10);
  // Test-ball drop marker.
  ctx.fillStyle = 'rgba(242, 234, 216, 0.7)';
  ctx.font = '12px sans-serif';
  ctx.fillText('TEST BALL drops here', 470, 132);
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.5)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(470, 140);
  ctx.lineTo(470, 170);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawBeam(ctx, stick) {
  const material = MATERIALS[stick.kind] ?? MATERIALS.wood;
  const dx = stick.b.x - stick.a.x;
  const dy = stick.b.y - stick.a.y;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const width = stick.kind === 'steel' ? 5 : 8;
  ctx.save();
  ctx.translate(stick.a.x, stick.a.y);
  ctx.rotate(angle);
  const hot = strainColor(stick);
  ctx.fillStyle = hot ?? material.color;
  roundRect(ctx, 0, -width / 2, len, width, width / 2);
  ctx.fill();
  // Grain lines down the beam's length make it read as a material, not a line.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, -width / 4);
  ctx.lineTo(len - 4, -width / 4);
  ctx.moveTo(4, width / 4);
  ctx.lineTo(len - 4, width / 4);
  ctx.stroke();
  if (stick.kind === 'steel') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(2, -width / 2, len - 4, 1.5);
  }
  ctx.restore();
  // Joints: bolts at both ends, gold when pinned.
  for (const p of [stick.a, stick.b]) {
    ctx.fillStyle = p.pinned ? PALETTE.accent : '#2c2118';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.pinned ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawRope(ctx, stick) {
  ctx.strokeStyle = MATERIALS.rope.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(stick.a.x, stick.a.y);
  ctx.lineTo(stick.b.x, stick.b.y);
  ctx.stroke();
}

function drawWheel(ctx, part) {
  const centre = part.particles[0];
  const r = part.radius;
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a4450';
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9c2b8';
  ctx.lineWidth = 3;
  for (const p of part.particles.slice(1)) {
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall(ctx, part) {
  const p = part.particles[0];
  const grad = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, part.radius);
  grad.addColorStop(0, '#ff9d6b');
  grad.addColorStop(1, '#d94f30');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius * 0.55, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
}

function drawBox(ctx, part) {
  const pts = part.particles;
  ctx.fillStyle = '#c98f4e';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5c28';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y);
  ctx.stroke();
}

function drawBomb(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(p.x, p.y, part.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = part.lit ? '#ffcf3d' : '#5a5a66';
  ctx.beginPath();
  ctx.arc(p.x - 4, p.y - 6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (part.lit) {
    ctx.fillStyle = '#ff5a2a';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', p.x, p.y + 4);
    ctx.fillStyle = 'rgba(255, 90, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, part.radius + 8 + Math.sin(part.fuse * 20) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParts(ctx, game) {
  const physics = game.physics;
  // Ropes first (under everything), then beams, then solid parts.
  for (const stick of physics.sticks) {
    if (stick.kind === 'rope') drawRope(ctx, stick);
  }
  for (const stick of physics.sticks) {
    if (stick.kind !== 'rope') drawBeam(ctx, stick);
  }
  for (const part of physics.parts) {
    if (part.kind === 'wheel') drawWheel(ctx, part);
    if (part.kind === 'ball') drawBall(ctx, part);
    if (part.kind === 'box') drawBox(ctx, part);
    if (part.kind === 'bomb') drawBomb(ctx, part);
  }
  // Ghost beam while the player drags one out.
  const drag = game.input.drag;
  if (drag) {
    const snapped = game.input.snapPoint(game.input.mouse.x, game.input.mouse.y);
    ctx.strokeStyle = PALETTE.ghost;
    ctx.lineWidth = drag.kind === 'steel' ? 5 : 8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(drag.x1, drag.y1);
    ctx.lineTo(snapped.x, snapped.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.ghost;
    ctx.beginPath();
    ctx.arc(snapped.x, snapped.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hover joint highlight: shows the player exactly where a beam will snap.
  const hover = game.input.hoverPart;
  if (hover && !game.running) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hover.x, hover.y, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Particles: splinters and smoke from breaks and booms.
  for (const particle of game.effects) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, game) {
  ctx.fillStyle = 'rgba(16, 22, 30, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, 44);
  for (const tab of challengeTabs()) {
    const active = game.challengeId === tab.id;
    ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.12)';
    roundRect(ctx, tab.x, tab.y, tab.w, tab.h, 6);
    ctx.fill();
    ctx.fillStyle = active ? '#1d1005' : PALETTE.text;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tab.label, tab.x + tab.w / 2, tab.y + 21);
  }
  const challenge = CHALLENGES.find((c) => c.id === game.challengeId);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(challenge.goal, 348, 27);
  for (const button of controlButtons()) {
    const on = button.id === 'run' && game.running;
    ctx.fillStyle = on ? '#58b368' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 6);
    ctx.fill();
    ctx.fillStyle = on ? '#0d2412' : PALETTE.text;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.id === 'run' ? (game.running ? 'PAUSE' : 'RUN') : button.label, button.x + button.w / 2, button.y + 21);
  }
  // Score line: stars earned, parts placed, wind and gravity state. It drops below
  // the banner when one is showing, so the two never print over each other.
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  const stars = game.stars.map((s) => (s ? '★' : '☆')).join(' ');
  ctx.fillText(
    `${stars}   parts ${game.physics.parts.length}   gravity ${game.gravityOn ? 'ON' : 'OFF'}   wind ${game.wind ? 'ON' : 'OFF'}`,
    FIELD.width - 12, game.banner ? 100 : 60,
  );
  // Banner: challenge complete, or a hint line while building.
  if (game.banner) {
    ctx.fillStyle = 'rgba(20, 32, 20, 0.85)';
    roundRect(ctx, FIELD.width / 2 - 260, 56, 520, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#bfe9c3';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, FIELD.width / 2, 78);
  } else if (!game.running) {
    ctx.fillStyle = 'rgba(242, 234, 216, 0.85)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    const tool = game.tool();
    ctx.fillText(`${tool.hint} — Space: run/pause · R: clear · T: test ball`, FIELD.width / 2, 66);
  }
}

function drawToolbar(ctx, game) {
  ctx.fillStyle = PALETTE.toolbar;
  ctx.fillRect(0, TOOLBAR.y, FIELD.width, TOOLBAR.height);
  ctx.fillStyle = PALETTE.toolbarEdge;
  ctx.fillRect(0, TOOLBAR.y, FIELD.width, 2);
  for (const button of toolbarButtons()) {
    const active = game.toolId === button.tool.id;
    ctx.fillStyle = active ? PALETTE.accent : 'rgba(255,255,255,0.08)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#1d1005' : PALETTE.text;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(button.tool.label, button.x + button.w / 2, button.y + 22);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = active ? '#1d1005' : PALETTE.textDim;
    ctx.fillText(`[${button.tool.key}]`, button.x + button.w / 2, button.y + 38);
  }
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('TUMBLEWORKS', FIELD.width - 14, TOOLBAR.y + 40);
}

/** One full frame: sky, yard, parts, effects, HUD, toolbar. */
export function render(ctx, game) {
  drawSky(ctx);
  drawTerrain(ctx, game);
  drawParts(ctx, game);
  drawHud(ctx, game);
  drawToolbar(ctx, game);
}
