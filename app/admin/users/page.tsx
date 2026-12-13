'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { Monogram } from '@/components/admin/cloth'
import {
  buttonClass, dangerClass, EmptyLoom, LoadingRows, PageHead, panelClass, rowClass, StatusTag, tdClass, thClass,
} from '@/components/admin/ui'
import { createClient } from '@/lib/supabase/client'

interface Profile {
  id: string
  email: string
  full_name: string
  phone: string
  role: string
  created_at: string
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    setUsers(data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    let active = true

    const load = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })

      if (!active) return
      setUsers(data ?? [])
      setLoading(false)
    }

    load()

    return () => { active = false }
  }, [supabase])

  const toggleRole = async (user: Profile) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin'
    if (newRole === 'user' && !confirm(`Remove admin access from ${user.email}?`)) return
    await supabase.from('profiles').update({ role: newRole }).eq('id', user.id)
    fetchUsers()
  }

  const admins = users.filter((u) => u.role === 'admin').length

  return (
    <>
      <PageHead section="users" title="Users">
        {loading ? 'Everyone with an account.' : `${users.length} ${users.length === 1 ? 'person has' : 'people have'} an account, ${admins} of them can open this workroom.`}
      </PageHead>

      {loading ? (
        <LoadingRows label="Loading users" />
      ) : users.length === 0 ? (
        <EmptyLoom title="No accounts yet">People appear here once they sign up.</EmptyLoom>
      ) : (
        <div className={`${panelClass} overflow-x-auto`}>
          <table className="w-full">
            <thead>
              <tr>
                <th className={thClass}>Person</th>
                <th className={`${thClass} hidden md:table-cell`}>Phone</th>
                <th className={`${thClass} hidden sm:table-cell`}>Role</th>
                <th className={`${thClass} hidden lg:table-cell`}>Joined</th>
                <th className={thClass}><span className="sr-only">Change role</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const isAdmin = user.role === 'admin'
                return (
                  <tr key={user.id} className={rowClass}>
                    <td className={`${tdClass} max-w-44 sm:max-w-72`}>
                      <span className="flex items-center gap-3.5">
                        <Monogram of={user.email || user.id} className="size-11" />
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{user.full_name || 'No name given'}</span>
                          <span className="block truncate text-forest/75">{user.email}</span>
                        </span>
                      </span>
                    </td>
                    <td className={`${tdClass} hidden whitespace-nowrap md:table-cell`}>{user.phone || <span className="text-forest/75">Not given</span>}</td>
                    <td className={`${tdClass} hidden sm:table-cell`}><StatusTag tone={isAdmin ? 'done' : 'quiet'}>{isAdmin ? 'Admin' : 'Customer'}</StatusTag></td>
                    <td className={`${tdClass} hidden whitespace-nowrap text-forest/75 lg:table-cell`}>
                      {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className={`${tdClass} text-right`}>
                      <button type="button" onClick={() => toggleRole(user)} className={isAdmin ? dangerClass : buttonClass}>
                        {isAdmin ? 'Remove admin' : 'Make admin'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
