'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { FiSearch, FiLoader, FiCheck, FiX, FiStar, FiMapPin, FiExternalLink, FiBarChart2 } from 'react-icons/fi'

interface Candidate {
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
}

interface RankedCandidate {
  name: string
  rank: number
  overall_score: number
  category_scores?: {
    technical_skills?: number
    experience_level?: number
    culture_fit?: number
    education?: number
    leadership?: number
  }
  matching_skills?: string[]
  missing_skills?: string[]
  strengths?: string[]
  concerns?: string[]
  justification?: string
}

interface Requisition {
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
  candidates: Candidate[]
  rankedCandidates: RankedCandidate[]
  searchSummary: string
  recommendationSummary: string
  candidateCount: number
  createdAt: string
}

interface RequisitionDetailProps {
  requisition: Requisition | null
  onUpdateRequisition: (req: Requisition) => void
  onSourceCandidates: (req: Requisition) => Promise<void>
  onMatchCandidates: (req: Requisition) => Promise<void>
  onCreateRequisition: (req: Requisition) => void
  isNewReq: boolean
  loading: string | null
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
}

function scoreColor(score: number): string {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-amber-500'
  if (score >= 40) return 'bg-orange-500'
  return 'bg-red-500'
}

function scoreTextColor(score: number): string {
  if (score >= 80) return 'text-emerald-700 bg-emerald-50'
  if (score >= 60) return 'text-amber-700 bg-amber-50'
  if (score >= 40) return 'text-orange-700 bg-orange-50'
  return 'text-red-700 bg-red-50'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground">{line}</p>
      })}
    </div>
  )
}

