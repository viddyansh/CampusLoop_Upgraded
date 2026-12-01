import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { Database } from '../types/database.types'
import { isValidUpesStudentEmail } from '../utils/studentEmail'

type ProfileRow = Database['public']['Tables']['profiles']['Row']

export type StudentProfile = {
  id: string
  fullName: string
  email: string
  university: string
  verified: boolean
  emailVerified: boolean
  avatarUrl?: string
  role: 'student' | 'admin'
  accountStatus: 'active' | 'suspended'
}

export type RegistrationInput = {
  fullName: string
  email: string
  university: string
  password: string
}

type StudentSessionState = {
  student: StudentProfile | null
  pendingEmail: string | null
  authLoading: boolean
  authError: string | null
  initializeAuth: () => () => void
  register: (input: RegistrationInput) => Promise<void>
  signIn: (email: string, password: string) => Promise<StudentProfile>
  signInAdmin: (email: string, password: string) => Promise<StudentProfile>
  updateProfile: (changes: Partial<Pick<StudentProfile, 'fullName' | 'university'>>) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the project URL and publishable key to your local environment.')
  }
  return supabase
}

function mapProfile(row: ProfileRow, user: User): StudentProfile {
  const image = row.avatar_path
    ? requireSupabase().storage.from('profile-avatars').getPublicUrl(row.avatar_path).data.publicUrl
    : undefined
  return {
    id: row.id,
    fullName: row.full_name,
    email: user.email ?? '',
    university: row.university,
    verified: row.verification_status === 'verified',
    emailVerified: Boolean(user.email_confirmed_at),
    avatarUrl: image,
    role: row.role,
    accountStatus: row.account_status,
  }
}

export const useStudentSession = create<StudentSessionState>()((set, get) => ({
  student: null,
  pendingEmail: null,
  authLoading: true,
  authError: null,
  initializeAuth: () => {
    if (!supabase) {
      set({ authLoading: false, authError: 'Supabase is not configured. Add the project URL and publishable key.' })
      return () => undefined
    }

    let active = true
    set({ authLoading: true, authError: null })
    void supabase.auth.getSession().then(async ({ data, error }) => {
      if (!active) return
      if (error) {
        set({ authLoading: false, authError: error.message })
        return
      }
      if (data.session?.user) {
        await get().refreshProfile()
      } else {
        set({ student: null, authLoading: false })
      }
    }).catch((error: unknown) => {
      if (active) set({
        authLoading: false,
        authError: error instanceof Error ? error.message : 'Could not restore the Supabase session.',
      })
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      Promise.resolve().then(() => {
        if (!active) return
        if (session?.user) {
          void get().refreshProfile()
        } else {
          set({ student: null, pendingEmail: null, authLoading: false, authError: null })
        }
      })
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  },
  register: async ({ fullName, email, university, password }) => {
    const client = requireSupabase()
    const normalizedEmail = email.trim().toLowerCase()
    if (!isValidUpesStudentEmail(normalizedEmail)) {
      throw new Error('Please enter a valid UPES student email address ending with @stu.upes.ac.in.')
    }
    const { data, error } = await client.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          university,
        },
        emailRedirectTo: `${window.location.origin}/verify`,
      },
    })
    if (error) throw error
    set({ pendingEmail: normalizedEmail, authError: null })
    if (data.session?.user) await get().refreshProfile()
  },
  signIn: async (email, password) => {
    const client = requireSupabase()
    const normalizedEmail = email.trim().toLowerCase()
    if (!isValidUpesStudentEmail(normalizedEmail)) {
      throw new Error('Please enter a valid UPES student email address ending with @stu.upes.ac.in.')
    }
    const { data, error } = await client.auth.signInWithPassword({ email: normalizedEmail, password })
    if (error) throw error
    if (!data.session?.user) throw new Error('Supabase did not return an authenticated session.')
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .single()
    if (profileError) throw profileError
    const student = mapProfile(profile, data.session.user)
    if (student.role !== 'student') {
      await client.auth.signOut()
      throw new Error('Administrator accounts must use the separate admin sign-in page.')
    }
    if (student.accountStatus !== 'active') {
      await client.auth.signOut()
      throw new Error('This account has been suspended. Contact CampusLoop support.')
    }
    set({ student, pendingEmail: null, authLoading: false, authError: null })
    return student
  },
  signInAdmin: async (email, password) => {
    const client = requireSupabase()
    const normalizedEmail = email.trim().toLowerCase()
    const { data, error } = await client.auth.signInWithPassword({ email: normalizedEmail, password })
    if (error) throw error
    if (!data.session?.user) throw new Error('Supabase did not return an authenticated session.')
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .single()
    if (profileError) {
      await client.auth.signOut()
      throw profileError
    }
    const admin = mapProfile(profile, data.session.user)
    if (admin.role !== 'admin' || admin.accountStatus !== 'active') {
      await client.auth.signOut()
      throw new Error('This account is not authorized for the administrator portal.')
    }
    set({ student: admin, pendingEmail: null, authLoading: false, authError: null })
    return admin
  },
  updateProfile: async (changes) => {
    const client = requireSupabase()
    const student = get().student
    if (!student) throw new Error('Sign in before updating your profile.')
    const update = {
      ...(changes.fullName !== undefined ? { full_name: changes.fullName.trim() } : {}),
      ...(changes.university !== undefined ? { university: changes.university } : {}),
    }
    const { data, error } = await client
      .from('profiles')
      .update(update)
      .eq('id', student.id)
      .select('*')
      .single()
    if (error) throw error
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError) throw userError
    if (!userData.user) throw new Error('Your Supabase session expired. Sign in again.')
    set({ student: mapProfile(data, userData.user) })
  },
  logout: async () => {
    const client = requireSupabase()
    const { error } = await client.auth.signOut()
    if (error) throw error
    set({ student: null, pendingEmail: null, authError: null })
  },
  refreshProfile: async () => {
    const client = requireSupabase()
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError) {
      set({ student: null, authLoading: false, authError: userError.message })
      throw userError
    }
    if (!userData.user) {
      set({ student: null, authLoading: false })
      return
    }
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .single()
    if (error) {
      set({ student: null, authLoading: false, authError: error.message })
      throw error
    }
    set({ student: mapProfile(data, userData.user), authLoading: false, authError: null })
  },
}))
