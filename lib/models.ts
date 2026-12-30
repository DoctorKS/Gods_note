export const MAX_BATCH_IMAGES = 10;
export const MAX_UPLOAD_BYTES = 400_000;
export const MAX_WOUND_BYTES = 200_000;
export const DEFAULT_PAGE_RATIO = 0.75;
export const A4_WIDTH = 1260;
export const A4_HEIGHT = 1782;
export const LAST_BUDDHIST_YEAR = 2600;

const bangkokYear = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", year: "numeric" });
export const buddhistYear = (date = new Date()) => Number(bangkokYear.format(date)) + 543;
export const yearTitle = (year: number) => `พ.ศ. ${year}`;

export const CASE_TYPES = ["OPD", "IPD"] as const;
export type CaseType = typeof CASE_TYPES[number];
export type CaseDetails = { caseDate: string | null; caseType: CaseType | null; isOscc: boolean };

const bangkokDateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });
export function bangkokDate(date = new Date()) {
  const parts = bangkokDateFormat.formatToParts(date);
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)!.value).join("-");
}

const thaiMonthFormat = new Intl.DateTimeFormat("th-TH-u-ca-buddhist-nu-latn", { timeZone: "UTC", month: "long", year: "numeric" });
export const thaiMonthTitle = (month: string) => thaiMonthFormat.format(new Date(`${month}-01T00:00:00Z`));
export const noteMonth = (note: Pick<Note, "caseMonth" | "caseDate">) => note.caseMonth ?? note.caseDate?.slice(0, 7) ?? null;

export function isCaseDate(value: string) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function inspectionDateText(value: string | null) {
  if (!value || !isCaseDate(value)) return value ?? "";
  return `${value.slice(8, 10)}/${value.slice(5, 7)}/${String(Number(value.slice(0, 4)) + 543).padStart(4, "0")}`;
}

export function parseInspectionDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const year = Number(match[3]) - 543;
  if (year < 1) return null;
  const date = `${String(year).padStart(4, "0")}-${match[2]}-${match[1]}`;
  return isCaseDate(date) ? date : null;
}

export function validateCaseDetails(details: Partial<CaseDetails>) {
  if (details.caseDate != null && !isCaseDate(details.caseDate)) throw new Error("กรอกวันที่ตรวจเป็นวัน/เดือน/ปี พ.ศ. ให้ถูกต้อง");
  if (details.caseType != null && !CASE_TYPES.includes(details.caseType)) throw new Error("Choose a valid case type.");
  if (details.isOscc !== undefined && typeof details.isOscc !== "boolean") throw new Error("Choose a valid OSCC setting.");
}

export type Collection = { id: string; title: string; year?: number; trashedAt?: string };

export const YEAR_TABLE_IN_TRASH = "This year's table is in Trash. Restore it to use it again.";

export type Note = {
  id: string;
  collectionId: string;
  title: string;
  createdAt: string;
  cover: string | Blob | null;
  woundCount?: number;
  caseDate?: string | null;
  caseMonth?: string | null;
  caseType?: CaseType | null;
  isOscc?: boolean;
  sample?: number;
};

export class DuplicateNoteNameError extends Error {
  constructor() { super("A document with this name already exists."); }
}

export function noteNameKey(title: string) {
  return title.trim().toLowerCase();
}

export function assertNoteNameAvailable(notes: Note[], title: string, exceptId: string) {
  const key = noteNameKey(title);
  if (notes.some((note) => note.id !== exceptId && noteNameKey(note.title) === key)) {
    throw new DuplicateNoteNameError();
  }
}

export type InkPoint = { x: number; y: number; pressure: number };
export type Stroke = { points: InkPoint[]; color: string; tool: "pen" | "highlighter" | "eraser" };

export type NotePage = {
  id?: string;
  number: number;
  kind: "document" | "wound";
  background: string | Blob | null;
  ratio: number;
  strokes: Stroke[];
};

export type WoundPhoto = { id: string; name: string; image: Blob };

export type NewNote = Pick<Note, "id" | "collectionId" | "title"> & Partial<CaseDetails> & {
  image?: Blob;
  thumbnail?: Blob;
  ratio?: number;
  wounds?: WoundPhoto[];
};

export type Library = { collections: Collection[]; notes: Note[] };

export interface NoteRepository {
  list(): Promise<Library>;
  createCollection(collection: Collection): Promise<Collection>;
  setCollectionTrashed(id: string, trashed: boolean): Promise<Collection>;
  createNote(note: NewNote): Promise<Note>;
  renameNote(id: string, title: string): Promise<void>;
  updateCaseDetails(id: string, details: CaseDetails): Promise<Note>;
  deleteNote(id: string): Promise<void>;
  appendWoundPhotos(id: string, photos: WoundPhoto[]): Promise<number>;
  openNote(id: string): Promise<NotePage[]>;
  deletePage(id: string, page: Pick<NotePage, "id" | "number">): Promise<{ note: Note; pages: NotePage[] }>;
  saveInk(id: string, pageNumber: number, strokes: Stroke[], pageId?: string): Promise<void>;
  imageUrl(path: string): Promise<string>;
}
