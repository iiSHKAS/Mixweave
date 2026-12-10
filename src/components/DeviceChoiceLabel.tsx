interface DeviceChoiceLabelProps {
  device: { name: string; description: string };
  label?: string;
}

export function DeviceChoiceLabel({ device, label }: Readonly<DeviceChoiceLabelProps>) {
  const description = device.description.trim();
  const primary = label || description || device.name;
  const showDescription = description && primary !== description
    && !primary.endsWith(` · ${description}`);

  return (
    <span className="device-choice-label">
      <span dir="auto">{primary}</span>
      {showDescription && <span className="device-choice-description" dir="auto">{description}</span>}
    </span>
  );
}
