import { useId } from 'react';
import { cn } from '@/lib/utils';

interface SparklineProps {
  data: number[];
  className?: string;
  stroke?: string;
  fill?: string;
  height?: number;
  showDot?: boolean;
}

export function Sparkline({
  data,
  className,
  stroke = '#2563EB',
  fill = '#2563EB',
  height = 38,
  showDot = true,
}: SparklineProps) {
  const rawId = useId();
  const gradientId = `spark-${rawId.replace(/[:]/g, '')}`;
  const width = 140;
  const padding = 3;

  if (!data || data.length < 2) {
    return <div className={cn('h-[38px] w-full', className)} />;
  }

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = (width - padding * 2) / (data.length - 1);

  const points = data.map((value, index) => {
    const x = padding + index * step;
    const y = padding + (1 - (value - min) / range) * (height - padding * 2);
    return [x, y] as const;
  });

  const line = points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  const area = `${line} L ${points[points.length - 1][0].toFixed(2)} ${height} L ${points[0][0].toFixed(2)} ${height} Z`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={cn('h-[38px] w-full overflow-visible', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="0.22" />
          <stop offset="100%" stopColor={fill} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {showDot ? (
        <circle cx={last[0]} cy={last[1]} r="2.6" fill={stroke} stroke="white" strokeWidth="1.5" />
      ) : null}
    </svg>
  );
}
