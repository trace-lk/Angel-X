import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";

export const MultiSelectDropdown = ({
  label,
  options,
  value = [],
  onChange,
  placeholder = "Select one or more",
  error,
  required = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);
  const optionValue = (option) => typeof option === "string" ? option : option.value;
  const optionLabel = (option) => typeof option === "string" ? option : option.label;
  const filteredOptions = options.filter((option) =>
    `${optionLabel(option)} ${optionValue(option)}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  useEffect(() => {
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  const toggleOption = (option) => {
    onChange(value.includes(option)
      ? value.filter((item) => item !== option)
      : [...value, option]);
  };

  return (
    <div className="w-full" ref={containerRef}>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-danger-600"> *</span>}
      </label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-10 w-full items-center justify-between rounded-lg border bg-white px-3 py-2 text-left text-sm outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-100 ${error ? "border-danger-500" : "border-slate-300"}`}
      >
        <span className={value.length ? "text-slate-900" : "text-slate-400"}>
          {value.length ? `${value.length} selected` : placeholder}
        </span>
        <ChevronDown className="size-4 text-slate-400"/>
      </button>
      {open && (
        <div className="relative z-20">
          <div className="absolute mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-2 shadow-lg">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search options..."
              aria-label={`Search ${label}`}
              className="mb-2 h-9 w-full rounded-md border border-slate-200 px-2.5 text-sm outline-none focus:border-primary-500"
            />
            <div role="listbox" aria-multiselectable="true" className="space-y-1">
              {filteredOptions.map((option) => {
                const valueKey = optionValue(option);
                const selected = value.includes(valueKey);
                return (
                  <button
                    key={valueKey}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => toggleOption(valueKey)}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-primary-50"
                  >
                    {optionLabel(option)}
                    {selected && <Check className="size-4 text-primary-700"/>}
                  </button>
                );
              })}
              {filteredOptions.length === 0 && (
                <p className="px-2.5 py-3 text-sm text-slate-400">No matching options</p>
              )}
            </div>
          </div>
        </div>
      )}
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((item) => (
            <span key={item} className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-800">
              {item}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => toggleOption(item)}
                className="rounded-full hover:text-primary-950"
              >
                <X className="size-3"/>
              </button>
            </span>
          ))}
        </div>
      )}
      {error && <p className="mt-1 text-xs text-danger-600">{error}</p>}
    </div>
  );
};
