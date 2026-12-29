"use client";

import { CASE_TYPES, type CaseDetails, type CaseType } from "../lib/models";

export function CaseFields({ details, onChange, disabled, required }: {
  details: CaseDetails;
  onChange: (details: CaseDetails) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  return <div className="case-fields">
    <label>วันที่เกิดเคส<input type="date" aria-label="วันที่เกิดเคส" value={details.caseDate ?? ""} required={required} disabled={disabled}
      onChange={(event) => onChange({ ...details, caseDate: event.target.value || null })} /></label>
    <label>ประเภทเคส<select aria-label="ประเภทเคส" value={details.caseType ?? ""} required={required} disabled={disabled}
      onChange={(event) => onChange({ ...details, caseType: (event.target.value || null) as CaseType | null })}>
      <option value="">{required ? "เลือกประเภทเคส" : "ยังไม่ระบุ"}</option>
      {CASE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
    </select></label>
  </div>;
}
