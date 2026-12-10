interface AudioDeviceLabel {
  name: string;
  description: string;
  port_label?: string;
}

/** Prefer the port's nickname. Keep colliding devices distinguishable. */
export function deviceLabels(devices: readonly AudioDeviceLabel[]): Map<string, string> {
  const preferred = devices.map((device) => ({
    ...device,
    label: device.port_label?.trim() || device.description || device.name,
  }));
  const counts = new Map<string, number>();
  for (const { label } of preferred) counts.set(label, (counts.get(label) ?? 0) + 1);

  const byLabel = new Map<string, string[]>();
  for (const { name, description, label } of preferred) {
    const finalLabel = (counts.get(label) ?? 0) > 1 ? description || label : label;
    const matching = byLabel.get(finalLabel) ?? [];
    matching.push(name);
    byLabel.set(finalLabel, matching);
  }

  const labels = new Map<string, string>();
  for (const [label, names] of byLabel) {
    names.sort();
    names.forEach((name, index) => {
      labels.set(name, names.length > 1 ? `${index + 1} · ${label}` : label);
    });
  }
  return labels;
}
