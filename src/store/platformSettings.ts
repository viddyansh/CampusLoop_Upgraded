import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_COMMISSION_PERCENT } from '../data/products'

type PlatformSettingsState = {
  commissionPercent: number
  setCommissionPercent: (value: number) => void
}

export const usePlatformSettings = create<PlatformSettingsState>()(
  persist(
    (set) => ({
      commissionPercent: DEFAULT_COMMISSION_PERCENT,
      setCommissionPercent: (value) =>
        set({ commissionPercent: Math.min(5, Math.max(3, Math.round(value))) }),
    }),
    { name: 'campusloop-demo-settings' },
  ),
)
