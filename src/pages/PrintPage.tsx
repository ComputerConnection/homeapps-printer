import { useState, useCallback } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { usePrintOptions } from "../hooks/usePrintOptions";
import type { PrintOptions } from "../lib/types";

export function PrintPage() {
  const { capabilities, printing, result, error, submitPrint } = usePrintOptions();
  const [filePath, setFilePath] = useState("");
  const [copies, setCopies] = useState(1);
  const [quality, setQuality] = useState("Normal");
  const [duplex, setDuplex] = useState(false);
  const [orientation, setOrientation] = useState("portrait");
  const [borderless, setBorderless] = useState(false);
  const [color, setColor] = useState(true);
  const [mediaSize, setMediaSize] = useState("Letter");
  const [dragOver, setDragOver] = useState(false);

  const pickFile = useCallback(async () => {
    const selected = await open({
      multiple: false,
      filters: [
        { name: "Printable", extensions: ["pdf", "png", "jpg", "jpeg", "txt"] },
      ],
    });
    if (selected) {
      setFilePath(selected as string);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      // In Tauri, we need the file path from the drop event
      const file = files[0];
      // @ts-expect-error -- Tauri injects path on file objects
      const path = file.path || file.name;
      setFilePath(path);
    }
  }, []);

  const handleSubmit = () => {
    if (!filePath) return;
    const options: PrintOptions = {
      file_path: filePath,
      copies,
      quality,
      duplex,
      orientation,
      borderless,
      color,
      media_size: mediaSize,
    };
    submitPrint(options);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">Print</h2>
        <p className="text-text-muted text-sm mt-0.5">Send files to your printer</p>
      </div>

      {/* Drop Zone */}
      <div
        onClick={pickFile}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
          dragOver ? "border-accent bg-accent/5" :
          filePath ? "border-success/50 bg-success/5" :
          "border-border hover:border-text-muted"
        }`}
      >
        {filePath ? (
          <div>
            <svg className="w-10 h-10 mx-auto text-success mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm font-medium text-text-primary">{filePath.split("/").pop()}</p>
            <p className="text-xs text-text-muted mt-1">Click to change file</p>
          </div>
        ) : (
          <div>
            <svg className="w-10 h-10 mx-auto text-text-muted mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-sm text-text-secondary">Drop a file here or click to browse</p>
            <p className="text-xs text-text-muted mt-1">PDF, PNG, JPG, TXT</p>
          </div>
        )}
      </div>

      {/* Print Options */}
      <div className="bg-surface-card/50 rounded-xl border border-border p-5 space-y-4">
        <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider">Print Options</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1">Copies</label>
            <input
              type="number"
              min={1}
              max={99}
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value))}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Quality</label>
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              {(capabilities?.qualities ?? ["Draft", "Normal", "Best", "Marvelous"]).map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Paper Size</label>
            <select
              value={mediaSize}
              onChange={(e) => setMediaSize(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              {(capabilities?.media_sizes ?? ["Letter", "A4", "Legal"]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Orientation</label>
            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <Toggle label="Duplex" checked={duplex} onChange={setDuplex} disabled={!capabilities?.duplex_supported} />
          <Toggle label="Borderless" checked={borderless} onChange={setBorderless} disabled={!capabilities?.borderless_supported} />
          <Toggle label="Color" checked={color} onChange={setColor} disabled={!capabilities?.color_supported} />
        </div>
      </div>

      {/* Submit */}
      <button
        onClick={handleSubmit}
        disabled={!filePath || printing}
        className="w-full py-3 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-medium transition-colors"
      >
        {printing ? "Printing..." : "Print"}
      </button>

      {result && (
        <div className="bg-success/10 border border-success/20 text-success rounded-lg px-4 py-3 text-sm">
          {result}
        </div>
      )}
      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}

function Toggle({ label, checked, onChange, disabled }: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-center gap-2 text-sm cursor-pointer ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition-colors ${checked ? "bg-accent" : "bg-white/10"}`}
      >
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${checked ? "translate-x-4" : ""}`} />
      </button>
      <span className="text-text-secondary">{label}</span>
    </label>
  );
}
