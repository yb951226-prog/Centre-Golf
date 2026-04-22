'use client'
import { useEffect, useState } from 'react'
import { supabase, Reservation } from '../lib/supabase'
import styles from '../styles/Admin.module.css'

export default function AdminPage() {
  const [pw, setPw] = useState('')
  const [authed, setAuthed] = useState(false)
  const [pwError, setPwError] = useState(false)
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed'>('all')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (authed) fetchAll()
  }, [authed])

  async function fetchAll() {
    setLoading(true)
    const { data } = await supabase
      .from('reservations')
      .select('*')
      .neq('status', 'cancelled')
      .order('date')
      .order('time')
    setReservations(data || [])
    setLoading(false)
  }

  function login() {
    if (pw === (process.env.NEXT_PUBLIC_ADMIN_PW || 'golf1234')) {
      setAuthed(true)
    } else {
      setPwError(true)
    }
  }

  async function updateStatus(id: string, status: 'confirmed' | 'cancelled') {
    await supabase.from('reservations').update({ status }).eq('id', id)
    fetchAll()
  }

  const filtered = reservations.filter(r => filter === 'all' ? true : r.status === filter)
  const pendingCount = reservations.filter(r => r.status === 'pending').length

  if (!authed) {
    return (
      <div className={styles.loginWrap}>
        <div className={styles.loginBox}>
          <h2 className={styles.loginTitle}>🔐 관리자 로그인</h2>
          <input
            type="password"
            className={styles.input}
            placeholder="비밀번호 입력"
            value={pw}
            onChange={e => { setPw(e.target.value); setPwError(false) }}
            onKeyDown={e => e.key === 'Enter' && login()}
          />
          {pwError && <p className={styles.error}>비밀번호가 맞지 않습니다</p>}
          <button className={styles.loginBtn} onClick={login}>로그인</button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>관리자 페이지</h1>
        {pendingCount > 0 && (
          <span className={styles.badge}>확인대기 {pendingCount}건</span>
        )}
      </header>

      <div className={styles.filterRow}>
        {(['all', 'pending', 'confirmed'] as const).map(f => (
          <button
            key={f}
            className={`${styles.filterBtn} ${filter === f ? styles.active : ''}`}
            onClick={() => setFilter(f)}
          >
            {{ all: '전체', pending: '입금대기', confirmed: '확정' }[f]}
          </button>
        ))}
        <button className={styles.refreshBtn} onClick={fetchAll}>↻ 새로고침</button>
      </div>

      {loading && <p className={styles.loading}>불러오는 중...</p>}

      <div className={styles.list}>
        {filtered.length === 0 && !loading && (
          <div className={styles.empty}>예약이 없습니다</div>
        )}
        {filtered.map(r => (
          <div key={r.id} className={`${styles.card} ${r.status === 'confirmed' ? styles.confirmedCard : ''}`}>
            <div className={styles.cardTop}>
              <div className={styles.cardDate}>
                {r.date} · {r.time} ({r.duration === 60 ? '1시간' : '1시간30분'})
              </div>
              <span className={`${styles.statusBadge} ${r.status === 'confirmed' ? styles.confirmed : styles.pending}`}>
                {r.status === 'confirmed' ? '✅ 확정' : '⏳ 입금대기'}
              </span>
            </div>
            <div className={styles.cardInfo}>
              <span>🏠 {(r as any).dong}동 {(r as any).ho}호</span>
              <span>👤 {r.name}</span>
              <span>📱 {r.phone}</span>
              <span>👥 {r.people}명</span>
            </div>
            <div className={styles.cardActions}>
              {r.status === 'pending' && (
                <button className={styles.confirmBtn} onClick={() => updateStatus(r.id, 'confirmed')}>
                  ✅ 확인 → 관리비 부과 확정
                </button>
              )}
              <button className={styles.cancelBtn} onClick={() => {
                if (confirm(`${r.name}님 예약을 취소하시겠습니까?`)) updateStatus(r.id, 'cancelled')
              }}>
                취소
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
