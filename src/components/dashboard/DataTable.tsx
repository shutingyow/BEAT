import type { DashboardTable } from "@/lib/data/types";

type DataTableProps = DashboardTable;

export default function DataTable({ title, subtitle, columns, rows }: DataTableProps) {
  return (
    <section className="pulse-card overflow-hidden">
      <div className="border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <h3 className="pulse-section-title text-base sm:text-lg">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-accent-soft/50">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="px-4 py-3 text-left font-semibold text-foreground sm:px-6"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className="border-b border-border last:border-b-0 even:bg-background/60"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className="px-4 py-3 text-foreground sm:px-6"
                  >
                    {row[column.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
