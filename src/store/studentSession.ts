import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isValidUpesStudentEmail } from '../utils/studentEmail'

export const DEMO_OTP = '123456'

export type StudentProfile = {
  fullName: string
  email: string
  university: string
  verified: boolean
  avatarUrl?: string
}

type StudentIdentity = Omit<StudentProfile, 'verified'>

function isStudentIdentity(value: unknown): value is StudentIdentity {
  if (typeof value !== 'object' || value === null) return false
  if (!('fullName' in value) || !('email' in value) || !('university' in value)) return false
  return typeof value.fullName === 'string' &&
    typeof value.email === 'string' &&
    isValidUpesStudentEmail(value.email) &&
    typeof value.university === 'string' &&
    (!('avatarUrl' in value) || typeof value.avatarUrl === 'string')
}

function isVerifiedStudent(value: unknown): value is StudentProfile {
  return isStudentIdentity(value) && 'verified' in value && value.verified === true
}

type StudentSessionState = {
  student: StudentProfile | null
  pendingStudent: StudentIdentity | null
  beginVerification: (student: StudentIdentity) => void
  verifyOtp: (code: string) => boolean
  updateProfile: (changes: Partial<Pick<StudentProfile, 'fullName' | 'university'>>) => void
  logout: () => void
}

export const useStudentSession = create<StudentSessionState>()(
  persist(
    (set, get) => ({
      student: null,
      pendingStudent: null,
      beginVerification: (pendingStudent) => set({ pendingStudent }),
      verifyOtp: (code) => {
        const pendingStudent = get().pendingStudent
        if (code !== DEMO_OTP || !pendingStudent) return false
        set({ student: { ...pendingStudent, verified: true }, pendingStudent: null })
        return true
      },
      updateProfile: (changes) =>
        set((state) => ({
          student: state.student ? { ...state.student, ...changes } : null,
        })),
      logout: () => set({ student: null, pendingStudent: null }),
    }),
    {
      name: 'campusloop-demo-session',
      merge: (persistedState, currentState) => {
        if (typeof persistedState !== 'object' || persistedState === null) return currentState
        const savedStudent = 'student' in persistedState ? persistedState.student : null
        const savedPendingStudent = 'pendingStudent' in persistedState ? persistedState.pendingStudent : null
        return {
          ...currentState,
          student: isVerifiedStudent(savedStudent) ? savedStudent : null,
          pendingStudent: isStudentIdentity(savedPendingStudent) ? savedPendingStudent : null,
        }
      },
    },
  ),
)
