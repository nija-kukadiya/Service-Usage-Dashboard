interface SparklineProps {
  values: (number | null)[];
  color: string;
  width?: number;
  height?: number;
  label: string;
}

/** Tiny trend line. Null values break the line instead of being drawn as zero. */
export function Sparkline({ values, color, width = 96, height = 28, label }: SparklineProps) {
  const known = values.filter((v): v is number => v !== null);
  if (known.length < 2) return null;
  const min = Math.min(...known);
  const max = Math.max(...known);
  const pad = 2;
  const x = (i: number) => pad + (i * (width - pad * 2)) / (values.length - 1);
  const y = (v: number) => height - pad - (max === min ? 0.5 : (v - min) / (max - min)) * (height - pad * 2);

  const segments: string[] = [];
  let current: string[] = [];
  values.forEach((v, i) => {
    if (v === null) {
      if (current.length) segments.push(current.join(' '));
      current = [];
    } else {
      current.push(`${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    }
  });
  if (current.length) segments.push(current.join(' '));

  return (
    <svg width={width} height={height} role="img" aria-label={label} className="overflow-visible">
      {segments.map((points, i) => (
        <polyline key={i} points={points} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      ))}
    </svg>
  );
}
