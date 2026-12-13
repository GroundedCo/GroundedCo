import type { Metadata } from 'next'
import LoginScreen from '@/components/admin/LoginScreen'

export const metadata: Metadata = { title: 'Sign in — Grounded' }

export default async function AdminLoginPage({ searchParams }: PageProps<'/admin/login'>) {
  const { error } = await searchParams
  return <LoginScreen denied={error === 'unauthorized'} />
}
