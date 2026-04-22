'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Link from 'next/link'
import styles from '../styles/Book.module.css'

const ALL_SLOTS = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00']

function calcDuration(people: number): number {
  return people * 90 + 30
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(':').map(Number)
  const total = h * 60 + m + mins
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function toMin(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function isSlotBlocked(slot: string, bookedBlocks: { time: string; duration: number }[], myDuration: number): boolean {
  const slotMin = toMin(slot)
  const slotEnd = slotMin + myDuration
  if (slotEnd > toMin('22:00')) return true
  for (const b of bookedBlocks) {
    const bStart = toMin(b.time)
    const bEnd = bStart + b.duration
    if (slotMin < bEnd && slotEnd > bStart) return true
  }
  return false
}

export default function BookPage() {
  const [date, setDate] = useState('')
  const [bookedBlocks, setBookedBlocks] = useState<{ time: string; duration: number }[]>([])
  const [time, setTime] = useState('')
  const [people, setPeople] = useState(1)
  const [dong, setDong] = useState('')
  const [ho, setHo] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const duration = calcDuration(people)
  const durationHour = Math.floor(duration / 60)
  const durationMin = duration % 60

  useEffect(() => { if (date) fetchBooked() }, [date])
  useEffect(() => { setTime('') }, [people])

  async function fetchBooked() {
    const { data } = await supabase
      .from('reservations')
      .select('time, duration')
      .eq('date', date)
      .neq('status', 'cancelled')
    setBookedBlocks((data || []) as { time: string; duration: number }[])
    setTime('')
  }

  const canSubmit = date && time && dong.trim() && ho.trim() && name.trim() && phone.trim()

  async function submit() {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError('')

    const { error: err } = await supabase.from('reservations').insert({
      date, time, duration, people,
      dong: dong.trim(), ho: ho.trim(),
      name: name.trim(), phone: phone.trim(),
      status: 'pending', fee: 0,
    })

    if (err) {
      if (err.code === '23505') setError('해당 시간은 방금 다른 분이 예약하셨습니다. 다른 시간을 선택해주세요.')
      else setError('오류가 발생했습니다. 다시 시도해주세요.')
      setSubmitting(false)
    } else {
      setDone(true)
    }
  }

  const today = new Date().toISOString().slice(0, 10)

  if (done) {
    return (
      <div className={styles.container}>
        <div className={styles.successWrap}>
          <div className={styles.successIcon}>✅</div>
          <h2 className={styles.successTitle}>예약 신청 완료!</h2>
          <p className={styles.successSub}>
            동대표 확인 후 관리비에 부과됩니다.<br />
            확정 시 연락드립니다.
          </p>
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time} ~ {addMinutes(time, duration - 30)}</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
            <div className={styles.sumRow}><span>동/호수</span><span>{dong}동 {ho}호</span></div>
            <div className={styles.sumRow}><span>예약자</span><span>{name}</span></div>
            <div className={styles.sumRow}><span>연락처</span><span>{phone}</span></div>
          </div>
          <Link href="/" className={styles.backBtn}>예약 현황 보기</Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <Link href="/" className={styles.backLink}>← 예약 현황</Link>
        <h1 className={styles.title}>예약하기</h1>
      </header>

      <main className={styles.main}>
        <div className={styles.infoBox}>
<<<<<<< HEAD
          📋 이용 요금은 <strong>관리비에 부과</strong>됩니다<br />
          동대표 확인 후 확정 안내드립니다
        </div>

        {/* 인원 먼저 */}
=======
          💰 요금: 9홀 <strong>8,000원</strong> / 18홀 <strong>10,000원</strong><br />
          예약 후 계좌이체 완료 시 확정됩니다
        </div>

        {/* 날짜 */}
        <div className={styles.section}>
          <label className={styles.label}>날짜 선택 <span className={styles.req}>*</span></label>
          <input
            type="date"
            className={styles.input}
            min={today}
            value={date}
            onChange={e => setDate(e.target.value)}
          />
        </div>

        {/* 시간 */}
        {date && (
          <div className={styles.section}>
            <label className={styles.label}>시간 선택 <span className={styles.req}>*</span></label>
            <div className={styles.timeGrid}>
              {SLOTS.map(s => {
                const busy = bookedSlots.includes(s)
                return (
                  <button
                    key={s}
                    className={`${styles.timeBtn} ${busy ? styles.busy : ''} ${time === s ? styles.selected : ''}`}
                    onClick={() => !busy && setTime(s)}
                    disabled={busy}
                  >
                    {s}
                    {busy && <span className={styles.busyLabel}>예약됨</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* 이용 단위 */}
        {time && (
          <div className={styles.section}>
            <label className={styles.label}>이용 홀 <span className={styles.req}>*</span></label>
            <div className={styles.durGrid}>
              <button className={`${styles.durBtn} ${duration === 60 ? styles.selected : ''}`} onClick={() => setDuration(60)}>
                <span className={styles.durMain}>9홀</span>
                <span className={styles.durSub}>8,000원</span>
              </button>
              <button className={`${styles.durBtn} ${duration === 90 ? styles.selected : ''}`} onClick={() => setDuration(90)}>
                <span className={styles.durMain}>18홀</span>
                <span className={styles.durSub}>10,000원</span>
              </button>
            </div>
          </div>
        )}

        {/* 인원 */}
>>>>>>> 3bd0173ba04d48e5fce34eb02f1d8651c46da2a5
        <div className={styles.section}>
          <label className={styles.label}>인원 수 <span className={styles.req}>*</span></label>
          <div className={styles.peopleRow}>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.max(1, p - 1))}>−</button>
            <span className={styles.peopleNum}>{people}</span>
            <span className={styles.peopleLabel}>명</span>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.min(4, p + 1))}>+</button>
          </div>
          <div className={styles.durationInfo}>
            예상 이용시간: <strong>{durationHour}시간 {durationMin > 0 ? `${durationMin}분` : ''}</strong>
            <span className={styles.durationNote}> (여유시간 30분 포함)</span>
          </div>
        </div>

        {/* 날짜 */}
        <div className={styles.section}>
          <label className={styles.label}>날짜 선택 <span className={styles.req}>*</span></label>
          <input type="date" className={styles.input} min={today} value={date}
            onChange={e => { setDate(e.target.value); setTime('') }} />
        </div>

        {/* 시간 */}
        {date && (
          <div className={styles.section}>
            <label className={styles.label}>시작 시간 선택 <span className={styles.req}>*</span></label>
            <div className={styles.timeGrid}>
              {ALL_SLOTS.map(s => {
                const blocked = isSlotBlocked(s, bookedBlocks, duration)
                return (
                  <button key={s}
                    className={`${styles.timeBtn} ${blocked ? styles.busy : ''} ${time === s ? styles.selected : ''}`}
                    onClick={() => !blocked && setTime(s)} disabled={blocked}>
                    <span>{s}</span>
                    {!blocked && <span className={styles.timeEnd}>~{addMinutes(s, duration - 30)}</span>}
                    {blocked && <span className={styles.busyLabel}>불가</span>}
                  </button>
                )
              })}
            </div>
            {time && (
              <div className={styles.timeSelected}>
                선택: {time} ~ {addMinutes(time, duration - 30)}
                <span className={styles.durationNote}> + 여유 30분</span>
              </div>
            )}
          </div>
        )}

        {/* 동/호수 */}
        <div className={styles.section}>
          <label className={styles.label}>동/호수 <span className={styles.req}>*</span></label>
          <div className={styles.dongHoRow}>
            <div className={styles.dongHoGroup}>
              <input type="number" className={styles.input} placeholder="동" value={dong}
                onChange={e => setDong(e.target.value)} />
              <span className={styles.dongHoLabel}>동</span>
            </div>
            <div className={styles.dongHoGroup}>
              <input type="number" className={styles.input} placeholder="호수" value={ho}
                onChange={e => setHo(e.target.value)} />
              <span className={styles.dongHoLabel}>호</span>
            </div>
          </div>
        </div>

        {/* 이름 */}
        <div className={styles.section}>
          <label className={styles.label}>예약자 이름 <span className={styles.req}>*</span></label>
          <input type="text" className={styles.input} placeholder="홍길동" value={name}
            onChange={e => setName(e.target.value)} />
        </div>

        {/* 연락처 */}
        <div className={styles.section}>
          <label className={styles.label}>연락처 <span className={styles.req}>*</span></label>
          <input type="tel" className={styles.input} placeholder="010-0000-0000" value={phone}
            onChange={e => setPhone(e.target.value)} />
        </div>

        {/* 요약 */}
        {date && time && (
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time} ~ {addMinutes(time, duration - 30)}</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
            <div className={`${styles.sumRow} ${styles.sumTotal}`}>
              <span>요금</span><span>관리비 부과</span>
            </div>
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}

        <button className={styles.submitBtn} disabled={!canSubmit || submitting} onClick={submit}>
          {submitting ? '처리 중...' : '예약 신청하기'}
        </button>
      </main>
    </div>
  )
}
