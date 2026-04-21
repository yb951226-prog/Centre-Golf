'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import { supabase } from '../lib/supabase'
import Link from 'next/link'
import styles from '../styles/Book.module.css'

const SLOTS = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00']
const FEES: Record<number, number> = { 60: 8000, 90: 10000 }

export default function BookPage() {
  const router = useRouter()
  const [date, setDate] = useState('')
  const [bookedSlots, setBookedSlots] = useState<string[]>([])
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState<60 | 90 | null>(null)
  const [people, setPeople] = useState(1)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (date) fetchBooked()
  }, [date])

  async function fetchBooked() {
    const { data } = await supabase
      .from('reservations')
      .select('time')
      .eq('date', date)
      .neq('status', 'cancelled')
    setBookedSlots((data || []).map((r: any) => r.time))
    setTime('')
  }

  const canSubmit = date && time && duration && name.trim() && phone.trim()

  async function submit() {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError('')

    const { error: err } = await supabase.from('reservations').insert({
      date,
      time,
      duration,
      people,
      name: name.trim(),
      phone: phone.trim(),
      status: 'pending',
      fee: FEES[duration!],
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
            아래 계좌로 입금하시면 동대표 확인 후<br />
            카카오톡/문자로 확정 안내 드립니다.
          </p>
          <div className={styles.accountBox}>
            <div className={styles.acRow}><span>은행</span><strong>{process.env.NEXT_PUBLIC_BANK_NAME || '국민은행'}</strong></div>
            <div className={styles.acRow}><span>계좌번호</span><strong>{process.env.NEXT_PUBLIC_BANK_ACCOUNT || '123-456-789012'}</strong></div>
            <div className={styles.acRow}><span>예금주</span><strong>{process.env.NEXT_PUBLIC_BANK_HOLDER || '○○아파트관리비'}</strong></div>
            <div className={`${styles.acRow} ${styles.acTotal}`}>
              <span>입금 금액</span>
              <strong>{FEES[duration!].toLocaleString()}원</strong>
            </div>
          </div>
          <p className={styles.acNote}>입금자명은 <strong>{name}</strong> 으로 해주세요</p>
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time} ({duration === 60 ? '1시간' : '1시간30분'})</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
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
          💰 요금: 1시간 <strong>8,000원</strong> / 1시간30분 <strong>10,000원</strong><br />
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
            <label className={styles.label}>이용 시간 <span className={styles.req}>*</span></label>
            <div className={styles.durGrid}>
              <button className={`${styles.durBtn} ${duration === 60 ? styles.selected : ''}`} onClick={() => setDuration(60)}>
                <span className={styles.durMain}>1시간</span>
                <span className={styles.durSub}>8,000원</span>
              </button>
              <button className={`${styles.durBtn} ${duration === 90 ? styles.selected : ''}`} onClick={() => setDuration(90)}>
                <span className={styles.durMain}>1시간 30분</span>
                <span className={styles.durSub}>10,000원</span>
              </button>
            </div>
          </div>
        )}

        {/* 인원 */}
        <div className={styles.section}>
          <label className={styles.label}>인원 수 <span className={styles.req}>*</span></label>
          <div className={styles.peopleRow}>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.max(1, p - 1))}>−</button>
            <span className={styles.peopleNum}>{people}</span>
            <span className={styles.peopleLabel}>명</span>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.min(8, p + 1))}>+</button>
          </div>
        </div>

        {/* 이름 */}
        <div className={styles.section}>
          <label className={styles.label}>예약자 이름 <span className={styles.req}>*</span></label>
          <input
            type="text"
            className={styles.input}
            placeholder="홍길동"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        {/* 연락처 */}
        <div className={styles.section}>
          <label className={styles.label}>연락처 <span className={styles.req}>*</span></label>
          <input
            type="tel"
            className={styles.input}
            placeholder="010-0000-0000"
            value={phone}
            onChange={e => setPhone(e.target.value)}
          />
        </div>

        {/* 요약 */}
        {date && time && duration && (
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time}</span></div>
            <div className={styles.sumRow}><span>이용</span><span>{duration === 60 ? '1시간' : '1시간30분'}</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
            <div className={`${styles.sumRow} ${styles.sumTotal}`}>
              <span>요금</span><span>{FEES[duration].toLocaleString()}원</span>
            </div>
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}

        <button
          className={styles.submitBtn}
          disabled={!canSubmit || submitting}
          onClick={submit}
        >
          {submitting ? '처리 중...' : '예약 신청하기'}
        </button>
      </main>
    </div>
  )
}
