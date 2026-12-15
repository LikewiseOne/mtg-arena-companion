import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { collectionTotals, parseCollection, type CollectionSnapshot } from "../collection.ts";
import { dateLabel } from "../model.ts";
import { Empty, Icon, PageHeading } from "./Common.tsx";

type Preview = ReturnType<typeof parseCollection> & { fileName: string };
const pageSize = 35;

export function Collection({ collection, onImport }: { collection: CollectionSnapshot | null; onImport: (snapshot: CollectionSnapshot) => boolean }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [issue, setIssue] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const selection = useRef(0);
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (collection?.entries ?? []).filter(({ name, edition }) => !search ||
      name.toLowerCase().includes(search) || edition.toLowerCase().includes(search));
  }, [collection, query]);
  const totals = collectionTotals(collection?.entries ?? []);
  const previewTotals = preview ? collectionTotals(preview.entries) : null;

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const request = ++selection.current;
    setPreview(null);
    setIssue("");
    try {
      const parsed = parseCollection(await file.text());
      if (selection.current === request) setPreview({ fileName: file.name, ...parsed });
    } catch (error) {
      if (selection.current === request) setIssue(error instanceof Error ? error.message : "The CSV could not be read.");
    }
  }

  function saveImport() {
    if (!preview || preview.issueCount || !preview.entries.length) return;
    if (onImport({ fileName: preview.fileName, entries: preview.entries, importedAt: new Date().toISOString() })) {
      setPreview(null);
      setPage(0);
      setQuery("");
    }
  }

  return <>
    <PageHeading title="Collection">Browse the cards you own in MTG Arena.</PageHeading>
    <section className="panel section-panel">
      <div className="section-heading"><h2>Import from Tapps</h2></div>
      <p className="muted">Choose the collection CSV that Tapps exported. Each import replaces the saved collection snapshot.</p>
      <label className="file-button button secondary"><Icon name="upload" size={18}/> Choose Tapps CSV
        <input type="file" accept=".csv,text/csv" onChange={(event) => void chooseFile(event)}/>
      </label>
      {issue && <p className="inline-error" role="alert">{issue}</p>}
      {preview && previewTotals && <div className="preview-box" aria-live="polite">
        <strong>{preview.fileName}</strong>
        <p>{previewTotals.copies.toLocaleString()} copies · {previewTotals.names.toLocaleString()} unique card names · {preview.sourceRows.toLocaleString()} source rows</p>
        {preview.issueCount > 0 && <div className="inline-error"><strong>{preview.issueCount} invalid {preview.issueCount === 1 ? "row" : "rows"}</strong>
          <ul>{preview.issues.map((message) => <li key={message}>{message}</li>)}</ul>
          <p>Correct the source rows and choose the file again.</p></div>}
        {preview.entries.length === 0 && !preview.issueCount && <p className="inline-error">This export contains no owned copies.</p>}
        <div className="actions"><button className="button primary" disabled={!!preview.issueCount || !preview.entries.length} onClick={saveImport}>
          {collection ? "Replace collection" : "Import collection"}</button>
          <button className="button secondary" onClick={() => setPreview(null)}>Cancel</button></div>
      </div>}
    </section>
    <section className="panel section-panel">
      <div className="section-heading"><h2>Owned cards</h2><span className="muted">{totals.copies.toLocaleString()} copies</span></div>
      {collection ? <>
        <p className="muted import-date">Imported {dateLabel(collection.importedAt)} · {collection.fileName}</p>
        <label className="search-field"><Icon name="search" size={18}/><input type="search" aria-label="Search cards or editions"
          placeholder="Search cards or editions" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }}/></label>
        {filtered.length ? <>
          <div className="table-wrap"><table><thead><tr><th>Card</th><th>Edition</th><th>Copies</th></tr></thead>
            <tbody>{filtered.slice(page * pageSize, (page + 1) * pageSize).map((entry, index) => <tr key={page * pageSize + index}>
              <th scope="row">{entry.name}{entry.foil && <small> · {entry.foil}</small>}</th><td>{entry.edition}</td><td>{entry.count}</td>
            </tr>)}</tbody></table></div>
          <div className="pagination"><span>{page * pageSize + 1}–{Math.min((page + 1) * pageSize, filtered.length)} of {filtered.length.toLocaleString()} rows</span>
            <button className="button small secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <button className="button small secondary" disabled={(page + 1) * pageSize >= filtered.length} onClick={() => setPage(page + 1)}>Next</button></div>
        </> : <Empty icon="search" title="No matching cards"/>}
      </> : <Empty icon="cards" title="Your collection is empty">Import a Tapps export to browse your owned cards.</Empty>}
    </section>
  </>;
}
