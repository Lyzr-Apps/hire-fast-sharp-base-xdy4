'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'

import {
  FiBriefcase, FiHome, FiFileText, FiUsers, FiClipboard, FiCalendar,
  FiDollarSign, FiMail, FiChevronLeft, FiChevronRight, FiPlus, FiSearch,
  FiLoader, FiCheck, FiMapPin, FiExternalLink, FiBarChart2,
  FiClock, FiArrowRight, FiSend, FiUser, FiTarget,
  FiAlertCircle, FiCheckCircle
} from 'react-icons/fi'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from 'recharts'

// ── Agent IDs ──
const AGENT_SOURCING = '69a215b5d73f4cc1b1e329ff'
const AGENT_MATCHING = '69a215b627b2efe3a887db08'
const AGENT_EVALUATION = '69a215b6af40701c5b151fe9'
const AGENT_SCHEDULER = '69a215d523280dbe334115a2'
const AGENT_INTERVIEW_ANALYSIS = '69a215b7d73f4cc1b1e32a01'
const AGENT_COMPENSATION = '69a215b7a88179f302efa0b8'
const AGENT_COMMUNICATION = '69a215d67e35e3f1981aa5c8'

const AGENT_MAP: Record<string, string> = {
  [AGENT_SOURCING]: 'Candidate Sourcing',
  [AGENT_MATCHING]: 'Candidate Matching',
  [AGENT_EVALUATION]: 'Candidate Evaluation',
  [AGENT_SCHEDULER]: 'Interview Scheduler',
  [AGENT_INTERVIEW_ANALYSIS]: 'Interview Analysis',
  [AGENT_COMPENSATION]: 'Compensation Negotiation',
  [AGENT_COMMUNICATION]: 'Candidate Communication',
}

const CHART_COLORS = ['hsl(12, 76%, 61%)', 'hsl(173, 58%, 39%)', 'hsl(197, 37%, 24%)', 'hsl(43, 74%, 66%)', 'hsl(27, 87%, 67%)']

// ── Types ──
type ScreenName = 'dashboard' | 'requisitions' | 'pipeline' | 'evaluations' | 'interviews' | 'offers' | 'communications'

interface CandidateData {
  id: string
  name: string
  current_title?: string
  current_company?: string
  years_experience?: number
  skills?: string[]
  location?: string
  summary?: string
  relevance_score?: number
  profile_url?: string
  email?: string
  approved?: boolean
  stage: string
  reqId?: string
  evaluationData?: any
  interviewAnalysis?: any
  offerData?: any
}

interface RankedCandidate {
  name: string
  rank: number
  overall_score: number
  category_scores?: Record<string, number>
  matching_skills?: string[]
  missing_skills?: string[]
  strengths?: string[]
  concerns?: string[]
  justification?: string
}

interface RequisitionData {
  id: string
  title: string
  description: string
  requirements: string
  skills: string
  salaryMin: string
  salaryMax: string
  location: string
  department: string
  timeline: string
  status: string
  candidates: CandidateData[]
  rankedCandidates: RankedCandidate[]
  searchSummary: string
  recommendationSummary: string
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

interface InterviewItem {
  id: string
  candidate_name: string
  interviewer: string
  date_time: string
  duration_minutes: number
  meeting_link?: string
  calendar_event_id?: string
  status: string
  role?: string
}

interface CommItem {
  id: string
  recipient: string
  subject: string
  message_preview: string
  communication_type: string
  status: string
  timestamp: string
  follow_up_needed?: boolean
  follow_up_date?: string
}

// ── ErrorBoundary ──
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ── Helpers ──
function parseAgentResponse(result: any): any {
  let parsed: any = null
  const resp = result?.response
  if (resp) {
    if (typeof resp === 'object' && resp.result) {
      if (typeof resp.result === 'string') {
        try { parsed = JSON.parse(resp.result) } catch {
          const m = resp.result.match(/\{[\s\S]*\}/)
          if (m) { try { parsed = JSON.parse(m[0]) } catch { /* noop */ } }
        }
      } else if (typeof resp.result === 'object') {
        parsed = resp.result
      }
    }
    if (!parsed) {
      if (typeof resp === 'string') {
        try { parsed = JSON.parse(resp) } catch {
          const m = resp.match(/\{[\s\S]*\}/)
          if (m) { try { parsed = JSON.parse(m[0]) } catch { /* noop */ } }
        }
      } else if (typeof resp === 'object') {
        parsed = resp
      }
    }
  }
  if (parsed?.result && typeof parsed.result === 'object') {
    parsed = parsed.result
  }
  return parsed
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-amber-500'
  if (score >= 40) return 'bg-orange-500'
  return 'bg-red-500'
}

function scoreBadge(score: number): string {
  if (score >= 80) return 'text-emerald-700 bg-emerald-50 border-emerald-200'
  if (score >= 60) return 'text-amber-700 bg-amber-50 border-amber-200'
  if (score >= 40) return 'text-orange-700 bg-orange-50 border-orange-200'
  return 'text-red-700 bg-red-50 border-red-200'
}

function recBadge(rec: string): string {
  const r = (rec ?? '').toLowerCase()
  if (r.includes('strong_hire') || r.includes('strongly')) return 'bg-emerald-100 text-emerald-800 border-emerald-300'
  if (r.includes('hire') || r.includes('recommend')) return 'bg-blue-100 text-blue-800 border-blue-300'
  if (r.includes('borderline') || r.includes('neutral')) return 'bg-amber-100 text-amber-800 border-amber-300'
  return 'bg-red-100 text-red-800 border-red-300'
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
  } catch { return '' }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part)
}

// ── SAMPLE DATA ──
function getSampleRequisitions(): RequisitionData[] {
  return [
    {
      id: 'sample_1', title: 'Senior Software Engineer', description: 'Build scalable distributed systems.', requirements: '5+ years experience, distributed systems, cloud platforms', skills: 'Python, Go, Kubernetes, AWS', salaryMin: '150000', salaryMax: '200000', location: 'San Francisco, CA', department: 'Engineering', timeline: 'Q1 2025', status: 'active',
      candidates: [
        { id: 'sc1', name: 'Sarah Chen', current_title: 'Staff Engineer', current_company: 'Google', years_experience: 8, skills: ['Python', 'Go', 'Kubernetes', 'GCP'], location: 'San Francisco', relevance_score: 92, stage: 'sourced', approved: true, email: 'sarah@example.com' },
        { id: 'sc2', name: 'James Wilson', current_title: 'Senior Developer', current_company: 'Amazon', years_experience: 6, skills: ['Python', 'AWS', 'Docker'], location: 'Seattle', relevance_score: 85, stage: 'sourced', approved: true, email: 'james@example.com' },
        { id: 'sc3', name: 'Priya Patel', current_title: 'Backend Engineer', current_company: 'Stripe', years_experience: 5, skills: ['Go', 'Kubernetes', 'PostgreSQL'], location: 'Remote', relevance_score: 78, stage: 'sourced', approved: false, email: 'priya@example.com' },
      ],
      rankedCandidates: [
        { name: 'Sarah Chen', rank: 1, overall_score: 92, category_scores: { technical_skills: 95, experience_level: 90, culture_fit: 88, education: 90, leadership: 85 }, matching_skills: ['Python', 'Go', 'Kubernetes'], missing_skills: ['AWS'], strengths: ['Strong distributed systems background', 'Leadership experience'], concerns: [], justification: 'Top candidate with extensive experience in distributed systems.' },
        { name: 'James Wilson', rank: 2, overall_score: 85, category_scores: { technical_skills: 88, experience_level: 82, culture_fit: 85, education: 85, leadership: 75 }, matching_skills: ['Python', 'AWS'], missing_skills: ['Go', 'Kubernetes'], strengths: ['AWS expertise'], concerns: ['Missing Go experience'], justification: 'Strong AWS background, may need Go onboarding.' },
      ],
      searchSummary: 'Found 3 candidates matching Senior Software Engineer role', recommendationSummary: '2 candidates ranked based on technical fit and experience', candidateCount: 3, createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: 'sample_2', title: 'Product Manager', description: 'Lead product strategy for B2B platform.', requirements: '4+ years PM experience, B2B SaaS', skills: 'Product Strategy, Analytics, Agile, SQL', salaryMin: '130000', salaryMax: '170000', location: 'New York, NY', department: 'Product', timeline: 'Q2 2025', status: 'active',
      candidates: [], rankedCandidates: [], searchSummary: '', recommendationSummary: '', candidateCount: 0, createdAt: new Date(Date.now() - 86400000).toISOString()
    }
  ]
}

function getSampleActivities(): ActivityItem[] {
  return [
    { id: 'a1', action: 'Candidates sourced', detail: '3 candidates found for Senior Software Engineer', timestamp: new Date(Date.now() - 3600000).toISOString(), agentName: 'Candidate Sourcing' },
    { id: 'a2', action: 'Candidates ranked', detail: '2 candidates ranked for Senior Software Engineer', timestamp: new Date(Date.now() - 1800000).toISOString(), agentName: 'Candidate Matching' },
    { id: 'a3', action: 'Requisition created', detail: 'Product Manager - New York, NY', timestamp: new Date(Date.now() - 86400000).toISOString(), agentName: 'System' },
  ]
}

