import { useState, useEffect, useCallback } from "react";
import { getJobs, cancelJob } from "../lib/commands";
import type { PrintJob } from "../lib/types";
import { REFRESH_INTERVAL } from "../lib/constants";

function jobStateBadge(state: string) {
  const s = state.toLowerCase();
  if (s.includes("process")) return "bg-accent/20 text-accent";
  if (s.includes("complete")) return "bg-success/20 text-success";
  if (s.includes("cancel")) return "bg-warning/20 text-warning";
  if (s.includes("abort")) return "bg-danger/20 text-danger";
  return "bg-text-muted/20 text-text-muted";
}

export function JobQueuePage() {
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  const refresh = useCallback(async () => {
    try {
      const j = await getJobs();
      setJobs(j);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [refresh]);

  const handleCancel = async (jobUrl: string) => {
    try {
      await cancelJob(jobUrl);
      refresh();
    } catch (e) {
      setError(String(e));
    }
  };

  const filtered = jobs.filter((j) => {
    if (filter === "all") return true;
    return j.job_state.toLowerCase().includes(filter);
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Job Queue</h2>
          <p className="text-text-muted text-sm mt-0.5">{jobs.length} total jobs</p>
        </div>
        <button
          onClick={refresh}
          className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {["all", "process", "complete", "cancel", "abort"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
              filter === f ? "bg-accent text-white" : "bg-white/5 text-text-secondary hover:bg-white/10"
            }`}
          >
            {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1) + "ing"}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin w-8 h-8 border-2 border-accent border-t-transparent rounded-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-12 h-12 mx-auto text-text-muted mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-text-muted text-sm">No jobs found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((job, i) => (
            <div key={i} className="bg-surface-card/50 rounded-xl border border-border p-4 flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <p className="text-sm font-medium truncate">{job.job_name || "Untitled Job"}</p>
                  <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${jobStateBadge(job.job_state)}`}>
                    {job.job_state}
                  </span>
                </div>
                <div className="flex gap-4 mt-1 text-xs text-text-muted">
                  {job.pages_total > 0 && (
                    <span>{job.pages_completed}/{job.pages_total} pages</span>
                  )}
                  {job.impressions > 0 && (
                    <span>{job.impressions} impressions</span>
                  )}
                  {job.job_source && <span>{job.job_source}</span>}
                </div>
              </div>
              {job.job_state.toLowerCase().includes("process") && job.job_url && (
                <button
                  onClick={() => handleCancel(job.job_url)}
                  className="ml-4 px-3 py-1.5 text-xs bg-danger/20 hover:bg-danger/30 text-danger rounded-lg transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
