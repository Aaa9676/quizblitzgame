// @ts-nocheck
import { useState, useEffect, useRef, useCallback } from "react";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, get, remove } from "firebase/database";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDV-jwUdjdpJ6nuBiCFreMM9U7Am3ejzrw",
  authDomain: "quizblitz-game.firebaseapp.com",
  databaseURL: "https://quizblitz-game-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "quizblitz-game",
  storageBucket: "quizblitz-game.firebasestorage.app",
  messagingSenderId: "237608387572",
  appId: "1:237608387572:web:c0801441be5f63c25eafa1",
  measurementId: "G-HGM3Q4DDLN"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

window.storage = {
  set: async (k, v) => {
    await set(ref(db, k.replace(/:/g, "/")), v);
    return { key: k, value: v };
  },
  get: async (k) => {
    const snap = await get(ref(db, k.replace(/:/g, "/")));
    if (!snap.exists()) throw new Error("not found");
    return { key: k, value: snap.val() };
  },
  delete: async (k) => {
    await remove(ref(db, k.replace(/:/g, "/")));
    return { key: k, deleted: true };
  },
  list: async (prefix = "") => {
    const cleanPrefix = prefix.replace(/:/g, "/").replace(/\/$/, "");
    const snap = await get(ref(db, cleanPrefix));
    if (!snap.exists()) return { keys: [] };
    const keys = Object.keys(snap.val()).map(k => `${prefix}${k}`);
    return { keys };
  },
};

// ─── STORAGE LAYER ────────────────────────────────────────────────────────────
const POLL_INTERVAL = 1500;

async function storeSet(key, value, shared = false) {
  try { await window.storage.set(key, JSON.stringify(value), shared); } catch {}
}
async function fetchSet(key, shared = false) {
  try {
    const r = await window.storage.get(key, shared);
    return r ? JSON.parse(r.value) : null;
  } catch { return null; }
}
async function deleteKey(key, shared = false) {
  try { await window.storage.delete(key, shared); } catch {}
}

function genId() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }

// ─── ITEMS ────────────────────────────────────────────────────────────────────
const ITEMS = [
  { id: "pts10",  label: "+10 pts",    emoji: "⭐",   type: "points",     value: 10 },
  { id: "pts20",  label: "+20 pts",    emoji: "🌟",   type: "points",     value: 20 },
  { id: "pts25",  label: "+25 pts",    emoji: "💫",   type: "points",     value: 25 },
  { id: "pts50",  label: "+50 pts",    emoji: "🔥",   type: "points",     value: 50 },
  { id: "pts100", label: "+100 pts",   emoji: "💎",   type: "points",     value: 100 },
  { id: "pts200", label: "+200 pts",   emoji: "👑",   type: "points",     value: 200 },
  { id: "double", label: "Double pts", emoji: "✖️2",  type: "multiplier", value: 2 },
  { id: "triple", label: "Triple pts", emoji: "✖️3",  type: "multiplier", value: 3 },
  { id: "steal",  label: "Steal 20%",  emoji: "🦊",   type: "steal",      value: 0.2 },
];

