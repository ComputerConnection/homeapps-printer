import { useState, useEffect } from "react";
import { getFaxLog, getFaxConfig } from "../lib/commands";
import type { FaxLogEntry, FaxConfig } from "../lib/types";

export function FaxPage() {
  const [log, setLog] = useState<FaxLogEntry[]>([]);
  const [config, setConfig] = useState<FaxConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([getFaxLog(), getFaxConfig()])
      .then(([logRes, configRes]) => {
        if (logRes.status === "fulfilled") setLog(logRes.value);
        if (configRes.status === "fulfilled") setConfig(configRes.value);
        if (logRes.status === "rejected" && configRes.status === "rejected") {
          setError("Unable to retrieve fax data");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold">Fax</h2>
        <p className="text-text-muted text-sm mt-0.5">Activity log and configuration</p>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Fax Config */}
      {config && (
        <div className="bg-surface-card/50 rounded-xl border border-border p-5">
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Configuration</h3>
          <div className="grid grid-cols-2 gap-3">
            <ConfigItem label="Fax Number" value={config.fax_number || "Not set"} />
            <ConfigItem label="Auto Answer" value={config.auto_answer ? "On" : "Off"} />
            <ConfigItem label="Rings to Answer" value={String(config.rings_to_answer)} />
            <ConfigItem label="Error Correction" value={config.error_correction ? "On" : "Off"} />
            <ConfigItem label="Speed" value={config.speed} />
            <ConfigItem label="Header Name" value={config.header_name || "Not set"} />
          </div>
        </div>
      )}

      {/* Activity Log */}
      <div className="bg-surface-card/50 rounded-xl border border-border p-5">
        <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">
          Activity Log ({log.length} entries)
        </h3>
        {log.length === 0 ? (
          <p className="text-text-muted text-sm py-4 text-center">No fax activity</p>
        ) : (
          <div className="space-y-2">
            {log.map((entry, i) => (
              <div key={i} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      entry.direction === "sent"
                        ? "bg-accent/20 text-accent"
                        : "bg-success/20 text-success"
                    }`}>
                      {entry.direction}
                    </span>
                    <span className="text-sm font-medium">{entry.fax_number || entry.caller_id || "Unknown"}</span>
                  </div>
                  <div className="flex gap-3 mt-0.5 text-xs text-text-muted">
                    {entry.timestamp && <span>{entry.timestamp}</span>}
                    {entry.pages > 0 && <span>{entry.pages} pages</span>}
                    {entry.duration && <span>{entry.duration}</span>}
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  entry.result.toLowerCase().includes("success")
                    ? "bg-success/20 text-success"
                    : "bg-danger/20 text-danger"
                }`}>
                  {entry.result}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-1.5">
      <p className="text-xs text-text-muted">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
