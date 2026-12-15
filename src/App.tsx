import { useEffect, useState } from "react";
import { Backup } from "./components/Backup.tsx";
import { Collection } from "./components/Collection.tsx";
import { type IconName, Icon } from "./components/Common.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { Decks } from "./components/Decks.tsx";
import { Matches } from "./components/Matches.tsx";
import { readData, STORAGE_KEY, type AppData } from "./model.ts";

const sections = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "collection", label: "Collection", icon: "cards" },
  { id: "decks", label: "Deck library", icon: "decks" },
  { id: "matches", label: "Match log", icon: "match" },
  { id: "backup", label: "Backup", icon: "backup" },
] as const satisfies readonly { id: string; label: string; icon: IconName }[];
type Section = typeof sections[number]["id"];

function currentSection(): Section {
  const hash = window.location.hash.slice(1);
  return sections.find(({ id }) => id === hash)?.id ?? "dashboard";
}

export default function App() {
  const [state, setState] = useState(readData);
  const [section, setSection] = useState(currentSection);
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const { data } = state;
  useEffect(() => {
    const route = () => {
      setSection(currentSection());
      setFeedback(null);
      window.scrollTo(0, 0);
    };
    const synchronize = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setState(readData());
    };
    window.addEventListener("hashchange", route);
    window.addEventListener("storage", synchronize);
    return () => {
      window.removeEventListener("hashchange", route);
      window.removeEventListener("storage", synchronize);
    };
  }, []);

  function save(change: (current: AppData) => AppData, message: string, replace = false) {
    const stored = readData();
    if (stored.issue && !replace) {
      setState(stored);
      return false;
    }
    const next = change(stored.data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      setFeedback({ message: "This browser could not save the change. Free up storage or check browser storage permissions, then retry.", error: true });
      return false;
    }
    setState({ data: next, issue: "" });
    setFeedback({ message, error: false });
    return true;
  }

  return <div className="app">
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a>
    <aside className="sidebar">
      <a className="branding" href="#dashboard" aria-label="MTG Arena Companion home">
        <span className="brand-mark"><Icon name="brand" size={25}/></span>
        <span>MTG Arena <strong>Companion</strong></span>
      </a>
      <nav aria-label="Main navigation">
        {sections.map(({ id, icon, label }) => <a key={id} href={"#" + id} aria-current={section === id ? "page" : undefined}>
          <Icon name={icon} size={19}/><span>{label}</span>
        </a>)}
      </nav>
      <div className="local-status"><span/><Icon name="shield" size={16}/> Local storage</div>
    </aside>
    <main id="main-content" tabIndex={-1} className="main">
      <div className="content">
        {state.issue && <p className="banner error" role="alert">{state.issue} <a href="#backup">Open backups</a></p>}
        {feedback && <div className={"banner " + (feedback.error ? "error" : "success")} role={feedback.error ? "alert" : "status"}>
          {feedback.message}<button className="icon-button" aria-label="Dismiss message" onClick={() => setFeedback(null)}><Icon name="close" size={17}/></button>
        </div>}
        {section === "dashboard" && <Dashboard data={data}/>}
        {section === "collection" && <Collection collection={data.collection} onImport={(collection) =>
          save((current) => ({ ...current, collection }), "Collection saved.")}/>}
        {section === "decks" && <Decks data={data} onSave={(deck) => save((current) => ({
          ...current,
          activeDeckId: current.activeDeckId ?? deck.id,
          decks: current.decks.some(({ id }) => id === deck.id) ?
            current.decks.map((item) => item.id === deck.id ? deck : item) : [...current.decks, deck],
        }), "Deck saved.")} onActivate={(id) => { save((current) => ({ ...current, activeDeckId: id }), "Active deck updated."); }}/>}
        {section === "matches" && <Matches data={data} onImport={(matches) => save((current) => {
          const existing = new Set(current.matches.map(({ id }) => id));
          return { ...current, matches: [...current.matches, ...matches.filter(({ id }) => !existing.has(id))] };
        }, "Arena matches added.")} onSave={(match) => save((current) => ({
          ...current,
          matches: current.matches.some(({ id }) => id === match.id) ?
            current.matches.map((item) => item.id === match.id ? match : item) : [...current.matches, match],
        }), "Match saved.")}/>}
        {section === "backup" && <Backup data={data} onRestore={(backup) => save(() => backup, "Backup restored.", true)}/>}
      </div>
    </main>
  </div>;
}