// ── NAV ITEMS ──
const NAV_ITEMS: { key: ScreenName; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: FiHome },
  { key: 'requisitions', label: 'Requisitions', icon: FiFileText },
  { key: 'pipeline', label: 'Pipeline', icon: FiUsers },
  { key: 'evaluations', label: 'Evaluations', icon: FiClipboard },
  { key: 'interviews', label: 'Interviews', icon: FiCalendar },
  { key: 'offers', label: 'Offers', icon: FiDollarSign },
  { key: 'communications', label: 'Communications', icon: FiMail },
]

// ══════════════════════════════════════════════════════════════
// ── INLINE SECTION COMPONENTS ──
// ══════════════════════════════════════════════════════════════

// ── StatusBanner ──
function StatusBanner({ msg }: { msg: { type: 'success' | 'error' | 'info'; text: string } | null }) {
  if (!msg) return null
  return (
    <div className={cn("p-3 rounded-xl text-sm flex items-center gap-2 mb-4", msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : msg.type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200')}>
      {msg.type === 'success' && <FiCheckCircle className="w-4 h-4 flex-shrink-0" />}
      {msg.type === 'error' && <FiAlertCircle className="w-4 h-4 flex-shrink-0" />}
      {msg.type === 'info' && <FiLoader className="w-4 h-4 flex-shrink-0 animate-spin" />}
      {msg.text}
    </div>
  )
}

// ── LoadingBlock ──
function LoadingBlock({ text }: { text: string }) {
  return (
    <div className="py-12 text-center">
      <FiLoader className="w-8 h-8 mx-auto text-primary animate-spin mb-3" />
      <p className="text-sm text-muted-foreground">{text}</p>
      <div className="mt-4 space-y-2 max-w-xs mx-auto">
        <div className="h-3 bg-muted rounded-full animate-pulse" />
        <div className="h-3 bg-muted rounded-full animate-pulse w-3/4" />
        <div className="h-3 bg-muted rounded-full animate-pulse w-1/2" />
      </div>
    </div>
  )
}

// ── EmptyBlock ──
function EmptyBlock({ icon: Icon, title, desc }: { icon: React.ComponentType<{ className?: string }>; title: string; desc: string }) {
  return (
    <div className="py-12 text-center">
      <Icon className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{desc}</p>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════
// ── MAIN PAGE ──
// ══════════════════════════════════════════════════════════════

export default function Page() {
  // ── Global state ──
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [loadingState, setLoadingState] = useState<string | null>(null)

  // ── Data state ──
  const [requisitions, setRequisitions] = useState<RequisitionData[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [interviews, setInterviews] = useState<InterviewItem[]>([])
  const [communications, setCommunications] = useState<CommItem[]>([])

  // ── Selection state ──
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null)
  const [isNewReq, setIsNewReq] = useState(false)
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null)
  const [candidateDialogOpen, setCandidateDialogOpen] = useState(false)

  // ── Evaluation state ──
  const [evalCandidateId, setEvalCandidateId] = useState<string>('')
  const [evalResult, setEvalResult] = useState<any>(null)
  const [interviewNotes, setInterviewNotes] = useState('')
  const [interviewAnalysisResult, setInterviewAnalysisResult] = useState<any>(null)

  // ── Interview scheduling form ──
  const [schedForm, setSchedForm] = useState({ candidateName: '', candidateEmail: '', interviewerEmails: '', dateStart: '', dateEnd: '', duration: '60', interviewType: 'Technical' })

  // ── Offer form ──
  const [offerForm, setOfferForm] = useState({ candidateName: '', role: '', salaryBudgetMin: '', salaryBudgetMax: '', candidateExpectations: '', offerLocation: '' })
  const [offerResult, setOfferResult] = useState<any>(null)

  // ── Communication form ──
  const [commForm, setCommForm] = useState({ candidateName: '', candidateEmail: '', commType: 'general_update', customMessage: '' })

  // ── Requisition local edit form ──
  const [reqLocalForm, setReqLocalForm] = useState<RequisitionData>({ id: '', title: '', description: '', requirements: '', skills: '', salaryMin: '', salaryMax: '', location: '', department: '', timeline: '', status: 'active', candidates: [], rankedCandidates: [], searchSummary: '', recommendationSummary: '', candidateCount: 0, createdAt: '' })

  // ── Sample data toggle ──
  useEffect(() => {
    if (sampleData) {
      setRequisitions(getSampleRequisitions())
      setActivities(getSampleActivities())
      setInterviews([
        { id: 'si1', candidate_name: 'Sarah Chen', interviewer: 'tech-lead@company.com', date_time: new Date(Date.now() + 86400000 * 2).toISOString(), duration_minutes: 60, status: 'scheduled', role: 'Senior Software Engineer' },
        { id: 'si2', candidate_name: 'James Wilson', interviewer: 'hiring-mgr@company.com', date_time: new Date(Date.now() + 86400000 * 3).toISOString(), duration_minutes: 45, status: 'scheduled', role: 'Senior Software Engineer' },
      ])
      setCommunications([
        { id: 'sc1', recipient: 'sarah@example.com', subject: 'Interview Confirmation', message_preview: 'We are pleased to confirm your interview...', communication_type: 'interview_scheduled', status: 'sent', timestamp: new Date(Date.now() - 7200000).toISOString() },
      ])
    } else {
      setRequisitions([])
      setActivities([])
      setInterviews([])
      setCommunications([])
      setSelectedReqId(null)
      setIsNewReq(false)
      setEvalResult(null)
      setInterviewAnalysisResult(null)
      setOfferResult(null)
    }
  }, [sampleData])

  // ── Sync reqLocalForm with selected requisition ──
  useEffect(() => {
    if (selectedReqId) {
      const found = requisitions.find(r => r.id === selectedReqId)
      if (found) setReqLocalForm(found)
    } else if (isNewReq) {
      setReqLocalForm({ id: '', title: '', description: '', requirements: '', skills: '', salaryMin: '', salaryMax: '', location: '', department: '', timeline: '', status: 'active', candidates: [], rankedCandidates: [], searchSummary: '', recommendationSummary: '', candidateCount: 0, createdAt: '' })
    }
  }, [selectedReqId, isNewReq, requisitions])

  // ── Computed ──
  const allCandidates: CandidateData[] = requisitions.flatMap(r => Array.isArray(r.candidates) ? r.candidates : [])
  const stats = {
    openRoles: requisitions.filter(r => r.status === 'active').length,
    activeCandidates: allCandidates.length,
    scheduledInterviews: interviews.length,
    pendingOffers: allCandidates.filter(c => c.stage === 'offer').length,
  }

  const selectedReq = requisitions.find(r => r.id === selectedReqId) ?? null

  // ── Helpers ──
  const addActivity = useCallback((action: string, detail: string, agentName: string) => {
    setActivities(prev => [{ id: `act_${Date.now()}`, action, detail, timestamp: new Date().toISOString(), agentName }, ...prev])
  }, [])

  const clearStatus = useCallback(() => { setTimeout(() => setStatusMsg(null), 5000) }, [])

  // ── Agent calls ──
  const handleSourceCandidates = useCallback(async (req: RequisitionData) => {
    setLoadingState('sourcing')
    setActiveAgentId(AGENT_SOURCING)
    setStatusMsg({ type: 'info', text: 'Sourcing candidates...' })
    try {
      const msg = `Find candidates for the following role: ${req.title}. Description: ${req.description}. Requirements: ${req.requirements}. Key skills: ${req.skills}. Location: ${req.location}. Salary range: $${req.salaryMin}-$${req.salaryMax}.`
      const result = await callAIAgent(msg, AGENT_SOURCING)
      const parsed = parseAgentResponse(result)
      const candidates: CandidateData[] = Array.isArray(parsed?.candidates) ? parsed.candidates.map((c: any, i: number) => ({
        id: `cand_${Date.now()}_${i}`,
        name: c?.name ?? 'Unknown',
        current_title: c?.current_title ?? '',
        current_company: c?.current_company ?? '',
        years_experience: c?.years_experience ?? 0,
        skills: Array.isArray(c?.skills) ? c.skills : [],
        location: c?.location ?? '',
        summary: c?.summary ?? '',
        relevance_score: c?.relevance_score ?? 0,
        profile_url: c?.profile_url ?? '',
        email: c?.email ?? '',
        approved: false,
        stage: 'sourced',
        reqId: req.id,
      })) : []
      setRequisitions(prev => prev.map(r => r.id === req.id ? { ...r, candidates, searchSummary: parsed?.search_summary ?? '', candidateCount: parsed?.total_found ?? candidates.length } : r))
      addActivity('Candidates sourced', `${candidates.length} candidates found for ${req.title}`, 'Candidate Sourcing')
      setStatusMsg({ type: 'success', text: `Found ${candidates.length} candidates!` })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Sourcing failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [addActivity, clearStatus])

  const handleMatchCandidates = useCallback(async (req: RequisitionData) => {
    setLoadingState('matching')
    setActiveAgentId(AGENT_MATCHING)
    setStatusMsg({ type: 'info', text: 'Matching and ranking candidates...' })
    try {
      const approved = Array.isArray(req.candidates) ? req.candidates.filter(c => c.approved) : []
      const candidateList = approved.map(c => ({ name: c.name, title: c.current_title, company: c.current_company, experience: c.years_experience, skills: c.skills, location: c.location }))
      const msg = `Match and rank these candidates against the job requirements. Job: ${req.title}. Requirements: ${req.requirements}. Skills needed: ${req.skills}. Candidates: ${JSON.stringify(candidateList)}`
      const result = await callAIAgent(msg, AGENT_MATCHING)
      const parsed = parseAgentResponse(result)
      const ranked: RankedCandidate[] = Array.isArray(parsed?.ranked_candidates) ? parsed.ranked_candidates : []
      setRequisitions(prev => prev.map(r => r.id === req.id ? { ...r, rankedCandidates: ranked, recommendationSummary: parsed?.recommendation_summary ?? '', candidates: r.candidates.map(c => { const match = ranked.find(rc => rc.name === c.name); return match ? { ...c, stage: 'matched' } : c }) } : r))
      addActivity('Candidates ranked', `${ranked.length} candidates ranked for ${req.title}`, 'Candidate Matching')
      setStatusMsg({ type: 'success', text: `${ranked.length} candidates ranked!` })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Matching failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [addActivity, clearStatus])

  const handleEvaluate = useCallback(async (candidateName: string, role: string) => {
    setLoadingState('evaluating')
    setActiveAgentId(AGENT_EVALUATION)
    setStatusMsg({ type: 'info', text: `Evaluating ${candidateName}...` })
    try {
      const cand = allCandidates.find(c => c.name === candidateName)
      const msg = `Evaluate candidate ${candidateName} for the role of ${role}. Background: ${cand?.summary ?? 'Not available'}. Skills: ${(cand?.skills ?? []).join(', ')}. Experience: ${cand?.years_experience ?? 'Unknown'} years at ${cand?.current_company ?? 'Unknown'} as ${cand?.current_title ?? 'Unknown'}.`
      const result = await callAIAgent(msg, AGENT_EVALUATION)
      const parsed = parseAgentResponse(result)
      setEvalResult(parsed)
      addActivity('Candidate evaluated', `${candidateName} evaluated for ${role}`, 'Candidate Evaluation')
      setStatusMsg({ type: 'success', text: `Evaluation complete for ${candidateName}` })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Evaluation failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [allCandidates, addActivity, clearStatus])

  const handleInterviewAnalysis = useCallback(async (candidateName: string, role: string) => {
    if (!interviewNotes.trim()) { setStatusMsg({ type: 'error', text: 'Please enter interview notes' }); clearStatus(); return }
    setLoadingState('analyzing')
    setActiveAgentId(AGENT_INTERVIEW_ANALYSIS)
    setStatusMsg({ type: 'info', text: 'Analyzing interview...' })
    try {
      const msg = `Analyze the interview for ${candidateName} for the role of ${role}. Interview notes and feedback: ${interviewNotes}`
      const result = await callAIAgent(msg, AGENT_INTERVIEW_ANALYSIS)
      const parsed = parseAgentResponse(result)
      setInterviewAnalysisResult(parsed)
      addActivity('Interview analyzed', `${candidateName} interview analyzed for ${role}`, 'Interview Analysis')
      setStatusMsg({ type: 'success', text: 'Interview analysis complete' })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Analysis failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [interviewNotes, addActivity, clearStatus])

  const handleScheduleInterview = useCallback(async () => {
    if (!schedForm.candidateName || !schedForm.candidateEmail || !schedForm.interviewerEmails) {
      setStatusMsg({ type: 'error', text: 'Please fill in all required fields' }); clearStatus(); return
    }
    setLoadingState('scheduling')
    setActiveAgentId(AGENT_SCHEDULER)
    setStatusMsg({ type: 'info', text: 'Scheduling interview...' })
    try {
      const msg = `Schedule a ${schedForm.interviewType} interview for candidate ${schedForm.candidateName} (email: ${schedForm.candidateEmail}). Interviewer(s): ${schedForm.interviewerEmails}. Preferred date range: ${schedForm.dateStart} to ${schedForm.dateEnd}. Duration: ${schedForm.duration} minutes. Please send calendar invites and email confirmations.`
      const result = await callAIAgent(msg, AGENT_SCHEDULER)
      const parsed = parseAgentResponse(result)
      const newInterviews: InterviewItem[] = Array.isArray(parsed?.scheduled_interviews) ? parsed.scheduled_interviews.map((si: any, i: number) => ({
        id: `int_${Date.now()}_${i}`,
        candidate_name: si?.candidate_name ?? schedForm.candidateName,
        interviewer: si?.interviewer ?? schedForm.interviewerEmails,
        date_time: si?.date_time ?? '',
        duration_minutes: si?.duration_minutes ?? Number(schedForm.duration),
        meeting_link: si?.meeting_link ?? '',
        calendar_event_id: si?.calendar_event_id ?? '',
        status: si?.status ?? 'scheduled',
      })) : [{ id: `int_${Date.now()}`, candidate_name: schedForm.candidateName, interviewer: schedForm.interviewerEmails, date_time: schedForm.dateStart, duration_minutes: Number(schedForm.duration), status: 'scheduled' }]
      setInterviews(prev => [...prev, ...newInterviews])
      addActivity('Interview scheduled', `${schedForm.candidateName} - ${schedForm.interviewType} (${schedForm.duration}min)`, 'Interview Scheduler')
      setStatusMsg({ type: 'success', text: `Interview scheduled for ${schedForm.candidateName}` })
      setSchedForm({ candidateName: '', candidateEmail: '', interviewerEmails: '', dateStart: '', dateEnd: '', duration: '60', interviewType: 'Technical' })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Scheduling failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [schedForm, addActivity, clearStatus])

  const handlePrepareOffer = useCallback(async () => {
    if (!offerForm.candidateName || !offerForm.role) {
      setStatusMsg({ type: 'error', text: 'Please fill candidate name and role' }); clearStatus(); return
    }
    setLoadingState('offer')
    setActiveAgentId(AGENT_COMPENSATION)
    setStatusMsg({ type: 'info', text: 'Preparing compensation offer...' })
    try {
      const msg = `Prepare a compensation offer for ${offerForm.candidateName} for the ${offerForm.role} role. Salary budget range: $${offerForm.salaryBudgetMin}-$${offerForm.salaryBudgetMax}. Candidate expectations: ${offerForm.candidateExpectations}. Location: ${offerForm.offerLocation}.`
      const result = await callAIAgent(msg, AGENT_COMPENSATION)
      const parsed = parseAgentResponse(result)
      setOfferResult(parsed)
      addActivity('Offer prepared', `Compensation package for ${offerForm.candidateName} - ${offerForm.role}`, 'Compensation Negotiation')
      setStatusMsg({ type: 'success', text: 'Offer prepared successfully' })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Offer prep failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [offerForm, addActivity, clearStatus])

  const handleSendCommunication = useCallback(async () => {
    if (!commForm.candidateEmail || !commForm.candidateName) {
      setStatusMsg({ type: 'error', text: 'Please fill in required fields' }); clearStatus(); return
    }
    setLoadingState('comm')
    setActiveAgentId(AGENT_COMMUNICATION)
    setStatusMsg({ type: 'info', text: 'Sending communication...' })
    try {
      const msg = `Send a ${commForm.commType.replace(/_/g, ' ')} email to candidate ${commForm.candidateName} at ${commForm.candidateEmail}. ${commForm.customMessage ? `Additional context: ${commForm.customMessage}` : ''}`
      const result = await callAIAgent(msg, AGENT_COMMUNICATION)
      const parsed = parseAgentResponse(result)
      const newComm: CommItem = {
        id: `comm_${Date.now()}`,
        recipient: parsed?.recipient ?? commForm.candidateEmail,
        subject: parsed?.subject ?? `${commForm.commType.replace(/_/g, ' ')} - ${commForm.candidateName}`,
        message_preview: parsed?.message_preview ?? commForm.customMessage,
        communication_type: parsed?.communication_type ?? commForm.commType,
        status: parsed?.status ?? 'sent',
        timestamp: new Date().toISOString(),
        follow_up_needed: parsed?.follow_up_needed ?? false,
        follow_up_date: parsed?.follow_up_date ?? '',
      }
      setCommunications(prev => [newComm, ...prev])
      addActivity('Email sent', `${commForm.commType.replace(/_/g, ' ')} to ${commForm.candidateName}`, 'Candidate Communication')
      setStatusMsg({ type: 'success', text: `Email sent to ${commForm.candidateEmail}` })
      setCommForm({ candidateName: '', candidateEmail: '', commType: 'general_update', customMessage: '' })
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: `Communication failed: ${err?.message ?? 'Unknown error'}` })
    } finally {
      setLoadingState(null)
      setActiveAgentId(null)
      clearStatus()
    }
  }, [commForm, addActivity, clearStatus])

  const handleSendOffer = useCallback(async () => {
    if (!offerForm.candidateName) return
    setCommForm({ candidateName: offerForm.candidateName, candidateEmail: '', commType: 'offer_letter', customMessage: offerResult ? `Offer details: Base Salary $${offerResult?.recommended_offer?.base_salary ?? 'N/A'}, Total Comp $${offerResult?.recommended_offer?.total_compensation ?? 'N/A'}` : '' })
    setCurrentScreen('communications')
  }, [offerForm, offerResult])

  // ══════════════════════════════════════════════════════════════
  // ── RENDER SCREENS ──
  // ══════════════════════════════════════════════════════════════

  function renderDashboard() {
    const STAT_CARDS = [
      { key: 'openRoles' as const, label: 'Open Roles', icon: FiFileText, color: 'text-blue-600 bg-blue-50' },
      { key: 'activeCandidates' as const, label: 'Active Candidates', icon: FiUsers, color: 'text-emerald-600 bg-emerald-50' },
      { key: 'scheduledInterviews' as const, label: 'Interviews', icon: FiCalendar, color: 'text-amber-600 bg-amber-50' },
      { key: 'pendingOffers' as const, label: 'Pending Offers', icon: FiDollarSign, color: 'text-purple-600 bg-purple-50' },
    ]
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">Overview of your recruitment pipeline</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => { setIsNewReq(true); setSelectedReqId(null); setCurrentScreen('requisitions') }} className="rounded-xl shadow-md">
              <FiPlus className="w-4 h-4 mr-2" />New Requisition
            </Button>
            <Button variant="outline" onClick={() => setCurrentScreen('pipeline')} className="rounded-xl">
              <FiUsers className="w-4 h-4 mr-2" />View Pipeline
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {STAT_CARDS.map((sc) => {
            const Icon = sc.icon
            return (
              <Card key={sc.key} className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{sc.label}</p>
                      <p className="text-3xl font-semibold text-foreground mt-1">{stats[sc.key]}</p>
                    </div>
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", sc.color)}>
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
                <EmptyBlock icon={FiFileText} title="No requisitions yet" desc="Click 'New Requisition' to create your first job posting" />
              ) : (
                <div className="space-y-2">
                  {requisitions.slice(0, 6).map((req) => (
                    <button key={req.id} className="w-full flex items-center justify-between p-3 bg-secondary/40 rounded-xl hover:bg-secondary/60 transition-colors text-left" onClick={() => { setSelectedReqId(req.id); setIsNewReq(false); setCurrentScreen('requisitions') }}>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{req.title}</p>
                        <p className="text-xs text-muted-foreground">{req.department}{req.location ? ` - ${req.location}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="secondary" className="text-xs">{req.candidateCount} candidates</Badge>
                        <FiChevronRight className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </button>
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
                  <EmptyBlock icon={FiClock} title="No activity yet" desc="Actions will appear here as you use the platform" />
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

  function renderRequisitions() {
    const localForm = reqLocalForm
    const setLocalForm = setReqLocalForm

    const updateField = (field: string, value: string) => setLocalForm(prev => ({ ...prev, [field]: value }))

    const handleSave = () => {
      if (isNewReq) {
        const newReq: RequisitionData = { ...localForm, id: `req_${Date.now()}`, createdAt: new Date().toISOString(), status: 'active', candidates: [], rankedCandidates: [], searchSummary: '', recommendationSummary: '', candidateCount: 0 }
        setRequisitions(prev => [...prev, newReq])
        setSelectedReqId(newReq.id)
        setIsNewReq(false)
        addActivity('Requisition created', `${newReq.title} - ${newReq.department}`, 'System')
        setStatusMsg({ type: 'success', text: 'Requisition created!' })
        clearStatus()
      } else {
        setRequisitions(prev => prev.map(r => r.id === localForm.id ? localForm : r))
        setStatusMsg({ type: 'success', text: 'Changes saved!' })
        clearStatus()
      }
    }

    const toggleApproval = (cid: string) => {
      const updated = { ...localForm, candidates: localForm.candidates.map(c => c.id === cid ? { ...c, approved: !c.approved } : c) }
      setLocalForm(updated)
      setRequisitions(prev => prev.map(r => r.id === updated.id ? updated : r))
    }

    const approvedCount = Array.isArray(localForm.candidates) ? localForm.candidates.filter(c => c.approved).length : 0

    if (!isNewReq && !selectedReqId) {
      return (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Job Requisitions</h1>
              <p className="text-sm text-muted-foreground mt-1">Manage your open positions</p>
            </div>
            <Button onClick={() => { setIsNewReq(true); setSelectedReqId(null) }} className="rounded-xl shadow-md">
              <FiPlus className="w-4 h-4 mr-2" />New Requisition
            </Button>
          </div>
          {requisitions.length === 0 ? (
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardContent className="py-16">
                <EmptyBlock icon={FiFileText} title="No requisitions yet" desc="Create a job requisition to start your hiring pipeline" />
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {requisitions.map((r) => (
                <Card key={r.id} className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md cursor-pointer hover:shadow-lg transition-all" onClick={() => { setSelectedReqId(r.id); setIsNewReq(false) }}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-sm font-semibold text-foreground">{r.title}</h3>
                      <Badge className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">{r.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{r.department} - {r.location}</p>
                    <div className="flex items-center gap-3 mt-3">
                      <span className="text-xs text-muted-foreground"><FiUsers className="inline w-3 h-3 mr-1" />{r.candidateCount} candidates</span>
                      {r.salaryMin && r.salaryMax && <span className="text-xs text-muted-foreground"><FiDollarSign className="inline w-3 h-3" />{r.salaryMin}-{r.salaryMax}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={() => { setSelectedReqId(null); setIsNewReq(false) }} className="rounded-lg p-2">
            <FiChevronLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{isNewReq ? 'New Requisition' : (localForm.title || 'Job Requisition')}</h1>
            <p className="text-sm text-muted-foreground">{isNewReq ? 'Create a new job posting' : 'Manage candidates and sourcing'}</p>
          </div>
        </div>

        <StatusBanner msg={statusMsg} />

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="bg-secondary/60 rounded-xl">
            <TabsTrigger value="details" className="rounded-lg text-xs">Job Details</TabsTrigger>
            <TabsTrigger value="sourced" className="rounded-lg text-xs">Sourced ({Array.isArray(localForm.candidates) ? localForm.candidates.length : 0})</TabsTrigger>
            <TabsTrigger value="ranked" className="rounded-lg text-xs">Ranked ({Array.isArray(localForm.rankedCandidates) ? localForm.rankedCandidates.length : 0})</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5"><Label className="text-xs font-medium">Job Title *</Label><Input value={localForm.title} onChange={(e) => updateField('title', e.target.value)} placeholder="e.g., Senior Software Engineer" className="rounded-lg" /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-medium">Department</Label><Input value={localForm.department} onChange={(e) => updateField('department', e.target.value)} placeholder="e.g., Engineering" className="rounded-lg" /></div>
                </div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Description *</Label><Textarea value={localForm.description} onChange={(e) => updateField('description', e.target.value)} placeholder="Describe the role..." rows={4} className="rounded-lg" /></div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Requirements *</Label><Textarea value={localForm.requirements} onChange={(e) => updateField('requirements', e.target.value)} placeholder="List required qualifications..." rows={3} className="rounded-lg" /></div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Key Skills (comma-separated)</Label><Input value={localForm.skills} onChange={(e) => updateField('skills', e.target.value)} placeholder="React, TypeScript, Node.js" className="rounded-lg" /></div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5"><Label className="text-xs font-medium">Salary Min ($)</Label><Input value={localForm.salaryMin} onChange={(e) => updateField('salaryMin', e.target.value)} placeholder="100000" type="number" className="rounded-lg" /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-medium">Salary Max ($)</Label><Input value={localForm.salaryMax} onChange={(e) => updateField('salaryMax', e.target.value)} placeholder="150000" type="number" className="rounded-lg" /></div>
                  <div className="space-y-1.5"><Label className="text-xs font-medium">Location</Label><Input value={localForm.location} onChange={(e) => updateField('location', e.target.value)} placeholder="San Francisco, CA" className="rounded-lg" /></div>
                </div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Hiring Timeline</Label><Input value={localForm.timeline} onChange={(e) => updateField('timeline', e.target.value)} placeholder="e.g., Q1 2025" className="rounded-lg" /></div>
                <Separator />
                <div className="flex gap-3 flex-wrap">
                  <Button onClick={handleSave} className="rounded-xl shadow-md">{isNewReq ? 'Create Requisition' : 'Save Changes'}</Button>
                  {!isNewReq && localForm.title && (
                    <Button variant="outline" onClick={() => handleSourceCandidates(localForm)} disabled={loadingState === 'sourcing'} className="rounded-xl">
                      {loadingState === 'sourcing' ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiSearch className="w-4 h-4 mr-2" />}Source Candidates
                    </Button>
                  )}
                  {!isNewReq && approvedCount > 0 && (
                    <Button variant="outline" onClick={() => handleMatchCandidates(localForm)} disabled={loadingState === 'matching'} className="rounded-xl">
                      {loadingState === 'matching' ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiBarChart2 className="w-4 h-4 mr-2" />}Match & Rank ({approvedCount})
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sourced">
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Sourced Candidates</CardTitle>
                {localForm.searchSummary && <CardDescription className="text-xs">{localForm.searchSummary}</CardDescription>}
              </CardHeader>
              <CardContent>
                {loadingState === 'sourcing' ? <LoadingBlock text="Sourcing candidates across platforms..." /> : !Array.isArray(localForm.candidates) || localForm.candidates.length === 0 ? (
                  <EmptyBlock icon={FiSearch} title="No candidates sourced yet" desc="Click 'Source Candidates' from the Job Details tab to begin" />
                ) : (
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-2 pr-3">
                      {localForm.candidates.map((c) => (
                        <div key={c.id} className={cn("flex items-center gap-3 p-3 rounded-xl border transition-colors", c.approved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-secondary/30 border-transparent hover:bg-secondary/50')}>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-foreground truncate">{c.name}</p>
                              {(c.relevance_score ?? 0) > 0 && <Badge className={cn("text-xs", scoreBadge(c.relevance_score ?? 0))}>{c.relevance_score}%</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">{c.current_title ?? ''}{c.current_company ? ` at ${c.current_company}` : ''}</p>
                            <div className="flex items-center gap-3 mt-1">
                              {c.location && <span className="text-xs text-muted-foreground flex items-center gap-1"><FiMapPin className="w-3 h-3" />{c.location}</span>}
                              {(c.years_experience ?? 0) > 0 && <span className="text-xs text-muted-foreground">{c.years_experience} yrs exp</span>}
                            </div>
                            {Array.isArray(c.skills) && c.skills.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">{c.skills.slice(0, 5).map((s, i) => <Badge key={i} variant="secondary" className="text-xs py-0">{s}</Badge>)}{c.skills.length > 5 && <Badge variant="outline" className="text-xs py-0">+{c.skills.length - 5}</Badge>}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {c.profile_url && <a href={c.profile_url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><FiExternalLink className="w-3.5 h-3.5 text-muted-foreground" /></a>}
                            <Button size="sm" variant={c.approved ? 'default' : 'outline'} onClick={() => toggleApproval(c.id)} className="rounded-lg text-xs h-8">
                              {c.approved ? <><FiCheck className="w-3 h-3 mr-1" />Approved</> : 'Approve'}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ranked">
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Ranked Shortlist</CardTitle>
                {localForm.recommendationSummary && <CardDescription className="text-xs">{localForm.recommendationSummary}</CardDescription>}
              </CardHeader>
              <CardContent>
                {loadingState === 'matching' ? <LoadingBlock text="Matching and ranking candidates..." /> : !Array.isArray(localForm.rankedCandidates) || localForm.rankedCandidates.length === 0 ? (
                  <EmptyBlock icon={FiBarChart2} title="No ranked candidates yet" desc="Approve sourced candidates, then click 'Match & Rank'" />
                ) : (
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-4 pr-3">
                      {localForm.rankedCandidates.map((rc, idx) => (
                        <div key={idx} className="p-4 bg-secondary/30 rounded-xl border border-transparent hover:border-border transition-colors">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-muted-foreground">#{rc.rank ?? (idx + 1)}</span>
                              <p className="text-sm font-semibold text-foreground">{rc.name ?? 'Unknown'}</p>
                            </div>
                            <Badge className={cn("text-sm font-semibold", scoreBadge(rc.overall_score ?? 0))}>{rc.overall_score ?? 0}%</Badge>
                          </div>
                          {rc.category_scores && typeof rc.category_scores === 'object' && (
                            <div className="grid grid-cols-5 gap-2 mb-3">
                              {Object.entries(rc.category_scores).map(([k, v]) => (
                                <div key={k} className="text-center">
                                  <div className="text-xs text-muted-foreground capitalize mb-1">{k.replace(/_/g, ' ')}</div>
                                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden"><div className={cn("h-full rounded-full", scoreColor(Number(v) ?? 0))} style={{ width: `${Number(v) ?? 0}%` }} /></div>
                                  <div className="text-xs font-medium mt-0.5">{Number(v) ?? 0}</div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-3 text-xs">
                            {Array.isArray(rc.matching_skills) && rc.matching_skills.length > 0 && <div><span className="text-muted-foreground font-medium">Matching: </span>{rc.matching_skills.map((s, i) => <Badge key={i} variant="secondary" className="text-xs mr-1 py-0">{s}</Badge>)}</div>}
                            {Array.isArray(rc.missing_skills) && rc.missing_skills.length > 0 && <div><span className="text-muted-foreground font-medium">Missing: </span>{rc.missing_skills.map((s, i) => <Badge key={i} variant="outline" className="text-xs mr-1 py-0 text-orange-600">{s}</Badge>)}</div>}
                          </div>
                          {Array.isArray(rc.strengths) && rc.strengths.length > 0 && <div className="mt-2"><span className="text-xs font-medium text-emerald-700">Strengths: </span><span className="text-xs text-muted-foreground">{rc.strengths.join(', ')}</span></div>}
                          {rc.justification && <p className="text-xs text-muted-foreground mt-2 leading-relaxed italic">{rc.justification}</p>}
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  function renderPipeline() {
    const stages = ['sourced', 'matched', 'evaluated', 'interview', 'offer', 'hired']
    const stageLabels: Record<string, string> = { sourced: 'Sourced', matched: 'Matched', evaluated: 'Evaluated', interview: 'Interview', offer: 'Offer', hired: 'Hired' }
    const stageColors: Record<string, string> = { sourced: 'bg-gray-100 border-gray-300', matched: 'bg-blue-50 border-blue-300', evaluated: 'bg-purple-50 border-purple-300', interview: 'bg-amber-50 border-amber-300', offer: 'bg-emerald-50 border-emerald-300', hired: 'bg-green-50 border-green-300' }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Candidate Pipeline</h1>
          <p className="text-sm text-muted-foreground mt-1">Track candidates across recruitment stages</p>
        </div>

        {allCandidates.length === 0 ? (
          <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
            <CardContent className="py-16"><EmptyBlock icon={FiUsers} title="Pipeline is empty" desc="Source candidates from a job requisition to populate the pipeline" /></CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {stages.map((stage) => {
              const stageCandidates = allCandidates.filter(c => c.stage === stage)
              return (
                <div key={stage} className="space-y-2">
                  <div className="flex items-center justify-between px-2">
                    <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">{stageLabels[stage]}</h3>
                    <Badge variant="secondary" className="text-xs">{stageCandidates.length}</Badge>
                  </div>
                  <div className={cn("min-h-[200px] rounded-xl border-2 border-dashed p-2 space-y-2", stageColors[stage] ?? 'bg-gray-50 border-gray-200')}>
                    {stageCandidates.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-8">No candidates</p>
                    ) : (
                      stageCandidates.map((c) => (
                        <button key={c.id} className="w-full p-2.5 bg-white rounded-lg shadow-sm border border-border hover:shadow-md transition-all text-left" onClick={() => { setSelectedCandidateId(c.id); setCandidateDialogOpen(true) }}>
                          <p className="text-xs font-medium text-foreground truncate">{c.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{c.current_title ?? ''}</p>
                          {(c.relevance_score ?? 0) > 0 && (
                            <div className="mt-1.5 flex items-center gap-1">
                              <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden"><div className={cn("h-full rounded-full", scoreColor(c.relevance_score ?? 0))} style={{ width: `${c.relevance_score ?? 0}%` }} /></div>
                              <span className="text-xs font-medium text-muted-foreground">{c.relevance_score}%</span>
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <Dialog open={candidateDialogOpen} onOpenChange={setCandidateDialogOpen}>
          <DialogContent className="max-w-lg rounded-xl">
            <DialogHeader>
              <DialogTitle className="text-base">Candidate Details</DialogTitle>
              <DialogDescription className="text-xs">Full profile and stage information</DialogDescription>
            </DialogHeader>
            {(() => {
              const c = allCandidates.find(cc => cc.id === selectedCandidateId)
              if (!c) return <p className="text-sm text-muted-foreground">Candidate not found</p>
              return (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{c.name}</h3>
                    <p className="text-sm text-muted-foreground">{c.current_title}{c.current_company ? ` at ${c.current_company}` : ''}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-xs text-muted-foreground">Location</span><p className="font-medium">{c.location ?? 'N/A'}</p></div>
                    <div><span className="text-xs text-muted-foreground">Experience</span><p className="font-medium">{c.years_experience ?? 'N/A'} years</p></div>
                    <div><span className="text-xs text-muted-foreground">Stage</span><p className="font-medium capitalize">{c.stage}</p></div>
                    <div><span className="text-xs text-muted-foreground">Score</span><p className="font-medium">{c.relevance_score ?? 'N/A'}%</p></div>
                  </div>
                  {c.email && <div><span className="text-xs text-muted-foreground">Email</span><p className="text-sm font-medium">{c.email}</p></div>}
                  {Array.isArray(c.skills) && c.skills.length > 0 && (
                    <div><span className="text-xs text-muted-foreground">Skills</span><div className="flex flex-wrap gap-1 mt-1">{c.skills.map((s, i) => <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>)}</div></div>
                  )}
                  {c.summary && <div><span className="text-xs text-muted-foreground">Summary</span>{renderMarkdown(c.summary)}</div>}
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" onClick={() => { setEvalCandidateId(c.name); setCurrentScreen('evaluations'); setCandidateDialogOpen(false) }} className="rounded-lg text-xs">Evaluate</Button>
                    <Button size="sm" variant="outline" onClick={() => { setSchedForm(prev => ({ ...prev, candidateName: c.name, candidateEmail: c.email ?? '' })); setCurrentScreen('interviews'); setCandidateDialogOpen(false) }} className="rounded-lg text-xs">Schedule Interview</Button>
                    <Button size="sm" variant="outline" onClick={() => { setCommForm(prev => ({ ...prev, candidateName: c.name, candidateEmail: c.email ?? '' })); setCurrentScreen('communications'); setCandidateDialogOpen(false) }} className="rounded-lg text-xs">Send Email</Button>
                  </div>
                </div>
              )
            })()}
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  function renderEvaluations() {
    const candidateOptions = allCandidates.map(c => c.name)
    const selectedCandReq = requisitions.find(r => Array.isArray(r.candidates) && r.candidates.some(c => c.name === evalCandidateId))

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Candidate Evaluation</h1>
          <p className="text-sm text-muted-foreground mt-1">Screen and analyze candidates</p>
        </div>

        <StatusBanner msg={statusMsg} />

        <Tabs defaultValue="screening" className="w-full">
          <TabsList className="bg-secondary/60 rounded-xl">
            <TabsTrigger value="screening" className="rounded-lg text-xs">Screening Evaluation</TabsTrigger>
            <TabsTrigger value="interview" className="rounded-lg text-xs">Interview Analysis</TabsTrigger>
          </TabsList>

          <TabsContent value="screening">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                <CardHeader className="pb-3"><CardTitle className="text-base">Select Candidate</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Candidate Name</Label>
                    <Input value={evalCandidateId} onChange={(e) => setEvalCandidateId(e.target.value)} placeholder="Enter or select candidate name" className="rounded-lg" />
                  </div>
                  {candidateOptions.length > 0 && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Quick Select</Label>
                      <div className="flex flex-wrap gap-1">
                        {candidateOptions.slice(0, 8).map((name, i) => (
                          <Button key={i} variant={evalCandidateId === name ? 'default' : 'outline'} size="sm" onClick={() => setEvalCandidateId(name)} className="rounded-lg text-xs h-7">{name}</Button>
                        ))}
                      </div>
                    </div>
                  )}
                  <Button onClick={() => handleEvaluate(evalCandidateId, selectedCandReq?.title ?? 'Open Role')} disabled={!evalCandidateId || loadingState === 'evaluating'} className="w-full rounded-xl shadow-md">
                    {loadingState === 'evaluating' ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" />Evaluating...</> : <><FiClipboard className="w-4 h-4 mr-2" />Run Screening</>}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                {loadingState === 'evaluating' ? (
                  <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><LoadingBlock text="Running candidate evaluation..." /></CardContent></Card>
                ) : !evalResult ? (
                  <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><EmptyBlock icon={FiClipboard} title="No evaluation yet" desc="Select a candidate and run screening" /></CardContent></Card>
                ) : (
                  <div className="space-y-4">
                    <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-base">{evalResult?.candidate_name ?? evalCandidateId}</CardTitle>
                            <CardDescription className="text-xs">{evalResult?.role ?? 'Evaluation'}</CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={cn("text-sm font-semibold", scoreBadge(evalResult?.overall_score ?? 0))}>{evalResult?.overall_score ?? 0}/100</Badge>
                            {evalResult?.recommendation && <Badge className={cn("text-xs", recBadge(evalResult.recommendation))}>{evalResult.recommendation.replace(/_/g, ' ')}</Badge>}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {evalResult?.competency_scores && typeof evalResult.competency_scores === 'object' && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Competency Scores</h4>
                            <div className="h-[250px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={Object.entries(evalResult.competency_scores).map(([k, v]) => ({ subject: k.replace(/_/g, ' '), score: Number(v) ?? 0, fullMark: 100 }))}>
                                  <PolarGrid stroke="hsl(214, 32%, 91%)" />
                                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} />
                                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                  <Radar name="Score" dataKey="score" stroke="hsl(12, 76%, 61%)" fill="hsl(12, 76%, 61%)" fillOpacity={0.3} />
                                </RadarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        {Array.isArray(evalResult?.screening_questions) && evalResult.screening_questions.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Screening Questions</h4>
                            <div className="space-y-1.5">
                              {evalResult.screening_questions.map((q: string, i: number) => (
                                <div key={i} className="flex gap-2 p-2 bg-secondary/30 rounded-lg">
                                  <span className="text-xs font-semibold text-primary mt-0.5">Q{i + 1}.</span>
                                  <p className="text-xs text-muted-foreground">{q}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {Array.isArray(evalResult?.assessment_notes) && evalResult.assessment_notes.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Assessment Notes</h4>
                            <div className="space-y-2">
                              {evalResult.assessment_notes.map((note: any, i: number) => (
                                <div key={i} className="p-3 bg-secondary/30 rounded-lg">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs font-medium capitalize">{note?.competency ?? ''}</span>
                                    {note?.score != null && <Badge className={cn("text-xs", scoreBadge(Number(note.score)))}>{note.score}</Badge>}
                                  </div>
                                  <p className="text-xs text-muted-foreground">{note?.notes ?? ''}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {evalResult?.summary && <div><h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Summary</h4>{renderMarkdown(evalResult.summary)}</div>}
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="interview">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                <CardHeader className="pb-3"><CardTitle className="text-base">Interview Feedback</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Candidate Name</Label>
                    <Input value={evalCandidateId} onChange={(e) => setEvalCandidateId(e.target.value)} placeholder="Candidate name" className="rounded-lg" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Interview Notes / Feedback *</Label>
                    <Textarea value={interviewNotes} onChange={(e) => setInterviewNotes(e.target.value)} placeholder="Enter interview observations, answers, behavioral cues..." rows={8} className="rounded-lg" />
                  </div>
                  <Button onClick={() => handleInterviewAnalysis(evalCandidateId, selectedCandReq?.title ?? 'Open Role')} disabled={!evalCandidateId || !interviewNotes.trim() || loadingState === 'analyzing'} className="w-full rounded-xl shadow-md">
                    {loadingState === 'analyzing' ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" />Analyzing...</> : <><FiTarget className="w-4 h-4 mr-2" />Analyze Interview</>}
                  </Button>
                </CardContent>
              </Card>

              <div className="lg:col-span-2">
                {loadingState === 'analyzing' ? (
                  <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><LoadingBlock text="Analyzing interview performance..." /></CardContent></Card>
                ) : !interviewAnalysisResult ? (
                  <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><EmptyBlock icon={FiTarget} title="No interview analysis yet" desc="Enter interview notes and click Analyze Interview" /></CardContent></Card>
                ) : (
                  <div className="space-y-4">
                    <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-base">{interviewAnalysisResult?.candidate_name ?? evalCandidateId}</CardTitle>
                            <CardDescription className="text-xs">{interviewAnalysisResult?.role ?? 'Interview Analysis'}</CardDescription>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={cn("text-sm font-semibold", scoreBadge(interviewAnalysisResult?.overall_score ?? 0))}>{interviewAnalysisResult?.overall_score ?? 0}/100</Badge>
                            {interviewAnalysisResult?.recommendation && <Badge className={cn("text-xs", recBadge(interviewAnalysisResult.recommendation))}>{interviewAnalysisResult.recommendation.replace(/_/g, ' ')}</Badge>}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {interviewAnalysisResult?.competency_scores && typeof interviewAnalysisResult.competency_scores === 'object' && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Competency Scores</h4>
                            <div className="h-[250px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <RadarChart data={Object.entries(interviewAnalysisResult.competency_scores).map(([k, v]) => ({ subject: k.replace(/_/g, ' '), score: Number(v) ?? 0, fullMark: 100 }))}>
                                  <PolarGrid stroke="hsl(214, 32%, 91%)" />
                                  <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} />
                                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                  <Radar name="Score" dataKey="score" stroke="hsl(173, 58%, 39%)" fill="hsl(173, 58%, 39%)" fillOpacity={0.3} />
                                </RadarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {Array.isArray(interviewAnalysisResult?.strengths) && interviewAnalysisResult.strengths.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-emerald-700 uppercase mb-2">Strengths</h4>
                              <div className="space-y-1">{interviewAnalysisResult.strengths.map((s: string, i: number) => <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground"><FiCheck className="w-3 h-3 text-emerald-500 mt-0.5 flex-shrink-0" />{s}</div>)}</div>
                            </div>
                          )}
                          {Array.isArray(interviewAnalysisResult?.concerns) && interviewAnalysisResult.concerns.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold text-amber-700 uppercase mb-2">Concerns</h4>
                              <div className="space-y-1">{interviewAnalysisResult.concerns.map((c: string, i: number) => <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground"><FiAlertCircle className="w-3 h-3 text-amber-500 mt-0.5 flex-shrink-0" />{c}</div>)}</div>
                            </div>
                          )}
                        </div>

                        {Array.isArray(interviewAnalysisResult?.key_examples) && interviewAnalysisResult.key_examples.length > 0 && (
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Key Examples</h4>
                            <div className="space-y-2">{interviewAnalysisResult.key_examples.map((ex: any, i: number) => (
                              <div key={i} className="p-3 bg-secondary/30 rounded-lg">
                                <div className="flex items-center justify-between mb-1"><span className="text-xs font-medium capitalize">{ex?.competency ?? ''}</span>{ex?.rating && <Badge variant="secondary" className="text-xs">{ex.rating}</Badge>}</div>
                                <p className="text-xs text-muted-foreground">{ex?.observation ?? ''}</p>
                              </div>
                            ))}</div>
                          </div>
                        )}

                        {interviewAnalysisResult?.recommendation_reasoning && <div><h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Reasoning</h4>{renderMarkdown(interviewAnalysisResult.recommendation_reasoning)}</div>}
                        {interviewAnalysisResult?.summary && <div><h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Summary</h4>{renderMarkdown(interviewAnalysisResult.summary)}</div>}
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  function renderInterviews() {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Interview Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">Schedule and manage interviews</p>
        </div>

        <StatusBanner msg={statusMsg} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
            <CardHeader className="pb-3"><CardTitle className="text-base">Schedule Interview</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Name *</Label><Input value={schedForm.candidateName} onChange={(e) => setSchedForm(prev => ({ ...prev, candidateName: e.target.value }))} placeholder="Candidate name" className="rounded-lg" /></div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Email *</Label><Input value={schedForm.candidateEmail} onChange={(e) => setSchedForm(prev => ({ ...prev, candidateEmail: e.target.value }))} type="email" placeholder="candidate@email.com" className="rounded-lg" /></div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Interviewer Email(s) *</Label><Input value={schedForm.interviewerEmails} onChange={(e) => setSchedForm(prev => ({ ...prev, interviewerEmails: e.target.value }))} placeholder="interviewer@company.com" className="rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label className="text-xs font-medium">Start Date</Label><Input value={schedForm.dateStart} onChange={(e) => setSchedForm(prev => ({ ...prev, dateStart: e.target.value }))} type="date" className="rounded-lg" /></div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">End Date</Label><Input value={schedForm.dateEnd} onChange={(e) => setSchedForm(prev => ({ ...prev, dateEnd: e.target.value }))} type="date" className="rounded-lg" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Duration</Label>
                  <Select value={schedForm.duration} onValueChange={(v) => setSchedForm(prev => ({ ...prev, duration: v }))}>
                    <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 min</SelectItem>
                      <SelectItem value="45">45 min</SelectItem>
                      <SelectItem value="60">60 min</SelectItem>
                      <SelectItem value="90">90 min</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Type</Label><Input value={schedForm.interviewType} onChange={(e) => setSchedForm(prev => ({ ...prev, interviewType: e.target.value }))} placeholder="Technical" className="rounded-lg" /></div>
              </div>
              <Button onClick={handleScheduleInterview} disabled={!schedForm.candidateName || !schedForm.candidateEmail || !schedForm.interviewerEmails || loadingState === 'scheduling'} className="w-full rounded-xl shadow-md mt-2">
                {loadingState === 'scheduling' ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" />Scheduling...</> : <><FiCalendar className="w-4 h-4 mr-2" />Schedule Interview</>}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardHeader className="pb-3"><CardTitle className="text-base">Scheduled Interviews</CardTitle><CardDescription className="text-xs">{interviews.length} interviews</CardDescription></CardHeader>
              <CardContent>
                {interviews.length === 0 ? (
                  <EmptyBlock icon={FiCalendar} title="No interviews scheduled" desc="Fill in the form to schedule an interview" />
                ) : (
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3 pr-3">
                      {interviews.map((intv) => (
                        <div key={intv.id} className="p-4 bg-secondary/30 rounded-xl border border-transparent hover:border-border transition-colors">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <p className="text-sm font-medium text-foreground">{intv.candidate_name}</p>
                              {intv.role && <p className="text-xs text-muted-foreground">{intv.role}</p>}
                            </div>
                            <Badge className={cn("text-xs", intv.status === 'scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' : intv.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-50 text-gray-700 border-gray-200')}>{intv.status}</Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                            <div className="flex items-center gap-1"><FiUser className="w-3 h-3" />{intv.interviewer}</div>
                            <div className="flex items-center gap-1"><FiClock className="w-3 h-3" />{intv.duration_minutes} min</div>
                            {intv.date_time && <div className="flex items-center gap-1"><FiCalendar className="w-3 h-3" />{(() => { try { return new Date(intv.date_time).toLocaleString() } catch { return intv.date_time } })()}</div>}
                            {intv.meeting_link && <a href={intv.meeting_link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline"><FiExternalLink className="w-3 h-3" />Meeting Link</a>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  function renderOffers() {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Offer Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Prepare compensation packages and negotiate offers</p>
        </div>

        <StatusBanner msg={statusMsg} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
            <CardHeader className="pb-3"><CardTitle className="text-base">Prepare Offer</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Name *</Label><Input value={offerForm.candidateName} onChange={(e) => setOfferForm(prev => ({ ...prev, candidateName: e.target.value }))} placeholder="Candidate name" className="rounded-lg" /></div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Role *</Label><Input value={offerForm.role} onChange={(e) => setOfferForm(prev => ({ ...prev, role: e.target.value }))} placeholder="e.g., Senior Engineer" className="rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label className="text-xs font-medium">Budget Min ($)</Label><Input value={offerForm.salaryBudgetMin} onChange={(e) => setOfferForm(prev => ({ ...prev, salaryBudgetMin: e.target.value }))} type="number" placeholder="120000" className="rounded-lg" /></div>
                <div className="space-y-1.5"><Label className="text-xs font-medium">Budget Max ($)</Label><Input value={offerForm.salaryBudgetMax} onChange={(e) => setOfferForm(prev => ({ ...prev, salaryBudgetMax: e.target.value }))} type="number" placeholder="180000" className="rounded-lg" /></div>
              </div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Expectations</Label><Textarea value={offerForm.candidateExpectations} onChange={(e) => setOfferForm(prev => ({ ...prev, candidateExpectations: e.target.value }))} placeholder="What the candidate is expecting..." rows={3} className="rounded-lg" /></div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Location</Label><Input value={offerForm.offerLocation} onChange={(e) => setOfferForm(prev => ({ ...prev, offerLocation: e.target.value }))} placeholder="City, State" className="rounded-lg" /></div>
              <Button onClick={handlePrepareOffer} disabled={!offerForm.candidateName || !offerForm.role || loadingState === 'offer'} className="w-full rounded-xl shadow-md mt-2">
                {loadingState === 'offer' ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" />Preparing...</> : <><FiDollarSign className="w-4 h-4 mr-2" />Prepare Offer</>}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            {loadingState === 'offer' ? (
              <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><LoadingBlock text="Preparing compensation package..." /></CardContent></Card>
            ) : !offerResult ? (
              <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md"><CardContent className="p-6"><EmptyBlock icon={FiDollarSign} title="No offer prepared yet" desc="Fill in candidate details and click Prepare Offer" /></CardContent></Card>
            ) : (
              <div className="space-y-4">
                <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">{offerResult?.candidate_name ?? offerForm.candidateName}</CardTitle>
                        <CardDescription className="text-xs">{offerResult?.role ?? offerForm.role} - Compensation Package</CardDescription>
                      </div>
                      <Button size="sm" onClick={handleSendOffer} className="rounded-lg"><FiSend className="w-3 h-3 mr-1" />Send Offer</Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {offerResult?.recommended_offer && typeof offerResult.recommended_offer === 'object' && (
                      <div>
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Recommended Offer</h4>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                          {[
                            { label: 'Base Salary', value: offerResult.recommended_offer.base_salary, color: 'text-blue-600' },
                            { label: 'Bonus', value: offerResult.recommended_offer.bonus_percentage ? `${offerResult.recommended_offer.bonus_percentage}%` : 'N/A', color: 'text-emerald-600' },
                            { label: 'Equity', value: offerResult.recommended_offer.equity_value, color: 'text-purple-600' },
                            { label: 'Benefits', value: offerResult.recommended_offer.benefits_value, color: 'text-amber-600' },
                            { label: 'Total Comp', value: offerResult.recommended_offer.total_compensation, color: 'text-foreground font-bold' },
                          ].map((item, i) => (
                            <div key={i} className="bg-secondary/40 rounded-xl p-3 text-center">
                              <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                              <p className={cn("text-sm font-semibold", item.color)}>{typeof item.value === 'number' ? `$${item.value.toLocaleString()}` : item.value ?? 'N/A'}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {offerResult?.market_benchmarks && typeof offerResult.market_benchmarks === 'object' && (
                      <div>
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Market Benchmarks</h4>
                        <div className="h-[200px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[
                              { name: 'P25', value: offerResult.market_benchmarks.p25 ?? 0 },
                              { name: 'P50', value: offerResult.market_benchmarks.p50 ?? 0 },
                              { name: 'P75', value: offerResult.market_benchmarks.p75 ?? 0 },
                              { name: 'P90', value: offerResult.market_benchmarks.p90 ?? 0 },
                            ]}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
                              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                              <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                              <Tooltip formatter={(v: any) => [`$${Number(v).toLocaleString()}`, 'Salary']} />
                              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                                {[0, 1, 2, 3].map((i) => <Cell key={i} fill={CHART_COLORS[i]} />)}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        {offerResult.market_benchmarks.data_source && <p className="text-xs text-muted-foreground mt-1">Source: {offerResult.market_benchmarks.data_source}</p>}
                      </div>
                    )}

                    {offerResult?.negotiation_range && typeof offerResult.negotiation_range === 'object' && (
                      <div>
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-3">Negotiation Range</h4>
                        <div className="grid grid-cols-3 gap-3">
                          <div className="bg-red-50/50 rounded-xl p-3 text-center border border-red-100">
                            <p className="text-xs text-red-600 mb-1">Minimum</p>
                            <p className="text-sm font-semibold text-red-700">${(offerResult.negotiation_range.minimum ?? 0).toLocaleString()}</p>
                          </div>
                          <div className="bg-blue-50/50 rounded-xl p-3 text-center border border-blue-100">
                            <p className="text-xs text-blue-600 mb-1">Target</p>
                            <p className="text-sm font-semibold text-blue-700">${(offerResult.negotiation_range.target ?? 0).toLocaleString()}</p>
                          </div>
                          <div className="bg-emerald-50/50 rounded-xl p-3 text-center border border-emerald-100">
                            <p className="text-xs text-emerald-600 mb-1">Maximum</p>
                            <p className="text-sm font-semibold text-emerald-700">${(offerResult.negotiation_range.maximum ?? 0).toLocaleString()}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {Array.isArray(offerResult?.talking_points) && offerResult.talking_points.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Talking Points</h4>
                        <div className="space-y-1.5">{offerResult.talking_points.map((tp: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-muted-foreground"><FiArrowRight className="w-3 h-3 text-primary mt-0.5 flex-shrink-0" />{tp}</div>
                        ))}</div>
                      </div>
                    )}

                    {offerResult?.risk_assessment && <div><h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Risk Assessment</h4>{renderMarkdown(offerResult.risk_assessment)}</div>}
                    {offerResult?.justification && <div><h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">Justification</h4>{renderMarkdown(offerResult.justification)}</div>}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  function renderCommunications() {
    const COMM_TYPES = [
      { value: 'application_received', label: 'Application Received' },
      { value: 'screening_invite', label: 'Screening Invite' },
      { value: 'interview_scheduled', label: 'Interview Scheduled' },
      { value: 'rejection', label: 'Rejection' },
      { value: 'offer_letter', label: 'Offer Letter' },
      { value: 'general_update', label: 'General Update' },
    ]

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Communications</h1>
          <p className="text-sm text-muted-foreground mt-1">Send emails and track communications</p>
        </div>

        <StatusBanner msg={statusMsg} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
            <CardHeader className="pb-3"><CardTitle className="text-base">Send Communication</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Name *</Label><Input value={commForm.candidateName} onChange={(e) => setCommForm(prev => ({ ...prev, candidateName: e.target.value }))} placeholder="Full name" className="rounded-lg" /></div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Candidate Email *</Label><Input value={commForm.candidateEmail} onChange={(e) => setCommForm(prev => ({ ...prev, candidateEmail: e.target.value }))} type="email" placeholder="candidate@email.com" className="rounded-lg" /></div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Communication Type</Label>
                <Select value={commForm.commType} onValueChange={(v) => setCommForm(prev => ({ ...prev, commType: v }))}>
                  <SelectTrigger className="rounded-lg"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COMM_TYPES.map((ct) => <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label className="text-xs font-medium">Custom Message / Context</Label><Textarea value={commForm.customMessage} onChange={(e) => setCommForm(prev => ({ ...prev, customMessage: e.target.value }))} placeholder="Additional context or custom message..." rows={4} className="rounded-lg" /></div>
              <Button onClick={handleSendCommunication} disabled={!commForm.candidateName || !commForm.candidateEmail || loadingState === 'comm'} className="w-full rounded-xl shadow-md mt-2">
                {loadingState === 'comm' ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" />Sending...</> : <><FiSend className="w-4 h-4 mr-2" />Send Email</>}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
              <CardHeader className="pb-3"><CardTitle className="text-base">Communication Log</CardTitle><CardDescription className="text-xs">{communications.length} communications sent</CardDescription></CardHeader>
              <CardContent>
                {communications.length === 0 ? (
                  <EmptyBlock icon={FiMail} title="No communications yet" desc="Send an email to a candidate to get started" />
                ) : (
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-3 pr-3">
                      {communications.map((comm) => (
                        <div key={comm.id} className="p-4 bg-secondary/30 rounded-xl border border-transparent hover:border-border transition-colors">
                          <div className="flex items-start justify-between mb-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-foreground truncate">{comm.subject}</p>
                              <p className="text-xs text-muted-foreground">{comm.recipient}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <Badge variant="secondary" className="text-xs">{(comm.communication_type ?? '').replace(/_/g, ' ')}</Badge>
                              <Badge className={cn("text-xs", comm.status === 'sent' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-50 text-gray-700 border-gray-200')}>{comm.status}</Badge>
                            </div>
                          </div>
                          {comm.message_preview && <p className="text-xs text-muted-foreground line-clamp-2">{comm.message_preview}</p>}
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-muted-foreground/60">{getTimeAgo(comm.timestamp)}</span>
                            {comm.follow_up_needed && <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">Follow-up needed</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // ══════════════════════════════════════════════════════════════
  // ── MAIN RENDER ──
  // ══════════════════════════════════════════════════════════════

  const screenMap: Record<ScreenName, () => React.ReactNode> = {
    dashboard: renderDashboard,
    requisitions: renderRequisitions,
    pipeline: renderPipeline,
    evaluations: renderEvaluations,
    interviews: renderInterviews,
    offers: renderOffers,
    communications: renderCommunications,
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-[hsl(210,20%,97%)] via-[hsl(220,25%,95%)] to-[hsl(230,15%,97%)] text-foreground font-sans">
        <div className="flex h-screen overflow-hidden">
          {/* Sidebar */}
          <div className={cn("flex-shrink-0 transition-all duration-300", sidebarCollapsed ? 'w-16' : 'w-60')}>
            <div className="h-full flex flex-col border-r border-border bg-white/75 backdrop-blur-md">
              <div className="flex items-center gap-2 p-4 border-b border-border">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground flex-shrink-0">
                  <FiBriefcase className="w-4 h-4" />
                </div>
                {!sidebarCollapsed && <span className="font-semibold text-sm tracking-tight text-foreground truncate">RecruitAI</span>}
                <button onClick={() => setSidebarCollapsed(prev => !prev)} className="ml-auto p-1 rounded-md hover:bg-secondary transition-colors flex-shrink-0">
                  {sidebarCollapsed ? <FiChevronRight className="w-4 h-4 text-muted-foreground" /> : <FiChevronLeft className="w-4 h-4 text-muted-foreground" />}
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
                        onClick={() => setCurrentScreen(item.key)}
                        className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200", isActive ? "bg-primary text-primary-foreground shadow-md" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    )
                  })}
                </nav>
              </ScrollArea>

              {!sidebarCollapsed && (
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
          </div>

          {/* Main content */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Top bar */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-white/50 backdrop-blur-sm flex-shrink-0">
              <div className="text-xs text-muted-foreground">
                {NAV_ITEMS.find(n => n.key === currentScreen)?.label ?? 'Dashboard'}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
                </div>
              </div>
            </div>

            {/* Content area */}
            <ScrollArea className="flex-1">
              <div className="p-6 max-w-7xl mx-auto">
                {screenMap[currentScreen]()}
              </div>

              {/* Agent Info Footer */}
              <div className="px-6 pb-6 max-w-7xl mx-auto">
                <Card className="bg-white/50 backdrop-blur-sm border-white/[0.18] rounded-xl">
                  <CardContent className="p-4">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Powered by AI Agents</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
                      {Object.entries(AGENT_MAP).map(([id, name]) => (
                        <div key={id} className={cn("flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs transition-colors", activeAgentId === id ? 'bg-blue-50 text-blue-700' : 'bg-secondary/40 text-muted-foreground')}>
                          <div className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", activeAgentId === id ? 'bg-blue-500 animate-pulse' : 'bg-gray-300')} />
                          <span className="truncate">{name}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
