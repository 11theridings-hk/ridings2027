import type { Metadata, Viewport } from 'next'
import './globals.css'
import AppNav from '@/components/AppNav'
import SectionTheme from '@/components/SectionTheme'
import { getSession } from '@/lib/auth'
import { getActiveModuleIds, getModuleStorefront, type ModuleId } from '@/lib/modules'

export const metadata: Metadata = {
  title: {
    default: 'SK-11+',
    template: '%s · SK-11+',
  },
  description: 'SK-11+ 工程作業系統：報價、訂單、項目、財務與 WhatsApp',
  applicationName: 'SK-11+',
  appleWebApp: {
    title: 'SK-11+',
    capable: true,
  },
  icons: {
    icon: [{ url: '/brand/sk11-plus-icon.jpg', type: 'image/jpeg' }],
    apple: [{ url: '/brand/sk11-plus-icon.jpg' }],
  },
  openGraph: {
    title: 'SK-11+',
    description: 'SK-11+ 工程作業系統：報價、訂單、項目、財務與 WhatsApp',
    siteName: 'SK-11+',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  let user = null
  try {
    user = await getSession()
  } catch {
    user = null
  }

  let activeModules: ModuleId[] | 'all' = 'all'
  try {
    activeModules = Array.from(await getActiveModuleIds())
  } catch {
    activeModules = 'all'
  }

  let hideUnpurchasedModules = false
  try {
    hideUnpurchasedModules = (await getModuleStorefront()).hideUnpurchasedModules
  } catch {
    hideUnpurchasedModules = false
  }

  return (
    <html lang="zh-HK" className="h-full">
      <body className="min-h-full flex flex-col antialiased" data-area="home">
        <SectionTheme />
        <AppNav
          user={user}
          activeModules={activeModules}
          hideUnpurchasedModules={hideUnpurchasedModules}
        />
        <main className="app-main mx-auto w-full max-w-3xl flex-1 px-3 pb-24 pt-4 sm:px-4 sm:pt-6 md:max-w-5xl md:pb-8">
          {children}
        </main>
      </body>
    </html>
  )
}
