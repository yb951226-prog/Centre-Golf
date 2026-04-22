'use client'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Link from 'next/link'
import styles from '../styles/Book.module.css'

const ALL_SLOTS = ['06:00','07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00']
const DONGS = ['101','102','103','104','105','106','107','108','109','110','111','112']

// 9홀: 인원 x 40분, 18홀: 인원 x 80분, 여유 30분은 내부에서만 사용
function calcDuration(people: number, holes: 9 | 18): number {
  return people * (holes === 9 ? 40 : 80)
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

// 예약 블록 충돌 체크 (저장된 duration에는 여유 30분 포함)
function isSlotBlocked(slot: string, bookedBlocks: { time: string; duration: number }[], myDuration: number): boolean {
  const slotMin = toMin(slot)
  const slotEnd = slotMin + myDuration + 30 // 여유 30분 포함해서 블록 계산
  if (slotEnd > toMin('23:00')) return true
  for (const b of bookedBlocks) {
    const bStart = toMin(b.time)
    const bEnd = bStart + b.duration + 30
    if (slotMin < bEnd && slotEnd > bStart) return true
  }
  return false
}

export default function BookPage() {
  const [date, setDate] = useState('')
  const [bookedBlocks, setBookedBlocks] = useState<{ time: string; duration: number }[]>([])
  const [time, setTime] = useState('')
  const [holes, setHoles] = useState<9 | 18>(9)
  const [people, setPeople] = useState(1)
  const [dong, setDong] = useState('')
  const [ho, setHo] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  // 취소용
  const [cancelMode, setCancelMode] = useState(false)
  const [cancelPhone, setCancelPhone] = useState('')
  const [cancelDong, setCancelDong] = useState('')
  const [cancelHo, setCancelHo] = useState('')
  const [cancelList, setCancelList] = useState<any[]>([])
  const [cancelMsg, setCancelMsg] = useState('')

  const duration = calcDuration(people, holes)
  const durationHour = Math.floor(duration / 60)
  const durationMin = duration % 60

  useEffect(() => { if (date) fetchBooked() }, [date])
  useEffect(() => { setTime('') }, [people, holes])

  async function fetchBooked() {
    const { data } = await supabase
      .from('reservations')
      .select('time, duration')
      .eq('date', date)
      .neq('status', 'cancelled')
    setBookedBlocks((data || []) as { time: string; duration: number }[])
    setTime('')
  }

  const canSubmit = date && time && dong && ho.trim() && name.trim() && phone.trim()

  async function submit() {
    if (!canSubmit || submitting) return
    setSubmitting(true)
    setError('')

    const { error: err } = await supabase.from('reservations').insert({
      date, time,
      duration,   // 실제 플레이 시간만 저장 (여유 30분 제외)
      holes,
      people,
      dong, ho: ho.trim(),
      name: name.trim(), phone: phone.trim(),
      status: 'confirmed', // 관리비 부과 방식이므로 바로 확정
      fee: 0,
    })

    if (err) {
      if (err.code === '23505') setError('해당 시간은 방금 다른 분이 예약하셨습니다. 다른 시간을 선택해주세요.')
      else setError('오류가 발생했습니다. 다시 시도해주세요.')
      setSubmitting(false)
    } else {
      setDone(true)
    }
  }

  // 취소 조회
  async function searchCancel() {
    setCancelMsg('')
    const { data } = await supabase
      .from('reservations')
      .select('*')
      .eq('dong', cancelDong)
      .eq('ho', cancelHo)
      .eq('phone', cancelPhone)
      .neq('status', 'cancelled')
      .gte('date', new Date().toISOString().slice(0, 10))
      .order('date').order('time')
    setCancelList(data || [])
    if (!data || data.length === 0) setCancelMsg('예약 내역이 없습니다.')
  }

  async function doCancel(r: any) {
    // 예약 30분 전 취소 불가
    const now = new Date()
    const rsvDateTime = new Date(`${r.date}T${r.time}:00`)
    const diffMin = (rsvDateTime.getTime() - now.getTime()) / 60000
    if (diffMin < 30) {
      alert('예약 30분 전부터는 취소가 불가능합니다.')
      return
    }
    if (!confirm('예약을 취소하시겠습니까?')) return
    await supabase.from('reservations').update({ status: 'cancelled' }).eq('id', r.id)
    setCancelList(prev => prev.filter(x => x.id !== r.id))
    alert('취소되었습니다.')
  }

  const today = new Date().toISOString().slice(0, 10)

  if (done) {
    return (
      <div className={styles.container}>
        <div className={styles.successWrap}>
          <div className={styles.successIcon}>✅</div>
          <h2 className={styles.successTitle}>예약 완료!</h2>
          <p className={styles.successSub}>예약이 확정되었습니다.</p>
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time} ~ {addMinutes(time, duration)}</span></div>
            <div className={styles.sumRow}><span>홀</span><span>{holes}홀</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
            <div className={styles.sumRow}><span>동/호수</span><span>{dong}동 {ho}호</span></div>
            <div className={styles.sumRow}><span>예약자</span><span>{name}</span></div>
            <div className={styles.sumRow}><span>연락처</span><span>{phone}</span></div>
            <div className={`${styles.sumRow} ${styles.sumTotal}`}><span>요금</span><span>관리비 부과</span></div>
          </div>
          <p className={styles.successNote}>취소는 예약하기 → 예약 취소 메뉴에서 가능합니다<br/>(예약 30분 전까지)</p>
          <Link href="/" className={styles.backBtn}>예약 현황 보기</Link>
        </div>
      </div>
    )
  }

  // 취소 모드
  if (cancelMode) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <button className={styles.backLink} onClick={() => setCancelMode(false)}>← 예약하기</button>
          <h1 className={styles.title}>예약 취소</h1>
        </header>
        <main className={styles.main}>
          <div className={styles.infoBox}>본인 확인 후 예약을 취소할 수 있습니다<br/>예약 30분 전까지만 취소 가능합니다</div>
          <div className={styles.section}>
            <label className={styles.label}>동/호수</label>
            <div className={styles.dongHoRow}>
              <div className={styles.dongHoGroup}>
                <select className={styles.input} value={cancelDong} onChange={e => setCancelDong(e.target.value)}>
                  <option value="">동 선택</option>
                  {DONGS.map(d => <option key={d} value={d}>{d}동</option>)}
                </select>
              </div>
              <div className={styles.dongHoGroup}>
                <input type="number" className={styles.input} placeholder="예: 1201" value={cancelHo}
                  onChange={e => setCancelHo(e.target.value)} />
                <span className={styles.dongHoLabel}>호</span>
              </div>
            </div>
          </div>
          <div className={styles.section}>
            <label className={styles.label}>연락처</label>
            <input type="tel" className={styles.input} placeholder="010-0000-0000" value={cancelPhone}
              onChange={e => setCancelPhone(e.target.value)} />
          </div>
          <button className={styles.submitBtn} onClick={searchCancel}
            disabled={!cancelDong || !cancelHo || !cancelPhone}>예약 조회</button>

          {cancelMsg && <p className={styles.error}>{cancelMsg}</p>}

          {cancelList.map(r => (
            <div key={r.id} className={styles.cancelCard}>
              <div className={styles.cancelInfo}>
                <strong>{r.date} {r.time}</strong>
                <span>{r.holes}홀 · {r.people}명</span>
              </div>
              <button className={styles.cancelBtn2} onClick={() => doCancel(r)}>취소</button>
            </div>
          ))}
        </main>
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
          📋 이용 요금은 <strong>관리비에 부과</strong>됩니다 · 최대 4인
        </div>

        {/* 홀 선택 */}
        <div className={styles.section}>
          <label className={styles.label}>홀 선택 <span className={styles.req}>*</span></label>
          <div className={styles.durGrid}>
            <button className={`${styles.durBtn} ${holes === 9 ? styles.selected : ''}`} onClick={() => setHoles(9)}>
              <span className={styles.durMain}>9홀</span>
              <span className={styles.durSub}>1인 40분</span>
            </button>
            <button className={`${styles.durBtn} ${holes === 18 ? styles.selected : ''}`} onClick={() => setHoles(18)}>
              <span className={styles.durMain}>18홀</span>
              <span className={styles.durSub}>1인 80분</span>
            </button>
          </div>
        </div>

        {/* 인원 */}
=======
          📋 이용 요금은 <strong>관리비에 부과</strong>됩니다<br />
          동대표 확인 후 확정 안내드립니다
        </div>

>>>>>>> 1b020a4a7d597e75d03eb2153c9cf61b08f888de
        <div className={styles.section}>
          <label className={styles.label}>인원 수 <span className={styles.req}>*</span></label>
          <div className={styles.peopleRow}>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.max(1, p - 1))}>−</button>
            <span className={styles.peopleNum}>{people}</span>
            <span className={styles.peopleLabel}>명</span>
            <button className={styles.peopleBtn} onClick={() => setPeople(p => Math.min(4, p + 1))}>+</button>
          </div>
          <div className={styles.durationInfo}>
            예상 이용시간: <strong>{durationHour > 0 ? `${durationHour}시간 ` : ''}{durationMin > 0 ? `${durationMin}분` : ''}</strong>
          </div>
        </div>

        <div className={styles.section}>
          <label className={styles.label}>날짜 선택 <span className={styles.req}>*</span></label>
          <input type="date" className={styles.input} min={today} value={date}
            onChange={e => { setDate(e.target.value); setTime('') }} />
        </div>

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
                    {!blocked && <span className={styles.timeEnd}>~{addMinutes(s, duration)}</span>}
                    {blocked && <span className={styles.busyLabel}>불가</span>}
                  </button>
                )
              })}
            </div>
            {time && (
              <div className={styles.timeSelected}>
                선택: {time} ~ {addMinutes(time, duration)}
              </div>
            )}
          </div>
        )}

        <div className={styles.section}>
          <label className={styles.label}>동/호수 <span className={styles.req}>*</span></label>
          <div className={styles.dongHoRow}>
            <div className={styles.dongHoGroup}>
              <select className={styles.input} value={dong} onChange={e => setDong(e.target.value)}>
                <option value="">동 선택</option>
                {DONGS.map(d => <option key={d} value={d}>{d}동</option>)}
              </select>
            </div>
            <div className={styles.dongHoGroup}>
              <input type="number" className={styles.input} placeholder="예: 1201" value={ho}
                onChange={e => setHo(e.target.value)} />
              <span className={styles.dongHoLabel}>호</span>
            </div>
          </div>
        </div>

        <div className={styles.section}>
          <label className={styles.label}>예약자 이름 <span className={styles.req}>*</span></label>
          <input type="text" className={styles.input} placeholder="홍길동" value={name}
            onChange={e => setName(e.target.value)} />
        </div>

        <div className={styles.section}>
          <label className={styles.label}>연락처 <span className={styles.req}>*</span></label>
          <input type="tel" className={styles.input} placeholder="010-0000-0000" value={phone}
            onChange={e => setPhone(e.target.value)} />
        </div>

        {date && time && (
          <div className={styles.summaryBox}>
            <div className={styles.sumRow}><span>날짜</span><span>{date}</span></div>
            <div className={styles.sumRow}><span>시간</span><span>{time} ~ {addMinutes(time, duration)}</span></div>
            <div className={styles.sumRow}><span>홀</span><span>{holes}홀</span></div>
            <div className={styles.sumRow}><span>인원</span><span>{people}명</span></div>
            <div className={`${styles.sumRow} ${styles.sumTotal}`}><span>요금</span><span>관리비 부과</span></div>
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}

        <button className={styles.submitBtn} disabled={!canSubmit || submitting} onClick={submit}>
          {submitting ? '처리 중...' : '예약 신청하기'}
        </button>

        <button className={styles.cancelModeBtn} onClick={() => setCancelMode(true)}>
          예약 취소하기
        </button>
      </main>
    </div>
  )
}
