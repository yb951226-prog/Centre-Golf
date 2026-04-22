'use client'
import { useEffect, useState } from 'react'
import { supabase, Reservation } from '../lib/supabase'
import Link from 'next/link'
import styles from '../styles/Home.module.css'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + mins
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function holeLabel(duration: number): string {
  if (duration <= 40 * 1 + 30) return '9홀'
  if (duration <= 40 * 2 + 30) return '9홀'
  if (duration <= 80 * 1 + 30) return '18홀'
  return duration <= 200 ? '9홀' : '18홀'
}

export default function Home() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth())
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [selectedDay, setSelectedDay] = useState<{ date: string; list: Reservation[] } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchReservations() }, [year, month])

  async function fetchReservations() {
    setLoading(true)
    const from = `${year}-${String(month + 1).padStart(2, '0')}-01`
    const lastDay = new Date(year, month + 1, 0).getDate()
    const to = `${year}-${String(month + 1).padStart(2, '0')}-${lastDay}`
    const { data } = await supabase
      .from('reservations')
      .select('*')
      .gte('date', from)
      .lte('date', to)
      .neq('status', 'cancelled')
      .order('time')
    setReservations(data || [])
    setLoading(false)
  }

  function changeMonth(dir: number) {
    let m = month + dir, y = year
    if (m < 0) { m = 11; y-- }
    if (m > 11) { m = 0; y++ }
    setMonth(m); setYear(y)
  }

  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayStr = new Date().toISOString().slice(0, 10)

  function dateStr(d: number) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div>
            <p className={styles.aptName}>○○아파트 커뮤니티</p>
            <h1 className={styles.title}>⛳ 스크린골프장 예약</h1>
          </div>
          <Link href="/book" className={styles.bookBtn}>예약하기 →</Link>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.infoBar}>
          <span>🕕 운영시간 06:00 ~ 23:00</span>
          <span>⛳ 9홀 / 18홀 선택</span>
          <span>👥 최대 4인 · 관리비 부과</span>
        </div>

        <div className={styles.monthNav}>
          <button onClick={() => changeMonth(-1)} className={styles.navBtn}>◀</button>
          <h2 className={styles.monthTitle}>{year}년 {month + 1}월</h2>
          <button onClick={() => changeMonth(1)} className={styles.navBtn}>▶</button>
        </div>

        <div className={styles.calendar}>
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`${styles.calHead} ${i === 0 ? styles.sun : i === 6 ? styles.sat : ''}`}>{w}</div>
          ))}
          {Array.from({ length: firstDay }, (_, i) => <div key={`e${i}`} className={styles.empty} />)}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1
            const ds = dateStr(d)
            const rsvs = reservations.filter(r => r.date === ds)
            const isToday = ds === todayStr
            const isPast = ds < todayStr
            const dow = new Date(year, month, d).getDay()
            return (
              <div key={d}
                className={`${styles.calDay} ${isToday ? styles.today : ''} ${isPast ? styles.past : ''}`}
                onClick={() => setSelectedDay({ date: ds, list: rsvs })}>
                <span className={`${styles.dayNum} ${dow === 0 ? styles.sun : dow === 6 ? styles.sat : ''}`}>{d}</span>
                {rsvs.map(r => (
                  <span key={r.id} className={`${styles.badge} ${styles.confirmed}`}>
                    {r.time} {r.name}
                  </span>
                ))}
              </div>
            )
          })}
        </div>

        <div className={styles.legend}>
          <span><span className={`${styles.dot} ${styles.confirmed}`} />예약중</span>
        </div>

        {loading && <p className={styles.loading}>불러오는 중...</p>}
      </main>

      {selectedDay && (
        <div className={styles.modalBg} onClick={() => setSelectedDay(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>{selectedDay.date.replace(/-/g, '. ')} 예약 현황</h3>
            {selectedDay.list.length === 0
              ? <p className={styles.empty2}>예약된 시간이 없습니다</p>
              : selectedDay.list.map(r => (
                <div key={r.id} className={styles.modalRow}>
                  <div>
                    <strong>{r.time}</strong>
                    <span className={styles.durTag}>~{addMinutes(r.time, r.duration)}</span>
                    <span className={styles.durTag}>{(r as any).holes === 9 ? '9홀' : '18홀'}</span>
                    <span className={styles.durTag}>{r.people}명</span>
                  </div>
                  <div className={styles.modalRight}>
                    <span>{(r as any).dong}동 {(r as any).ho}호</span>
                    <span className={`${styles.badge} ${styles.confirmed}`}>예약중</span>
                  </div>
                </div>
              ))
            }
            <button className={styles.closeBtn} onClick={() => setSelectedDay(null)}>닫기</button>
          </div>
        </div>
      )}
    </div>
  )
}
