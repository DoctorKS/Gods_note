"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { buddhistYear, MAX_BATCH_IMAGES, yearTitle, type Library, type Note, type NoteRepository, type WoundPhoto } from "../lib/models";
import { prepareWoundPhoto } from "../lib/scanner";
import { Dialog, MediaImage } from "./ui";

const titleOrder = new Intl.Collator("th", { numeric: true, sensitivity: "base" });

function DocumentAutocomplete({ documents, value, disabled, onChange }: {
  documents: Note[];
  value: string;
  disabled: boolean;
  onChange: (id: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const activeOption = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const matches = documents.filter((note) => value || note.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const active = matches[Math.min(activeIndex, matches.length - 1)];
  const canComplete = (note?: Note) => note && note.title.length > query.length && note.title.toLocaleLowerCase().startsWith(query.toLocaleLowerCase());
  const suggestion = !value && query && (canComplete(active) ? active : documents.find(canComplete));
  const hint = open && suggestion ? suggestion : undefined;

  useEffect(() => { if (open) activeOption.current?.scrollIntoView({ block: "nearest" }); }, [open, active?.id]);

  function choose(note: Note) {
    setQuery(note.title);
    onChange(note.id);
    setOpen(false);
    setActiveIndex(0);
  }

  return <div className="document-autocomplete" onBlur={(event) => {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    const exact = documents.find((note) => note.title.toLocaleLowerCase() === query.toLocaleLowerCase());
    if (exact) choose(exact);
    setOpen(false);
  }}>
    <label htmlFor={id}>Document</label>
    <div className="document-input">
      {hint && <div className="document-completion" aria-hidden="true"><span style={{ transform: `translateX(-${scrollLeft}px)` }}><span className="document-typed">{query}</span>{hint.title.slice(query.length)}</span></div>}
      <input ref={input} id={id} role="combobox" autoComplete="off" spellCheck={false} value={query} disabled={disabled || !documents.length}
        placeholder={documents.length ? "พิมพ์หรือเลือกชื่อเอกสาร" : "ไม่มีเอกสารในตารางนี้"}
        aria-autocomplete="both" aria-expanded={open} aria-controls={`${id}-list`} aria-describedby={`${id}-help`}
        aria-activedescendant={open && active ? `${id}-${active.id}` : undefined}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
        onChange={(event) => { setQuery(event.target.value); onChange(""); setActiveIndex(0); setOpen(true); }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setActiveIndex((index) => !open ? 0 : Math.max(0, Math.min(matches.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
          } else if (event.key === "Enter" && open && active) {
            event.preventDefault(); choose(active);
          } else if (hint && (event.key === "Tab" || (event.key === "ArrowRight" && event.currentTarget.selectionStart === query.length && event.currentTarget.selectionEnd === query.length))) {
            if (event.key === "ArrowRight") event.preventDefault();
            choose(hint);
          } else if (event.key === "Escape" && open) {
            event.preventDefault(); event.stopPropagation(); setOpen(false);
          }
        }} />
    </div>
    {open && <div id={`${id}-list`} className="document-options" role="listbox" aria-label="เอกสารในตารางที่เลือก">
      {matches.map((note) => <button key={note.id} id={`${id}-${note.id}`} type="button" role="option" tabIndex={-1}
        aria-selected={note.id === active?.id} ref={note.id === active?.id ? activeOption : undefined}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => { input.current?.focus(); choose(note); }}>{note.title}</button>)}
      {!matches.length && <p role="status">ไม่พบเอกสารชื่อนี้ในตารางที่เลือก</p>}
    </div>}
    <small id={`${id}-help`} className="muted">เลือกจากรายชื่อ หรือกด → / Tab เพื่อเติมชื่อสีเทา</small>
  </div>;
}

export function WoundPicker({ photos, maxPhotos, repository, disabled, onChange, onBusyChange }: {
  photos: WoundPhoto[];
  maxPhotos: number;
  repository: NoteRepository;
  disabled: boolean;
  onChange: (photos: WoundPhoto[]) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  async function prepare(files: File[]) {
    if (!files.length || disabled) return;
    if (files.length + photos.length > maxPhotos) {
      setError("Choose no more than 10 images per batch, including document scans.");
      return;
    }
    setError("");
    onBusyChange(true);
    try {
      const next = [...photos];
      const failed: string[] = [];
      for (const file of files) {
        try { next.push(await prepareWoundPhoto(file)); }
        catch { failed.push(file.name); }
      }
      if (failed.length) setError(`Could not prepare: ${failed.join(", ")}. Try a JPEG or PNG.`);
      onChange(next);
    } finally {
      onBusyChange(false);
    }
  }

  return <div className="wound-picker">
    <div className="wound-picker-heading">
      <div><h3>Wound photos</h3><p>Each photo is an A4 page of up to 200 KB.</p></div>
      <button className="button secondary" type="button" disabled={disabled || photos.length >= maxPhotos} onClick={() => input.current?.click()}><ImagePlus size={17} /> Add wound photos</button>
    </div>
    <input ref={input} type="file" accept="image/*" multiple className="visually-hidden" tabIndex={-1} aria-label="Choose wound images" onChange={(event) => {
      const files = Array.from(event.target.files ?? []);
      event.target.value = "";
      void prepare(files);
    }} />
    {photos.length > 0 && <ol className="wound-list">
      {photos.map((photo) => <li key={photo.id}>
        <MediaImage source={photo.image} repository={repository} className="wound-thumb" />
        <span title={photo.name}>{photo.name}</span>
        <button type="button" className="icon-button" aria-label={`Remove ${photo.name}`} disabled={disabled}
          onClick={() => onChange(photos.filter(({ id }) => id !== photo.id))}><X size={16} /></button>
      </li>)}
    </ol>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}

export function WoundUpload({ library, repository, destination, targetNote, onClose, onDone }: {
  library: Library;
  repository: NoteRepository;
  destination?: string;
  targetNote?: Note;
  onClose: () => void;
  onDone: (note: Note, pageNumber: number) => void;
}) {
  const [collectionId, setCollectionId] = useState(() => targetNote?.collectionId ?? library.collections.find((group) => group.id === destination)?.id
    ?? library.collections.find((group) => group.year === buddhistYear() || group.title === String(buddhistYear()))?.id
    ?? library.collections[0]?.id ?? "");
  const [noteId, setNoteId] = useState(targetNote?.id ?? "");
  const [photos, setPhotos] = useState<WoundPhoto[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [error, setError] = useState("");
  const collections = [...library.collections].sort((first, second) => titleOrder.compare(first.title, second.title));
  const documents = library.notes.filter((note) => note.collectionId === collectionId).sort((first, second) => titleOrder.compare(first.title, second.title));
  const selected = targetNote ?? documents.find(({ id }) => id === noteId);

  async function save() {
    if (!selected || !photos.length || preparing || saving) return;
    setError("");
    setAttempted(true);
    setSaving(true);
    try {
      const pageNumber = await repository.appendWoundPhotos(selected.id, photos);
      onDone(selected, pageNumber);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add wound photos.");
    } finally {
      setSaving(false);
    }
  }

  return <Dialog title="Upload wound photos" description="Add photos in order after the last page of a document." onClose={onClose} busy={preparing || saving}>
    <div className="form-stack">
      {targetNote ? <p>เอกสารปลายทาง: <strong>{targetNote.title}</strong></p> : <div className="wound-destination">
        <label>พ.ศ.<select aria-label="พ.ศ." value={collectionId} disabled={preparing || attempted} onChange={(event) => { setCollectionId(event.target.value); setNoteId(""); }}>
          {collections.map((group) => <option key={group.id} value={group.id}>{group.year ? yearTitle(group.year) : group.title}</option>)}
        </select></label>
        <DocumentAutocomplete key={collectionId} documents={documents} value={noteId} disabled={preparing || attempted} onChange={setNoteId} />
      </div>}
      <WoundPicker photos={photos} maxPhotos={MAX_BATCH_IMAGES} repository={repository} disabled={preparing || attempted}
        onChange={setPhotos} onBusyChange={setPreparing} />
      {preparing && <p className="muted" role="status">Preparing wound photos…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button className="button secondary" disabled={preparing || saving} onClick={onClose}>Close</button>
        <button className="button primary" disabled={!selected || !photos.length || preparing || saving} onClick={() => void save()}>{saving ? "Saving…" : "Add pages"}</button>
      </div>
    </div>
  </Dialog>;
}
