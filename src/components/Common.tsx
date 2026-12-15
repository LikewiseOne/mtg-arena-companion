import type { ReactNode } from "react";
import { dateLabel, type AppData, type Match } from "../model.ts";

const icons = {
  brand: <><path d="M12 2 20 6v6c0 5-3.6 8.3-8 10-4.4-1.7-8-5-8-10V6z"/><path d="m12 5 1.6 5.4L18 12l-4.4 1.6L12 19l-1.6-5.4L6 12l4.4-1.6z"/></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  cards: <><rect x="7" y="3" width="13" height="17" rx="2"/><path d="M4 7H3v14a1 1 0 0 0 1 1h11M13.5 8l3 3.5-3 3.5-3-3.5z"/></>,
  decks: <><path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
  match: <><path d="m4 4 4 1 10 10-3 3L5 8zm16 0-4 1-3 3M8 13l-2 2m-2 2 4 4m-4 0 2-2m10-4 4 4m-3-1 3 3"/></>,
  chart: <><path d="M4 4v16h16M8 15l4-4 3 2 5-6m-4 0h4v4"/></>,
  backup: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  upload: <path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></>,
  sun: <><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>,
  shield: <><path d="M12 3 4 7v5c0 4.5 3.5 7.7 8 9 4.5-1.3 8-4.5 8-9V7z"/><path d="m9 12 2 2 4-4"/></>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
} as const;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

export function Empty({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  return <div className="empty"><span className="icon-tile"><Icon name={icon}/></span>
    <strong>{title}</strong>{children && <p>{children}</p>}</div>;
}

export function PageHeading({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{children}</p></div>{action}</header>;
}

export function ResultBadge({ result }: { result: Match["result"] }) {
  return <span className={"result " + result}>{result}</span>;
}

export function MatchRows({ matches, data, onEdit }: { matches: Match[]; data: AppData; onEdit?: (match: Match) => void }) {
  return <ul className="match-rows">{matches.map((match) => {
    const deck = data.decks.find(({ id }) => id === match.deckId);
    const version = deck?.versions.find(({ id }) => id === match.versionId);
    return <li key={match.id}>
      <div className="match-primary"><ResultBadge result={match.result}/><div>
        <strong>{match.opponent || (match.colors.length ? match.colors.join("") : "Unknown matchup")}</strong>
        <small>{deck?.name} {version?.label} · {dateLabel(match.playedAt)}</small>
      </div></div>
      {match.notes && onEdit && <p className="match-note">{match.notes}</p>}
      {onEdit && <button type="button" className="button small secondary" onClick={() => onEdit(match)}>Edit</button>}
    </li>;
  })}</ul>;
}
