import assert from "node:assert/strict";
import { test } from "node:test";
import { collectionTotals, parseCollection } from "../src/collection.ts";
import { decodeBackup, initialData, matchupRecords, record, type Match } from "../src/model.ts";

test("reads quoted Tapps values, escaped quotes, BOM and CRLF", () => {
  const header = "\uFEFFCount,Name,Edition,Condition,Language,Foil,Tag\r\n";
  const parsed = parseCollection(header + '2,"Ajani, ""The Great""",FDN,Near Mint,English,,"first\r\nsecond"\r\n' +
    '3,"Ajani, ""The Great""",M19,Near Mint,English,Foil,\r\n0,Plains,FDN,Near Mint,English,,');
  assert.equal(parsed.issueCount, 0);
  assert.equal(parsed.sourceRows, 3);
  assert.equal(parsed.entries[0].name, 'Ajani, "The Great"');
  assert.equal(parsed.entries[0].tag, "first\nsecond");
  assert.deepEqual(collectionTotals(parsed.entries), { copies: 5, names: 1 });
});

test("blocks damaged rows and unknown export formats", () => {
  const csv = "Count,Name,Edition\n2,Valid,FDN\n2.5,Fraction,FDN\n1,Short";
  const parsed = parseCollection(csv);
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.issueCount, 2);
  assert.throws(() => parseCollection("Count,Name\n1,Card"), /edition/);
  assert.throws(() => parseCollection('Count,Name,Edition\n1,"Open,FDN'), /Unclosed/);
});

test("round trips backup data and rejects detached match versions", () => {
  const match: Match = { id: "record", playedAt: "2026-12-15T00:00:00.000Z", deckId: "immortal-army",
    versionId: "immortal-army-v1", result: "win", opponent: "Zombies", colors: ["B"], queue: "Ranked BO1", notes: "" };
  const data = { ...initialData, matches: [match] };
  assert.deepEqual(decodeBackup(JSON.stringify(data)), data);
  assert.throws(() => decodeBackup(JSON.stringify({ ...data, matches: [{ ...match, versionId: "missing" }] })), /missing decks or versions/);
  assert.throws(() => decodeBackup(JSON.stringify({ ...data, matches: [match, match] })), /valid MTG Arena Companion/);
  assert.deepEqual(record([]), { wins: 0, losses: 0, draws: 0, total: 0, winRate: null });
  assert.deepEqual(matchupRecords([match, { ...match, id: "other", opponent: "zombies", result: "draw" }]),
    [{ name: "Zombies", wins: 1, losses: 0, draws: 1, total: 2, winRate: 50 }]);
});
