import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const TOOLTIP_STYLE = {
  backgroundColor: '#080809',
  border: '1px solid rgba(176, 192, 181, 0.35)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#FEFEFE',
  boxShadow: '0 12px 28px rgba(8, 8, 9, 0.28)',
};

export function SolarChart({
  type = 'bar',
  data = [],
  xKey = 'month',
  series = [],
  height = 280,
  yFormatter = (v) => v,
  zeroLine = false,
  showLegend = false,
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        {type === 'area' ? (
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={s.color} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={s.color} stopOpacity={0.02} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(176, 192, 181, 0.45)" vertical={false} />
            <XAxis
              dataKey={xKey}
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={yFormatter}
              width={56}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: '#FEFEFE' }}
              labelStyle={{ color: '#B0C0B5', marginBottom: '4px' }}
              formatter={(value, name) => [yFormatter(value), name]}
            />
            {showLegend && <Legend wrapperStyle={{ fontSize: '11px', color: '#57635D' }} />}
            {zeroLine && <ReferenceLine y={0} stroke="#32554F" strokeDasharray="4 4" />}
            {series.map((s) => (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.2}
                fillOpacity={1}
                fill={`url(#grad-${s.key})`}
              />
            ))}
          </AreaChart>
        ) : type === 'line' ? (
          <LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(176, 192, 181, 0.45)" vertical={false} />
            <XAxis
              dataKey={xKey}
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={yFormatter}
              width={56}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: '#FEFEFE' }}
              labelStyle={{ color: '#B0C0B5', marginBottom: '4px' }}
              formatter={(value, name) => [yFormatter(value), name]}
            />
            {showLegend && <Legend wrapperStyle={{ fontSize: '11px', color: '#57635D' }} />}
            {zeroLine && <ReferenceLine y={0} stroke="#32554F" strokeDasharray="4 4" />}
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(176, 192, 181, 0.45)" vertical={false} />
            <XAxis
              dataKey={xKey}
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#57635D"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={yFormatter}
              width={56}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={{ color: '#FEFEFE' }}
              labelStyle={{ color: '#B0C0B5', marginBottom: '4px' }}
              cursor={{ fill: 'rgba(176, 192, 181, 0.18)' }}
              formatter={(value, name) => [yFormatter(value), name]}
            />
            {showLegend && <Legend wrapperStyle={{ fontSize: '11px', color: '#57635D' }} />}
            {series.map((s) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={s.color}
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export default SolarChart;
