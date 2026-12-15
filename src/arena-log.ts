export interface ArenaCapture {
  id: string;
  playedAt: string;
  result: "win" | "loss" | "draw";
  event: string;
}

type ObjectValue = Record<string, unknown>;

function object(value: unknown): ObjectValue | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as ObjectValue : undefined;
}

function string(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function seat(value: unknown): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined;
}

function timestamp(value: unknown): string | undefined {
  if (typeof value !== "string" && typeof value !== "number") return;
  let milliseconds: number;
  if (/^\d{10,19}$/.test(String(value))) {
    const magnitude = Number(value);
    if (magnitude >= 600_000_000_000_000_000) {
      milliseconds = Number((BigInt(String(value)) - 621355968000000000n) / 10000n);
    } else {
      milliseconds = magnitude < 10_000_000_000 ? magnitude * 1000 : magnitude;
    }
  } else {
    milliseconds = Date.parse(String(value));
  }
  const date = new Date(milliseconds);
  if (Number.isFinite(milliseconds) && date.getUTCFullYear() >= 2018 && date.getUTCFullYear() < 2100) return date.toISOString();
}

function headerTimestamp(line: string) {
  const iso = line.match(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?/);
  if (iso) return timestamp(iso[0].replace(",", "."));
  const local = line.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})[ T](\d{1,2}:\d{2}:\d{2}(?:\.\d+)?(?:\s+[AP]M)?)\b/i);
  return local ? timestamp(local[1] + "/" + local[2] + "/" + local[3] + " " + local[4]) : undefined;
}

function* frames(text: string) {
  let loggedAt: string | undefined;
  let start = -1;
  let depth = 0;
  let quoted = false;
  let escaped = false;
  let offset = 0;
  for (const line of text.split("\n")) {
    const account = line.match(/Updated account\. DisplayName:[^,\r\n]+, AccountID:\s*([\w-]{1,120}), Token:/i)?.[1] ??
      line.match(/: (?:([\w-]+) to Match|Match to ([\w-]+)):/)?.slice(1).find(Boolean);
    if (account) yield { account };
    // A new Unity entry also recovers from an interrupted JSON write.
    if (/^\[(?:UnityCrossThreadLogger|Client GRE|Client GREBridge|Client Match)/i.test(line)) {
      start = -1;
      depth = 0;
      quoted = false;
      escaped = false;
      loggedAt = headerTimestamp(line) ?? loggedAt;
    }
    for (let index = 0; index < line.length; index++) {
      const character = line[index];
      if (start < 0) {
        if (character !== "{") continue;
        start = offset + index;
        depth = 1;
      } else if (quoted) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') quoted = false;
      } else if (character === '"') {
        quoted = true;
      } else if (character === "{") {
        depth++;
      } else if (character === "}" && --depth === 0) {
        const raw = text.slice(start, offset + index + 1);
        start = -1;
        if (!/matchGameRoomStateChangedEvent|Client\.Connected|authenticateResponse|greToClientEvent/.test(raw)) continue;
        try {
          const payload = object(JSON.parse(raw));
          if (payload) yield { payload, loggedAt };
        } catch {
          // Non-JSON diagnostic lines can contain braces.
        }
      }
    }
    offset += line.length + 1;
  }
}

function matchOutcome(value: unknown, ownSeat: number): ArenaCapture["result"] | undefined {
  const entry = object(value);
  if (!entry || entry.scope !== "MatchScope_Match") return;
  const result = string(entry.result);
  if (/^(?:ResultType_)?(?:Draw|Tie)$/i.test(result)) return "draw";
  if (!/^(?:ResultType_)?(?:WinLoss|Win|Victory)$/i.test(result)) return;
  const winner = seat(entry.winningTeamId);
  if (winner !== undefined) return winner === ownSeat ? "win" : "loss";
}

export function parseArenaLog(text: string): ArenaCapture[] {
  let account = "";
  const seenSeats = new Map<string, number>();
  const events = new Map<string, string>();
  const captures = new Map<string, ArenaCapture>();
  for (const frame of frames(text)) {
    if ("account" in frame && frame.account) {
      if (account !== frame.account) seenSeats.clear();
      account = frame.account;
      continue;
    }
    const { payload, loggedAt } = frame;
    if (!payload) continue;
    const params = object(payload.params);
    const inner = object(params?.payloadObject) ?? object(payload.payloadObject) ?? payload;
    if (params?.messageName === "Client.Connected") {
      account = string(inner.playerId);
      seenSeats.clear();
      events.clear();
    }
    account ||= string(object(inner.authenticateResponse)?.clientId);
    const gre = object(inner.greToClientEvent);
    if (Array.isArray(gre?.greToClientMessages)) {
      for (const message of gre.greToClientMessages) {
        const envelope = object(message);
        const game = object(object(envelope?.gameStateMessage)?.gameInfo);
        const match = string(game?.matchID ?? game?.matchId);
        const ids = envelope?.systemSeatIds;
        const ownSeat = Array.isArray(ids) && ids.length === 1 ? seat(ids[0]) : undefined;
        if (match && ownSeat !== undefined) seenSeats.set(match, ownSeat);
      }
    }
    const room = object(object(inner.matchGameRoomStateChangedEvent)?.gameRoomInfo);
    const config = object(room?.gameRoomConfig);
    const final = object(room?.finalMatchResult);
    const id = string(config?.matchId ?? final?.matchId);
    if (!id || !/^[\w-]{1,120}$/.test(id)) continue;
    const players = Array.isArray(config?.reservedPlayers) ? config.reservedPlayers.map(object) : [];
    const player = account ? players.find((item) => item?.userId === account) : undefined;
    const identifiedSeat = seat(player?.systemSeatId);
    if (identifiedSeat !== undefined) seenSeats.set(id, identifiedSeat);
    const event = string(player?.eventId ?? config?.eventId);
    if (event) events.set(id, event.slice(0, 120));
    const ownSeat = seenSeats.get(id);
    const list = final?.resultList;
    if (ownSeat === undefined || !Array.isArray(list)) continue;
    const result = list.map((entry) => matchOutcome(entry, ownSeat)).find(Boolean);
    const playedAt = timestamp(inner.timestamp ?? payload.timestamp) ?? loggedAt;
    if (result && playedAt) captures.set(id, { id, playedAt, result, event: events.get(id) ?? "" });
  }
  return [...captures.values()].sort((left, right) => left.playedAt.localeCompare(right.playedAt));
}

export function parseArenaCaptureFile(text: string): ArenaCapture[] {
  const value = object(JSON.parse(text));
  if (value?.format !== "mtga-arena-captures:v1" || !Array.isArray(value.matches)) {
    throw new Error("Choose an Arena log or the Windows helper’s capture JSON.");
  }
  const captures = new Map<string, ArenaCapture>();
  for (const row of value.matches) {
    const item = object(row);
    const id = string(item?.id);
    const playedAt = timestamp(item?.playedAt);
    const result = item?.result;
    if (!/^[\w-]{1,120}$/.test(id) || !playedAt || (result !== "win" && result !== "loss" && result !== "draw") ||
      typeof item?.event !== "string" || item.event.length > 120) {
      throw new Error("The capture JSON contains an invalid match.");
    }
    captures.set(id, { id, playedAt, result, event: item.event });
  }
  return [...captures.values()].sort((left, right) => left.playedAt.localeCompare(right.playedAt));
}
