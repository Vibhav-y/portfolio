'use client'

// Recharts wrapper for MDX posts: line / area / bar / pie, with a caption.
// Client component so ResponsiveContainer can measure the DOM.
//
// A series names a tone rather than a colour, so posts never carry hex values
// of their own; each tone has a value for the dark page and the light one,
// and the chart redraws when the reader switches. Grid, axes and tick labels
// are painted from the page's tokens in blog.css, so they follow on their own.
//
// Usage in MDX:
//   <Chart
//     type="line"
//     xKey="week"
//     series={[{ key: 'p95', name: 'p95 latency (ms)', tone: 'accent' }]}
//     data={[{ week: 'W1', p95: 240 }, { week: 'W2', p95: 180 }]}
//     caption="Sync latency after the CRDT rewrite"
//   />

import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { useBlogTheme } from './theme'

const TONES = {
  dark: { accent: '#f5f5f5', ink: '#a3a3a3', stone: '#5e5e5e', sand: '#cfcfcf' },
  light: { accent: '#8c3b22', ink: '#141312', stone: '#a29b8f', sand: '#c9a27c' },
}
// the order series take tones in when they don't name one
const SEQUENCE = ['accent', 'ink', 'stone', 'sand']

const GRID = 'var(--line)'
const TICK = { fontSize: 11 }

// inline styles can use the page's tokens, so the tooltip follows the theme
const TOOLTIP = {
  contentStyle: {
    background: 'var(--bg-raise)',
    border: '1px solid var(--line-hi)',
    borderRadius: 8,
    boxShadow: '0 18px 40px -18px rgba(0, 0, 0, 0.35)',
    padding: '10px 12px',
  },
  labelStyle: { color: 'var(--mute)', marginBottom: 4 },
  itemStyle: { padding: 0 },
}

export default function Chart({
  type = 'line',
  data = [],
  xKey = 'x',
  series = [],
  caption,
  height = 300,
  stacked = false,
  showLegend = true,
  nameKey = 'name',
  valueKey = 'value',
}) {
  const tones = TONES[useBlogTheme()]
  const s = series.map((item, i) => ({
    ...item,
    color: tones[item.tone] || tones[SEQUENCE[i % SEQUENCE.length]],
    name: item.name || item.key,
  }))

  let inner = null

  if (type === 'line') {
    inner = (
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} width={44} />
        <Tooltip {...TOOLTIP} cursor={{ stroke: GRID }} />
        {showLegend && <Legend iconType="plainline" iconSize={14} wrapperStyle={{ paddingTop: 14 }} />}
        {s.map((ser) => (
          <Line
            key={ser.key}
            type="monotone"
            dataKey={ser.key}
            name={ser.name}
            stroke={ser.color}
            strokeWidth={1.75}
            dot={{ r: 2.5, strokeWidth: 0, fill: ser.color }}
            activeDot={{ r: 4.5, strokeWidth: 0 }}
          />
        ))}
      </LineChart>
    )
  } else if (type === 'area') {
    inner = (
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
        <defs>
          {s.map((ser) => (
            <linearGradient key={ser.key} id={`grad-${ser.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={ser.color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={ser.color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} width={44} />
        <Tooltip {...TOOLTIP} cursor={{ stroke: GRID }} />
        {showLegend && <Legend iconType="plainline" iconSize={14} wrapperStyle={{ paddingTop: 14 }} />}
        {s.map((ser) => (
          <Area
            key={ser.key}
            type="monotone"
            dataKey={ser.key}
            name={ser.name}
            stroke={ser.color}
            strokeWidth={1.75}
            fill={`url(#grad-${ser.key})`}
            stackId={stacked ? '1' : undefined}
          />
        ))}
      </AreaChart>
    )
  } else if (type === 'bar') {
    inner = (
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} width={44} />
        <Tooltip {...TOOLTIP} cursor={{ fill: 'var(--line)' }} />
        {showLegend && <Legend iconType="plainline" iconSize={14} wrapperStyle={{ paddingTop: 14 }} />}
        {s.map((ser) => (
          <Bar
            key={ser.key}
            dataKey={ser.key}
            name={ser.name}
            fill={ser.color}
            radius={[2, 2, 0, 0]}
            stackId={stacked ? '1' : undefined}
            maxBarSize={40}
          />
        ))}
      </BarChart>
    )
  } else if (type === 'pie') {
    inner = (
      <PieChart>
        <Tooltip {...TOOLTIP} />
        <Pie
          data={data}
          dataKey={valueKey}
          nameKey={nameKey}
          cx="50%"
          cy="50%"
          innerRadius={54}
          outerRadius={90}
          paddingAngle={2}
        >
          {data.map((entry, i) => (
            <Cell key={i} fill={tones[entry.tone] || tones[SEQUENCE[i % SEQUENCE.length]]} stroke="none" />
          ))}
        </Pie>
        {showLegend && <Legend iconType="plainline" iconSize={14} wrapperStyle={{ paddingTop: 14 }} />}
      </PieChart>
    )
  }

  // Unknown type (typo in MDX) — fail soft instead of crashing the post:
  // ResponsiveContainer throws on a null child.
  if (!inner) return null

  return (
    <figure className="v5b-chart">
      <div className="v5b-chart__frame" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {inner}
        </ResponsiveContainer>
      </div>
      {caption ? (
        <figcaption>
          <span>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  )
}
