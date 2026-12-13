import { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { Session } from '../data/constants'
import { computeRecords, type ExerciseRecord, type BestSet } from '../algo/history'
import { useT, useLang, dateLocale } from '../i18n'

const SHOWN = 8
const fmtKg = (n: number) => String(Math.round(n * 10) / 10)

/** Records par exo : 1RM estimé, meilleure série, plus lourd, record de reps sans charge. */
export function RecordsCard({ sessions }: { sessions: Session[] }) {
  const t = useT()
  const records = useMemo(() => computeRecords(sessions), [sessions])
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  if (records.length === 0) return null
  const list = all ? records : records.slice(0, SHOWN)

  return (
    <div className="card p-4 mb-4">
      <div className="font-mono text-[10px] text-[var(--ink-dim)] tracking-widest">{t('stats.records')}</div>
      <div className="font-mono text-[9px] text-[var(--ink-low)] mt-1 mb-3">{t('stats.recordsHint')}</div>
      <div className="divide-y divide-[var(--line)]">
        {list.map(r => (
          <RecordRow key={r.id} rec={r} open={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />
        ))}
      </div>
      {records.length > SHOWN && (
        <button onClick={() => setAll(!all)} className="btn btn-ghost w-full text-[10px] mt-3">
          {all ? t('stats.recLess') : t('stats.recMore', { n: records.length })}
        </button>
      )}
    </div>
  )
}

function RecordRow({ rec, open, onToggle }: { rec: ExerciseRecord; open: boolean; onToggle: () => void }) {
  const t = useT()
  const lang = useLang()
  const day = (iso: string) => new Date(iso).toLocaleDateString(dateLocale(lang), { day: '2-digit', month: 'short' })
  const set = (b: BestSet) => (b.kg != null ? `${fmtKg(b.kg)} kg × ${b.reps}` : `${t('hist.bw')} × ${b.reps}`)
  const canChart = rec.trend.length >= 2

  let main: string
  let lines: string[] = []
  if (rec.bestE1rm) {
    main = `${fmtKg(rec.bestE1rm.value)}`
    lines = [t('stats.recBest', { set: set(rec.bestE1rm), date: day(rec.bestE1rm.date) })]
    if (rec.maxWeight && rec.maxWeight.kg !== rec.bestE1rm.kg) lines.push(t('stats.recHeaviest', { set: set(rec.maxWeight) }))
  } else if (rec.maxWeight) {
    // Charge mais séries > 12 reps (ou chronométrées) : pas d'estimation fiable
    main = `${fmtKg(rec.maxWeight.kg ?? 0)}`
    lines = [t('stats.recHeaviest', { set: set(rec.maxWeight) })]
  } else if (rec.maxReps) {
    main = `${rec.maxReps.reps}`
    lines = [rec.unit === 'sec'
      ? t('stats.recSec', { n: rec.maxReps.reps, date: day(rec.maxReps.date) })
      : t('stats.recReps', { n: rec.maxReps.reps, date: day(rec.maxReps.date) })]
  } else return null

  const unit = rec.bestE1rm || rec.maxWeight ? 'KG' : rec.unit === 'sec' ? 'S' : 'REPS'
  const label = rec.bestE1rm ? t('stats.recE1rm') : rec.maxWeight ? t('ex.colKg') : t(rec.unit === 'sec' ? 'ex.colSec' : 'ex.colReps')

  return (
    <div className="py-2">
      <button onClick={canChart ? onToggle : undefined} className="w-full text-left flex items-start justify-between gap-2" aria-expanded={canChart ? open : undefined}>
        <div className="flex-1 min-w-0">
          <div className="font-display text-sm truncate">{rec.name}</div>
          {lines.map((l, i) => <div key={i} className="font-mono text-[10px] text-[var(--ink-dim)]">{l}</div>)}
          <div className="font-mono text-[9px] text-[var(--ink-low)]">{t('stats.recSessions', { n: rec.sessions })}{canChart ? (open ? ' ▲' : ' ▼') : ''}</div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-[9px] text-[var(--ink-low)] tracking-widest">{label}</div>
          <div className="font-display text-lg text-[var(--accent)]">{main}<span className="font-mono text-[9px] text-[var(--ink-dim)] ml-0.5">{unit}</span></div>
        </div>
      </button>
      {open && canChart && (
        <div style={{ width: '100%', height: 120 }} className="mt-2 anim-fade-up">
          <ResponsiveContainer>
            <LineChart data={rec.trend.map(p => ({ d: day(p.date), v: p.value }))} margin={{ top: 5, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="2 4" stroke="#2a2a2a" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 8, fill: '#8a8a8a' }} axisLine={{ stroke: '#3a3a3a' }} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: '#8a8a8a' }} axisLine={{ stroke: '#3a3a3a' }} tickLine={false} width={32} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{ background: '#141414', border: '1px solid #3a3a3a', fontFamily: 'JetBrains Mono', fontSize: 11 }}
                formatter={(v: number) => [`${fmtKg(v)} kg`, t('stats.recE1rm')]}
              />
              <Line type="monotone" dataKey="v" stroke="#c6f042" strokeWidth={2} dot={{ fill: '#c6f042', r: 3, strokeWidth: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
