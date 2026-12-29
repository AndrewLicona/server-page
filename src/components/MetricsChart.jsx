import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const formatClock = (timestamp) =>
  new Date(timestamp).toLocaleTimeString("es", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export default function MetricsChart({ history }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={history}>
        <defs>
          <linearGradient id="cpuFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7aa7e0" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#7aa7e0" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="ramFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity={0.12} />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#262c35" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="t"
          tickFormatter={formatClock}
          stroke="#94a3b8"
          fontSize={12}
          minTickGap={48}
        />
        <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} width={44} unit="%" />
        <Tooltip
          contentStyle={{
            backgroundColor: "#151a21",
            borderColor: "#334155",
            borderRadius: "0.5rem",
          }}
          labelFormatter={(value) => `Hora: ${formatClock(value)}`}
          formatter={(value, name) => [
            `${Math.round(value)}%`,
            name === "cpu" ? "CPU" : "RAM",
          ]}
        />
        <Area
          type="monotone"
          dataKey="cpu"
          stroke="#7aa7e0"
          strokeWidth={2}
          fill="url(#cpuFill)"
          name="cpu"
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="memory"
          stroke="#d4d8df"
          strokeDasharray="6 4"
          strokeWidth={2}
          fill="url(#ramFill)"
          name="memory"
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