function randomItems(n = 3) {
  const pool = [...ITEMS];
  const result = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,700;0,9..144,900;1,9..144,400&family=Space+Mono:wght@400;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0a0a0f;
    --surface: #12121a;
    --surface2: #1c1c28;
    --border: #2a2a3e;
    --accent: #e8c840;
    --accent2: #ff6b6b;
    --accent3: #6bffb8;
    --text: #f0f0f8;
    --text-muted: #7a7a9a;
    --font-display: 'Fraunces', serif;
    --font-mono: 'Space Mono', monospace;
  }

  body { background: var(--bg); color: var(--text); font-family: var(--font-mono); }

  .app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--bg);
    background-image:
      radial-gradient(ellipse 60% 40% at 20% 10%, rgba(232,200,64,0.07) 0%, transparent 60%),
      radial-gradient(ellipse 50% 30% at 80% 90%, rgba(107,255,184,0.05) 0%, transparent 60%);
  }

  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 28px;
  }

  .btn {
    font-family: var(--font-mono);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 12px 24px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface2);
    color: var(--text);
    cursor: pointer;
    transition: all 0.15s;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent); transform: translateY(-1px); }
  .btn:active { transform: translateY(0); }
  .btn.primary { background: var(--accent); color: #0a0a0f; border-color: var(--accent); }
  .btn.primary:hover { background: #f5d84a; color: #0a0a0f; }
  .btn.danger { border-color: var(--accent2); color: var(--accent2); }
  .btn.danger:hover { background: var(--accent2); color: #fff; }
  .btn.green { border-color: var(--accent3); color: var(--accent3); }
  .btn.green:hover { background: var(--accent3); color: #0a0a0f; }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

  .input {
    font-family: var(--font-mono);
    font-size: 13px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    padding: 10px 14px;
    width: 100%;
    outline: none;
    transition: border-color 0.15s;
  }
  .input:focus { border-color: var(--accent); }
  .input::placeholder { color: var(--text-muted); }

  label { font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-muted); display: block; margin-bottom: 6px; }

  .tag {
    font-size: 11px;
    font-family: var(--font-mono);
    letter-spacing: 0.06em;
    padding: 3px 10px;
    border-radius: 99px;
    background: var(--surface2);
    border: 1px solid var(--border);
    color: var(--text-muted);
    display: inline-block;
  }

  .pulse { animation: pulse 2s ease-in-out infinite; }
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }

  .slide-in { animation: slideIn 0.3s ease; }
  @keyframes slideIn {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .reveal { animation: reveal 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
  @keyframes reveal {
    from { opacity: 0; transform: scale(0.7); }
    to { opacity: 1; transform: scale(1); }
  }

  .glow { text-shadow: 0 0 20px var(--accent), 0 0 40px rgba(232,200,64,0.3); }
  .glow-green { text-shadow: 0 0 20px var(--accent3), 0 0 40px rgba(107,255,184,0.3); }

  .timer-bar { height: 6px; background: var(--surface2); border-radius: 3px; overflow: hidden; }
  .timer-fill { height: 100%; background: var(--accent); transition: width 0.5s linear, background 1s; }

  .q-timer-bar { height: 4px; background: var(--surface2); border-radius: 3px; overflow: hidden; margin-bottom: 16px; }
  .q-timer-fill { height: 100%; background: var(--accent3); transition: width 0.5s linear; }

  .score-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 16px;
    border-radius: 10px;
    background: var(--surface2);
    border: 1px solid var(--border);
    transition: all 0.3s;
  }
  .score-row.first  { border-color: var(--accent);  background: rgba(232,200,64,0.08); }
  .score-row.second { border-color: #c0c0c0; }
  .score-row.third  { border-color: #cd7f32; }

  .answer-btn {
    width: 100%;
    padding: 16px 20px;
    border-radius: 12px;
    border: 2px solid var(--border);
    background: var(--surface2);
    color: var(--text);
    font-family: var(--font-mono);
    font-size: 14px;
    text-align: left;
    cursor: pointer;
    transition: all 0.15s;
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .answer-btn:hover:not(:disabled) { border-color: var(--accent); background: rgba(232,200,64,0.06); }
  .answer-btn.correct { border-color: var(--accent3) !important; background: rgba(107,255,184,0.1) !important; color: var(--accent3); }
  .answer-btn.wrong   { border-color: var(--accent2) !important; background: rgba(255,107,107,0.1) !important; color: var(--accent2); }
  .answer-btn:disabled { cursor: default; }

  .item-box {
    flex: 1;
    padding: 24px 16px;
    border-radius: 14px;
    border: 2px solid var(--border);
    background: var(--surface2);
    cursor: pointer;
    transition: all 0.2s;
    text-align: center;
    font-family: var(--font-mono);
  }
  .item-box:hover { border-color: var(--accent); transform: translateY(-4px); box-shadow: 0 8px 24px rgba(232,200,64,0.15); }
  .item-box .box-emoji { font-size: 40px; margin-bottom: 10px; display: block; }
  .item-box .box-label { font-size: 13px; font-weight: 700; letter-spacing: 0.06em; }

  .item-reveal {
    padding: 32px;
    border-radius: 20px;
    border: 2px solid var(--accent3);
    background: rgba(107,255,184,0.07);
    text-align: center;
    margin-bottom: 20px;
  }
  .item-reveal .item-emoji { font-size: 60px; margin-bottom: 12px; display: block; }
  .item-reveal .item-name  { font-family: var(--font-display); font-size: 28px; font-weight: 700; color: var(--accent3); margin-bottom: 6px; }
  .item-reveal .item-desc  { color: var(--text-muted); font-size: 13px; }
`;

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const Q_DURATION = 15;          // seconds per question on host
const GAME_DURATION = 5 * 60 * 1000; // 5 minutes in ms

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function QuizGame() {
  const [screen, setScreen] = useState("home");
  const [role, setRole] = useState(null);
  const [playerName, setPlayerName] = useState("");
  const [quizSets, setQuizSets] = useState(() => {
    try { return JSON.parse(localStorage.getItem("quizSets") || "[]"); } catch { return []; }
  });
  const [lobbyId, setLobbyId] = useState(null);
  const [playerId] = useState(() => genId());
  const [gameState, setGameState] = useState(null);
  const [localState, setLocalState] = useState({
    answeredQ: false,      // which currentQ index the player last answered
    correct: null,
    itemOptions: null,
    pendingItem: false,
    revealedItem: null,
    showStealMenu: false,
    stealItem: null,
    playerQ: 0,
  });
  const [openLobbies, setOpenLobbies] = useState([]);

  useEffect(() => {
    localStorage.setItem("quizSets", JSON.stringify(quizSets));
  }, [quizSets]);

  // ── POLLING ──────────────────────────────────────────────────────────────
  const pollRef = useRef(null);
  const startPolling = useCallback((id) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const gs = await fetchSet(`lobby:${id}`, true);
      if (gs) setGameState(gs);
    }, POLL_INTERVAL);
  }, []);
  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  // ── LOBBY BROWSER POLLING ─────────────────────────────────────────────────
  const browserPollRef = useRef(null);
  useEffect(() => {
    if (screen === "lobby-browser") {
      const poll = async () => {
        try {
          const keys = await window.storage.list("lobby:", true);
          const lobbies = [];
          for (const key of (keys?.keys || [])) {
            const gs = await fetchSet(key, true);
            if (gs && gs.phase === "waiting") {
              lobbies.push({
                id: gs.lobbyId,
                hostName: gs.hostName,
                quizName: gs.quizName,
                playerCount: Object.keys(gs.players || {}).length,
              });
            }
          }
          setOpenLobbies(lobbies);
        } catch {}
      };
      poll();
      browserPollRef.current = setInterval(poll, 2000);
      return () => clearInterval(browserPollRef.current);
    }
  }, [screen]);

  // ── HOST: AUTO-ADVANCE QUESTIONS ──────────────────────────────────────────
  // The host tab is the "server" — it runs a timer and writes new currentQ to storage.


  // ── HOST: HARD END AT 5 MIN ───────────────────────────────────────────────
  useEffect(() => {
    if (role !== "host" || !gameState?.startedAt || gameState.phase !== "question") return;
    const remaining = GAME_DURATION - (Date.now() - gameState.startedAt);
    if (remaining <= 0) return;
    const t = setTimeout(async () => {
      const gs = await fetchSet(`lobby:${gameState.lobbyId}`, true);
      if (!gs || gs.phase === "results") return;
      const ended = { ...gs, phase: "results" };
      await storeSet(`lobby:${gs.lobbyId}`, ended, true);
      setGameState(ended);
    }, remaining);
    return () => clearTimeout(t);
  }, [gameState?.startedAt, gameState?.phase]);

  // ── SCREEN TRANSITIONS ────────────────────────────────────────────────────
  useEffect(() => {
    if (!gameState) return;
    if (gameState.phase === "results" && screen !== "results") {
      setScreen("results");
    } else if (gameState.phase === "question" && screen === "waiting") {
      setScreen(role === "host" ? "host" : "player");
    }
  }, [gameState?.phase]);

  // ── HOST: CREATE LOBBY ────────────────────────────────────────────────────
  async function createLobby(quiz) {
    const id = genId();
    setLobbyId(id);
    const gs = {
      lobbyId: id,
      hostName: playerName || "Host",
      quizName: quiz.name,
      quiz,
      phase: "waiting",
      players: {},
      currentQ: 0,
      scores: {},
      startedAt: null,
      questionStartedAt: null,
      timeLimit: GAME_DURATION,
    };
    await storeSet(`lobby:${id}`, gs, true);
    setGameState(gs);
    setRole("host");
    setScreen("waiting");
    startPolling(id);
  }

  async function startGame() {
    const gs = {
      ...gameState,
      phase: "question",
      startedAt: Date.now(),
      questionStartedAt: Date.now(),
      currentQ: 0,
    };
    await storeSet(`lobby:${gs.lobbyId}`, gs, true);
    setGameState(gs);
  }

  // ── PLAYER: JOIN ──────────────────────────────────────────────────────────
  async function joinLobby(id) {
    const gs = await fetchSet(`lobby:${id}`, true);
    if (!gs || gs.phase !== "waiting") return alert("Lobby not available");
    const newGs = { ...gs };
    newGs.players[playerId] = { name: playerName || "Player" };
    newGs.scores[playerId] = 0;
    await storeSet(`lobby:${id}`, newGs, true);
    setLobbyId(id);
    setGameState(newGs);
    setRole("player");
    setScreen("waiting");
    startPolling(id);
  }

  // ── PLAYER: SUBMIT ANSWER ─────────────────────────────────────────────────
  async function submitAnswer(optionIdx) {
    if (localState.answered) return;
    const gs = await fetchSet(`lobby:${lobbyId}`, true);
    if (!gs || gs.phase !== "question") return;
    const question = gs.quiz.questions[localState.playerQ];  // ← use playerQ
    const correct = optionIdx === question.correct;
    const itemOptions = correct ? randomItems(3) : null;
    setLocalState(ls => ({
      ...ls,
      answered: true,
      correct,
      itemOptions,
      pendingItem: correct,
      revealedItem: null,
    }));
  }

  // ── PLAYER: USE ITEM ──────────────────────────────────────────────────────
  async function useItem(item) {
    if (item.type === "steal") {
      setLocalState(ls => ({ ...ls, stealItem: item, showStealMenu: true }));
      return;
    }
    const gs = await fetchSet(`lobby:${lobbyId}`, true);
    if (!gs) return;
    const newGs = { ...gs };
    const score = newGs.scores[playerId] || 0;
    if (item.type === "points")     newGs.scores[playerId] = score + item.value;
    if (item.type === "multiplier") newGs.scores[playerId] = score * item.value;
    await storeSet(`lobby:${lobbyId}`, newGs, true);
    setGameState(newGs);
    setLocalState(ls => ({ ...ls, pendingItem: false, itemOptions: null, revealedItem: item }));
  }

  async function executeSteal(targetId) {
    const gs = await fetchSet(`lobby:${lobbyId}`, true);
    if (!gs) return;
    const newGs = { ...gs };
    const stolen = Math.floor((newGs.scores[targetId] || 0) * 0.2);
    newGs.scores[targetId] = Math.max(0, (newGs.scores[targetId] || 0) - stolen);
    newGs.scores[playerId] = (newGs.scores[playerId] || 0) + stolen;
    await storeSet(`lobby:${lobbyId}`, newGs, true);
    setGameState(newGs);
    setLocalState(ls => ({
      ...ls,
      pendingItem: false, itemOptions: null,
      showStealMenu: false, stealItem: null,
      revealedItem: { ...ls.stealItem, stolenAmt: stolen },
    }));
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{STYLE}</style>
      <div className="app">
        {screen === "home" && <HomeScreen setScreen={setScreen} playerName={playerName} setPlayerName={setPlayerName} />}
        {screen === "create" && <CreateScreen quizSets={quizSets} setQuizSets={setQuizSets} setScreen={setScreen} />}
        {screen === "lobby-browser" && <LobbyBrowser openLobbies={openLobbies} playerName={playerName} setPlayerName={setPlayerName} joinLobby={joinLobby} setScreen={setScreen} />}
        {screen === "host-choose" && <HostChooseScreen quizSets={quizSets} playerName={playerName} setPlayerName={setPlayerName} createLobby={createLobby} setScreen={setScreen} />}
        {screen === "waiting" && gameState && <WaitingScreen gameState={gameState} role={role} playerId={playerId} startGame={startGame} />}
        {screen === "host" && gameState && <HostScreen gameState={gameState} />}
        {screen === "player" && gameState && (
          <PlayerScreen
            gameState={gameState} playerId={playerId}
            localState={localState} setLocalState={setLocalState}
            submitAnswer={submitAnswer} useItem={useItem} executeSteal={executeSteal}
          />
        )}
        {screen === "results" && gameState && <ResultsScreen gameState={gameState} role={role} playerId={playerId} setScreen={setScreen} />}
      </div>
    </>
  );
}

// ─── HOME ─────────────────────────────────────────────────────────────────────
function HomeScreen({ setScreen, playerName, setPlayerName }) {
  return (
    <div style={{ maxWidth: 480, width: "100%", padding: "60px 20px" }} className="slide-in">
      <div style={{ textAlign: "center", marginBottom: 48 }}>
        <div style={{ fontSize: 64, marginBottom: 12 }}>🎯</div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 52, fontWeight: 900, color: "var(--accent)", lineHeight: 1, marginBottom: 8 }} className="glow">
          QUIZBLITZ
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: 13, letterSpacing: "0.1em" }}>MULTIPLAYER TRIVIA WITH POWER-UPS</p>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <label>Your display name</label>
        <input className="input" placeholder="Enter name..." value={playerName} onChange={e => setPlayerName(e.target.value)} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button className="btn primary" style={{ width: "100%", padding: 16, fontSize: 14 }} onClick={() => setScreen("host-choose")}>🎮 Host a Game</button>
        <button className="btn green"   style={{ width: "100%", padding: 16, fontSize: 14 }} onClick={() => setScreen("lobby-browser")}>🕹️ Join a Game</button>
        <button className="btn"         style={{ width: "100%", padding: 16, fontSize: 14 }} onClick={() => setScreen("create")}>✏️ Create / Edit Quiz Sets</button>
      </div>
    </div>
  );
}

// ─── CREATE ───────────────────────────────────────────────────────────────────
function CreateScreen({ quizSets, setQuizSets, setScreen }) {
  const [editing, setEditing] = useState(null);
  const [newName, setNewName] = useState("");

  function createNew() {
    const q = { id: genId(), name: newName || "Untitled Quiz", questions: [] };
    setQuizSets(qs => [...qs, q]);
    setEditing(q);
    setNewName("");
  }
  function saveEditing() { setQuizSets(qs => qs.map(q => q.id === editing.id ? editing : q)); setEditing(null); }
  function deleteQuiz(id) { setQuizSets(qs => qs.filter(q => q.id !== id)); if (editing?.id === id) setEditing(null); }

  if (editing) return <QuizEditor quiz={editing} setQuiz={setEditing} onSave={saveEditing} onBack={() => setEditing(null)} />;

  return (
    <div style={{ maxWidth: 580, width: "100%", padding: "40px 20px" }} className="slide-in">
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <button className="btn" onClick={() => setScreen("home")}>← Back</button>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700 }}>Quiz Sets</h2>
      </div>
      <div className="card" style={{ marginBottom: 20, display: "flex", gap: 10 }}>
        <input className="input" placeholder="New quiz name..." value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => e.key === "Enter" && createNew()} />
        <button className="btn primary" onClick={createNew} style={{ whiteSpace: "nowrap" }}>+ Create</button>
      </div>
      {quizSets.length === 0 && <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 40 }}>No quiz sets yet.</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {quizSets.map(q => (
          <div key={q.id} className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 20px" }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{q.name}</div>
              <div style={{ color: "var(--text-muted)", fontSize: 12 }}>{q.questions.length} question{q.questions.length !== 1 ? "s" : ""}</div>
            </div>
            <button className="btn" style={{ padding: "8px 16px" }} onClick={() => setEditing(q)}>Edit</button>
            <button className="btn danger" style={{ padding: "8px 16px" }} onClick={() => deleteQuiz(q.id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuizEditor({ quiz, setQuiz, onSave, onBack }) {
  function addQ() { setQuiz(q => ({ ...q, questions: [...q.questions, { text: "", options: ["", "", "", ""], correct: 0 }] })); }
  function updateQ(idx, field, val) { setQuiz(q => { const qs = [...q.questions]; qs[idx] = { ...qs[idx], [field]: val }; return { ...q, questions: qs }; }); }
  function updateOpt(qi, oi, val) { setQuiz(q => { const qs = [...q.questions]; const opts = [...qs[qi].options]; opts[oi] = val; qs[qi] = { ...qs[qi], options: opts }; return { ...q, questions: qs }; }); }
  function deleteQ(idx) { setQuiz(q => ({ ...q, questions: q.questions.filter((_, i) => i !== idx) })); }

  return (
    <div style={{ maxWidth: 640, width: "100%", padding: "40px 20px" }} className="slide-in">
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <button className="btn" onClick={onBack}>← Back</button>
        <input className="input" style={{ flex: 1, fontSize: 18, fontWeight: 700 }} value={quiz.name} onChange={e => setQuiz(q => ({ ...q, name: e.target.value }))} />
        <button className="btn primary" onClick={onSave}>Save</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {quiz.questions.map((q, qi) => (
          <div key={qi} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <span className="tag">Q{qi + 1}</span>
              <button className="btn danger" style={{ padding: "4px 12px", fontSize: 11 }} onClick={() => deleteQ(qi)}>Remove</button>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label>Question text</label>
              <input className="input" value={q.text} onChange={e => updateQ(qi, "text", e.target.value)} placeholder="Enter your question..." />
            </div>
            <div style={{ maxWidth: 500, margin: "0 auto" }}>
              {q.options.map((opt, oi) => (
                <div key={oi} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button style={{ width: 28, height: 28, borderRadius: 6, border: "2px solid", flexShrink: 0, cursor: "pointer", fontSize: 14,
                    borderColor: q.correct === oi ? "var(--accent3)" : "var(--border)",
                    background: q.correct === oi ? "rgba(107,255,184,0.1)" : "transparent",
                    color: q.correct === oi ? "var(--accent3)" : "var(--text-muted)" }}
                    onClick={() => updateQ(qi, "correct", oi)}>✓</button>
                  <input className="input" value={opt} onChange={e => updateOpt(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`} style={{ fontSize: 12 }} />
                </div>
              ))}
            </div>
            <p style={{ fontSize: 11, color: "var(--text-muted)" }}>✓ = correct answer (currently option {q.correct + 1})</p>
          </div>
        ))}
        <button className="btn green" onClick={addQ} style={{ width: "100%", padding: 14 }}>+ Add Question</button>
      </div>
    </div>
  );
}

