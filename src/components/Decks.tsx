import { useState, type FormEvent } from "react";
import { dateLabel, record, type AppData, type Deck, type DeckVersion } from "../model.ts";
import { Empty, Icon, PageHeading } from "./Common.tsx";

type Mode = "new" | "edit" | "version" | "attach";

interface DecksProps {
  data: AppData;
  onSave: (deck: Deck) => boolean;
  onActivate: (id: string) => void;
}

export function Decks({ data, onSave, onActivate }: DecksProps) {
  const [selectedId, setSelectedId] = useState(data.activeDeckId ?? data.decks[0]?.id);
  const [mode, setMode] = useState<Mode | null>(null);
  const deck = data.decks.find(({ id }) => id === selectedId) ?? data.decks[0];
  const latest = deck?.versions.at(-1);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const get = (key: string) => String(fields.get(key) ?? "").trim();
    const list = get("list");
    const label = get("label");
    const version: DeckVersion = { id: crypto.randomUUID(), label, list, notes: get("notes"), createdAt: new Date().toISOString() };
    let updated: Deck;
    if (mode === "new") {
      if (!get("name") || !get("format")) return;
      updated = { id: crypto.randomUUID(), name: get("name"), format: get("format"), archetype: get("archetype"),
        versions: [{ ...version, label: "v1.0" }] };
    } else if (!deck || !latest) {
      return;
    } else if (mode === "edit") {
      if (!get("name") || !get("format")) return;
      updated = { ...deck, name: get("name"), format: get("format"), archetype: get("archetype") };
    } else if (mode === "attach" && !latest.list) {
      if (!list) return;
      updated = { ...deck, versions: [...deck.versions.slice(0, -1), { ...latest, list }] };
    } else {
      if (!list || !label) return;
      if (deck.versions.some((item) => item.label.toLowerCase() === label.toLowerCase())) {
        const labelField = event.currentTarget.elements.namedItem("label") as HTMLInputElement;
        labelField.setCustomValidity("This version label already exists.");
        labelField.reportValidity();
        return;
      }
      updated = { ...deck, versions: [...deck.versions, version] };
    }
    if (onSave(updated)) {
      setSelectedId(updated.id);
      setMode(null);
    }
  }

  return <>
    <PageHeading title="Deck library" action={<button className="button primary" onClick={() => setMode("new")}><Icon name="plus" size={18}/> New deck</button>}>
      Save Arena deck lists and track changes over time.
    </PageHeading>
    <div className="deck-layout">
      <section className="panel section-panel deck-picker">
        <div className="section-heading"><h2>Your decks</h2></div>
        {data.decks.length ? <div className="deck-options">{data.decks.map((item) =>
          <button key={item.id} aria-pressed={deck?.id === item.id} onClick={() => { setSelectedId(item.id); setMode(null); }}>
            <span className="icon-tile"><Icon name={item.id === "immortal-army" ? "sun" : "decks"} size={20}/></span>
            <span><strong>{item.name}</strong><small>{item.format} {item.id === data.activeDeckId && "· Active"}</small></span>
          </button>)}</div> : <Empty icon="decks" title="No decks yet"/>}
      </section>
      <div className="deck-detail">
        {mode ? <section className="panel section-panel">
          <div className="section-heading"><h2>{mode === "new" ? "Create deck" : mode === "edit" ? "Edit deck" : mode === "attach" ? "Add the original deck list" : "Save a new version"}</h2></div>
          <form className="form-stack" key={mode + (deck?.id ?? "")} onSubmit={save}>
            {(mode === "new" || mode === "edit") && <>
              <label>Deck name<input name="name" required maxLength={90} defaultValue={mode === "edit" ? deck?.name : ""}/></label>
              <div className="form-grid">
                <label>Format<input name="format" required maxLength={45} list="formats" defaultValue={mode === "edit" ? deck?.format : "Historic"}/></label>
                <datalist id="formats">{["Historic", "Standard", "Pioneer", "Explorer", "Timeless", "Alchemy", "Brawl", "Limited"].map((format) => <option key={format} value={format}/>)}</datalist>
                <label>Archetype<input name="archetype" maxLength={80} placeholder="e.g. Mono-white lifegain" defaultValue={mode === "edit" ? deck?.archetype : ""}/></label>
              </div>
            </>}
            {mode === "version" && <label>Version label<input name="label" required maxLength={30} placeholder="e.g. v1.1" onChange={(event) => event.currentTarget.setCustomValidity("")}/></label>}
            {mode !== "edit" && <label>Arena deck list{mode === "new" ? " (optional)" : ""}
              <textarea name="list" className="deck-text" rows={7} required={mode !== "new"} maxLength={30000}
                placeholder={"Deck\n4 Example Card\n\nSideboard\n2 Example Card"} defaultValue={mode === "version" ? latest?.list : ""}/>
            </label>}
            {(mode === "version" || mode === "new") && <label>Version notes (optional)<textarea name="notes" rows={2} maxLength={3000} placeholder="Changes to test"/></label>}
            <div className="actions"><button className="button primary" type="submit">Save {mode === "version" ? "version" : mode === "attach" ? "deck list" : "deck"}</button>
              <button type="button" className="button secondary" onClick={() => setMode(null)}>Cancel</button></div>
          </form>
        </section> : deck && latest ? <section className="panel section-panel">
          <div className="section-heading deck-title"><div><h2>{deck.name}</h2><p>{[deck.format, deck.archetype].filter(Boolean).join(" · ")}</p></div>
            {data.activeDeckId === deck.id && <span className="tag">Active deck</span>}</div>
          <div className="actions deck-actions">
            <button className="button primary" onClick={() => setMode("version")}><Icon name="plus" size={17}/> New version</button>
            <button className="button secondary" onClick={() => setMode("edit")}>Edit details</button>
            {data.activeDeckId !== deck.id && <button className="button secondary" onClick={() => onActivate(deck.id)}>Set active</button>}
            {!latest.list && <button className="button secondary" onClick={() => setMode("attach")}>Add original deck list</button>}
          </div>
          <h3>Version history</h3>
          <div className="versions">{[...deck.versions].reverse().map((version) => {
            const stats = record(data.matches.filter((match) => match.deckId === deck.id && match.versionId === version.id));
            return <details key={version.id}><summary><strong>{version.label}</strong>
              <span>{stats.total ? stats.wins + "W · " + stats.losses + "L · " + stats.draws + "D" : "No matches"}{version.createdAt && " · " + dateLabel(version.createdAt)}</span>
            </summary>
              {version.notes && <p>{version.notes}</p>}
              {version.list ? <pre>{version.list}</pre> : <p className="muted">Deck list pending. Paste the corresponding Arena export when available.</p>}
            </details>;
          })}</div>
        </section> : null}
      </div>
    </div>
  </>;
}
