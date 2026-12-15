export interface CollectionEntry {
  name: string;
  edition: string;
  count: number;
  foil: string;
  language: string;
  condition: string;
  tag: string;
}

export interface CollectionSnapshot {
  fileName: string;
  importedAt: string;
  entries: CollectionEntry[];
}

interface CsvRow {
  line: number;
  cells: string[];
}

function readRows(csv: string): CsvRow[] {
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;
  let start = 1;
  let line = 1;
  const finishField = () => {
    cells.push(field);
    field = "";
    closed = false;
  };
  const finishRow = () => {
    finishField();
    if (cells.some((value) => value.trim())) rows.push({ line: start, cells });
    cells = [];
  };
  for (let index = 0; index < csv.length; index++) {
    const character = csv[index];
    if (character === '"' && quoted && csv[index + 1] === '"') {
      field += '"';
      index++;
    } else if (character === '"') {
      if (quoted) {
        quoted = false;
        closed = true;
      } else if (!field && !closed) {
        quoted = true;
      } else {
        throw new Error("Unexpected quote on line " + line + ".");
      }
    } else if (character === "\r" || character === "\n") {
      if (character === "\r" && csv[index + 1] === "\n") index++;
      if (quoted) field += "\n";
      else finishRow();
      line++;
      if (!quoted) start = line;
    } else if (!quoted && character === ",") {
      finishField();
    } else if (!closed) {
      field += character;
    } else if (character !== " " && character !== "\t") {
      throw new Error("Unexpected character after a quoted field on line " + line + ".");
    }
  }
  if (quoted) throw new Error("Unclosed quoted field starting on line " + start + ".");
  finishRow();
  return rows;
}

export function parseCollection(csv: string) {
  const rows = readRows(csv.replace(/^\uFEFF/, ""));
  const header = rows.shift()?.cells.map((name) => name.trim().toLowerCase()) ?? [];
  for (const column of ["count", "name", "edition"]) {
    if (header.filter((value) => value === column).length !== 1) {
      throw new Error("The CSV must contain exactly one " + column + " column. Choose a Tapps collection export.");
    }
  }
  const entries: CollectionEntry[] = [];
  const issues: string[] = [];
  let issueCount = 0;
  const badRow = (line: number, problem: string) => {
    issueCount++;
    if (issues.length < 8) issues.push("Line " + line + ": " + problem);
  };
  for (const { line, cells } of rows) {
    const get = (column: string) => cells[header.indexOf(column)]?.trim() ?? "";
    const name = get("name");
    const edition = get("edition");
    const rawCount = get("count");
    const count = Number(rawCount);
    if (cells.length !== header.length) {
      badRow(line, "The number of fields does not match the header.");
      continue;
    }
    if (!name || !edition || !/^\d+$/.test(rawCount) || !Number.isSafeInteger(count)) {
      badRow(line, "A name, edition and whole-number count are required.");
      continue;
    }
    if (count === 0) continue;
    entries.push({ name, edition, count, foil: get("foil"), language: get("language"), condition: get("condition"), tag: get("tag") });
  }
  return { entries, issues, issueCount, sourceRows: rows.length };
}

export function collectionTotals(entries: CollectionEntry[]) {
  return {
    copies: entries.reduce((total, entry) => total + entry.count, 0),
    names: new Set(entries.map((entry) => entry.name.toLowerCase())).size,
  };
}
