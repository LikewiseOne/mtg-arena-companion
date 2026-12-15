import { useRef, useState, type ChangeEvent } from "react";
import { decodeBackup, matchupRecords, record, type AppData } from "../model.ts";
import { Icon, PageHeading } from "./Common.tsx";

export function Backup({ data, onRestore }: { data: AppData; onRestore: (backup: AppData) => boolean }) {
  const [pending, setPending] = useState<AppData | null>(null);
  const [issue, setIssue] = useState("");
  const selection = useRef(0);

  function download() {
    const now = new Date();
    const backup = { ...data, exportedAt: now.toISOString(), analysis: { overall: record(data.matches), matchups: matchupRecords(data.matches) } };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "mtga-companion-" + now.toISOString().slice(0, 10) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const request = ++selection.current;
    setPending(null);
    setIssue("");
    try {
      const backup = decodeBackup(await file.text());
      if (selection.current === request) setPending(backup);
    } catch (error) {
      if (selection.current === request) setIssue(error instanceof SyntaxError ? "The selected file is not valid JSON." : String((error as Error).message));
    }
  }

  return <>
    <PageHeading title="Backup & export">Move your data between devices or upload a copy to ChatGPT for review.</PageHeading>
    <div className="dashboard-grid">
      <section className="panel section-panel"><div className="section-heading"><h2>Download JSON</h2></div>
        <p className="muted">Includes your collection, deck versions, match notes and matchup totals. Save a copy before clearing your browser data.</p>
        <button className="button primary" onClick={download}><Icon name="backup" size={18}/> Export backup</button>
      </section>
      <section className="panel section-panel"><div className="section-heading"><h2>Restore a backup</h2></div>
        <p className="muted">Restoring replaces all companion data in this browser. Export your current data first if you want to keep it.</p>
        <label className="button secondary file-button"><Icon name="upload" size={18}/> Choose JSON backup
          <input type="file" accept=".json,application/json" onChange={(event) => void chooseFile(event)}/></label>
        {issue && <p className="inline-error" role="alert">{issue}</p>}
        {pending && <div className="preview-box" aria-live="polite"><strong>Ready to restore</strong>
          <p>{pending.decks.length} decks · {pending.matches.length} matches · {pending.collection?.entries.length ?? 0} collection rows</p>
          <div className="actions"><button className="button primary" onClick={() => { if (onRestore(pending)) setPending(null); }}>Replace local data</button>
            <button className="button secondary" onClick={() => setPending(null)}>Cancel</button></div></div>}
      </section>
    </div>
  </>;
}
