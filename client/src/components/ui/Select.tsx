import { ChevronDownIcon } from './Icons';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  className?: string;
}

/** Labelled native select, styled for the dark dashboard header. */
export function Select({ id, label, value, options, onChange, className = 'w-56' }: SelectProps) {
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="whitespace-nowrap text-sm font-medium text-slate-300">
        {label}
      </label>
      <div className={`relative ${className}`}>
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full cursor-pointer appearance-none rounded-lg bg-white/10 py-2 pl-3.5 pr-9 text-sm font-medium text-white shadow-sm ring-1 ring-inset ring-white/15 backdrop-blur transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} className="text-slate-900">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" />
      </div>
    </div>
  );
}
