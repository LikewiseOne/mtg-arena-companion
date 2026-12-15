import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { parseArenaCaptureFile, parseArenaLog, type ArenaCapture } from "../arena-log.ts";
import { dateLabel, type AppData, type Match, type Queue } from "../model.ts";
import { Icon, ResultBadge } from "./Common.tsx";

const pairingKey = "mtg-arena-companion:windows-pairing";
const helperUrl = "http://127.0.0.1:8789/v1/matches";

function captureQueue(event: string): Queue {
  const key = event.toLowerCase();
  const bestOfThree = key.includes("traditional") || key.includes("bo3");
  if (key.includes("ranked")) return bestOfThree ? "Ranked BO3" : "Ranked BO1";
  if (key.includes("friendly") || key.includes("directchallenge")) return "Direct challenge";
  if (/^(historic|standard|timeless|alchemy|explorer|pioneer)?play(bo[13])?$/.test(key)) return bestOfThree ? "Play BO3" : "Play BO1";
  if (/draft|sealed|qualifier|challenge|event/.test(key)) return "Event";
  return "Unspecified";
}

async function fetchCaptures(code: string) {
  const response = await fetch(helperUrl, {
    headers: { Authorization: "Bearer " + code },
    signal: AbortSignal.timeout(4000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("The helper rejected that pairing code.");
  return parseArenaCaptureFile(await response.text());
}

function savedCode() {
  try {
    return localStorage.getItem(pairingKey) ?? "";
  } catch {
    return "";
  }
}

export function ArenaCapturePanel({ data, onSave }: { data: AppData; onSave: (matches: Match[]) => boolean }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(savedCode);
  const [paired, setPaired] = useState(savedCode);
  const [computer, setComputer] = useState<ArenaCapture[]>([]);
  const [files, setFiles] = useState<ArenaCapture[]>([]);
  const [status, setStatus] = useState("");
  const [fileNotice, setFileNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [deckId, setDeckId] = useState(data.activeDeckId ?? data.decks[0]?.id ?? "");
  const [versionId, setVersionId] = useState("");
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const generation = useRef(0);
  const selection = useRef(0);
  const deck = data.decks.find(({ id }) => id === deckId) ?? data.decks[0];
  const version = deck?.versions.find(({ id }) => id === versionId) ?? deck?.versions.at(-1);
  const existing = new Set(data.matches.map(({ id }) => id));
  const captures = [...new Map([...computer, ...files].map((match) => [match.id, match])).values()]
    .filter((match) => !existing.has("arena:" + match.id))
    .sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  const selected = captures.filter(({ id }) => !skipped.has(id));

  useEffect(() => {
    if (!open || !paired) return;
    let active = true;
    let fetching = false;
    const refresh = async () => {
      if (fetching) return;
      fetching = true;
      try {
        const matches = await fetchCaptures(paired);
        if (active) {
          setComputer(matches);
          setStatus("Windows helper connected.");
        }
      } catch {
        if (active) setStatus("Windows helper unavailable. Check that it’s running and the browser allows loopback access.");
      } finally {
        fetching = false;
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 10000);
    return () => { active = false; window.clearInterval(timer); };
  }, [open, paired]);

  async function pair() {
    const next = code.trim().toLowerCase();
    if (!/^[a-f0-9]{32}$/.test(next)) {
      setStatus("Enter the pairing code shown by the Windows helper.");
      return;
    }
    const request = ++generation.current;
    setBusy(true);
    try {
      const matches = await fetchCaptures(next);
      if (generation.current !== request) return;
      setComputer(matches);
      setPaired(next);
      try { localStorage.setItem(pairingKey, next); } catch { /* Connected for this visit. */ }
      setStatus("Windows helper connected.");
    } catch (error) {
      if (generation.current === request) {
        setStatus(error instanceof Error && error.message.includes("rejected") ? error.message :
          "Couldn’t reach the Windows helper. Start it on this PC and allow loopback access if your browser asks.");
      }
    } finally {
      if (generation.current === request) setBusy(false);
    }
  }

  async function readFiles(event: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!chosen.length) return;
    const request = ++selection.current;
    const read = await Promise.allSettled(chosen.map(async (file) => {
      const text = await file.text();
      return file.name.toLowerCase().endsWith(".json") ? parseArenaCaptureFile(text) : parseArenaLog(text);
    }));
    if (selection.current !== request) return;
    const captured = read.flatMap((result) => result.status === "fulfilled" ? result.value : []);
    setFiles((previous) => [...new Map([...previous, ...captured].map((match) => [match.id, match])).values()]);
    const failures = read.filter((result) => result.status === "rejected").length;
    setFileNotice(captured.length ? "Read " + new Set(captured.map(({ id }) => id)).size + " completed matches from the selected files." + (failures ? " Some files could not be read." : "") :
      failures ? "No matches loaded. Check that the files are Arena logs or Windows helper capture JSON." :
        "No completed matches with a known player and result were found in those logs.");
  }

  function importSelected() {
    if (!deck || !version) return;
    onSave(selected.map((match) => ({
      id: "arena:" + match.id, deckId: deck.id, versionId: version.id, result: match.result,
      playedAt: match.playedAt, opponent: "", colors: [], queue: captureQueue(match.event), notes: "",
    })));
  }

  return <details className="panel section-panel capture-panel" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary><h2>Import Arena matches</h2></summary>
    <p className="muted">Load an Arena log or connect the Windows helper. Choose the deck and version before adding captured results.</p>
    <div className="actions">
      <label className="button secondary file-button"><Icon name="upload" size={18}/> Choose Arena logs or capture JSON
        <input type="file" multiple accept=".log,.json,text/plain,application/json" onChange={(event) => void readFiles(event)}/>
      </label>
    </div>
    {fileNotice && <p className="muted" role="status">{fileNotice}</p>}
    <details className="capture-helper"><summary>Connect the Windows helper</summary>
      <div className="form-stack">
        <label>Pairing code<input value={code} type="password" autoComplete="off" spellCheck={false}
          onChange={(event) => setCode(event.target.value)}/></label>
        <div className="actions"><button className="button secondary" disabled={busy} onClick={() => void pair()}>Connect Windows helper</button>
          {paired && <button className="button secondary" onClick={() => {
            generation.current++;
            setBusy(false);
            try { localStorage.removeItem(pairingKey); } catch { /* Session was temporary. */ }
            setPaired(""); setCode(""); setComputer([]); setStatus("");
          }}>Disconnect</button>}
        </div>
        {status && <p className="muted" role="status">{status}</p>}
      </div>
    </details>
    {captures.length > 0 && <div className="preview-box form-stack">
      <strong>{captures.length} new {captures.length === 1 ? "result" : "results"}</strong>
      <div className="form-grid">
        <label>Link to deck<select value={deck?.id ?? ""} onChange={(event) => { setDeckId(event.target.value); setVersionId(""); }}>
          {data.decks.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select></label>
        <label>Link to version<select value={version?.id ?? ""} onChange={(event) => setVersionId(event.target.value)}>
          {deck?.versions.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
        </select></label>
      </div>
      <ul className="capture-list">{captures.map((match) => <li key={match.id}>
        <label><input type="checkbox" checked={!skipped.has(match.id)} onChange={(event) => {
          const next = new Set(skipped);
          if (event.target.checked) next.delete(match.id); else next.add(match.id);
          setSkipped(next);
        }}/><ResultBadge result={match.result}/><span>{dateLabel(match.playedAt)} · {match.event || "Unspecified queue"}</span></label>
      </li>)}</ul>
      <div className="actions"><button className="button primary" disabled={!selected.length || !deck || !version} onClick={importSelected}>
        Add {selected.length} {selected.length === 1 ? "match" : "matches"}</button></div>
    </div>}
  </details>;
}
