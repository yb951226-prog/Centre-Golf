import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const supabase = createClient(supabaseUrl, supabaseKey)

export type Reservation = {
  id: string
  date: string
  time: string
  duration: number
  people: number
  name: string
  phone: string
  status: 'pending' | 'confirmed' | 'cancelled'
  fee: number
  created_at: string
}