// ─── HOST CHOOSE ──────────────────────────────────────────────────────────────
function HostChooseScreen({ quizSets, playerName, setPlayerName, createLobby, setScreen }) {
  return (
    <div style={{ maxWidth: 520, width: "100%", padding: "40px 20px" }} className="slide-in">
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <button className="btn" onClick={() => setScreen("home")}>← Back</button>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700 }}>Host a Game</h2>
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <label>Your host name</label>
        <input className="input" placeholder="Enter name..." value={playerName} onChange={e => setPlayerName(e.target.value)} />
      </div>
      {quizSets.length === 0 ? (
        <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 40 }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
          <p>No quiz sets found.</p>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => setScreen("create")}>Create a Quiz Set</button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ color: "var(--text-muted)", fontSize: 12, marginBottom: 4, letterSpacing: "0.08em", textTransform: "uppercase" }}>Choose a quiz:</p>
          {quizSets.map(q => (
            <button key={q.id} className="btn" style={{ padding: 18, textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center" }}
              onClick={() => createLobby(q)}>
              <span style={{ fontWeight: 700 }}>{q.name}</span>
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>{q.questions.length} questions · {Q_DURATION}s each</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── LOBBY BROWSER ────────────────────────────────────────────────────────────
function LobbyBrowser({ openLobbies, playerName, setPlayerName, joinLobby, setScreen }) {
  const [joining, setJoining] = useState(false);
  const [manualId, setManualId] = useState("");

  async function doJoin(id) {
    if (!playerName.trim()) return alert("Enter your name first!");
    setJoining(true);
    await joinLobby(id.toUpperCase().trim());
    setJoining(false);
  }

  return (
    <div style={{ maxWidth: 520, width: "100%", padding: "40px 20px" }} className="slide-in">
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
        <button className="btn" onClick={() => setScreen("home")}>← Back</button>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700 }}>Join a Game</h2>
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <label>Your name</label>
        <input className="input" placeholder="Enter name..." value={playerName} onChange={e => setPlayerName(e.target.value)} />
      </div>
      <div className="card" style={{ marginBottom: 20, display: "flex", gap: 10 }}>
        <input className="input" placeholder="Enter lobby code directly..." value={manualId} onChange={e => setManualId(e.target.value)} />
        <button className="btn primary" disabled={!manualId.trim() || joining} onClick={() => doJoin(manualId)}>Join</button>
      </div>
      <div style={{ color: "var(--text-muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
        Open Lobbies {openLobbies.length > 0 ? `(${openLobbies.length})` : ""}
      </div>
      {openLobbies.length === 0 ? (
        <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 32 }} className="pulse">Scanning for open games...</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {openLobbies.map(lb => (
            <div key={lb.id} className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700 }}>{lb.quizName}</div>
                <div style={{ color: "var(--text-muted)", fontSize: 12 }}>
                  Host: {lb.hostName} · {lb.playerCount} player{lb.playerCount !== 1 ? "s" : ""} · Code: <span style={{ color: "var(--accent)" }}>{lb.id}</span>
                </div>
              </div>
              <button className="btn green" disabled={joining} onClick={() => doJoin(lb.id)}>Join</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── WAITING ROOM ─────────────────────────────────────────────────────────────
function WaitingScreen({ gameState, role, playerId, startGame }) {
  const players = Object.entries(gameState.players || {});
  return (
    <div style={{ maxWidth: 520, width: "100%", padding: "40px 20px" }} className="slide-in">
      <div style={{ textAlign: "center", marginBottom: 36 }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>🎮</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 36, fontWeight: 900, color: "var(--accent)" }}>{gameState.quizName}</h2>
        <p style={{ color: "var(--text-muted)", marginTop: 6 }}>
          Lobby Code: <span style={{ color: "var(--accent)", fontWeight: 700, fontSize: 22 }}>{gameState.lobbyId}</span>
        </p>
        <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 6 }}>
          Questions rotate every {Q_DURATION}s · Game lasts 5 minutes
        </p>
        {role !== "host" && <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 4 }}>Waiting for host to start...</p>}
      </div>
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
          <span style={{ color: "var(--text-muted)", fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase" }}>Players</span>
          <span className="tag">{players.length} joined</span>
        </div>
        {players.length === 0 ? (
          <div style={{ color: "var(--text-muted)", textAlign: "center", padding: 16 }} className="pulse">Waiting for players...</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {players.map(([pid, p]) => (
              <div key={pid} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", background: "var(--surface2)", borderRadius: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--accent3)", flexShrink: 0 }} />
                <span style={{ fontWeight: pid === playerId ? 700 : 400 }}>{p.name}{pid === playerId ? " (you)" : ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {role === "host" && (
        <button className="btn primary" style={{ width: "100%", padding: 18, fontSize: 15 }} disabled={players.length === 0} onClick={startGame}>
          Start Game →
        </button>
      )}
    </div>
  );
}

// ─── HOST SCREEN ──────────────────────────────────────────────────────────────
function HostScreen({ gameState }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);

  const q = gameState.quiz.questions[gameState.currentQ];
  const scores = gameState.scores || {};
  const players = Object.entries(gameState.players || {});

  const elapsed = now - gameState.startedAt;
  const timeLeft = Math.max(0, gameState.timeLimit - elapsed);
  const timeLeftSec = Math.ceil(timeLeft / 1000);
  const timerPct = (timeLeft / gameState.timeLimit) * 100;

  const qElapsed = now - gameState.questionStartedAt;
  const qLeft = Math.max(0, Q_DURATION * 1000 - qElapsed);
  const qPct = (qLeft / (Q_DURATION * 1000)) * 100;
  const qLeftSec = Math.ceil(qLeft / 1000);

  const sorted = [...players].sort(([a], [b]) => (scores[b] || 0) - (scores[a] || 0));

  return (
    <div style={{ maxWidth: 900, width: "100%", padding: "32px 20px" }} className="slide-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div>
          <span className="tag">HOST VIEW</span>
          <span className="tag" style={{ marginLeft: 8 }}>Q{gameState.currentQ + 1}/{gameState.quiz.questions.length}</span>
          <span className="tag" style={{ marginLeft: 8 }}>Next in {qLeftSec}s</span>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 700, color: timerPct < 20 ? "var(--accent2)" : "var(--accent)" }}>
            {Math.floor(timeLeftSec / 60)}:{String(timeLeftSec % 60).padStart(2, "0")}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.08em" }}>remaining</div>
        </div>
      </div>

      <div className="timer-bar" style={{ marginBottom: 6 }}>
        <div className="timer-fill" style={{ width: `${timerPct}%`, background: timerPct < 20 ? "var(--accent2)" : "var(--accent)" }} />
      </div>
      <div className="q-timer-bar" style={{ marginBottom: 24 }}>
        <div className="q-timer-fill" style={{ width: `${qPct}%` }} />
      </div>


        <div>
          <div style={{ color: "var(--text-muted)", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Live Scoreboard</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {sorted.map(([pid, p], i) => (
              <div key={pid} className={`score-row ${i === 0 ? "first" : i === 1 ? "second" : i === 2 ? "third" : ""}`}>
                <div style={{ fontSize: 18, width: 24, textAlign: "center" }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                </div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, color: "var(--accent)" }}>
                  {scores[pid] || 0}
                </div>
              </div>
            ))}
            {sorted.length === 0 && <div style={{ color: "var(--text-muted)", textAlign: "center", padding: 20 }}>No players yet</div>}
          </div>
        </div>
      </div>
  );
}

function PostAnswerAutoAdvance({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 6 }} className="pulse">
      Next question in 1s...
    </div>
  );
}

// ─── PLAYER SCREEN ────────────────────────────────────────────────────────────
function PlayerScreen({ gameState, playerId, localState, setLocalState, submitAnswer, useItem, executeSteal }) {
  const q = gameState.quiz.questions[localState.playerQ ?? 0];
  const myScore = (gameState.scores || {})[playerId] || 0;
  const { answered, correct, itemOptions, pendingItem, revealedItem, showStealMenu } = localState;

  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const qElapsed = now - gameState.questionStartedAt;
  const qLeft = Math.max(0, Q_DURATION * 1000 - qElapsed);
  const qPct = (qLeft / (Q_DURATION * 1000)) * 100;
  const qLeftSec = Math.ceil(qLeft / 1000);

  // ── STEAL MENU ────────────────────────────────────────────────────────────
  if (showStealMenu) {
    const others = Object.entries(gameState.players || {}).filter(([pid]) => pid !== playerId);
    return (
      <div style={{ maxWidth: 420, width: "100%", padding: "40px 20px", textAlign: "center" }} className="slide-in">
        <div style={{ fontSize: 48, marginBottom: 12 }}>🦊</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700, marginBottom: 8, color: "var(--accent2)" }}>Steal 20%!</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: 24 }}>Choose a player to steal from:</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {others.map(([pid, p]) => (
            <button key={pid} className="btn danger" style={{ padding: 16, display: "flex", justifyContent: "space-between" }}
              onClick={() => executeSteal(pid)}>
              <span>{p.name}</span>
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                {(gameState.scores || {})[pid] || 0} pts → steal {Math.floor(((gameState.scores || {})[pid] || 0) * 0.2)}
              </span>
            </button>
          ))}
          {others.length === 0 && <p style={{ color: "var(--text-muted)" }}>No other players to steal from!</p>}
        </div>
      </div>
    );
  }

  // ── ITEM REVEAL ───────────────────────────────────────────────────────────
  if (revealedItem) {
    let desc = "";
    if (revealedItem.type === "points")     desc = `+${revealedItem.value} points added to your score!`;
    if (revealedItem.type === "multiplier") desc = `Your score was multiplied by ${revealedItem.value}x!`;
    if (revealedItem.type === "steal")      desc = `You stole ${revealedItem.stolenAmt} points from another player!`;

    return (
      <div style={{ maxWidth: 420, width: "100%", padding: "40px 20px", textAlign: "center" }} className="slide-in">
        <div className="item-reveal reveal">
          <span className="item-emoji">{revealedItem.emoji}</span>
          <div className="item-name">{revealedItem.label}</div>
          <div className="item-desc">{desc}</div>
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: 48, fontWeight: 900, color: "var(--accent)", marginBottom: 8 }}>
          {myScore} <span style={{ fontSize: 16, color: "var(--text-muted)" }}>pts</span>
        </div>
        <div style={{ marginBottom: 20 }}>
          <div className="q-timer-bar">
            <div className="q-timer-fill" style={{ width: `${qPct}%` }} />
          </div>
          <div style={{ color: "var(--text-muted)", fontSize: 12 }}>Next question in {qLeftSec}s</div>
        </div>
        <button className="btn primary" style={{ width: "100%" }}
          onClick={() => setLocalState(ls => ({ ...ls, revealedItem: null, answered: false, correct: null, itemOptions: null, pendingItem: false, playerQ: (ls.playerQ + 1) % gameState.quiz.questions.length }))}>
          Got it! ✓
        </button>
      </div>
    );
  }

  // ── ITEM PICK ─────────────────────────────────────────────────────────────
  if (answered && correct && pendingItem && itemOptions) {
    return (
      <div style={{ maxWidth: 480, width: "100%", padding: "40px 20px", textAlign: "center" }} className="slide-in">
        <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 30, fontWeight: 700, marginBottom: 4, color: "var(--accent3)" }} className="glow-green">
          Correct!
        </h2>
        <p style={{ color: "var(--text-muted)", marginBottom: 28 }}>Pick a mystery box to earn a bonus!</p>
        <div style={{ display: "flex", gap: 12 }}>
          {itemOptions.map((item, i) => (
            <div key={i} className="item-box" onClick={() => useItem(item)}>
              <span className="box-emoji">🎁</span>
              <div className="box-label">Box {i + 1}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── POST-ANSWER (wrong, or correct + item done) ───────────────────────────
  // ── POST-ANSWER (wrong, or correct + item done) ───────────────────────────
  if (answered && (!correct || !pendingItem)) {
    return (
      <div style={{ maxWidth: 420, width: "100%", padding: "40px 20px", textAlign: "center" }} className="slide-in">
        <div style={{ fontSize: 56, marginBottom: 12 }}>{correct ? "🎊" : "😬"}</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 32, fontWeight: 700, marginBottom: 8,
          color: correct ? "var(--accent3)" : "var(--accent2)" }}>
          {correct ? "Nice one!" : "Wrong!"}
        </h2>
        {!correct && (
          <p style={{ color: "var(--text-muted)", marginBottom: 12 }}>
            Correct answer: <span style={{ color: "var(--accent3)" }}>{q.options[q.correct]}</span>
          </p>
        )}
        <div style={{ fontFamily: "var(--font-display)", fontSize: 48, fontWeight: 900, color: "var(--accent)", marginBottom: 16 }}>
          {myScore} <span style={{ fontSize: 16, color: "var(--text-muted)" }}>pts</span>
        </div>
        <PostAnswerAutoAdvance onDone={() => setLocalState(ls => ({
          ...ls,
          answered: false,
          correct: null,
          playerQ: (ls.playerQ + 1) % gameState.quiz.questions.length,
        }))} />
      </div>
    );
  }
  // ── QUESTION ──────────────────────────────────────────────────────────────
  const LABELS = ["A", "B", "C", "D"];
  return (
    <div style={{ maxWidth: 520, width: "100%", padding: "32px 20px" }} className="slide-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span className="tag">Q{gameState.currentQ + 1}/{gameState.quiz.questions.length}</span>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--accent)", fontSize: 20 }}>
          {myScore} pts
        </div>
      </div>

      <div className="q-timer-bar">
        <div className="q-timer-fill" style={{ width: `${qPct}%` }} />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 700, lineHeight: 1.4 }}>{q.text}</h2>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {q.options.map((opt, i) => (
          <button key={i} className="answer-btn" disabled={answered} onClick={() => submitAnswer(i)}>
            <span style={{
              width: 28, height: 28, borderRadius: 6, border: "2px solid var(--border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontWeight: 700, fontSize: 13, flexShrink: 0, background: "var(--bg)"
            }}>{LABELS[i]}</span>
            {opt}
          </button>
        ))}
      </div>

      {!answered && (
        <div style={{ textAlign: "center", marginTop: 16, color: "var(--text-muted)", fontSize: 12 }} className="pulse">
          Choose your answer before the timer runs out
        </div>
      )}
    </div>
  );
}

