import { useRef, type HTMLAttributes, type ReactNode } from 'react'
import { Button, type TableColumnsType } from 'antd'
import { PaperClipOutlined } from '@ant-design/icons'
import { dateToJalali, isLeapJalali, jalaliToDate } from '../../utils/jalali'

export const faNumber = (value: number) => value.toLocaleString('fa-IR')
export const compactColumns = <T,>(columns: TableColumnsType<T>, enabled = true): TableColumnsType<T> => enabled
  ? columns.map(column => ({ ...column, onCell: () => ({'data-label': String(column.title)} as HTMLAttributes<HTMLElement>) }))
  : columns
export const calendarDate = (date: string) => new Date(date + 'T12:00:00')
export const isoWorkDate = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-')
export function workMonthDays(value: string) {
  const { jy, jm } = dateToJalali(calendarDate(value))
  const count = jm <= 6 ? 31 : jm <= 11 || isLeapJalali(jy) ? 30 : 29
  return Array.from({ length: count }, (_, i) => isoWorkDate(jalaliToDate(`${jy}/${jm}/${i + 1}`)))
}

export const dayExemptions: Record<string, string> = {
  leave: 'مرخصی تأییدشده', organization_holiday: 'تعطیل سازمانی', official_holiday: 'تعطیل رسمی',
  weekend: 'روز غیرکاری', before_employment: 'پیش از شروع همکاری',
}
const reportLabels: Record<string, string> = {
  approved: 'تأییدشده', submitted: 'در انتظار بررسی', returned: 'نیازمند اصلاح',
  draft: 'پیش‌نویس', missing: 'ارسال‌نشده', pending: 'مهلت باقی است', none: 'الزام ندارد', future: 'آینده',
}
export type WorkDay = { date: string; status: string; exemption?: string | null; overdue?: boolean }
export function WorkStatus({ day }: { day: WorkDay }) {
  const label = reportLabels[day.status] ?? '—'
  const detail = day.exemption ? dayExemptions[day.exemption] : day.overdue && day.status === 'draft' ? 'مهلت گذشته' : undefined
  return <span className="perf-work-status" data-status={day.status}>
    <span>{label}</span>{detail && <small>{detail}</small>}
  </span>
}

export function PerformanceCalendar({ date, days, today, onSelect, compact = false }: {
  date: string
  days: WorkDay[]
  today: string
  onSelect: (date: string) => void
  compact?: boolean
}) {
  const month = workMonthDays(date)
  const byDate = new Map(days.map(day => [day.date, day]))
  const offset = (calendarDate(month[0]).getDay() + 1) % 7
  return <div className={`perf-calendar${compact ? ' perf-calendar-compact' : ''}`}>
    {['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'].map((title, index) =>
      <span className="perf-weekday" key={title} title={compact ? title : undefined}>
        <span className="perf-weekday-full">{title}</span>
        {compact && <span className="perf-weekday-short" aria-hidden>{['ش','ی','د','س','چ','پ','ج'][index]}</span>}
      </span>)}
    {Array.from({ length: offset }, (_, i) => <span key={i} aria-hidden />)}
    {month.map((value, index) => {
      const day = byDate.get(value)
      const status = day?.status ?? (value > today ? 'future' : undefined)
      const detail = day?.exemption ? dayExemptions[day.exemption] : undefined
      const label = detail ?? (status ? reportLabels[status] : undefined) ?? 'وضعیت موجود نیست'
      const dayNumber = faNumber(index + 1)
      return <button key={value} type="button" className="perf-day" data-status={status}
        title={compact ? label : undefined} aria-label={compact ? `${dayNumber}، ${label}` : undefined}
        disabled={compact && status === 'future'} aria-pressed={value === date}
        aria-current={value === today ? 'date' : undefined} onClick={() => onSelect(value)}>
        <b>{dayNumber}</b>
        {compact ? <span className="perf-calendar-dot" aria-hidden /> : day ? <WorkStatus day={day} /> : <span aria-label="وضعیت موجود نیست">—</span>}
      </button>
    })}
  </div>
}

type Metric = { label: string; value: ReactNode; icon?: ReactNode; active?: boolean; action?: () => void }
export function PerformanceMetrics({ items, columns }: { items: Metric[]; columns?: 5 }) {
  return <div className="perf-metrics" data-columns={columns}>{items.map(({ label, value, icon, action, active }) => {
    const content = <>{icon&&<span className="perf-metric-icon" aria-hidden>{icon}</span>}<span className="perf-metric-copy">
      <span>{label}</span><strong>{value}</strong>
    </span></>
    return action ? <button className="perf-metric" type="button" aria-pressed={Boolean(active)} onClick={action} key={label}>{content}</button>
      : <div className="perf-metric" key={label}>{content}</div>
  })}</div>
}

export function PerformanceFilePicker({ accept, disabled, label = 'انتخاب فایل', hint, onPick }: {
  accept: string
  disabled?: boolean
  label?: string
  hint?: ReactNode
  onPick: (files: File[]) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return <div className="perf-attachment-controls">
    <input ref={input} hidden type="file" multiple accept={accept} disabled={disabled} onChange={event=>{
      const files = Array.from(event.currentTarget.files ?? [])
      event.currentTarget.value = ''
      if(files.length)onPick(files)
    }}/>
    <Button size="small" icon={<PaperClipOutlined/>} onClick={()=>input.current?.click()} disabled={disabled}>{label}</Button>
    {hint&&<span>{hint}</span>}
  </div>
}
