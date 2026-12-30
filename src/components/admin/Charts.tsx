'use client';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatINR, fmtDate, PAYMENT_STATUS_LABEL } from '@/lib/format';

/** Validated categorical order (lightness band, CVD separation, normal-vision floor all pass). */
export const CAT = ['#00F0FF', '#FFE600', '#FC2C9C', '#B537FF', '#00E5A0', '#FD6535'];
const GRID = 'rgba(255,255,255,0.08)', AXIS = '#8BC9EC';
const axisProps = { tick: { fill: AXIS, fontSize: 11 }, axisLine: false, tickLine: false } as const;
const short = (d: string) => fmtDate(d, { day: '2-digit', month: 'short'});
const compactINR = (v: number) => (v >= 100000 ? `₹${(v / 100000).toFixed(v >= 1000000 ? 0 : 1)}L`: v >= 1000 ? `₹${Math.round(v / 1000)}k`: `₹${v}`);

function Tip({ active, payload, label, money, labelFmt }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#B537FF]/45 bg-[#0F0B26]/95 px-3 py-2 text-xs text-white backdrop-blur-md">
      {label != null && <div className="mb-1 font-semibold text-white">{labelFmt ? labelFmt(label) : label}</div>}
      {payload.map((p: any) => (
        <div key={p.dataKey ?? p.name} className="flex items-center gap-2 text-slate-500">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />{p.name}: <b className="tabular-nums text-white">{money ? formatINR(p.value) : p.value}</b>
        </div>
      ))}
    </div>
  );
}

export function ChartCard({ title, subtitle, children, empty }: { title: string; subtitle?: string; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="card flex flex-col p-5">
      <div className="mb-4"><h3 className="font-display text-sm font-semibold text-white">{title}</h3>{subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}</div>
      <div className="h-64">{empty ? <div className="grid h-full place-items-center rounded-xl border border-white/10 bg-[#0A071E]/60 text-sm text-slate-400">No data for the selected filters</div> : children}</div>
    </div>
  );
}

export function TrendLine({ data, keys, money }: { data: any[]; keys: { key: string; name: string }[]; money?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day"tickFormatter={short} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} allowDecimals={false} tickFormatter={money ? compactINR : undefined} width={money ? 52 : 36} />
        <Tooltip content={<Tip money={money} labelFmt={(d: string) => fmtDate(d)} />} cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3'}} />
        {keys.length > 1 && <Legend iconType="circle"iconSize={8} wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => <Line key={k.key} type="monotone"dataKey={k.key} name={k.name} stroke={CAT[i]} strokeWidth={2} dot={data.length < 20 ? { r: 3, strokeWidth: 2, fill: '#fff'} : false} activeDot={{ r: 5 }} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RevenueArea({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 8, left: -4, bottom: 0 }}>
        <defs><linearGradient id="rev"x1="0"x2="0"y1="0"y2="1"><stop offset="0%"stopColor={CAT[0]} stopOpacity={0.25} /><stop offset="100%"stopColor={CAT[0]} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day"tickFormatter={short} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} tickFormatter={compactINR} width={52} />
        <Tooltip content={<Tip money labelFmt={(d: string) => fmtDate(d)} />} cursor={{ stroke: '#94A3B8', strokeDasharray: '3 3'}} />
        <Area type="monotone"dataKey="revenue" name="Verified collections" stroke={CAT[0]} strokeWidth={2} fill="url(#rev)"/>
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function HBar({ data, dataKey = 'value', name = 'Registrations', money }: { data: any[]; dataKey?: string; name?: string; money?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical"margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={6}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number"{...axisProps} allowDecimals={false} tickFormatter={money ? compactINR : undefined} />
        <YAxis type="category"dataKey="name"{...axisProps} width={150} tickFormatter={(v: string) => (v.length > 24 ? v.slice(0, 23) + '…': v)} />
        <Tooltip content={<Tip money={money} />} cursor={{ fill: 'rgba(42,91,192,0.06)'}} />
        <Bar dataKey={dataKey} name={name} fill={CAT[0]} radius={[0, 4, 4, 0]} maxBarSize={18} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function WorkshopBars({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical"margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={5}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number"{...axisProps} allowDecimals={false} />
        <YAxis type="category"dataKey="name"{...axisProps} width={170} tickFormatter={(v: string) => (v.length > 28 ? v.slice(0, 27) + '…': v)} />
        <Tooltip content={<Tip />} cursor={{ fill: 'rgba(42,91,192,0.06)'}} />
        <Legend iconType="circle"iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="booked" name="Booked" stackId="a" fill={CAT[0]} maxBarSize={16} stroke="#0F0B26" strokeWidth={1} />
        <Bar dataKey="waitlisted" name="Waiting list" stackId="a" fill={CAT[1]} radius={[0, 4, 4, 0]} maxBarSize={16} stroke="#0F0B26" strokeWidth={1} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const STATUS_COLOR: Record<string, string> = { paid: '#1E9E6A', partially_paid: '#C9973F', pending: '#94A3B8', awaiting_verification: '#2A5BC0', failed: '#DC2626', refunded: '#8B5CF6', partially_refunded: '#A78BFA', complimentary: '#00A3C4'};
export function StatusDonut({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative h-full flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="#0F0B26" strokeWidth={2}>
              {data.map((d) => <Cell key={d.name} fill={STATUS_COLOR[d.name] ?? '#94A3B8'} />)}
            </Pie>
            <Tooltip content={({ active, payload }: any) => active && payload?.[0] ? <div className="rounded-xl border border-[#B537FF]/45 bg-[#0F0B26]/95 px-3 py-2 text-xs text-white"><b>{PAYMENT_STATUS_LABEL[payload[0].name]}</b>: {payload[0].value}</div> : null} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><div className="text-2xl font-bold">{total}</div><div className="text-[11px] text-slate-500">registrations</div></div></div>
      </div>
      <ul className="grid gap-1.5 text-xs">
        {data.map((d) => <li key={d.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLOR[d.name] }} /><span className="text-slate-600">{PAYMENT_STATUS_LABEL[d.name] ?? d.name}</span><b className="ml-auto pl-3 tabular-nums">{d.value}</b></li>)}
      </ul>
    </div>
  );
}

export function IncomeExpense({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 8, left: -4, bottom: 0 }} barGap={2}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day"tickFormatter={short} {...axisProps} minTickGap={24} />
        <YAxis {...axisProps} tickFormatter={compactINR} width={52} />
        <Tooltip content={<Tip money labelFmt={(d: string) => fmtDate(d)} />} cursor={{ fill: 'rgba(42,91,192,0.06)'}} />
        <Legend iconType="circle"iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="income" name="Income" fill={CAT[0]} radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Bar dataKey="expense" name="Expenditure" fill={CAT[1]} radius={[4, 4, 0, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
