import { usePrinterStatus } from "../hooks/usePrinterStatus";
import type { ConsumableInfo } from "../lib/types";

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    idle: "bg-success/20 text-success",
    processing: "bg-accent/20 text-accent",
    error: "bg-danger/20 text-danger",
    offline: "bg-text-muted/20 text-text-muted",
  };
  const cls = colors[status] ?? colors.offline;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${cls}`}>
      <span className="w-2 h-2 rounded-full bg-current" />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function inkColor(color: string): string {
  const c = color.toLowerCase();
  if (c.includes("cyan") && c.includes("magenta")) return "bg-gradient-to-r from-ink-cyan via-ink-magenta to-ink-yellow";
  if (c.includes("cyan")) return "bg-ink-cyan";
  if (c.includes("magenta")) return "bg-ink-magenta";
  if (c.includes("yellow")) return "bg-ink-yellow";
  if (c.includes("black")) return "bg-ink-black";
  return "bg-text-muted";
}

function InkGauge({ item }: { item: ConsumableInfo }) {
  if (item.level_pct < 0) return null;
  const label = item.label || item.color;
  const low = item.level_pct < 15;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span className="text-text-secondary">{label}</span>
        <span className={low ? "text-danger font-medium" : "text-text-primary font-medium"}>
          {item.level_pct}%
        </span>
      </div>
      <div className="h-3 rounded-full bg-white/5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${inkColor(item.color)}`}
          style={{ width: `${item.level_pct}%` }}
        />
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { status, consumables, usage, media, loading, error, refresh } = usePrinterStatus();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Dashboard</h2>
          <p className="text-text-muted text-sm mt-0.5">Printer status at a glance</p>
        </div>
        <button
          onClick={refresh}
          className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Status Card */}
      <div className="bg-surface-card/50 rounded-xl border border-border p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider">Printer Status</h3>
            <p className="text-lg font-semibold mt-1">HP Smart Tank 7600</p>
          </div>
          <StatusBadge status={status?.status ?? "offline"} />
        </div>
        {status?.alerts && status.alerts.length > 0 && (
          <div className="mt-4 space-y-2">
            {status.alerts.map((a, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-warning">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                {a.description || a.code} ({a.severity})
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ink Levels */}
      {consumables && consumables.consumables.length > 0 && (
        <div className="bg-surface-card/50 rounded-xl border border-border p-5">
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Ink Levels</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {consumables.consumables.map((c, i) => (
              <InkGauge key={i} item={c} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Usage Stats */}
        {usage && (
          <div className="bg-surface-card/50 rounded-xl border border-border p-5">
            <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Usage Statistics</h3>
            <div className="space-y-3">
              <Stat label="Total Prints" value={usage.total_impressions.toLocaleString()} />
              <Stat label="Color Prints" value={usage.color_impressions.toLocaleString()} />
              <Stat label="Mono Prints" value={usage.mono_impressions.toLocaleString()} />
              <Stat label="Duplex Sheets" value={usage.duplex_sheets.toLocaleString()} />
              <Stat label="Scans (Flatbed)" value={usage.scan_flatbed_count.toLocaleString()} />
              <Stat label="Scans (ADF)" value={usage.scan_adf_count.toLocaleString()} />
              <Stat label="Copies" value={usage.copy_count.toLocaleString()} />
              <Stat label="Faxes Sent" value={usage.fax_send_count.toLocaleString()} />
              <Stat label="Paper Jams" value={usage.jam_events.toLocaleString()} />
            </div>
          </div>
        )}

        {/* Paper Tray */}
        {media && (
          <div className="bg-surface-card/50 rounded-xl border border-border p-5">
            <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Paper Trays</h3>
            {media.trays.length === 0 ? (
              <p className="text-text-muted text-sm">No tray information available</p>
            ) : (
              <div className="space-y-3">
                {media.trays.map((t, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="text-sm font-medium">{t.tray_id || `Tray ${i + 1}`}</p>
                      <p className="text-xs text-text-muted">{t.media_size} — {t.media_type || "Plain"}</p>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      t.state === "loaded" ? "bg-success/20 text-success" :
                      t.state === "empty" ? "bg-danger/20 text-danger" :
                      "bg-text-muted/20 text-text-muted"
                    }`}>
                      {t.state}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className="text-sm font-mono font-medium">{value}</span>
    </div>
  );
}
