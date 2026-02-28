'use client'

import React from 'react'
import { FiBriefcase, FiHome, FiFileText, FiUsers, FiClipboard, FiCalendar, FiDollarSign, FiMail, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

type ScreenName = 'dashboard' | 'requisitions' | 'pipeline' | 'evaluations' | 'interviews' | 'offers' | 'communications'

interface SidebarProps {
  currentScreen: ScreenName
  onNavigate: (screen: ScreenName) => void
  collapsed: boolean
  onToggleCollapse: () => void
  stats: {
    openRoles: number
    activeCandidates: number
    scheduledInterviews: number
    pendingOffers: number
  }
  activeAgentId: string | null
}

const NAV_ITEMS: { key: ScreenName; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: FiHome },
  { key: 'requisitions', label: 'Requisitions', icon: FiFileText },
  { key: 'pipeline', label: 'Pipeline', icon: FiUsers },
  { key: 'evaluations', label: 'Evaluations', icon: FiClipboard },
  { key: 'interviews', label: 'Interviews', icon: FiCalendar },
  { key: 'offers', label: 'Offers', icon: FiDollarSign },
  { key: 'communications', label: 'Communications', icon: FiMail },
]

const AGENT_MAP: Record<string, string> = {
  '69a215b5d73f4cc1b1e329ff': 'Candidate Sourcing',
  '69a215b627b2efe3a887db08': 'Candidate Matching',
  '69a215b6af40701c5b151fe9': 'Candidate Evaluation',
  '69a215d523280dbe334115a2': 'Interview Scheduler',
  '69a215b7d73f4cc1b1e32a01': 'Interview Analysis',
  '69a215b7a88179f302efa0b8': 'Compensation Negotiation',
  '69a215d67e35e3f1981aa5c8': 'Candidate Communication',
}

export default function Sidebar({ currentScreen, onNavigate, collapsed, onToggleCollapse, stats, activeAgentId }: SidebarProps) {
  return (
    <div className={cn("h-screen flex flex-col border-r border-border bg-white/75 backdrop-blur-md transition-all duration-300", collapsed ? "w-16" : "w-60")}>
      <div className="flex items-center gap-2 p-4 border-b border-border">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground flex-shrink-0">
          <FiBriefcase className="w-4 h-4" />
        </div>
        {!collapsed && <span className="font-semibold text-sm tracking-tight text-foreground truncate">RecruitAI</span>}
        <button onClick={onToggleCollapse} className="ml-auto p-1 rounded-md hover:bg-secondary transition-colors flex-shrink-0">
          {collapsed ? <FiChevronRight className="w-4 h-4 text-muted-foreground" /> : <FiChevronLeft className="w-4 h-4 text-muted-foreground" />}
        </button>
      </div>

      <ScrollArea className="flex-1">
        <nav className="p-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = currentScreen === item.key
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            )
          })}
        </nav>
      </ScrollArea>

      {!collapsed && (
        <div className="p-3 border-t border-border space-y-2">
          <div className="grid grid-cols-2 gap-1.5">
            <div className="bg-secondary/60 rounded-lg p-2 text-center">
              <div className="text-xs text-muted-foreground">Roles</div>
              <div className="text-sm font-semibold text-foreground">{stats.openRoles}</div>
            </div>
            <div className="bg-secondary/60 rounded-lg p-2 text-center">
              <div className="text-xs text-muted-foreground">Candidates</div>
              <div className="text-sm font-semibold text-foreground">{stats.activeCandidates}</div>
            </div>
          </div>
          {activeAgentId && (
            <div className="flex items-center gap-2 px-2 py-1.5 bg-blue-50 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse flex-shrink-0" />
              <span className="text-xs text-blue-700 truncate">{AGENT_MAP[activeAgentId] ?? 'Agent'} working...</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
