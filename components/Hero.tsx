'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowRight, BookOpen, Star, Heart } from 'lucide-react'

interface HomepageContent {
  heroTitle: string
  heroDescription: string
  heroImage: string
}

interface HeroProps {
  /** CMS fields from API; missing keys use built-in fallbacks */
  initialContent?: Partial<HomepageContent> | null
}

function Features() {
  return (
    <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="text-center">
        <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <BookOpen className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Authentic Islamic Knowledge</h3>
        <p className="text-gray-600">Learn from authentic sources including Quran, Hadith, and scholarly works</p>
      </div>
      <div className="text-center">
        <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Heart className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Strengthen Your Faith</h3>
        <p className="text-gray-600">Deepen your understanding of Islam and strengthen your connection with Allah</p>
      </div>
      <div className="text-center">
        <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Star className="h-8 w-8 text-red-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Lifetime Learning</h3>
        <p className="text-gray-600">Access comprehensive Islamic education with courses, products, and quizzes</p>
      </div>
    </div>
  )
}

function HeroText({ title, description, light, compact }: { title: string; description: string; light: boolean; compact?: boolean }) {
  return (
    <div className="text-center">
      <div className={compact ? 'mb-2 lg:mb-4' : 'mb-4'}>
        <span className={`${compact ? 'text-lg lg:text-2xl' : 'text-2xl'} font-arabic ${light ? 'text-white' : 'text-red-600'}`}>
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </span>
      </div>
      <h1
        className={`${compact ? 'text-3xl md:text-4xl lg:text-6xl mb-3 lg:mb-6' : 'text-4xl md:text-6xl mb-6'} font-bold ${
          light ? 'text-white drop-shadow-md' : 'text-gray-900'
        }`}
      >
        {title.split(',')[0]}
        {title.includes(',') && (
          <span className={light ? 'text-white' : 'text-red-600'}>, {title.split(',').slice(1).join(',')}</span>
        )}
      </h1>
      <p
        className={`${compact ? 'text-base lg:text-xl mb-4 lg:mb-8' : 'text-xl mb-8'} max-w-3xl mx-auto ${
          light ? 'text-white drop-shadow' : 'text-gray-700'
        }`}
      >
        {description}
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
        <Link href="/courses">
          <Button size="lg" className="flex items-center space-x-2">
            <span>Explore Islamic Courses</span>
            <ArrowRight className="h-5 w-5" />
          </Button>
        </Link>
        <Link href="/books">
          <Button variant="outline" size="lg" className="flex items-center space-x-2">
            <BookOpen className="h-5 w-5" />
            <span>Browse Products</span>
          </Button>
        </Link>
      </div>
    </div>
  )
}

export default function Hero({ initialContent }: HeroProps) {
  const content = initialContent
  const rawTitle = String(content?.heroTitle ?? '').trim()
  const rawDescription = String(content?.heroDescription ?? '').trim()
  const heroTitle = rawTitle || 'Seek Knowledge, Seek Islam'
  const heroDescription =
    rawDescription ||
    '"Seek knowledge from the cradle to the grave" - Prophet Muhammad (PBUH). Discover authentic Islamic courses, products, and resources to strengthen your faith and understanding.'
  const heroImage = content?.heroImage

  if (!heroImage) {
    return (
      <section className="py-20 bg-gradient-to-r from-red-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <HeroText title={heroTitle} description={heroDescription} light={false} />
          <Features />
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="bg-gray-900">
        {/* The hero picture keeps its 16:9 shape (1920 x 1080) on every screen, so the crop never changes */}
        <div className="relative mx-auto w-full max-w-[1920px] aspect-video overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
          {/* Tablets and computers: text over the picture */}
          <div className="hidden md:block absolute inset-0 bg-black/50" />
          <div className="hidden md:flex absolute inset-0 items-center justify-center px-6 lg:px-8">
            <HeroText title={heroTitle} description={heroDescription} light compact />
          </div>
        </div>
        {/* Phones: the picture is short, so the text goes underneath */}
        <div className="md:hidden px-4 py-8">
          <HeroText title={heroTitle} description={heroDescription} light compact />
        </div>
      </section>
      <section className="pb-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Features />
        </div>
      </section>
    </>
  )
}