// ─── RESULTS ─────────────────────────────────────────────────────────────────
function ResultsScreen({ gameState, role, playerId, setScreen }) {
  const scores = gameState.scores || {};
  const players = gameState.players || {};
  const sorted = Object.entries(scores).sort(([, a], [, b]) => b - a);
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div style={{ maxWidth: 580, width: "100%", padding: "40px 20px", textAlign: "center" }} className="slide-in">
      <div style={{ fontSize: 64, marginBottom: 8 }}>🏆</div>
      <h1 style={{ fontFamily: "var(--font-display)", fontSize: 44, fontWeight: 900, color: "var(--accent)", marginBottom: 4 }} className="glow">
        Game Over!
      </h1>
      <p style={{ color: "var(--text-muted)", marginBottom: 32 }}>{gameState.quizName}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 32 }}>
        {sorted.map(([pid, score], i) => (
          <div key={pid} className={`score-row ${i === 0 ? "first" : i === 1 ? "second" : i === 2 ? "third" : ""}`} style={{ padding: "14px 20px" }}>
            <div style={{ fontSize: 24, width: 32, textAlign: "center" }}>{medals[i] || `${i + 1}.`}</div>
            <div style={{ flex: 1, textAlign: "left" }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {players[pid]?.name || "Player"}
                {pid === playerId ? <span style={{ color: "var(--text-muted)", fontSize: 12 }}> (you)</span> : ""}
              </div>
            </div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 900, color: i === 0 ? "var(--accent)" : "var(--text)" }}>
              {score}
            </div>
          </div>
        ))}
      </div>
      <button className="btn primary" style={{ padding: "14px 32px" }} onClick={async () => {
        setScreen("home");
        try { await deleteKey(`lobby:${gameState.lobbyId}`, true); } catch {}
      }}>
        Back to Home
      </button>
    </div>
  );
}
