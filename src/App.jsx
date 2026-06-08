import { useState, useEffect, useRef, useCallback } from 'react';
import { POSITIONS, SEED } from './data/rosters';
import { exportLeagueImage } from './utils/export';
import {
  useTweaks, TweaksPanel, TweakSection, TweakColor, TweakRadio, TweakText,
} from './components/TweaksPanel';

const STORE_KEY = "rolster.data.v3";
const CYCLE = [null, "fav", "like", "fab"];
const TIER_LABEL = { fav: "Favorite", like: "Like", fab: "Favorable" };

const FONTS = {
  Editorial: { title: '"Playfair Display", serif', body: '"Spectral", serif', titleName: "Playfair Display", bodyName: "Spectral" },
  Classic: { title: '"Cormorant Garamond", serif', body: '"EB Garamond", serif', titleName: "Cormorant Garamond", bodyName: "EB Garamond" },
  Modern: { title: '"DM Serif Display", serif', body: '"Newsreader", serif', titleName: "DM Serif Display", bodyName: "Newsreader" },
};

const TWEAK_DEFAULTS = {
  tone: "#c9a86a",
  fontPair: "Editorial",
  favColor: "#8fc3a3",
  likeColor: "#e2b87f",
  fabColor: "#9ec6e0",
  filledBy: "",
};

let _uid = 0;
const uid = (p) => p + Date.now().toString(36) + (_uid++).toString(36);
const posIndex = (id) => POSITIONS.findIndex((p) => p.id === id);
const posOf = (id) => POSITIONS.find((p) => p.id === id);

function abbr(name) {
  const clean = (name || "").replace(/[^A-Za-z0-9 .]/g, "");
  if (!clean) return "?";
  if (clean.includes(" ") || clean.includes(".")) {
    return clean.split(/[ .]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 3).toUpperCase();
  }
  return clean.slice(0, clean.length <= 3 ? clean.length : 2).toUpperCase();
}

function toneGradientFromHex(base) {
  function hexToHsl(hex) {
    const h = hex.replace("#", "");
    const v = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    let r = parseInt(v.slice(0,2),16)/255, g = parseInt(v.slice(2,4),16)/255, b = parseInt(v.slice(4,6),16)/255;
    const mx = Math.max(r,g,b), mn = Math.min(r,g,b);
    let hh=0, s=0, l=(mx+mn)/2;
    if (mx!==mn){ const d=mx-mn; s=l>0.5?d/(2-mx-mn):d/(mx+mn);
      if(mx===r)hh=(g-b)/d+(g<b?6:0); else if(mx===g)hh=(b-r)/d+2; else hh=(r-g)/d+4; hh/=6; }
    return [hh*360, s, l];
  }
  function hslToHex(h,s,l){ h/=360;
    const f=(p,q,t)=>{ if(t<0)t+=1; if(t>1)t-=1;
      if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q; if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; };
    let r,g,b; if(s===0){r=g=b=l;}
    else{ const q=l<0.5?l*(1+s):l+s-l*s, p=2*l-q;
      r=f(p,q,h+1/3); g=f(p,q,h); b=f(p,q,h-1/3); }
    const to=x=>Math.round(Math.min(1,Math.max(0,x))*255).toString(16).padStart(2,"0");
    return "#"+to(r)+to(g)+to(b);
  }
  const [h, s] = hexToHsl(base || "#c9a86a");
  const sat = Math.min(0.6, Math.max(0.12, s));
  const L = l => hslToHex(h, sat, l);
  const s0=L(0.66), s1=L(0.52), s2=L(0.74), s3=L(0.40);
  return `radial-gradient(120% 80% at 28% 0%, rgba(255,250,240,0.5), transparent 58%),` +
         `radial-gradient(130% 95% at 82% 102%, rgba(40,28,10,0.5), transparent 56%),` +
         `linear-gradient(152deg, ${s0} 0%, ${s1} 30%, ${s2} 62%, ${s3} 100%)`;
}

function readScaledImage(file, max = 220) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => {
      const img = new Image();
      img.onload = () => {
        const r = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * r), h = Math.round(img.height * r);
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = fr.result;
    };
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

function PlayerChip({ player, color, onCycle }) {
  const props = {};
  if (player.tier) { props["data-tier"] = player.tier; props.style = { "--swash": color }; }
  const pos = posOf(player.pos);
  return (
    <span className="chip" {...props} onClick={onCycle}>
      <span className="pos">{pos ? pos.badge : ""}</span>
      {player.name}
    </span>
  );
}

function PlayerEditor({ player, colors, onChange, onCycleTier, onDelete }) {
  return (
    <div className="prow">
      <select className="pos-sel" value={player.pos} onChange={(e) => onChange({ pos: e.target.value })}>
        {POSITIONS.map((p) => <option key={p.id} value={p.id}>{p.badge}</option>)}
      </select>
      <input
        className="name-inp" value={player.name} placeholder="選手名"
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <div className="tier-pip" onClick={onCycleTier} title="標記偏好">
        {player.tier && <div className="swatch" style={{ background: colors[player.tier] }}></div>}
      </div>
      <div className="del-p" onClick={onDelete}>×</div>
    </div>
  );
}

