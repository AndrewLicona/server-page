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
            <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="ramFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f472b6" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#f472b6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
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
            backgroundColor: "#0f172a",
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
          stroke="#60a5fa"
          strokeWidth={2}
          fill="url(#cpuFill)"
          name="cpu"
          isAnimationActive={false}
        />
        <Area
          type="monotone"
          dataKey="memory"
          stroke="#f472b6"
          strokeWidth={2}
          fill="url(#ramFill)"
          name="memory"
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
