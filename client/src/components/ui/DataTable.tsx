import type { ReactNode } from 'react';

/** Shared cell styles so every table lines up the same way. */
export const tableCell = {
  base: 'whitespace-nowrap px-4 py-3 text-sm first:pl-5 last:pr-5',
  text: 'whitespace-nowrap px-4 py-3 text-sm first:pl-5 last:pr-5 text-slate-700',
  numeric: 'whitespace-nowrap px-4 py-3 text-sm first:pl-5 last:pr-5 text-slate-700 text-right tabular-nums',
  numericStrong:
    'whitespace-nowrap px-4 py-3 text-sm first:pl-5 last:pr-5 text-right tabular-nums font-semibold text-slate-900',
  strong: 'whitespace-nowrap px-4 py-3 text-sm first:pl-5 last:pr-5 font-semibold text-slate-900',
} as const;

export interface DataTableColumn {
  label: string;
  numeric?: boolean;
}

interface DataTableProps {
  columns: DataTableColumn[];
  children: ReactNode;
  footer?: ReactNode;
  /**
   * Caps the table's height (e.g. "max-h-[28rem]") and scrolls the body inside it.
   * The header row stays pinned to the top and the footer (totals) to the bottom.
   */
  maxHeightClassName?: string;
  /** Accessible name for the scroll region (needed when maxHeightClassName is set). */
  label?: string;
}

// Divider lines are inset shadows rather than borders: borders on sticky table sections scroll away.
const HEADER_LINES = 'shadow-[inset_0_1px_0_var(--color-slate-200),inset_0_-1px_0_var(--color-slate-200)]';
const FOOTER_LINE = 'shadow-[inset_0_1px_0_var(--color-slate-200)]';

/** Scrollable table with a styled header and optional totals footer. Rows are passed as children. */
export function DataTable({ columns, children, footer, maxHeightClassName, label }: DataTableProps) {
  const scrolls = Boolean(maxHeightClassName);
  return (
    <div
      className={scrolls ? `overflow-auto overscroll-contain ${maxHeightClassName}` : 'overflow-x-auto'}
      // A focusable, labelled region so keyboard users can scroll it too.
      {...(scrolls && { tabIndex: 0, role: 'region', 'aria-label': label })}
    >
      <table className="min-w-full">
        <thead className={`bg-slate-50 ${HEADER_LINES} ${scrolls ? 'sticky top-0 z-10' : ''}`}>
          <tr>
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 first:pl-5 last:pr-5 ${
                  column.numeric ? 'text-right' : 'text-left'
                }`}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{children}</tbody>
        {footer && (
          <tfoot className={`bg-slate-50 ${FOOTER_LINE} ${scrolls ? 'sticky bottom-0 z-10' : ''}`}>{footer}</tfoot>
        )}
      </table>
    </div>
  );
}
