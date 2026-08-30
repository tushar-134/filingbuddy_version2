import React from "react";
import { CalendarDays } from "lucide-react";

export function displayToApiDate(value) {
  if (!value) return "";
  const str = String(value).trim();
  const matchDisplay = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchDisplay) {
    const [, day, month, year] = matchDisplay;
    return `${year}-${month}-${day}`;
  }
  const matchIso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchIso) {
    return matchIso[0];
  }
  return "";
}

export function apiToDisplayDate(value) {
  if (!value) return "";
  const str = String(value).trim();
  const matchIso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchIso) {
    const [, year, month, day] = matchIso;
    return `${day}/${month}/${year}`;
  }
  const matchDisplay = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchDisplay) {
    return str;
  }
  return str;
}

export default function DatePickerInput({
  value = "",
  onChange,
  placeholder = "dd/mm/yyyy",
  className = "input",
  disabled = false,
  readOnly = false,
  id,
  style,
  ...props
}) {
  const apiIso = displayToApiDate(value);

  const handleNativeChange = (e) => {
    const selectedIso = e.target.value;
    if (selectedIso && onChange) {
      const displayVal = apiToDisplayDate(selectedIso);
      onChange({
        target: {
          id,
          name: props.name || id,
          value: displayVal,
        },
      });
    }
  };

  return (
    <div className="relative flex items-center w-full">
      <input
        id={id}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        readOnly={readOnly}
        className={`${className} pr-9`}
        style={style}
        {...props}
      />
      {!readOnly && !disabled && (
        <div className="absolute right-0 top-0 bottom-0 w-9 flex items-center justify-center z-10 overflow-hidden">
          <CalendarDays size={16} className="text-slate-400 pointer-events-none" />
          <input
            type="date"
            value={apiIso}
            onChange={handleNativeChange}
            tabIndex={-1}
            aria-label="Choose date from calendar"
            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer border-0 p-0 m-0"
            onClick={(e) => {
              try {
                if (typeof e.target.showPicker === "function") {
                  e.target.showPicker();
                }
              } catch (err) {}
            }}
          />
        </div>
      )}
    </div>
  );
}
