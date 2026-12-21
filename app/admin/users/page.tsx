'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Users, Search, Shield, UserCheck, UserX, Trash2, Eye, MailCheck } from 'lucide-react'
import Link from 'next/link'
import AdminSidebar from '@/components/AdminSidebar'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { isSuspiciousEmail } from '@/lib/email-flags'

interface User {
  _id: string
  name: string
  email: string
  role: string
  enrolledCourses: any[]
  quizAttempts: any[]
  createdAt: string
  emailVerificationPending?: boolean
}

export default function AdminUsersPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified' | 'suspicious'>('all')
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchUsers()
    }
  }, [user, searchTerm, verifiedFilter])

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true)
      const response = await api.get('/users')
      let filteredUsers = response.data

      if (searchTerm) {
        filteredUsers = response.data.filter((user: User) =>
          user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          user.email.toLowerCase().includes(searchTerm.toLowerCase())
        )
      }

      if (verifiedFilter === 'suspicious') {
        filteredUsers = filteredUsers.filter((u: User) => isSuspiciousEmail(u.email))
      } else if (verifiedFilter !== 'all') {
        const wantPending = verifiedFilter === 'unverified'
        filteredUsers = filteredUsers.filter((u: User) => !!u.emailVerificationPending === wantPending)
      }

      setUsers(filteredUsers)
      setSelected(new Set())
    } catch (error) {
      console.error('Failed to fetch users:', error)
      toast.error('Failed to fetch users')
    } finally {
      setLoadingUsers(false)
    }
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await api.put(`/users/${userId}/role`, { role: newRole })
      toast.success(`User role updated to ${newRole}`)
      fetchUsers()
    } catch (error) {
      console.error('Failed to update user role:', error)
      toast.error('Failed to update user role')
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return
    }

    try {
      await api.delete(`/users/${userId}`)
      toast.success('User deleted successfully')
      fetchUsers()
    } catch (error) {
      console.error('Failed to delete user:', error)
      toast.error('Failed to delete user')
    }
  }

  // Admins and your own account can't be bulk-deleted
  const selectable = (u: User) => u.role !== 'admin' && u._id !== user?.id
  const selectableUsers = users.filter(selectable)
  const allSelected = selectableUsers.length > 0 && selectableUsers.every((u) => selected.has(u._id))

  const toggleSelected = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(selectableUsers.map((u) => u._id)))
  }

  const handleBulkDelete = async () => {
    if (selected.size === 0) return
    if (!confirm(`Delete ${selected.size} selected user(s)? This cannot be undone.`)) return
    try {
      const response = await api.post('/users/bulk-delete', { ids: Array.from(selected) })
      toast.success(response.data?.message || 'Users deleted')
      fetchUsers()
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete users')
    }
  }

  const handleMarkVerified = async (userId: string) => {
    try {
      await api.put(`/users/${userId}/verify`)
      toast.success('Marked as verified')
      fetchUsers()
    } catch (error) {
      toast.error('Failed to mark user as verified')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col lg:flex-row">
        <AdminSidebar />
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-100 rounded w-1/3 mb-8"></div>
            <div className="h-64 bg-gray-100 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!user || user.role !== 'admin') {
    return null
  }

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      <AdminSidebar />
      
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600">Manage users and their permissions</p>
        </div>

        {/* Search and filter */}
        <div className="mb-8 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-600 h-4 w-4" />
            <Input
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white border-gray-200 text-gray-900"
            />
          </div>
          <select
            value={verifiedFilter}
            onChange={(e) => setVerifiedFilter(e.target.value as typeof verifiedFilter)}
            aria-label="Filter by email verification"
            className="h-10 px-3 bg-white border border-gray-200 rounded-md text-gray-900"
          >
            <option value="all">All users</option>
            <option value="verified">Verified</option>
            <option value="unverified">Not verified</option>
            <option value="suspicious">Suspicious emails</option>
          </select>
        </div>

        {selected.size > 0 && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3">
            <span className="text-sm text-red-900">{selected.size} selected</span>
            <Button size="sm" onClick={handleBulkDelete} className="bg-red-600 text-white hover:bg-red-700">
              <Trash2 className="h-4 w-4 mr-1" />
              Delete selected
            </Button>
          </div>
        )}

        {/* Users Table */}
        <Card className="bg-white border-gray-200">
          <CardHeader>
            <CardTitle className="text-gray-900">All Users ({users.length})</CardTitle>
            <CardDescription className="text-gray-600">
              Manage user accounts and permissions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingUsers ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-100 rounded animate-pulse"></div>
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-600 text-lg">No users found</p>
              </div>
            ) : (
              <Table className="stack-table">
                <TableHeader>
                  <TableRow className="border-gray-200">
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        disabled={selectableUsers.length === 0}
                        aria-label="Select all users"
                        className="rounded border-gray-300"
                      />
                    </TableHead>
                    <TableHead className="text-gray-600">Name</TableHead>
                    <TableHead className="text-gray-600">Email</TableHead>
                    <TableHead className="text-gray-600">Email status</TableHead>
                    <TableHead className="text-gray-600">Role</TableHead>
                    <TableHead className="text-gray-600">Courses</TableHead>
                    <TableHead className="text-gray-600">Joined</TableHead>
                    <TableHead className="text-gray-600">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((userData) => (
                    <TableRow key={userData._id} className="border-gray-200">
                      <TableCell data-label="Select">
                        <input
                          type="checkbox"
                          checked={selected.has(userData._id)}
                          onChange={() => toggleSelected(userData._id)}
                          disabled={!selectable(userData)}
                          aria-label={`Select ${userData.name}`}
                          className="rounded border-gray-300"
                        />
                      </TableCell>
                      <TableCell data-label="Name" className="font-medium text-gray-900">{userData.name}</TableCell>
                      <TableCell data-label="Email" className="text-gray-600">
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{userData.email}</span>
                          {isSuspiciousEmail(userData.email) && (
                            <Badge
                              className="bg-orange-100 text-orange-800 hover:bg-orange-100"
                              title="Gmail address with 3+ dots or a + tag, common in spam sign-ups. Real people use these too, so review before deleting."
                            >
                              Suspicious
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell data-label="Email status">
                        {userData.emailVerificationPending ? (
                          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Not verified</Badge>
                        ) : (
                          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Verified</Badge>
                        )}
                      </TableCell>
                      <TableCell data-label="Role">
                        <Badge 
                          variant={userData.role === 'admin' ? 'default' : 'secondary'} 
                          className={userData.role === 'admin' ? 'bg-red-600 text-gray-900' : 'bg-gray-600 text-gray-900'}
                        >
                          {userData.role}
                        </Badge>
                      </TableCell>
                      <TableCell data-label="Courses" className="text-gray-600">{userData.enrolledCourses.length}</TableCell>
                      <TableCell data-label="Joined" className="text-gray-600">
                        {new Date(userData.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell data-label="Actions">
                        <div className="flex items-center space-x-2">
                          <Link href={`/admin/users/${userData._id}`}>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          {userData.emailVerificationPending && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMarkVerified(userData._id)}
                              title="Mark this email as verified"
                              className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                            >
                              <MailCheck className="h-4 w-4 mr-1" />
                              Mark verified
                            </Button>
                          )}
                          {userData.role === 'user' ? (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleRoleChange(userData._id, 'admin')}
                              className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                            >
                              <Shield className="h-4 w-4 mr-1" />
                              Make Admin
                            </Button>
                          ) : (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => handleRoleChange(userData._id, 'user')}
                              className="bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                            >
                              <UserCheck className="h-4 w-4 mr-1" />
                              Make User
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => handleDeleteUser(userData._id)}
                            className="bg-red-50 border-red-300 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

