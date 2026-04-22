import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Reservation = {
  id: string
  date: string
  time: string
  duration: number        // 60 or 90 (분)
  people: number
  name: string
  phone: string
  status: 'pending' | 'confirmed' | 'cancelled'
  fee: number
  created_at: string
}

/* =====================================================
   Supabase에서 실행할 SQL (한 번만 실행하면 됨)
   Supabase 대시보드 > SQL Editor > New query 에 붙여넣기
   =====================================================

CREATE TABLE reservations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  time TEXT NOT NULL,
  duration INTEGER NOT NULL CHECK (duration IN (60, 90)),
  people INTEGER NOT NULL CHECK (people BETWEEN 1 AND 8),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  fee INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 같은 날짜+시간 중복 예약 방지
CREATE UNIQUE INDEX unique_reservation ON reservations(date, time)
  WHERE status != 'cancelled';

-- Row Level Security 활성화 (누구나 읽기, 누구나 예약 신청 가능)
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "누구나 예약 목록 조회 가능" ON reservations
  FOR SELECT USING (true);

CREATE POLICY "누구나 예약 신청 가능" ON reservations
  FOR INSERT WITH CHECK (true);

=====================================================*/
