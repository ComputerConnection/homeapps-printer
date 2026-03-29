import { useState, useMemo } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { useScan } from "../hooks/useScan";
import type { ScanOptions } from "../lib/types";

export function ScanPage() {
  const { capabilities, scanning, scanData, error, progress, executeScan, setScanData } = useScan();
  const [source, setSource] = useState("Flatbed");
  const [resolution, setResolution] = useState(300);
  const [colorMode, setColorMode] = useState("Color");
  const [format, setFormat] = useState("application/pdf");
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);

  const resolutions = useMemo(() => {
    if (!capabilities) return [75, 100, 150, 200, 300];
    return source === "Flatbed"
      ? capabilities.flatbed_resolutions
      : capabilities.adf_resolutions;
  }, [capabilities, source]);

  const handleScan = () => {
    const options: ScanOptions = {
      source,
      resolution,
      color_mode: colorMode,
      format,
      brightness,
      contrast,
    };
    executeScan(options);
  };

  const handleSave = async () => {
    if (!scanData) return;
    const ext = format.includes("pdf") ? "pdf" : "jpg";
    const path = await save({
      filters: [{ name: `${ext.toUpperCase()} file`, extensions: [ext] }],
      defaultPath: `scan.${ext}`,
    });
    if (path) {
      // Write bytes via Tauri command
      const { invoke } = await import("@tauri-apps/api/core");
      await invoke("save_scan_file", {
        path,
        data: Array.from(scanData),
      });
    }
  };

  const previewUrl = useMemo(() => {
    if (!scanData) return null;
    const blob = new Blob([scanData.buffer as ArrayBuffer], {
      type: format.includes("pdf") ? "application/pdf" : "image/jpeg",
    });
    return URL.createObjectURL(blob);
  }, [scanData, format]);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">Scan</h2>
        <p className="text-text-muted text-sm mt-0.5">Scan documents and photos</p>
      </div>

      <div className="bg-surface-card/50 rounded-xl border border-border p-5 space-y-4">
        <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider">Scan Options</h3>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-text-secondary mb-1">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              <option value="Flatbed">Flatbed</option>
              <option value="Adf">ADF (Auto Document Feeder)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Resolution (DPI)</label>
            <select
              value={resolution}
              onChange={(e) => setResolution(Number(e.target.value))}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              {resolutions.map((r) => (
                <option key={r} value={r}>{r} DPI</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Color Mode</label>
            <select
              value={colorMode}
              onChange={(e) => setColorMode(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              <option value="Color">Color</option>
              <option value="Grayscale8">Grayscale</option>
              <option value="BlackAndWhite1">Black & White</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-white/5 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-accent"
            >
              <option value="application/pdf">PDF</option>
              <option value="image/jpeg">JPEG</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-text-secondary">Brightness</span>
              <span className="text-text-muted font-mono">{brightness}</span>
            </div>
            <input
              type="range"
              min={-1000}
              max={1000}
              step={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="text-text-secondary">Contrast</span>
              <span className="text-text-muted font-mono">{contrast}</span>
            </div>
            <input
              type="range"
              min={-1000}
              max={1000}
              step={100}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>
        </div>
      </div>

      <button
        onClick={handleScan}
        disabled={scanning}
        className="w-full py-3 bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-sm font-medium transition-colors"
      >
        {scanning ? progress || "Scanning..." : "Start Scan"}
      </button>

      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Preview */}
      {scanData && previewUrl && (
        <div className="bg-surface-card/50 rounded-xl border border-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider">Preview</h3>
            <div className="flex gap-2">
              <button
                onClick={handleSave}
                className="px-4 py-2 text-sm bg-success/20 hover:bg-success/30 text-success rounded-lg transition-colors"
              >
                Save File
              </button>
              <button
                onClick={() => setScanData(null)}
                className="px-4 py-2 text-sm bg-white/5 hover:bg-white/10 text-text-secondary rounded-lg transition-colors"
              >
                Discard
              </button>
            </div>
          </div>
          {format.includes("jpeg") ? (
            <img src={previewUrl} alt="Scan preview" className="max-w-full rounded-lg border border-border" />
          ) : (
            <div className="bg-white/5 rounded-lg p-8 text-center">
              <svg className="w-12 h-12 mx-auto text-text-muted mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <p className="text-sm text-text-muted">PDF scanned — {(scanData.length / 1024).toFixed(0)} KB</p>
              <p className="text-xs text-text-muted mt-1">Click "Save File" to save to disk</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
