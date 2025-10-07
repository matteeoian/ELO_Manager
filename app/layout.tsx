'use client'

import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { PadelStoreProvider } from '../hooks/usePadelStore'
import Sidebar from '../components/layout/Sidebar'
import Header from '../components/layout/Header'
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const pathname = usePathname();

  useEffect(() => {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const defaultTheme = prefersDark ? 'dark' : 'light';
    setTheme(defaultTheme);
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const getActivePage = () => {
    if (!pathname) return 'Ranking';
    if (pathname.startsWith('/ranking')) return 'Ranking';
    if (pathname.startsWith('/players')) return 'Players';
    if (pathname.startsWith('/matches')) return 'Matches';
    if (pathname.startsWith('/draw')) return 'Draw';
    if (pathname.startsWith('/tournaments')) return 'Tournaments';
    return 'Ranking';
  };

  return (
    <html lang="en">
      <body className={inter.className}>
        <PadelStoreProvider>
          <div className="flex h-screen">
            <Sidebar
              activePage={getActivePage()}
              setActivePage={() => {}} // Not needed with Next.js routing
              isOpen={isSidebarOpen}
              setIsOpen={setSidebarOpen}
            />
            <div className="flex-1 flex flex-col overflow-hidden">
              <Header 
                toggleSidebar={() => setSidebarOpen(!isSidebarOpen)}
                theme={theme}
                toggleTheme={toggleTheme}
              />
              <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6 lg:p-8">
                <div className="fade-in">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </PadelStoreProvider>
      </body>
    </html>
  )
}