function TeamCard({ team, colors, edit, onCycle, onPlayerChange, onAddPlayer, onDeletePlayer, onTeamName, onLogo, onDeleteTeam }) {
  const fileRef = useRef(null);
  const sorted = [...team.players].sort((a, b) => posIndex(a.pos) - posIndex(b.pos));

  return (
    <div className="glass card">
      <div className="card-head">
        <div
          className={"logo" + (edit ? " up" : "")}
          onClick={edit ? () => fileRef.current && fileRef.current.click() : undefined}
        >
          {team.logo ? <img src={team.logo} alt="" /> : abbr(team.name)}
          {edit && (
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
              onChange={(e) => { if (e.target.files[0]) onLogo(e.target.files[0]); e.target.value = ""; }} />
          )}
        </div>
        {edit ? (
          <input className="team-name-inp" value={team.name} placeholder="隊伍名稱"
            onChange={(e) => onTeamName(e.target.value)} />
        ) : (
          <div className="team-name">{team.name}</div>
        )}
        {edit && <div className="del-team" onClick={onDeleteTeam}>×</div>}
      </div>

      {edit ? (
        <div>
          {sorted.map((pl) => (
            <PlayerEditor
              key={pl.id} player={pl} colors={colors}
              onChange={(patch) => onPlayerChange(pl.id, patch)}
              onCycleTier={() => onCycle(pl.id)}
              onDelete={() => onDeletePlayer(pl.id)}
            />
          ))}
          <div className="add-p" onClick={onAddPlayer}>＋ 新增選手</div>
        </div>
      ) : team.players.length ? (
        <div className="players">
          {sorted.map((pl) => (
            <PlayerChip key={pl.id} player={pl} color={pl.tier ? colors[pl.tier] : null}
              onCycle={() => onCycle(pl.id)} />
          ))}
        </div>
      ) : (
        <div className="empty-note">尚無選手 — 點「編輯」新增</div>
      )}
    </div>
  );
}

