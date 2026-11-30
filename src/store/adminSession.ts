import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const DEMO_ADMIN_EMAIL = 'admin@campusloop.demo'
export const DEMO_ADMIN_ACCESS_CODE = '246810'

export type AdminIdentity = {
  email: string
  role: 'admin'
}

type AdminSessionState = {
  admin: AdminIdentity | null
  authenticate: (email: string, accessCode: string) => boolean
  logout: () => void
}

export const useAdminSession = create<AdminSessionState>()(
  persist(
    (set) => ({
      admin: null,
      authenticate: (email, accessCode) => {
        if (email.trim().toLowerCase() !== DEMO_ADMIN_EMAIL || accessCode !== DEMO_ADMIN_ACCESS_CODE) return false
        set({ admin: { email: DEMO_ADMIN_EMAIL, role: 'admin' } })
        return true
      },
      logout: () => set({ admin: null }),
    }),
    {
      name: 'campusloop-demo-admin',
      partialize: (state) => ({ admin: state.admin }),
    },
  ),
)
