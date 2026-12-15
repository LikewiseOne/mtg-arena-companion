import { useState } from "react";
import { collectionTotals } from "../collection.ts";
import { matchupRecords, record, type AppData } from "../model.ts";
import { Empty, Icon, MatchRows, type IconName } from "./Common.tsx";

export function Dashboard({ data }: { data: AppData }) {
  const [deckFilter, setDeckFilter] = useState("");
  const [versionFilter, setVersionFilter] = useState("");
  const activeDeck = data.decks.find(({ id }) => id === data.activeDeckId);
  const filteredDeck = data.decks.find(({ id }) => id === deckFilter);
  const matches = [...data.matches].sort((a, b) => b.playedAt.localeCompare(a.playedAt));
  const filtered = matches.filter((match) => (!filteredDeck || match.deckId === deckFilter) &&
    (!filteredDeck || !versionFilter || match.versionId === versionFilter));
  const overall = record(matches);
  const scoped = record(filtered);
  const matchups = matchupRecords(filtered);
  const collection = collectionTotals(data.collection?.entries ?? []);
  const versionCount = data.decks.reduce((total, deck) => total + deck.versions.length, 0);
  const stats: { icon: IconName; label: string; value: string; context: string }[] = [
    { icon: "match", label: "Matches played", value: overall.total.toLocaleString(), context: overall.wins + " wins · " + overall.losses + " losses" + (overall.draws ? " · " + overall.draws + " draws" : "") },
    { icon: "chart", label: "Win rate", value: overall.winRate === null ? "—" : overall.winRate + "%", context: overall.total ? "Across " + overall.total + " logged matches" : "Log a match to begin" },
    { icon: "decks", label: "Decks", value: data.decks.length.toLocaleString(), context: versionCount + " saved deck " + (versionCount === 1 ? "version" : "versions") },
    { icon: "cards", label: "Collection copies", value: collection.copies.toLocaleString(), context: data.collection ? collection.names.toLocaleString() + " unique card names" : "Waiting for a Tapps import" },
  ];
  return <>
    <section className="hero" aria-labelledby="dashboard-title">
      <div className="hero-content">
        <div className="eyebrow"><span className="eyebrow-rule"/> Your Arena journal</div>
        <h1 id="dashboard-title">The Command Hall</h1>
        <p>Track your matches, refine your decks, and make the most of your collection.</p>
        <div className="actions">
          <a className="button primary" href="#matches"><Icon name="plus" size={18}/> Log a match</a>
          <a className="button secondary" href={data.collection ? "#decks" : "#collection"}><Icon name={data.collection ? "decks" : "upload"} size={17}/> {data.collection ? "Open deck library" : "Import collection"}</a>
        </div>
      </div>
    </section>
    <section className="stat-grid" aria-label="Arena statistics">
      {stats.map(({ icon, label, value, context }) => <article key={label} className="panel stat">
        <div className="stat-label"><span className={"icon-tile " + icon}><Icon name={icon} size={18}/></span>{label}</div>
        <strong>{value}</strong><small>{context}</small>
      </article>)}
    </section>
    <div className="dashboard-grid">
      <section className="panel dashboard-panel">
        <div className="section-heading"><h2>Active deck</h2><a className="text-link" href="#decks">Deck library <Icon name="arrow" size={15}/></a></div>
        {activeDeck ? <div className="active-deck">
          <span className="deck-emblem"><Icon name={activeDeck.id === "immortal-army" ? "sun" : "decks"} size={29}/></span>
          <div><strong>{activeDeck.name}</strong><p>{[activeDeck.format, activeDeck.archetype].filter(Boolean).join(" · ")}</p></div>
          <span className="tag">{activeDeck.versions.at(-1)?.label}</span>
        </div> : <Empty icon="decks" title="Choose an active deck"/>}
      </section>
      <section className="panel dashboard-panel">
        <div className="section-heading"><h2>Recent matches</h2><a className="text-link" href="#matches">Match log <Icon name="arrow" size={15}/></a></div>
        {matches.length ? <MatchRows matches={matches.slice(0, 4)} data={data}/> :
          <Empty icon="match" title="No matches logged">Record your first result to start tracking matchups.</Empty>}
      </section>
    </div>
    <section className="panel dashboard-panel">
      <div className="section-heading"><h2>Matchup analysis</h2><span className="muted">{scoped.total} {scoped.total === 1 ? "match" : "matches"}</span></div>
      <div className="filters">
        <label>Deck<select value={deckFilter} onChange={(event) => { setDeckFilter(event.target.value); setVersionFilter(""); }}>
          <option value="">All decks</option>{data.decks.map((deck) => <option key={deck.id} value={deck.id}>{deck.name}</option>)}
        </select></label>
        {filteredDeck && <label>Version<select value={versionFilter} onChange={(event) => setVersionFilter(event.target.value)}>
          <option value="">All versions</option>{filteredDeck.versions.map((version) => <option key={version.id} value={version.id}>{version.label}</option>)}
        </select></label>}
      </div>
      {matchups.length ? <div className="table-wrap"><table><thead><tr><th>Matchup</th><th>Matches</th><th>W–L–D</th><th>Win rate</th></tr></thead>
        <tbody>{matchups.map((group) => <tr key={group.name}><th scope="row">{group.name}</th><td>{group.total}</td>
          <td>{group.wins}–{group.losses}–{group.draws}</td><td>{group.winRate}%</td></tr>)}</tbody></table>
        <p className="muted table-note">Win rate is wins divided by all logged matches, including draws.</p></div> :
        <Empty icon="chart" title={deckFilter ? "No matches in this selection" : "No matchup data yet"}/>}
    </section>
  </>;
}
