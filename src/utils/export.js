import { POSITIONS } from '../data/rosters';

const TIER_NAME = { fav: "Favorite", like: "Like", fab: "Favorable" };

function hexToHsl(hex) {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  let r = parseInt(v.slice(0, 2), 16) / 255,
    g = parseInt(v.slice(2, 4), 16) / 255,
    b = parseInt(v.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hh = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) hh = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) hh = (b - r) / d + 2;
    else hh = (r - g) / d + 4;
    hh /= 6;
  }
  return [hh * 360, s, l];
}

function hslToHex(h, s, l) {
  h /= 360;
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3);
  }
  const to = (x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, "0");
  return "#" + to(r) + to(g) + to(b);
}

function toneStopsFrom(baseHex) {
  const [h, s] = hexToHsl(baseHex || "#c9a86a");
  const sat = Math.min(0.6, Math.max(0.12, s));
  const L = (l) => hslToHex(h, sat, l);
  return [L(0.66), L(0.52), L(0.74), L(0.40)];
}

function hexRgba(hex, a) {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(v.slice(0, 2), 16),
    g = parseInt(v.slice(2, 4), 16),
    b = parseInt(v.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function abbr(name) {
  const clean = name.replace(/[^A-Za-z0-9 .]/g, "");
  if (clean.includes(" ") || clean.includes(".")) {
    return clean.split(/[ .]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  }
  return clean.slice(0, clean.length <= 3 ? clean.length : 2).toUpperCase();
}

function loadImg(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export async function exportLeagueImage(league, opts) {
  const colors = opts.colors;
  const filledBy = opts.filledBy || "";
  const titleFont = opts.fonts.titleName || "Playfair Display";
  const bodyFont = opts.fonts.bodyName || "Spectral";
  const toneStops = toneStopsFrom(opts.tone);

  try {
    await Promise.all([
      document.fonts.load(`800 60px "${titleFont}"`),
      document.fonts.load(`700 30px "${bodyFont}"`),
      document.fonts.load(`500 30px "${bodyFont}"`),
      document.fonts.ready,
    ]);
  } catch (e) {}

  const W = 1080;
  const PAD = 70;
  const COLS = 2;
  const COL_GAP = 28;
  const ROW_GAP = 26;
  const CARD_W = (W - PAD * 2 - COL_GAP * (COLS - 1)) / COLS;
  const CARD_PAD = 26;
  const CARD_RADIUS = 26;
  const LOGO = 46;
  const ink = "#fbf6ea";

  const CHIP = 26, BADGE = 17, GAPX = 12, GAPY = 11, CHIPH = 40;
  const teamNameSize = 30;
  const HEADER_H = 52;

  const m = document.createElement("canvas").getContext("2d");
  const chipFont = (s) => `500 ${s}px "${bodyFont}"`;
  const badgeFontStr = (s) => `600 ${s}px "${bodyFont}"`;
  const teamFont = (s) => `700 ${s}px "${bodyFont}"`;

  const teams = league.teams.filter((t) => t.players.length > 0 || t.name);

  const innerW = CARD_W - CARD_PAD * 2;
  const cards = teams.map((team) => {
    const players = [...team.players].sort(
      (a, b) => POSITIONS.findIndex((p) => p.id === a.pos) - POSITIONS.findIndex((p) => p.id === b.pos)
    );
    let cx = 0, cy = 0;
    const placed = [];
    players.forEach((pl) => {
      m.font = chipFont(CHIP);
      const nameW = m.measureText(pl.name).width;
      const badgeW = 24;
      const tokW = badgeW + 8 + nameW + 24;
      if (cx + tokW > innerW && cx > 0) { cx = 0; cy += CHIPH + GAPY; }
      placed.push({ pl, x: cx, y: cy, w: tokW, nameW, badgeW });
      cx += tokW + GAPX;
    });
    const chipsH = players.length ? cy + CHIPH : 8;
    const cardH = CARD_PAD + HEADER_H + (players.length ? 10 : 0) + chipsH + CARD_PAD;
    return { team, players, placed, cardH };
  });

  const rows = [];
  for (let i = 0; i < cards.length; i += COLS) {
    const rowCards = cards.slice(i, i + COLS);
    const rowH = Math.max(...rowCards.map((c) => c.cardH));
    rows.push({ rowCards, rowH });
  }

  const TITLE_BLOCK = 360;
  let gridTop = TITLE_BLOCK;
  let totalH = gridTop;
  rows.forEach((r, i) => { totalH += r.rowH + (i < rows.length - 1 ? ROW_GAP : 0); });
  const H = totalH + 90;

  const cv = document.createElement("canvas");
  const DPR = 2;
  cv.width = W * DPR; cv.height = H * DPR;
  const ctx = cv.getContext("2d");
  ctx.scale(DPR, DPR);

  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, toneStops[0]);
  g.addColorStop(0.32, toneStops[1]);
  g.addColorStop(0.62, toneStops[2]);
  g.addColorStop(1, toneStops[3]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const hl = ctx.createRadialGradient(W * 0.28, 0, 0, W * 0.28, 0, W * 0.9);
  hl.addColorStop(0, "rgba(255,250,235,0.40)");
  hl.addColorStop(1, "rgba(255,250,235,0)");
  ctx.fillStyle = hl; ctx.fillRect(0, 0, W, H);
  const sh = ctx.createRadialGradient(W * 0.85, H, 0, W * 0.85, H, W);
  sh.addColorStop(0, "rgba(40,28,10,0.30)");
  sh.addColorStop(1, "rgba(40,28,10,0)");
  ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);

  ctx.textBaseline = "alphabetic";
  const shadow = (on) => {
    if (on) { ctx.shadowColor = "rgba(45,30,10,0.35)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; }
    else { ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; }
  };

  ctx.fillStyle = ink; shadow(true);
  ctx.font = `900 50px "${titleFont}"`; ctx.fillText("2026", PAD, 150);
  ctx.font = `800 84px "${titleFont}"`; ctx.fillText(league.name, PAD, 232);
  ctx.font = `500 56px "${titleFont}"`; ctx.fillText("Rolster", PAD, 300);
  shadow(false);

  const counts = { fav: 0, like: 0, fab: 0 };
  league.teams.forEach((t) => t.players.forEach((p) => { if (p.tier) counts[p.tier]++; }));
  ctx.font = `500 26px "${bodyFont}"`;
  let ly = 120;
  ["fav", "like", "fab"].forEach((t) => {
    const lx = W - PAD - 230;
    ctx.fillStyle = hexRgba(colors[t], 1);
    ctx.beginPath(); ctx.arc(lx, ly - 8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ink; ctx.textAlign = "left";
    ctx.fillText(`${TIER_NAME[t]}`, lx + 26, ly);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(251,246,234,0.7)";
    ctx.fillText(String(counts[t]), W - PAD, ly);
    ctx.textAlign = "left"; ly += 50;
  });

  ctx.strokeStyle = "rgba(251,246,234,0.35)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(PAD, 332); ctx.lineTo(W - PAD, 332); ctx.stroke();

  let cursorY = gridTop;
  for (const { rowCards, rowH } of rows) {
    for (let ci = 0; ci < rowCards.length; ci++) {
      const card = rowCards[ci];
      const cardX = PAD + ci * (CARD_W + COL_GAP);
      const cardY = cursorY;

      const cg = ctx.createLinearGradient(cardX, cardY, cardX, cardY + rowH);
      cg.addColorStop(0, "rgba(255,251,242,0.22)");
      cg.addColorStop(1, "rgba(255,243,222,0.07)");
      ctx.fillStyle = cg;
      rrect(ctx, cardX, cardY, CARD_W, rowH, CARD_RADIUS); ctx.fill();
      ctx.strokeStyle = "rgba(255,250,240,0.30)"; ctx.lineWidth = 1.5;
      rrect(ctx, cardX, cardY, CARD_W, rowH, CARD_RADIUS); ctx.stroke();

      const ox = cardX + CARD_PAD;
      const oy = cardY + CARD_PAD;
      const team = card.team;
      const lyy = oy;

      if (team.logo) {
        try {
          const img = await loadImg(team.logo);
          ctx.save();
          rrect(ctx, ox, lyy, LOGO, LOGO, 12); ctx.clip();
          const ratio = Math.max(LOGO / img.width, LOGO / img.height);
          const dw = img.width * ratio, dh = img.height * ratio;
          ctx.drawImage(img, ox + (LOGO - dw) / 2, lyy + (LOGO - dh) / 2, dw, dh);
          ctx.restore();
        } catch (e) { drawLogoBox(ox, lyy); }
      } else { drawLogoBox(ox, lyy); }

      function drawLogoBox(bx, by) {
        const lg = ctx.createLinearGradient(bx, by, bx + LOGO, by + LOGO);
        lg.addColorStop(0, "rgba(255,251,242,0.30)");
        lg.addColorStop(1, "rgba(255,245,225,0.08)");
        ctx.fillStyle = lg;
        rrect(ctx, bx, by, LOGO, LOGO, 12); ctx.fill();
        ctx.strokeStyle = "rgba(255,250,240,0.4)"; ctx.lineWidth = 1.25;
        rrect(ctx, bx, by, LOGO, LOGO, 12); ctx.stroke();
        ctx.fillStyle = ink; ctx.font = `800 17px "${titleFont}"`;
        ctx.textAlign = "center";
        ctx.fillText(abbr(team.name), bx + LOGO / 2, by + LOGO / 2 + 6);
        ctx.textAlign = "left";
      }

      ctx.fillStyle = ink; shadow(true);
      ctx.font = teamFont(teamNameSize);
      ctx.fillText(team.name, ox + LOGO + 16, lyy + LOGO / 2 + 11);
      shadow(false);

      const baseY = oy + HEADER_H + 10;
      card.placed.forEach((tok) => {
        const x = ox + tok.x, yy = baseY + tok.y;
        if (tok.pl.tier) {
          ctx.fillStyle = hexRgba(colors[tok.pl.tier], 0.85);
          rrect(ctx, x, yy, tok.w, CHIPH - 6, 10); ctx.fill();
        }
        const pos = POSITIONS.find((p) => p.id === tok.pl.pos);
        ctx.fillStyle = tok.pl.tier ? "rgba(255,255,255,0.9)" : "rgba(251,246,234,0.55)";
        ctx.font = badgeFontStr(BADGE);
        ctx.fillText(pos ? pos.badge : "?", x + 12, yy + 27);
        ctx.fillStyle = tok.pl.tier ? "#fffdf7" : ink;
        ctx.font = chipFont(CHIP);
        ctx.fillText(tok.pl.name, x + 12 + tok.badgeW + 8, yy + 27);
      });
    }
    cursorY += rowH + ROW_GAP;
  }

  ctx.fillStyle = "rgba(251,246,234,0.6)";
  ctx.font = `italic 28px "${bodyFont}"`;
  ctx.textAlign = "center";
  const wmY = filledBy ? H - 58 : H - 38;
  ctx.fillText("patagonicus.a", W / 2, wmY);
  if (filledBy) {
    ctx.font = `500 24px "${bodyFont}"`;
    ctx.fillText(`Filled by ${filledBy}`, W / 2, wmY + 34);
  }
  ctx.textAlign = "left";

  const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Rolster_${league.name}_2026.png`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