export default function RequisitionDetail({ requisition, onUpdateRequisition, onSourceCandidates, onMatchCandidates, onCreateRequisition, isNewReq, loading, statusMsg }: RequisitionDetailProps) {
  const [form, setForm] = useState<Requisition>(requisition ?? {
    id: '', title: '', description: '', requirements: '', skills: '', salaryMin: '', salaryMax: '', location: '', department: '', timeline: '', status: 'active', candidates: [], rankedCandidates: [], searchSummary: '', recommendationSummary: '', candidateCount: 0, createdAt: ''
  })

  React.useEffect(() => {
    if (requisition) setForm(requisition)
  }, [requisition])

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    if (isNewReq) {
      onCreateRequisition({ ...form, id: `req_${Date.now()}`, createdAt: new Date().toISOString(), status: 'active' })
    } else {
      onUpdateRequisition(form)
    }
  }

  const toggleApproval = (candidateId: string) => {
    const updated = { ...form, candidates: form.candidates.map(c => c.id === candidateId ? { ...c, approved: !c.approved } : c) }
    setForm(updated)
    onUpdateRequisition(updated)
  }

  const approvedCount = Array.isArray(form.candidates) ? form.candidates.filter(c => c.approved).length : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{isNewReq ? 'New Requisition' : (form.title || 'Job Requisition')}</h1>
          <p className="text-sm text-muted-foreground mt-1">{isNewReq ? 'Create a new job posting' : 'Manage candidates and sourcing'}</p>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-3 rounded-xl text-sm flex items-center gap-2 ${statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : statusMsg.type === 'error' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
          {statusMsg.type === 'success' && <FiCheck className="w-4 h-4 flex-shrink-0" />}
          {statusMsg.type === 'error' && <FiX className="w-4 h-4 flex-shrink-0" />}
          {statusMsg.type === 'info' && <FiLoader className="w-4 h-4 flex-shrink-0 animate-spin" />}
          {statusMsg.text}
        </div>
      )}

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="bg-secondary/60 rounded-xl">
          <TabsTrigger value="details" className="rounded-lg text-xs">Job Details</TabsTrigger>
          <TabsTrigger value="sourced" className="rounded-lg text-xs">Sourced ({Array.isArray(form.candidates) ? form.candidates.length : 0})</TabsTrigger>
          <TabsTrigger value="ranked" className="rounded-lg text-xs">Ranked ({Array.isArray(form.rankedCandidates) ? form.rankedCandidates.length : 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <Card className="bg-white/75 backdrop-blur-md border-white/[0.18] rounded-xl shadow-md">
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Job Title *</Label>
                  <Input value={form.title} onChange={(e) => updateField('title', e.target.value)} placeholder="e.g., Senior Software Engineer" className="rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Department</Label>
                  <Input value={form.department} onChange={(e) => updateField('department', e.target.value)} placeholder="e.g., Engineering" className="rounded-lg" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Description *</Label>
                <Textarea value={form.description} onChange={(e) => updateField('description', e.target.value)} placeholder="Describe the role, responsibilities..." rows={4} className="rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Requirements *</Label>
                <Textarea value={form.requirements} onChange={(e) => updateField('requirements', e.target.value)} placeholder="List required qualifications..." rows={3} className="rounded-lg" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Key Skills (comma-separated)</Label>
                <Input value={form.skills} onChange={(e) => updateField('skills', e.target.value)} placeholder="React, TypeScript, Node.js, AWS" className="rounded-lg" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Salary Min ($)</Label>
                  <Input value={form.salaryMin} onChange={(e) => updateField('salaryMin', e.target.value)} placeholder="100000" type="number" className="rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Salary Max ($)</Label>
                  <Input value={form.salaryMax} onChange={(e) => updateField('salaryMax', e.target.value)} placeholder="150000" type="number" className="rounded-lg" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Location</Label>
                  <Input value={form.location} onChange={(e) => updateField('location', e.target.value)} placeholder="San Francisco, CA" className="rounded-lg" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Hiring Timeline</Label>
                <Input value={form.timeline} onChange={(e) => updateField('timeline', e.target.value)} placeholder="e.g., Q1 2025" className="rounded-lg" />
              </div>
              <Separator />
              <div className="flex gap-3">
                <Button onClick={handleSave} className="rounded-xl shadow-md">
                  {isNewReq ? 'Create Requisition' : 'Save Changes'}
                </Button>
                {!isNewReq && form.title && (
                  <Button variant="outline" onClick={() => onSourceCandidates(form)} disabled={loading === 'sourcing'} className="rounded-xl">
                    {loading === 'sourcing' ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiSearch className="w-4 h-4 mr-2" />}
                    Source Candidates
                  </Button>
                )}
                {!isNewReq && approvedCount > 0 && (
                  <Button variant="outline" onClick={() => onMatchCandidates(form)} disabled={loading === 'matching'} className="rounded-xl">
                    {loading === 'matching' ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiBarChart2 className="w-4 h-4 mr-2" />}
                    Match & Rank ({approvedCount})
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
              {form.searchSummary && <CardDescription className="text-xs">{form.searchSummary}</CardDescription>}
            </CardHeader>
            <CardContent>
              {loading === 'sourcing' ? (
                <div className="py-12 text-center">
                  <FiLoader className="w-8 h-8 mx-auto text-primary animate-spin mb-3" />
                  <p className="text-sm text-muted-foreground">Sourcing candidates across platforms...</p>
                  <div className="mt-4 space-y-2 max-w-xs mx-auto">
                    <div className="h-3 bg-muted rounded-full animate-pulse" />
                    <div className="h-3 bg-muted rounded-full animate-pulse w-3/4" />
                    <div className="h-3 bg-muted rounded-full animate-pulse w-1/2" />
                  </div>
                </div>
              ) : !Array.isArray(form.candidates) || form.candidates.length === 0 ? (
                <div className="py-12 text-center">
                  <FiSearch className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No candidates sourced yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Click "Source Candidates" from the Job Details tab to begin</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2 pr-3">
                    {form.candidates.map((c) => (
                      <div key={c.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${c.approved ? 'bg-emerald-50/50 border-emerald-200' : 'bg-secondary/30 border-transparent hover:bg-secondary/50'}`}>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground truncate">{c.name ?? 'Unknown'}</p>
                            {(c.relevance_score ?? 0) > 0 && (
                              <Badge className={`text-xs ${scoreTextColor(c.relevance_score ?? 0)}`}>{c.relevance_score}%</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">{c.current_title ?? ''}{c.current_company ? ` at ${c.current_company}` : ''}</p>
                          <div className="flex items-center gap-3 mt-1">
                            {c.location && <span className="text-xs text-muted-foreground flex items-center gap-1"><FiMapPin className="w-3 h-3" />{c.location}</span>}
                            {(c.years_experience ?? 0) > 0 && <span className="text-xs text-muted-foreground">{c.years_experience} yrs exp</span>}
                          </div>
                          {Array.isArray(c.skills) && c.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {c.skills.slice(0, 5).map((s, i) => <Badge key={i} variant="secondary" className="text-xs py-0">{s}</Badge>)}
                              {c.skills.length > 5 && <Badge variant="outline" className="text-xs py-0">+{c.skills.length - 5}</Badge>}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {c.profile_url && (
                            <a href={c.profile_url} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                              <FiExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                            </a>
                          )}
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
              {form.recommendationSummary && <CardDescription className="text-xs">{form.recommendationSummary}</CardDescription>}
            </CardHeader>
            <CardContent>
              {loading === 'matching' ? (
                <div className="py-12 text-center">
                  <FiLoader className="w-8 h-8 mx-auto text-primary animate-spin mb-3" />
                  <p className="text-sm text-muted-foreground">Matching and ranking candidates...</p>
                  <div className="mt-4 space-y-2 max-w-xs mx-auto">
                    <div className="h-3 bg-muted rounded-full animate-pulse" />
                    <div className="h-3 bg-muted rounded-full animate-pulse w-3/4" />
                  </div>
                </div>
              ) : !Array.isArray(form.rankedCandidates) || form.rankedCandidates.length === 0 ? (
                <div className="py-12 text-center">
                  <FiBarChart2 className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No ranked candidates yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Approve sourced candidates, then click "Match & Rank"</p>
                </div>
              ) : (
                <ScrollArea className="h-[500px]">
                  <div className="space-y-4 pr-3">
                    {form.rankedCandidates.map((rc, idx) => (
                      <div key={idx} className="p-4 bg-secondary/30 rounded-xl border border-transparent hover:border-border transition-colors">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-muted-foreground">#{rc.rank ?? (idx + 1)}</span>
                              <p className="text-sm font-semibold text-foreground">{rc.name ?? 'Unknown'}</p>
                            </div>
                          </div>
                          <Badge className={`text-sm font-semibold ${scoreTextColor(rc.overall_score ?? 0)}`}>{rc.overall_score ?? 0}%</Badge>
                        </div>
                        {rc.category_scores && (
                          <div className="grid grid-cols-5 gap-2 mb-3">
                            {Object.entries(rc.category_scores).map(([k, v]) => (
                              <div key={k} className="text-center">
                                <div className="text-xs text-muted-foreground capitalize mb-1">{k.replace(/_/g, ' ')}</div>
                                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                                  <div className={`h-full rounded-full ${scoreColor(Number(v) ?? 0)}`} style={{ width: `${Number(v) ?? 0}%` }} />
                                </div>
                                <div className="text-xs font-medium mt-0.5">{Number(v) ?? 0}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-4 text-xs">
                          {Array.isArray(rc.matching_skills) && rc.matching_skills.length > 0 && (
                            <div>
                              <span className="text-muted-foreground font-medium">Matching: </span>
                              {rc.matching_skills.map((s, i) => <Badge key={i} variant="secondary" className="text-xs mr-1 py-0">{s}</Badge>)}
                            </div>
                          )}
                          {Array.isArray(rc.missing_skills) && rc.missing_skills.length > 0 && (
                            <div>
                              <span className="text-muted-foreground font-medium">Missing: </span>
                              {rc.missing_skills.map((s, i) => <Badge key={i} variant="outline" className="text-xs mr-1 py-0 text-orange-600">{s}</Badge>)}
                            </div>
                          )}
                        </div>
                        {rc.justification && (
                          <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{rc.justification}</p>
                        )}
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
