import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from './ui/chart.tsx';

export type DataPoint = {
  key: string;
  value: number;
  /** Tên đầy đủ, hiện khi chỉ vào và trong bảng số. */
  name: string;
  /** Tên ngắn dưới trục. */
  tick: string;
};

type DataChartProps = {
  /** Tên của biểu đồ cho trình đọc màn hình. */
  caption: string;
  unit: string;
  points: DataPoint[];
  /** Đường cho số liệu liên tục theo ngày, cột cho số đếm theo từng kỳ. */
  shape: 'area' | 'bar';
};

/** Bảng số cho trình đọc màn hình, vì hình vẽ không có chữ. */
const HiddenTable = ({ caption, unit, points }: Omit<DataChartProps, 'shape'>) => (
  <table className="sr-only">
    <caption>{caption}</caption>
    <tbody>
      {points.map(({ key, name, value }) => (
        <tr key={key}>
          <th scope="row">{name}</th>
          <td>
            {value} {unit}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const nameOf = (payload: readonly { payload?: unknown }[]) =>
  (payload[0]?.payload as DataPoint | undefined)?.name;

/** Biểu đồ của shadcn (vẽ bằng recharts), kèm bảng số ẩn. */
export function DataChart({ caption, unit, points, shape }: DataChartProps) {
  const Chart = shape === 'area' ? AreaChart : BarChart;
  const color = 'var(--color-value)';
  return (
    <>
      <ChartContainer
        aria-hidden
        config={{ value: { label: unit, color: 'var(--primary)' } }}
        className="aspect-auto h-56 w-full"
      >
        <Chart
          data={points}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <defs>
            <linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="tick" tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} />
          <YAxis
            width={32}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickCount={4}
            // Chưa có số liệu thì trục vẫn có mốc 0 và 4, không dính thành một đường.
            domain={[0, (most: number) => Math.max(4, most)]}
          />
          <ChartTooltip
            content={<ChartTooltipContent labelFormatter={(_label, payload) => nameOf(payload)} />}
          />
          {shape === 'area' ? (
            <Area
              dataKey="value"
              type="monotone"
              stroke={color}
              strokeWidth={2}
              fill="url(#area-fill)"
            />
          ) : (
            <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} />
          )}
        </Chart>
      </ChartContainer>
      <HiddenTable caption={caption} unit={unit} points={points} />
    </>
  );
}
