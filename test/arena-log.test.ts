import assert from "node:assert/strict";
import { test } from "node:test";
import { parseArenaCaptureFile, parseArenaLog } from "../src/arena-log.ts";

const account = "Updated account. DisplayName:Example#12345, AccountID:local-user, Token:example";
const start = {
  matchGameRoomStateChangedEvent: {
    gameRoomInfo: {
      gameRoomConfig: {
        matchId: "test-match",
        eventId: "HistoricRanked",
        reservedPlayers: [{ userId: "other-user", systemSeatId: 1 }, { userId: "local-user", systemSeatId: 2 }],
      },
    },
  },
};
const final = {
  matchGameRoomStateChangedEvent: {
    gameRoomInfo: {
      finalMatchResult: {
        matchId: "test-match",
        resultList: [
          { scope: "MatchScope_Game", result: "ResultType_WinLoss", winningTeamId: 1 },
          { scope: "MatchScope_Game", result: "ResultType_WinLoss", winningTeamId: 2 },
          { scope: "MatchScope_Match", result: "ResultType_WinLoss", winningTeamId: 2 },
        ],
      },
    },
  },
  timestamp: "2026-12-15T21:30:00.000Z",
};
const header = "[UnityCrossThreadLogger]";

test("reads a complete Arena match, ignoring game-level results and repeat deliveries", () => {
  const log = [account, header, JSON.stringify(start, null, 2), header, JSON.stringify(final), header, JSON.stringify(final)].join("\r\n");
  assert.deepEqual(parseArenaLog(log), [
    { id: "test-match", playedAt: "2026-12-15T21:30:00.000Z", result: "win", event: "HistoricRanked" },
  ]);
});

test("recognizes match scope draw and a seat established by the game engine", () => {
  const gre = {
    greToClientEvent: {
      greToClientMessages: [{ systemSeatIds: [2], gameStateMessage: { gameInfo: { matchID: "test-match" } } }],
    },
  };
  const draw = structuredClone(final);
  draw.matchGameRoomStateChangedEvent.gameRoomInfo.finalMatchResult.resultList[2].result = "ResultType_Draw";
  assert.equal(parseArenaLog(JSON.stringify(gre) + "\n" + JSON.stringify(draw))[0].result, "draw");
});

test("skips data without match scope or known own seat and recovers from a partial entry", () => {
  assert.deepEqual(parseArenaLog(JSON.stringify(start) + "\n" + JSON.stringify(final)), []);
  assert.deepEqual(parseArenaLog(account + "\n" + JSON.stringify(start)), []);
  const log = [account, header + " {", header, JSON.stringify(start), header, JSON.stringify(final).slice(0, -1)].join("\n");
  assert.deepEqual(parseArenaLog(log), []);
  assert.equal(parseArenaLog(log + "}")[0].result, "win");
});

test("validates helper capture JSON and deduplicates by Arena identifier", () => {
  const row = { id: "abc", playedAt: "2026-12-15T21:30:00.000Z", result: "loss", event: "" };
  const file = (matches: object[]) => JSON.stringify({ format: "mtga-arena-captures:v1", matches });
  assert.deepEqual(parseArenaCaptureFile(file([row, row])), [row]);
  assert.throws(() => parseArenaCaptureFile(file([{ ...row, playedAt: "unknown" }])), /invalid match/);
  assert.throws(() => parseArenaCaptureFile("{}"), /Choose an Arena log/);
});
