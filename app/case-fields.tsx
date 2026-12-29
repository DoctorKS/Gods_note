"use client";

import { useId } from "react";
import { CASE_TYPES, type CaseDetails, type CaseType } from "../lib/models";
import { InspectionDate } from "./inspection-date";

export function CaseFields({ details, onChange, disabled, required }: {
  details: CaseDetails;
  onChange: (details: CaseDetails) => void;
  disabled?: boolean;
  required?: boolean;
}) {
  const id = useId();

  return <div className="case-fields">
    <InspectionDate value={details.caseDate} required={required} disabled={disabled}
      onChange={(caseDate) => onChange({ ...details, caseDate })} />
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
