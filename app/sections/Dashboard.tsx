'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiFileText, FiUsers, FiCalendar, FiDollarSign, FiPlus, FiArrowRight, FiClock } from 'react-icons/fi'

interface Requisition {
  id: string
  title: string
  department: string
  location: string
  status: string
  candidateCount: number
  createdAt: string
}

interface ActivityItem {
  id: string
  action: string
  detail: string
  timestamp: string
  agentName: string
}

interface DashboardProps {
  requisitions: Requisition[]
  activities: ActivityItem[]
  stats: {
    openRoles: number
    activeCandidates: number
    scheduledInterviews: number
    pendingOffers: number
  }
  onNewRequisition: () => void
  onViewPipeline: () => void
}

function getTimeAgo(ts: string): string {
  if (!ts) return ''
  try {
    const diff = Date.now() - new Date(ts).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  } catch {
    return ''
  }
}

const STAT_CARDS = [
  { key: 'openRoles', label: 'Open Roles', icon: FiFileText, color: 'text-blue-600 bg-blue-50' },
  { key: 'activeCandidates', label: 'Active Candidates', icon: FiUsers, color: 'text-emerald-600 bg-emerald-50' },
  { key: 'scheduledInterviews', label: 'Interviews', icon: FiCalendar, color: 'text-amber-600 bg-amber-50' },
  { key: 'pendingOffers', label: 'Pending Offers', icon: FiDollarSign, color: 'text-purple-600 bg-purple-50' },
] as const

export default function Dashboard({ requisitions, activities, stats, onNewRequisition, onViewPipeline }: DashboardProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Overview of your recruitment pipeline</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={onNewRequisition} className="rounded-xl shadow-md">
            <FiPlus className="w-4 h-4 mr-2" />
            New Requisition
          </Button>
          <Button variant="outline" onClick={onViewPipeline} className="rounded-xl">
            <FiUsers className="w-4 h-4 mr-2" />
            View Pipeline
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((sc) => {
          const Icon = sc.icon
          const val = stats[sc.key as keyof typeof stats] ?? 0
          return (
            <Card key={sc.key} className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{sc.label}</p>
                    <p className="text-3xl font-semibold text-foreground mt-1">{val}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${sc.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Active Requisitions</CardTitle>
            <CardDescription className="text-xs">Your open job positions</CardDescription>
          </CardHeader>
          <CardContent>
            {requisitions.length === 0 ? (
              <div className="text-center py-10">
                <FiFileText className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground">No requisitions yet</p>
                <p className="text-xs text-muted-foreground mt-1">Click "New Requisition" to create your first job posting</p>
              </div>
            ) : (
              <div className="space-y-2">
                {requisitions.slice(0, 5).map((req) => (
                  <div key={req.id} className="flex items-center justify-between p-3 bg-secondary/40 rounded-xl hover:bg-secondary/60 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{req.title}</p>
                      <p className="text-xs text-muted-foreground">{req.department} - {req.location}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="secondary" className="text-xs">{req.candidateCount} candidates</Badge>
                      <Badge className={`text-xs ${req.status === 'active' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>{req.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
            <CardDescription className="text-xs">Agent actions log</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[280px]">
              {activities.length === 0 ? (
                <div className="text-center py-10">
                  <FiClock className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No activity yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Actions will appear here as you use the platform</p>
                </div>
              ) : (
                <div className="space-y-3 pr-3">
                  {activities.slice(0, 20).map((act) => (
                    <div key={act.id} className="flex gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-foreground">{act.action}</p>
                        <p className="text-xs text-muted-foreground truncate">{act.detail}</p>
                        <p className="text-xs text-muted-foreground/60 mt-0.5">{getTimeAgo(act.timestamp)} - {act.agentName}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