export default function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [leagues, setLeagues] = useState(() => {
    try { const s = localStorage.getItem(STORE_KEY); if (s) return JSON.parse(s); } catch (e) {}
    return SEED();
  });
  const [active, setActive] = useState(0);
  const [edit, setEdit] = useState(false);
  const [toast, setToast] = useState("");
  const scrollRef = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(leagues)); } catch (e) {}
  }, [leagues]);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0; }, [active]);

  const openTweaks = useCallback(() => {
    window.dispatchEvent(new MessageEvent('message', { data: { type: '__activate_edit_mode' } }));
  }, []);

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 1900);
  }, []);

  const league = leagues[active];
  const colors = { fav: t.favColor, like: t.likeColor, fab: t.fabColor };
  const fonts = FONTS[t.fontPair] || FONTS.Editorial;
  const tone = toneGradientFromHex(t.tone);

  const updateLeague = useCallback((lid, fn) => {
    setLeagues((prev) => prev.map((lg) => (lg.id === lid ? fn(lg) : lg)));
  }, []);
  const updateTeam = useCallback((lid, tid, fn) => {
    updateLeague(lid, (lg) => ({ ...lg, teams: lg.teams.map((tm) => (tm.id === tid ? fn(tm) : tm)) }));
  }, [updateLeague]);

  const cycleTier = (tid, pid) => updateTeam(league.id, tid, (tm) => ({
    ...tm, players: tm.players.map((p) =>
      p.id === pid ? { ...p, tier: CYCLE[(CYCLE.indexOf(p.tier || null) + 1) % CYCLE.length] } : p),
  }));
  const changePlayer = (tid, pid, patch) => updateTeam(league.id, tid, (tm) => ({
    ...tm, players: tm.players.map((p) => (p.id === pid ? { ...p, ...patch } : p)),
  }));
  const addPlayer = (tid) => updateTeam(league.id, tid, (tm) => {
    const used = tm.players.map((p) => p.pos);
    const nextPos = (POSITIONS.find((p) => !used.includes(p.id)) || POSITIONS[0]).id;
    return { ...tm, players: [...tm.players, { id: uid("p"), name: "", pos: nextPos, tier: null }] };
  });
  const deletePlayer = (tid, pid) => updateTeam(league.id, tid, (tm) => ({
    ...tm, players: tm.players.filter((p) => p.id !== pid),
  }));
  const setTeamName = (tid, name) => updateTeam(league.id, tid, (tm) => ({ ...tm, name }));
  const setLogo = async (tid, file) => {
    try { const data = await readScaledImage(file); updateTeam(league.id, tid, (tm) => ({ ...tm, logo: data })); }
    catch (e) { flash("圖片讀取失敗"); }
  };
  const deleteTeam = (tid) => updateLeague(league.id, (lg) => ({ ...lg, teams: lg.teams.filter((tm) => tm.id !== tid) }));
  const addTeam = () => updateLeague(league.id, (lg) => ({
    ...lg, teams: [...lg.teams, { id: uid("t"), name: "", logo: null, players: [] }],
  }));

  const resetLeague = () => {
    if (!confirm(`重設 ${league.name} 名單為預設範例？此區的編輯會清除。`)) return;
    const seedLg = SEED().find((s) => s.id === league.id);
    if (seedLg) updateLeague(league.id, () => seedLg);
    flash(`${league.name} 已重設`);
  };

  const doExport = async () => {
    flash("正在產生名單圖…");
    try { await exportLeagueImage(league, { colors, tone: t.tone, fonts, filledBy: t.filledBy }); flash("名單圖已下載"); }
    catch (e) { console.error(e); flash("匯出失敗"); }
  };

  const counts = { fav: 0, like: 0, fab: 0 };
  league.teams.forEach((tm) => tm.players.forEach((p) => { if (p.tier) counts[p.tier]++; }));

  const rootStyle = {
    "--c-fav": t.favColor, "--c-like": t.likeColor, "--c-fab": t.fabColor,
    "--screen-bg": tone, "--font-title": fonts.title, "--font-body": fonts.body,
  };

  return (
    <div className="stage" style={rootStyle}>
      <div className="phone">
        <div className="scroll" ref={scrollRef}>
          <div className="toolbar">
            <div className={"tbtn glass" + (edit ? " on" : "")} onClick={() => setEdit((v) => !v)}>
              <span className="ic">{edit ? "✓" : "✎"}</span>{edit ? "完成" : "編輯名單"}
            </div>
            <div className="tbtn glass" onClick={doExport}>
              <span className="ic">⤓</span>匯出名單圖
            </div>
            <div className="tbtn glass" onClick={openTweaks} title="Tweaks">
              <span className="ic">⚙</span>
            </div>
          </div>

          <div className="tabs glass">
            {leagues.map((lg, i) => (
              <div key={lg.id} className={"tab" + (i === active ? " active" : "")} onClick={() => setActive(i)}>
                {lg.tab}
              </div>
            ))}
          </div>

          <div className="glass header">
            <h1>
              <span className="tline yr">2026</span>
              <span className="tline lg">{league.name}</span>
              <span className="tline rl">Rolster</span>
            </h1>
            <div className="legend">
              {["fav", "like", "fab"].map((tier) => (
                <div className="legend-row" key={tier}>
                  <span className={"dot " + tier}></span>{TIER_LABEL[tier]}
                  <span className="cnt">{counts[tier]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="teams">
            {league.teams.map((team) => (
              <TeamCard
                key={team.id} team={team} colors={colors} edit={edit}
                onCycle={(pid) => cycleTier(team.id, pid)}
                onPlayerChange={(pid, patch) => changePlayer(team.id, pid, patch)}
                onAddPlayer={() => addPlayer(team.id)}
                onDeletePlayer={(pid) => deletePlayer(team.id, pid)}
                onTeamName={(name) => setTeamName(team.id, name)}
                onLogo={(file) => setLogo(team.id, file)}
                onDeleteTeam={() => deleteTeam(team.id)}
              />
            ))}
            {edit && <div className="add-team" onClick={addTeam}>＋ 新增隊伍</div>}
          </div>

          <div className="footer">
            Roster Builder&nbsp;&nbsp;|&nbsp;&nbsp;<span className="sig">patagonicus.a</span>
            {t.filledBy && <>&nbsp;&nbsp;·&nbsp;&nbsp;Filled by {t.filledBy}</>}
            <div className="footer-reset">
              <button className="reset-btn" onClick={resetLeague}>重設 {league.tab}</button>
            </div>
          </div>
        </div>
        <div className={"toast" + (toast ? " show" : "")}>{toast}</div>
      </div>

      <TweaksPanel>
        <TweakSection label="Atmosphere" />
        <TweakColor label="Background" value={t.tone}
          onChange={(v) => setTweak("tone", v)} />
        <TweakRadio label="Type" value={t.fontPair}
          options={["Editorial", "Classic", "Modern"]}
          onChange={(v) => setTweak("fontPair", v)} />
        <TweakSection label="Tier colors" />
        <TweakColor label="Favorite" value={t.favColor}
          options={["#8fc3a3", "#7fb39a", "#a6c98c", "#76c2b0"]}
          onChange={(v) => setTweak("favColor", v)} />
        <TweakColor label="Like" value={t.likeColor}
          options={["#e2b87f", "#e6c07a", "#d9a066", "#eccb94"]}
          onChange={(v) => setTweak("likeColor", v)} />
        <TweakColor label="Favorable" value={t.fabColor}
          options={["#9ec6e0", "#8fbdd9", "#a9b8e0", "#86c5d6"]}
          onChange={(v) => setTweak("fabColor", v)} />
        <TweakSection label="Credits" />
        <TweakText label="Filled by" value={t.filledBy} placeholder="your name"
          onChange={(v) => setTweak("filledBy", v)} />
      </TweaksPanel>
    </div>
  );
}
