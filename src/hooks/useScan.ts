import { useState, useEffect } from "react";
import {
  getScannerCapabilities,
  startScan,
  getScanDocument,
} from "../lib/commands";
import type { ScannerCapabilities, ScanOptions } from "../lib/types";

export function useScan() {
  const [capabilities, setCapabilities] =
    useState<ScannerCapabilities | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanData, setScanData] = useState<Uint8Array | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState("");

  useEffect(() => {
    getScannerCapabilities()
      .then(setCapabilities)
      .catch((e) => setError(String(e)));
  }, []);

  const executeScan = async (options: ScanOptions) => {
    setScanning(true);
    setScanData(null);
    setError(null);
    setProgress("Starting scan...");
    try {
      const jobUrl = await startScan(options);
      setProgress("Scanning in progress...");
      const bytes = await getScanDocument(jobUrl);
      setScanData(new Uint8Array(bytes));
      setProgress("Scan complete!");
    } catch (e) {
      setError(String(e));
      setProgress("");
    } finally {
      setScanning(false);
    }
  };

  return { capabilities, scanning, scanData, error, progress, executeScan, setScanData };
}
