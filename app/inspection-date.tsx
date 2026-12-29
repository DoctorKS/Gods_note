"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { bangkokDate, inspectionDateText, isCaseDate, parseInspectionDate, thaiMonthTitle } from "../lib/models";

const weekdays = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const monthNames = Array.from({ length: 12 }, (_, index) => thaiMonthTitle(`2026-${String(index + 1).padStart(2, "0")}`).split(" ")[0]);
const monthStart = (month: string) => new Date(`${month}-01T00:00:00Z`);
function shiftMonth(month: string, offset: number) {
  const date = monthStart(month);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}

export function InspectionDate({ value, onChange, required, disabled }: {
  value: string | null;
  onChange: (value: string | null) => void;
  required?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => (value && isCaseDate(value) ? value : bangkokDate()).slice(0, 7));
  const [focusDay, setFocusDay] = useState("");
  const today = bangkokDate();
  const first = monthStart(view);
  const year = first.getUTCFullYear();
  const monthIndex = first.getUTCMonth();
  const years = [...new Set([year + 543, ...Array.from({ length: 201 }, (_, index) => 2400 + index)])].sort((a, b) => b - a);
  const days = Array.from({ length: 42 }, (_, index) => {
    const date = monthStart(view);
    date.setUTCDate(index - first.getUTCDay() + 1);
    return date.getUTCMonth() === monthIndex ? date.toISOString().slice(0, 10) : null;
  });
  const tabDay = days.includes(focusDay) ? focusDay : days.includes(value) ? value : days.find(Boolean);

  useEffect(() => {
    input.current?.setCustomValidity(value && !isCaseDate(value) ? "กรอกวันที่ตรวจเป็นวัน/เดือน/ปี พ.ศ. ให้ถูกต้อง" : "");
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (open && focusDay) panel.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDay}"]`)?.focus();
  }, [open, focusDay]);

  function choose(date: string | null) {
    onChange(date);
    setOpen(false);
    trigger.current?.focus();
  }

  function navigateDay(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9456) return;
    const next = date.toISOString().slice(0, 10);
    setView(next.slice(0, 7));
    setFocusDay(next);
  }

  return <div ref={root} className="inspection-date-field" onBlur={(event) => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={(event) => {
    if (open && event.key === "Escape") {
      event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus();
    }
  }}>
    <label htmlFor={id}>วันที่ตรวจ</label>
    <div className="inspection-date-input">
      <input ref={input} id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/พ.ศ."
        aria-describedby={`${id}-help`} pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxLength={10}
        value={inspectionDateText(value)} required={required} disabled={disabled}
        onChange={(event) => {
          let text = event.target.value;
          if (/^[\d/]*$/.test(text)) {
            const digits = text.replace(/\//g, "").slice(0, 8);
            text = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
          }
          onChange(parseInspectionDate(text) ?? (text || null));
        }} />
      <button ref={trigger} type="button" className="inspection-calendar" aria-label="เลือกวันที่ตรวจจากปฏิทิน พ.ศ."
        aria-haspopup="dialog" aria-expanded={open} aria-controls={`${id}-calendar`} disabled={disabled}
        onClick={() => {
          const selected = value && isCaseDate(value) ? value : today;
          setView(selected.slice(0, 7)); setFocusDay(selected); setOpen(!open);
        }}><CalendarDays size={18} /></button>
    </div>
    <small id={`${id}-help`} className="muted">วัน/เดือน/ปี พ.ศ. เช่น 30/12/2569</small>
    {open && !disabled && <div ref={panel} id={`${id}-calendar`} className="inspection-calendar-panel" role="dialog" aria-label="ปฏิทินวันที่ตรวจ พ.ศ.">
      <div className="inspection-calendar-heading">
        <button type="button" className="icon-button" aria-label="เดือนก่อนหน้า" disabled={view === "0001-01"} onClick={() => setView(shiftMonth(view, -1))}><ChevronLeft size={17} /></button>
        <select aria-label="เดือนในปฏิทิน" value={monthIndex} onChange={(event) => setView(`${String(year).padStart(4, "0")}-${String(Number(event.target.value) + 1).padStart(2, "0")}`)}>
          {monthNames.map((name, index) => <option key={name} value={index}>{name}</option>)}
        </select>
        <select aria-label="ปี พ.ศ. ในปฏิทิน" value={year + 543} onChange={(event) => setView(`${String(Number(event.target.value) - 543).padStart(4, "0")}-${String(monthIndex + 1).padStart(2, "0")}`)}>
          {years.map((buddhist) => <option key={buddhist} value={buddhist}>{buddhist}</option>)}
        </select>
        <button type="button" className="icon-button" aria-label="เดือนถัดไป" disabled={view === "9456-12"} onClick={() => setView(shiftMonth(view, 1))}><ChevronRight size={17} /></button>
      </div>
      <table aria-label={thaiMonthTitle(view)}>
        <thead><tr>{weekdays.map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead>
        <tbody>{Array.from({ length: 6 }, (_, row) => <tr key={row}>{days.slice(row * 7, row * 7 + 7).map((day, column) => <td key={column}>
          {day && <button type="button" data-date={day} tabIndex={day === tabDay ? 0 : -1} aria-label={`${inspectionDateText(day)} พ.ศ.`}
            aria-pressed={day === value} aria-current={day === today ? "date" : undefined}
            onKeyDown={(event) => navigateDay(event, day)} onClick={() => choose(day)}>{Number(day.slice(8))}</button>}
        </td>)}</tr>)}</tbody>
      </table>
      <div className="inspection-calendar-actions">
        <button type="button" onClick={() => choose(today)}>วันนี้</button>
        <button type="button" onClick={() => choose(null)}>ล้างวันที่</button>
      </div>
    </div>}
  </div>;
}
