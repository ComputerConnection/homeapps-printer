import { useState, useEffect } from "react";
import { getDeviceInfo, getPowerSettings } from "../lib/commands";
import type { DeviceInfo, PowerSettings } from "../lib/types";

export function SettingsPage() {
  const [device, setDevice] = useState<DeviceInfo | null>(null);
  const [power, setPower] = useState<PowerSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.allSettled([getDeviceInfo(), getPowerSettings()])
      .then(([deviceRes, powerRes]) => {
        if (deviceRes.status === "fulfilled") setDevice(deviceRes.value);
        if (powerRes.status === "fulfilled") setPower(powerRes.value);
        if (deviceRes.status === "rejected" && powerRes.status === "rejected") {
          setError("Unable to retrieve settings");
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold">Settings</h2>
        <p className="text-text-muted text-sm mt-0.5">Device information and configuration</p>
      </div>

      {error && (
        <div className="bg-danger/10 border border-danger/20 text-danger rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Device Info */}
      {device && (
        <div className="bg-surface-card/50 rounded-xl border border-border p-5">
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Device Information</h3>
          <div className="space-y-3">
            <InfoRow label="Model" value={device.model} />
            <InfoRow label="Serial Number" value={device.serial} />
            <InfoRow label="Firmware" value={device.firmware_version || "N/A"} />
            <InfoRow label="Firmware Date" value={device.firmware_date || "N/A"} />
            <InfoRow label="Memory" value={`${device.memory_mb} MB`} />
            <InfoRow label="IP Address" value={device.ip_address} />
            <InfoRow label="MAC Address" value={device.mac_address || "N/A"} />
            <InfoRow label="Hostname" value={device.hostname || "N/A"} />
            <InfoRow label="UUID" value={device.uuid || "N/A"} mono />
          </div>
        </div>
      )}

      {/* Power Settings */}
      {power && (
        <div className="bg-surface-card/50 rounded-xl border border-border p-5">
          <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Power & Quiet Mode</h3>
          <div className="space-y-3">
            <InfoRow label="Quiet Mode" value={power.quiet_mode ? "On" : "Off"} />
            <InfoRow label="Auto Off" value={power.auto_off_minutes > 0 ? `${power.auto_off_minutes} minutes` : "Disabled"} />
            <InfoRow label="Sleep Delay" value={`${power.sleep_delay_minutes} minutes`} />
          </div>
        </div>
      )}

      {/* Print Defaults (static for now) */}
      <div className="bg-surface-card/50 rounded-xl border border-border p-5">
        <h3 className="text-sm font-medium text-text-muted uppercase tracking-wider mb-4">Print Defaults</h3>
        <div className="space-y-3">
          <InfoRow label="CUPS Printer" value="HP_Smart_Tank_7600_series_8A9450" mono />
          <InfoRow label="Default Quality" value="Normal" />
          <InfoRow label="Default Duplex" value="Off" />
          <InfoRow label="Duplex Binding" value="Long Edge" />
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
      <span className="text-sm text-text-secondary">{label}</span>
      <span className={`text-sm font-medium ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}
