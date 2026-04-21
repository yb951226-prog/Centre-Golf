'use client'
import { useEffect, useState } from 'react'
import { supabase, Reservation } from '../lib/supabase'
import Link from 'next/link'
import styles from '../styles/Home.module.css'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export default function Home() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [month, setMonth] = useState(new Date().getMonth())
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [selectedDay, setSelectedDay] = useState<{ date: string; list: Reservation[] } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchReservations()
  }, [year, month])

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
    let m = month + dir
    let y = year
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

  function getRsvs(d: number) {
    return reservations.filter(r => r.date === dateStr(d))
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
        {/* 운영 안내 */}
        <div className={styles.infoBar}>
          <span>🕘 운영시간 09:00 ~ 22:00</span>
          <span>💰 1시간 8,000원 / 1.5시간 10,000원</span>
          <span>👥 최대 8인</span>
        </div>

        {/* 월 이동 */}
        <div className={styles.monthNav}>
          <button onClick={() => changeMonth(-1)} className={styles.navBtn}>◀</button>
          <h2 className={styles.monthTitle}>{year}년 {month + 1}월</h2>
          <button onClick={() => changeMonth(1)} className={styles.navBtn}>▶</button>
        </div>

        {/* 달력 */}
        <div className={styles.calendar}>
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={`${styles.calHead} ${i === 0 ? styles.sun : i === 6 ? styles.sat : ''}`}>{w}</div>
          ))}
          {Array.from({ length: firstDay }, (_, i) => (
            <div key={`e${i}`} className={styles.empty} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = i + 1
            const ds = dateStr(d)
            const rsvs = getRsvs(d)
            const isToday = ds === todayStr
            const isPast = ds < todayStr
            const dow = new Date(year, month, d).getDay()
            return (
              <div
                key={d}
                className={`${styles.calDay} ${isToday ? styles.today : ''} ${isPast ? styles.past : ''}`}
                onClick={() => setSelectedDay({ date: ds, list: rsvs })}
              >
                <span className={`${styles.dayNum} ${dow === 0 ? styles.sun : dow === 6 ? styles.sat : ''}`}>{d}</span>
                {rsvs.map(r => (
                  <span key={r.id} className={`${styles.badge} ${r.status === 'confirmed' ? styles.confirmed : styles.pending}`}>
                    {r.time} {r.name}
                  </span>
                ))}
              </div>
            )
          })}
        </div>

        {/* 범례 */}
        <div className={styles.legend}>
          <span><span className={`${styles.dot} ${styles.confirmed}`} />예약확정</span>
          <span><span className={`${styles.dot} ${styles.pending}`} />입금대기</span>
        </div>

        {loading && <p className={styles.loading}>불러오는 중...</p>}
      </main>

      {/* 날짜 상세 모달 */}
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
                    <span className={styles.durTag}>{r.duration === 60 ? '1시간' : '1시간30분'}</span>
                    <span className={styles.durTag}>{r.people}명</span>
                  </div>
                  <div className={styles.modalRight}>
                    <span>{r.name}</span>
                    <span className={`${styles.badge} ${r.status === 'confirmed' ? styles.confirmed : styles.pending}`}>
                      {r.status === 'confirmed' ? '확정' : '입금대기'}
                    </span>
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
