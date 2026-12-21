'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Send, Loader2, Users, BookOpen, CheckCircle2 } from 'lucide-react'
import AdminSidebar from '@/components/AdminSidebar'
import NotificationHistory from '@/components/admin/NotificationHistory'
import api from '@/lib/api'
import toast from 'react-hot-toast'

interface User {
  _id: string
  name: string
  email: string
  role: string
  emailOptOut?: boolean
}

// What the server says a message would do, shown for confirmation before sending
interface Preview {
  count: number
  unsubscribed: number
  unconfirmed: number
  dailyLimit: number // 0 = none
  sendNow: number // how many fit in today's limit
  extraDays: number // days needed after today for the rest
  requestId: string
}

const people = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`

interface Course {
  _id: string
  title: string
  enrolledStudents: User[]
}

export default function NotificationsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [sending, setSending] = useState(false)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [recipientType, setRecipientType] = useState<'all' | 'enrolled' | 'selected'>('all')
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [selectedCourse, setSelectedCourse] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [loadingCourses, setLoadingCourses] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [historyKey, setHistoryKey] = useState(0)

  // Any change means the numbers have to be checked and confirmed again
  useEffect(() => {
    setPreview(null)
  }, [subject, message, recipientType, selectedUsers, selectedCourse])

  useEffect(() => {
    if (!loading && (!user || user.role !== 'admin')) {
      router.push('/')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user?.role === 'admin') {
      if (recipientType === 'selected') {
        fetchUsers()
      } else if (recipientType === 'enrolled') {
        fetchCourses()
      }
    }
  }, [user, recipientType])

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true)
      const response = await api.get('/notifications/users')
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to fetch users:', error)
      toast.error('Failed to load users')
    } finally {
      setLoadingUsers(false)
    }
  }

  const fetchCourses = async () => {
    try {
      setLoadingCourses(true)
      const response = await api.get('/notifications/courses')
      setCourses(response.data)
    } catch (error) {
      console.error('Failed to fetch courses:', error)
      toast.error('Failed to load courses')
    } finally {
      setLoadingCourses(false)
    }
  }

  const handleUserToggle = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const recipients = () => ({
    recipientType,
    ...(recipientType === 'selected' ? { userIds: selectedUsers } : {}),
    ...(recipientType === 'enrolled' ? { courseId: selectedCourse } : {})
  })

  const handleReview = async () => {
    if (!subject.trim()) {
      toast.error('Subject is required')
      return
    }
    if (!message.trim()) {
      toast.error('Message is required')
      return
    }
    setSending(true)
    try {
      const response = await api.post('/notifications/preview', recipients())
      if (!response.data.count) {
        toast.error('Nobody to send this to. Everyone chosen is unsubscribed or unconfirmed.')
        return
      }
      setPreview({ ...response.data, requestId: crypto.randomUUID() })
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not check who this goes to')
    } finally {
      setSending(false)
    }
  }

  const handleSend = async () => {
    if (!preview) return
    setSending(true)
    try {
      const response = await api.post('/notifications/send', {
        subject,
        message,
        ...recipients(),
        requestId: preview.requestId
      })
      toast.success(response.data.message)
      setPreview(null)
      setSubject('')
      setMessage('')
      setSelectedUsers([])
      setSelectedCourse('')
      setRecipientType('all')
      setHistoryKey((key) => key + 1)
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Could not send. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col lg:flex-row">
        <AdminSidebar />
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-100 rounded w-1/3 mb-8"></div>
            <div className="h-96 bg-gray-100 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!user || user.role !== 'admin') {
    return null
  }

  const getRecipientCount = () => {
    switch (recipientType) {
      case 'all':
        return 'All users'
      case 'enrolled':
        const course = courses.find(c => c._id === selectedCourse)
        return course ? `${course.enrolledStudents.length} enrolled users` : 'Select a course'
      case 'selected':
        return `${selectedUsers.length} selected user${selectedUsers.length !== 1 ? 's' : ''}`
      default:
        return ''
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col lg:flex-row">
      <AdminSidebar />
      
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Send Notifications</h1>
          <p className="text-gray-600">Send email notifications to users</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Compose Notification</CardTitle>
                <CardDescription className="text-gray-600">
                  Create and send email notifications to users
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Recipient Type
                  </label>
                  <Tabs value={recipientType} onValueChange={(value) => setRecipientType(value as any)}>
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="all" className="px-1 text-xs sm:px-3 sm:text-sm">All Users</TabsTrigger>
                      <TabsTrigger value="enrolled" className="px-1 text-xs sm:px-3 sm:text-sm">Enrolled Users</TabsTrigger>
                      <TabsTrigger value="selected" className="px-1 text-xs sm:px-3 sm:text-sm">Selected Users</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Enrolled Users Selection */}
                {recipientType === 'enrolled' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Select Course
                    </label>
                    {loadingCourses ? (
                      <div className="text-gray-600">Loading courses...</div>
                    ) : (
                      <select
                        value={selectedCourse}
                        onChange={(e) => setSelectedCourse(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        <option value="">Select a course</option>
                        {courses.map((course) => (
                          <option key={course._id} value={course._id}>
                            {course.title} ({course.enrolledStudents.length} students)
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {/* Selected Users */}
                {recipientType === 'selected' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Select Users
                    </label>
                    {loadingUsers ? (
                      <div className="text-gray-600">Loading users...</div>
                    ) : (
                      <div className="border rounded-lg p-4 max-h-64 overflow-y-auto">
                        {users.length === 0 ? (
                          <p className="text-gray-600">No users found</p>
                        ) : (
                          <div className="space-y-2">
                            {users.map((user) => (
                              <label
                                key={user._id}
                                className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedUsers.includes(user._id)}
                                  onChange={() => handleUserToggle(user._id)}
                                  className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                                />
                                <div className="flex-1">
                                  <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                  <p className="text-xs text-gray-600">
                                    {user.email}
                                    {user.emailOptOut && ' · unsubscribed, will not be emailed'}
                                  </p>
                                </div>
                                <span className="text-xs text-gray-500 capitalize">{user.role}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Subject *
                  </label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enter email subject"
                    className="bg-white border-gray-300 text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Message *
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Enter your message here..."
                    rows={12}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <p className="mt-1 text-xs text-gray-600">
                    You can use line breaks. The message will be formatted as HTML.
                  </p>
                </div>

                {preview ? (
                  <div role="alert" className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="font-semibold text-gray-900">
                      Send &ldquo;{subject.trim()}&rdquo; to {people(preview.count)}? This can&apos;t be undone.
                    </p>
                    {(preview.unsubscribed > 0 || preview.unconfirmed > 0) && (
                      <p className="text-sm text-gray-700">
                        Left out:{' '}
                        {[
                          preview.unsubscribed > 0 && `${people(preview.unsubscribed)} unsubscribed`,
                          preview.unconfirmed > 0 && `${people(preview.unconfirmed)} with an unconfirmed email`
                        ]
                          .filter(Boolean)
                          .join(', ')}
                        .
                      </p>
                    )}
                    {preview.sendNow < preview.count ? (
                      <p className="text-sm text-gray-700">
                        {preview.extraDays > 0
                          ? `Your limit is ${preview.dailyLimit} announcement emails a day. ${
                              preview.sendNow > 0 ? `${people(preview.sendNow)} will be emailed now and the rest` : 'They will be emailed'
                            } automatically over the next ${preview.extraDays === 1 ? 'day' : `${preview.extraDays} days`}.`
                          : 'Your email provider’s limit was reached, so this will be sent automatically once it allows more.'}
                      </p>
                    ) : (
                      preview.count > 60 && (
                        <p className="text-sm text-gray-700">This will take about {Math.ceil(preview.count / 60)} minutes.</p>
                      )
                    )}
                    <div className="flex gap-2">
                      <Button onClick={handleSend} disabled={sending} className="bg-red-600 text-white hover:bg-red-700">
                        {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                        Send to {people(preview.count)}
                      </Button>
                      <Button variant="outline" onClick={() => setPreview(null)} disabled={sending}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button onClick={handleReview} disabled={sending} className="w-full bg-red-600 text-white hover:bg-red-700">
                    {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                    Review and send
                  </Button>
                )}
              </CardContent>
            </Card>

            <NotificationHistory refreshKey={historyKey} />
          </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Recipient Info</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Users className="h-5 w-5 text-red-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">Recipients</p>
                      <p className="text-sm text-gray-600">{getRecipientCount()}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Email Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  Make sure your email settings are configured in the Settings page before sending notifications.
                </p>
                <Button
                  variant="outline"
                  onClick={() => router.push('/admin/settings')}
                  className="w-full bg-white border-gray-300 text-gray-900 hover:bg-gray-100"
                >
                  Configure Email Settings
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white border-gray-200">
              <CardHeader>
                <CardTitle className="text-gray-900">Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Test with a small group first</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Keep messages clear and concise</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Use line breaks for better readability</span>
                  </li>
                  <li className="flex items-start">
                    <CheckCircle2 className="h-4 w-4 mr-2 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Members can unsubscribe. They still get login codes and order emails</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

