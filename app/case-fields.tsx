"use client";

import { useEffect, useId, useRef } from "react";
import { CalendarDays } from "lucide-react";
import { CASE_TYPES, inspectionDateText, isCaseDate, parseInspectionDate, type CaseDetails, type CaseType } from "../lib/models";

export function CaseFields({ details, onChange, disabled, required }: {
  details: CaseDetails;
  onChange: (details: CaseDetails) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const id = useId();
  const dateInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    dateInput.current?.setCustomValidity(details.caseDate && !isCaseDate(details.caseDate) ? "กรอกวันที่ตรวจในรูปแบบ dd/mm/yyyy ให้ถูกต้อง" : "");
  }, [details.caseDate]);

  return <div className="case-fields">
    <div className="inspection-date-field">
      <label htmlFor={`${id}-date`}>วันที่ตรวจ</label>
      <div className="inspection-date-input">
        <input ref={dateInput} id={`${id}-date`} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy"
          pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}" maxLength={10} value={inspectionDateText(details.caseDate)} required={required} disabled={disabled}
          onChange={(event) => {
            let text = event.target.value;
            if (/^[\d/]*$/.test(text)) {
              const digits = text.replace(/\//g, "").slice(0, 8);
              text = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
            }
            onChange({ ...details, caseDate: parseInspectionDate(text) ?? (text || null) });
          }} />
        <span className="inspection-calendar">
          <CalendarDays size={18} aria-hidden="true" />
          <input type="date" aria-label="เลือกวันที่ตรวจจากปฏิทิน" disabled={disabled}
            value={details.caseDate && isCaseDate(details.caseDate) ? details.caseDate : ""}
            onChange={(event) => onChange({ ...details, caseDate: event.target.value || null })} />
        </span>
      </div>
    </div>
    <div className="case-type-field">
      <label htmlFor={`${id}-type`}>ประเภทเคส</label>
      <div className="case-type-row">
        <select id={`${id}-type`} value={details.caseType ?? ""} required={required} disabled={disabled}
          onChange={(event) => onChange({ ...details, caseType: (event.target.value || null) as CaseType | null })}>
          <option value="">{required ? "เลือกประเภทเคส" : "ยังไม่ระบุ"}</option>
          {CASE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>
        <label className="case-oscc"><input type="checkbox" checked={details.isOscc} disabled={disabled}
          onChange={(event) => onChange({ ...details, isOscc: event.target.checked })} />OSCC</label>
      </div>
    </div>
  </div>;
}
