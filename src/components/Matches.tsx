import { useState, type FormEvent } from "react";
import { manaColors, queues, results, type AppData, type ManaColor, type Match, type Queue, type Result } from "../model.ts";
import { Empty, Icon, MatchRows, PageHeading } from "./Common.tsx";
import { ArenaCapturePanel } from "./ArenaCapture.tsx";

const colorNames: Record<ManaColor, string> = { W: "White", U: "Blue", B: "Black", R: "Red", G: "Green" };

function MatchForm({ data, editing, onSave, onCancel }: { data: AppData; editing: Match | null; onSave: (match: Match) => void; onCancel: () => void }) {
  const [deckId, setDeckId] = useState(editing?.deckId ?? data.activeDeckId ?? data.decks[0]?.id ?? "");
  const [versionId, setVersionId] = useState(editing?.versionId ?? "");
  const [result, setResult] = useState<Result | null>(editing?.result ?? null);
  const [colors, setColors] = useState<ManaColor[]>(editing?.colors ?? []);
  const deck = data.decks.find(({ id }) => id === deckId);
  const effectiveVersion = deck?.versions.find(({ id }) => id === versionId) ?? deck?.versions.at(-1);
  const knownOpponents = [...new Set(data.matches.map((match) => match.opponent).filter(Boolean))];

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deck || !effectiveVersion || !result) return;
    const fields = new FormData(event.currentTarget);
    onSave({
      id: editing?.id ?? crypto.randomUUID(),
      playedAt: editing?.playedAt ?? new Date().toISOString(),
      deckId: deck.id,
      versionId: effectiveVersion.id,
      result,
      colors: manaColors.filter((color) => colors.includes(color)),
      opponent: String(fields.get("opponent") ?? "").trim().replace(/\s+/g, " "),
      queue: fields.get("queue") as Queue,
      notes: String(fields.get("notes") ?? "").trim(),
    });
  }

  return <form className="form-stack" onSubmit={save}>
    <fieldset><legend>Result</legend><div className="result-options">{results.map((option) =>
      <label key={option} className={"result-option " + option}>
        <input type="radio" name="result" value={option} required checked={result === option} onChange={() => setResult(option)}/>
        <span>{option}</span>
      </label>)}</div></fieldset>
    <div className="form-grid">
      <label>Deck<select value={deckId} onChange={(event) => { setDeckId(event.target.value); setVersionId(""); }}>
        {data.decks.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <label>Version<select value={effectiveVersion?.id ?? ""} onChange={(event) => setVersionId(event.target.value)}>
        {[...(deck?.versions ?? [])].reverse().map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}
      </select></label>
    </div>
    <div className="form-grid">
      <label>Opponent archetype (optional)<input name="opponent" list="known-opponents" maxLength={90} placeholder="e.g. Mono-black Zombies" defaultValue={editing?.opponent}/></label>
      <datalist id="known-opponents">{knownOpponents.map((opponent) => <option key={opponent} value={opponent}/>)}</datalist>
      <label>Queue<select name="queue" defaultValue={editing?.queue ?? "Unspecified"}>
        {queues.map((queue) => <option key={queue}>{queue}</option>)}
      </select></label>
    </div>
    <fieldset><legend>Opponent colors (optional)</legend><div className="color-options">{manaColors.map((color) =>
      <button key={color} type="button" className={"mana mana-" + color} aria-label={colorNames[color]} aria-pressed={colors.includes(color)}
        onClick={() => setColors(colors.includes(color) ? colors.filter((item) => item !== color) : [...colors, color])}>{color}</button>)}</div></fieldset>
    <label>Notes (optional)<textarea name="notes" rows={3} maxLength={5000} defaultValue={editing?.notes} placeholder="Key cards, turning points, or changes to test"/></label>
    <div className="actions"><button className="button primary" type="submit"><Icon name={editing ? "match" : "plus"} size={18}/> {editing ? "Save changes" : "Save match"}</button>
      {editing && <button className="button secondary" type="button" onClick={onCancel}>Cancel</button>}</div>
  </form>;
}

export function Matches({ data, onSave, onImport }: { data: AppData; onSave: (match: Match) => boolean; onImport: (matches: Match[]) => boolean }) {
  const [editing, setEditing] = useState<Match | null>(null);
  const [revision, setRevision] = useState(0);
  const matches = [...data.matches].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  return <>
    <PageHeading title="Match log">Record results and what happened between games.</PageHeading>
    <ArenaCapturePanel data={data} onSave={onImport}/>
    <div className="match-layout">
      <section className="panel section-panel">
        <div className="section-heading"><h2>{editing ? "Edit match" : "Log a match"}</h2></div>
        {data.decks.length ? <MatchForm key={editing?.id ?? revision} data={data} editing={editing} onCancel={() => setEditing(null)}
          onSave={(match) => { if (onSave(match)) { setEditing(null); setRevision(revision + 1); } }}/>
          : <Empty icon="decks" title="Create a deck before logging"><a className="text-link" href="#decks">Open deck library</a></Empty>}
      </section>
      <section className="panel section-panel">
        <div className="section-heading"><h2>Match history</h2><span className="muted">{matches.length} logged</span></div>
        {matches.length ? <MatchRows matches={matches} data={data} onEdit={(match) => { setEditing(match); window.scrollTo(0, 0); }}/> :
          <Empty icon="clock" title="Your match history is empty">Saved matches will appear here.</Empty>}
      </section>
    </div>
  </>;
}
