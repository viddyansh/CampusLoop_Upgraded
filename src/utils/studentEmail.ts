export const UPES_STUDENT_EMAIL_DOMAIN = 'stu.upes.ac.in'

export function isValidUpesStudentEmail(email: string) {
  const escapedDomain = UPES_STUDENT_EMAIL_DOMAIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^[^\\s@]+@${escapedDomain}$`, 'i').test(email.trim())
}
