'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { usePublicSettings } from '@/contexts/PublicSettingsContext'
import { getSiteName } from '@/lib/site'
import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  GraduationCap,
  Tag,
  Bell,
  Receipt,
  ClipboardCheck,
  LayoutTemplate,
  MessageSquare,
  ClipboardList,
  Package
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

const menuItems = [
  {
    title: "Dashboard",
    url: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Courses",
    url: "/admin/courses",
    icon: GraduationCap,
  },
  {
    title: "Products",
    url: "/admin/books",
    icon: BookOpen,
  },
  {
    title: "Blogs",
    url: "/admin/blogs",
    icon: FileText,
  },
  {
    title: "Site pages",
    url: "/admin/cms-pages",
    icon: LayoutTemplate,
  },
  {
    title: "Users",
    url: "/admin/users",
    icon: Users,
  },
  {
    title: "Categories",
    url: "/admin/categories",
    icon: Tag,
  },
  {
    title: "Analytics",
    url: "/admin/analytics",
    icon: BarChart3,
  },
  {
    title: "Orders",
    url: "/admin/orders",
    icon: Package,
  },
  {
    title: "Transactions",
    url: "/admin/transactions",
    icon: Receipt,
  },
  {
    title: "Form submissions",
    url: "/admin/form-submissions",
    icon: MessageSquare,
  },
  {
    title: "Registration responses",
    url: "/admin/registration-responses",
    icon: ClipboardList,
  },
  {
    title: "Quiz Grading",
    url: "/admin/quizzes/grading",
    icon: ClipboardCheck,
  },
  {
    title: "Notifications",
    url: "/admin/notifications",
    icon: Bell,
  },
  {
    title: "Settings",
    url: "/admin/settings",
    icon: Settings,
  },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const { logout, user } = useAuth()
  const siteName = getSiteName(usePublicSettings().settings)

  // Phones and tablets: the menu slides in over the page
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const currentTitle = menuItems
    .filter((item) => pathname === item.url || pathname.startsWith(`${item.url}/`))
    .sort((a, b) => b.url.length - a.url.length)[0]?.title

  const menu = (
    <>
      {/* Header */}
      <div className="flex items-center gap-3 py-6 pl-6 pr-12 border-b lg:pr-6 border-gray-200">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-red-700 shadow-lg">
          <BookOpen className="h-6 w-6 text-white" />
        </div>
        <div className="flex flex-col">
          <h2 className={cn('font-bold text-gray-900', siteName.length > 24 ? 'text-sm leading-tight' : 'text-lg')}>{siteName}</h2>
          <p className="text-xs text-gray-500 font-medium">Admin Panel</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Navigation
          </p>
          {menuItems.map((item) => {
            const isActive = pathname === item.url || (item.url !== "/admin" && pathname.startsWith(item.url))
            const Icon = item.icon
            
            return (
              <Link
                key={item.title}
                href={item.url}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  "hover:bg-gray-100 hover:text-gray-900",
                  isActive
                    ? "bg-red-50 text-red-600 shadow-sm border-l-2 border-red-600"
                    : "text-gray-600"
                )}
              >
                <Icon className={cn(
                  "h-5 w-5 transition-colors",
                  isActive ? "text-red-600" : "text-gray-500 group-hover:text-gray-900"
                )} />
                <span className="flex-1">{item.title}</span>
                {isActive && (
                  <div className="h-1.5 w-1.5 rounded-full bg-red-600" />
                )}
              </Link>
            )
          })}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 space-y-1">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Quick Actions
          </p>
          <Link
            href="/admin/courses/new"
            className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-all duration-200 hover:bg-gray-100 hover:text-gray-900"
          >
            <Plus className="h-5 w-5 text-gray-500 group-hover:text-gray-900 transition-colors" />
            <span>New Course</span>
          </Link>
          <Link
            href="/admin/blogs/new"
            className="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-all duration-200 hover:bg-gray-100 hover:text-gray-900"
          >
            <Plus className="h-5 w-5 text-gray-500 group-hover:text-gray-900 transition-colors" />
            <span>New Blog</span>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4">
        {user && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-gray-50">
            <p className="text-xs text-gray-500 mb-1">Logged in as</p>
            <p className="text-sm font-medium text-gray-900">{user.name}</p>
            <p className="text-xs text-gray-600">{user.email}</p>
          </div>
        )}
        <button
          onClick={logout}
          className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-all duration-200 hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-5 w-5 text-gray-500 group-hover:text-red-600 transition-colors" />
          <span>Logout</span>
        </button>
      </div>
    </>
  )

  return (
    <>
      <div className="hidden h-screen w-64 shrink-0 flex-col border-r border-gray-200 bg-white shadow-sm lg:flex">{menu}</div>

      <div className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-gray-200 bg-white px-2 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open admin menu"
          aria-expanded={open}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-gray-700 hover:bg-gray-100"
        >
          <Menu className="h-6 w-6" />
        </button>
        <span className="truncate font-semibold text-gray-900">{currentTitle || 'Admin Panel'}</span>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <button
              type="button"
              autoFocus
              onClick={() => setOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-1 top-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-md text-gray-600 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
            {menu}
          </div>
        </div>
      )}
    </>
  )
}
