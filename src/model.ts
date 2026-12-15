import type { CollectionEntry, CollectionSnapshot } from "./collection.ts";

export const STORAGE_KEY = "mtg-arena-companion:v1";
export const queues = ["Unspecified", "Ranked BO1", "Ranked BO3", "Play BO1", "Play BO3", "Event", "Direct challenge"] as const;
export const manaColors = ["W", "U", "B", "R", "G"] as const;
export const results = ["win", "loss", "draw"] as const;
export type Queue = typeof queues[number];
export type ManaColor = typeof manaColors[number];
export type Result = typeof results[number];

export interface DeckVersion {
  id: string;
  label: string;
  createdAt: string | null;
  list: string;
  notes: string;
}

export interface Deck {
  id: string;
  name: string;
  format: string;
  archetype: string;
  versions: DeckVersion[];
}

export interface Match {
  id: string;
  playedAt: string;
  deckId: string;
  versionId: string;
  result: Result;
  opponent: string;
  colors: ManaColor[];
  queue: Queue;
  notes: string;
}

export interface AppData {
  schemaVersion: 1;
  collection: CollectionSnapshot | null;
  activeDeckId: string | null;
  decks: Deck[];
  matches: Match[];
}

export const initialData: AppData = {
  schemaVersion: 1,
  activeDeckId: "immortal-army",
  collection: null,
  decks: [{
    id: "immortal-army",
    name: "The Immortal Army",
    format: "Historic",
    archetype: "Mono-white lifegain",
    versions: [{ id: "immortal-army-v1", label: "v1.0", createdAt: null, notes: "", list: "" }],
  }],
  matches: [],
};

export function record(matches: Match[]) {
  const wins = matches.filter((match) => match.result === "win").length;
  const losses = matches.filter((match) => match.result === "loss").length;
  const draws = matches.length - wins - losses;
  return { wins, losses, draws, total: matches.length, winRate: matches.length ? Math.round(wins * 100 / matches.length) : null };
}

export function matchupRecords(matches: Match[]) {
  const groups = new Map<string, { name: string; matches: Match[] }>();
  for (const match of matches) {
    const name = match.opponent || (match.colors.length ? match.colors.join("") : "Unknown matchup");
    const key = name.toLowerCase().replace(/\s+/g, " ");
    const group = groups.get(key) ?? { name, matches: [] };
    group.matches.push(match);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ name, matches }) => ({ name, ...record(matches) }))
    .sort((left, right) => right.total - left.total || left.name.localeCompare(right.name));
}

export function dateLabel(date: string | null) {
  return date ? new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function strings(value: Record<string, unknown>, ...keys: string[]) {
  return keys.every((key) => typeof value[key] === "string");
}

function dateString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function distinctIds(values: { id: string }[]) {
  return values.every(({ id }) => id.trim()) && new Set(values.map(({ id }) => id)).size === values.length;
}

function validVersion(value: unknown): value is DeckVersion {
  return object(value) && strings(value, "id", "label", "list", "notes") &&
    (value.createdAt === null || dateString(value.createdAt));
}

function validDeck(value: unknown): value is Deck {
  return object(value) && strings(value, "id", "name", "format", "archetype") &&
    Array.isArray(value.versions) && value.versions.length > 0 &&
    value.versions.every(validVersion) && distinctIds(value.versions);
}

function validMatch(value: unknown): value is Match {
  return object(value) && strings(value, "id", "deckId", "versionId", "opponent", "notes") &&
    dateString(value.playedAt) && results.includes(value.result as Result) && queues.includes(value.queue as Queue) &&
    Array.isArray(value.colors) && value.colors.every((color) => manaColors.includes(color)) &&
    new Set(value.colors).size === value.colors.length;
}

function validCollection(value: unknown): value is CollectionSnapshot {
  const validEntry = (entry: unknown): entry is CollectionEntry => object(entry) &&
    strings(entry, "name", "edition", "foil", "language", "condition", "tag") &&
    typeof entry.count === "number" && Number.isSafeInteger(entry.count) && entry.count > 0;
  return object(value) && strings(value, "fileName") && dateString(value.importedAt) &&
    Array.isArray(value.entries) && value.entries.every(validEntry);
}

export function decodeBackup(text: string): AppData {
  const value: unknown = JSON.parse(text);
  if (!object(value) || value.schemaVersion !== 1 || !Array.isArray(value.decks) || !Array.isArray(value.matches) ||
    !value.decks.every(validDeck) || !distinctIds(value.decks) || !value.matches.every(validMatch) ||
    !distinctIds(value.matches) || (value.collection !== null && !validCollection(value.collection))) {
    throw new Error("Choose a valid MTG Arena Companion v1 JSON backup.");
  }
  const decks: Deck[] = value.decks;
  const matches: Match[] = value.matches;
  const deckById = new Map(decks.map((deck) => [deck.id, deck]));
  if ((value.activeDeckId !== null && (typeof value.activeDeckId !== "string" || !deckById.has(value.activeDeckId))) ||
    matches.some((match) => !deckById.get(match.deckId)?.versions.some((version) => version.id === match.versionId))) {
    throw new Error("The backup refers to missing decks or versions.");
  }
  return { schemaVersion: 1, activeDeckId: value.activeDeckId as string | null, collection: value.collection, decks, matches };
}

export function readData(): { data: AppData; issue: string } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return { data: saved ? decodeBackup(saved) : initialData, issue: "" };
  } catch {
    return { data: initialData, issue: "Saved data could not be read. Edits are paused until you restore a backup." };
  }
}
