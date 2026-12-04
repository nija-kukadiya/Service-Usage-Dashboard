import { XIcon } from '@/components/ui/Icons';
import { Select } from '@/components/ui/Select';
import { ALL_SERVICES } from '@/lib/metrics';

interface ServiceFilterProps {
  services: string[];
  value: string;
  onChange: (service: string) => void;
}

export function ServiceFilter({ services, value, onChange }: ServiceFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        id="service-filter"
        label="Service"
        value={value}
        onChange={onChange}
        options={[{ value: ALL_SERVICES, label: 'All Services' }, ...services.map((s) => ({ value: s, label: s }))]}
      />
      {value !== ALL_SERVICES && (
        <button
          type="button"
          onClick={() => onChange(ALL_SERVICES)}
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-inset ring-white/15 hover:bg-white/20"
        >
          <XIcon className="h-3.5 w-3.5" />
          Clear
        </button>
      )}
    </div>
  );
}
