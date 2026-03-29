import { useState, useEffect } from "react";
import { getPrintCapabilities, printFile } from "../lib/commands";
import type { PrintCapabilities, PrintOptions } from "../lib/types";

export function usePrintOptions() {
  const [capabilities, setCapabilities] = useState<PrintCapabilities | null>(
    null
  );
  const [printing, setPrinting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPrintCapabilities()
      .then(setCapabilities)
      .catch((e) => setError(String(e)));
  }, []);

  const submitPrint = async (options: PrintOptions) => {
    setPrinting(true);
    setResult(null);
    setError(null);
    try {
      const msg = await printFile(options);
      setResult(msg);
    } catch (e) {
      setError(String(e));
    } finally {
      setPrinting(false);
    }
  };

  return { capabilities, printing, result, error, submitPrint };
}
