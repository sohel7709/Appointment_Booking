import { format, formatDistanceToNow, parseISO, isValid, isBefore, isAfter, addMinutes } from 'date-fns'

export function formatDate(date: string | Date, formatStr = 'MMM dd, yyyy'): string {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return 'Invalid date'
  return format(parsedDate, formatStr)
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'MMM dd, yyyy HH:mm')
}

export function formatTime(date: string | Date): string {
  return formatDate(date, 'HH:mm')
}

export function formatRelativeTime(date: string | Date): string {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsedDate)) return 'Invalid date'
  return formatDistanceToNow(parsedDate, { addSuffix: true })
}

export function isDateBefore(date: string | Date, compareDate: string | Date = new Date()): boolean {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  const parsedCompareDate = typeof compareDate === 'string' ? parseISO(compareDate) : compareDate
  return isBefore(parsedDate, parsedCompareDate)
}

export function isDateAfter(date: string | Date, compareDate: string | Date = new Date()): boolean {
  const parsedDate = typeof date === 'string' ? parseISO(date) : date
  const parsedCompareDate = typeof compareDate === 'string' ? parseISO(compareDate) : compareDate
  return isAfter(parsedDate, parsedCompareDate)
}

export function getEndTime(startTime: string, durationMinutes: number): string {
  const parsedStart = parseISO(startTime)
  const endTime = addMinutes(parsedStart, durationMinutes)
  return format(endTime, 'HH:mm')
}

export function getDayName(dayOfWeek: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  return days[dayOfWeek] || ''
}

export function to12HourTime(time24: string): string {
  if (!time24) return ''
  const [h, m] = time24.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`
}

export function calculateAge(dateOfBirth: string): number {
  const birth = parseISO(dateOfBirth)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const monthDiff = today.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--
  }
  return age
}