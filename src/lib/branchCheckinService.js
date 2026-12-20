// src/lib/branchCheckinService.js
import { supabase } from './supabaseClient'

function daysAgoStr(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

function todayStr() { return daysAgoStr(0) }

export async function saveBranchCheckin(userId, branch, value, rawData = null, date = null) {
  const { data, error } = await supabase
    .from('branch_checkins')
    .upsert({
      user_id: userId,
      branch,
      checkin_date: date || todayStr(),
      value,
      raw_data: rawData,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,branch,checkin_date' })
    .select()
    .single()
  return { data, error }
}

export async function batchSaveBranchCheckins(userId, entries) {
  const results = []
  for (const { branch, value, rawData } of entries) {
    const result = await saveBranchCheckin(userId, branch, value, rawData)
    results.push(result)
  }
  return { saved: results.filter(r => !r.error).length, errors: results.filter(r => r.error) }
}

export async function fetchTodayCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .eq('checkin_date', todayStr())
  return data || []
}

export async function fetchYesterdayCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .eq('checkin_date', daysAgoStr(1))
  return data || []
}

export async function fetchWeekCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .gte('checkin_date', daysAgoStr(6))
    .lte('checkin_date', todayStr())
    .order('checkin_date', { ascending: true })
  return data || []
}

export async function fetchMonthCheckins(userId) {
  const { data } = await supabase
    .from('branch_checkins')
    .select('*')
    .eq('user_id', userId)
    .gte('checkin_date', daysAgoStr(29))
    .lte('checkin_date', todayStr())
    .order('checkin_date', { ascending: true })
  return data || []
}
