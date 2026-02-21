'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn } from '@/lib/utils'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import {
  FiHome, FiBookOpen, FiTrendingUp, FiSettings,
  FiSend, FiCalendar, FiGithub, FiMail,
  FiChevronLeft, FiChevronRight,
  FiStar, FiTarget, FiAward, FiClock,
  FiCode, FiZap, FiCheckCircle, FiAlertCircle,
  FiExternalLink, FiPlay, FiCpu, FiLayers,
  FiBookmark, FiArrowUp, FiArrowDown, FiMinus
} from 'react-icons/fi'

// --- Agent IDs ---
const MENTOR_COORDINATOR = '69994f68cfb4f05aa49ea84b'
const EMAIL_RESOURCE = '69994fab93fc697812ccae91'
const CALENDAR_SCHEDULING = '69994facfc4ac560ff1863bb'
const GITHUB_EXERCISE = '69994fadfc4ac560ff1863bd'

// --- TypeScript Interfaces ---
interface Exercise {
  title: string
  instructions: string
  prompt_template: string
  expected_output: string
  difficulty: string
  estimated_time: string
  tips: string
}

interface Resource {
  title: string
  source: string
  url: string
  type: string
  description: string
  relevance_score: string
  difficulty_level: string
}

interface LearningPathStep {
  step: string
  title: string
  description: string
  estimated_time: string
  difficulty: string
}

interface SkillScore {
  skill_name: string
  score: string
  trend: string
}

interface SkillAssessment {
  overall_proficiency: string
  strengths: string[]
  improvement_areas: string[]
  recommendations: string[]
  feedback: string
  next_steps: string
  skill_scores: SkillScore[]
}

interface Milestone {
  title: string
  description: string
  target_date: string
  status: string
  linked_skills: string
}

interface SessionData {
  id: string
  date: string
  topic: string
  domain: string
  skillAreas: string[]
  session_overview: string
  welcome_message: string
  learning_path: LearningPathStep[]
  exercises: Exercise[]
  resources: Resource[]
  skill_assessment: SkillAssessment
  milestones: Milestone[]
}

interface SettingsData {
  name: string
  email: string
  domain: string
  learningStyle: string
}

// --- Sample Data ---
const SAMPLE_SESSION: SessionData = {
  id: 'sample-001',
  date: '2025-01-15',
  topic: 'Chain-of-Thought Prompting',
  domain: 'Software Engineering',
  skillAreas: ['Chain-of-Thought', 'Reasoning', 'Structured Output'],
  session_overview: 'This session covers advanced chain-of-thought prompting techniques for software engineering tasks. You will learn to break down complex problems into step-by-step reasoning chains that produce more accurate and reliable AI outputs.',
  welcome_message: 'Welcome to your Chain-of-Thought Prompting masterclass! Today we will explore how structured reasoning transforms AI outputs from generic responses to precise, actionable solutions.',
  learning_path: [
    { step: '1', title: 'Understanding CoT Fundamentals', description: 'Learn the core principles behind chain-of-thought prompting and why it improves reasoning.', estimated_time: '15 min', difficulty: 'Beginner' },
    { step: '2', title: 'Building Reasoning Chains', description: 'Practice constructing multi-step reasoning prompts for code review and debugging.', estimated_time: '25 min', difficulty: 'Intermediate' },
    { step: '3', title: 'Advanced CoT Patterns', description: 'Explore self-consistency, tree-of-thought, and zero-shot CoT techniques.', estimated_time: '30 min', difficulty: 'Advanced' },
    { step: '4', title: 'Real-World Application', description: 'Apply CoT prompting to architecture decisions, code generation, and documentation.', estimated_time: '20 min', difficulty: 'Advanced' }
  ],
  exercises: [
    { title: 'Debug Analysis with CoT', instructions: 'Use chain-of-thought prompting to analyze a buggy code snippet step by step.', prompt_template: 'Analyze the following code for bugs. Think step by step:\n1. First, identify what the code is supposed to do\n2. Trace the execution flow\n3. Identify any logical errors\n4. Suggest a fix\n\nCode:\n```python\ndef calculate_average(numbers):\n    total = 0\n    for n in numbers:\n        total += n\n    return total / len(numbers)\n```', expected_output: 'A step-by-step analysis identifying the division-by-zero risk when the list is empty, with a suggested guard clause.', difficulty: 'Intermediate', estimated_time: '15 min', tips: 'Focus on edge cases that the model might miss without explicit reasoning steps.' },
    { title: 'Architecture Decision Prompt', instructions: 'Create a CoT prompt that helps an AI evaluate microservices vs monolith for a given scenario.', prompt_template: 'I need to decide between microservices and monolithic architecture for [project]. Walk me through the decision:\n1. Analyze the project requirements\n2. Consider team size and expertise\n3. Evaluate scalability needs\n4. Assess deployment complexity\n5. Make a recommendation with trade-offs', expected_output: 'A structured recommendation with clear reasoning for each evaluation criterion.', difficulty: 'Advanced', estimated_time: '20 min', tips: 'Include context about the project to get more specific and actionable recommendations.' },
    { title: 'Zero-Shot CoT Exploration', instructions: 'Compare standard prompts vs zero-shot CoT prompts for the same task.', prompt_template: 'Standard: "Sort this array efficiently"\n\nZero-shot CoT: "Sort this array efficiently. Let\'s think step by step about the best approach considering time and space complexity."', expected_output: 'A comparison showing how zero-shot CoT produces more detailed algorithmic analysis.', difficulty: 'Beginner', estimated_time: '10 min', tips: 'Simply adding "Let\'s think step by step" can dramatically improve output quality.' }
  ],
  resources: [
    { title: 'Chain-of-Thought Prompting Elicits Reasoning', source: 'Google Research', url: 'https://arxiv.org/abs/2201.11903', type: 'article', description: 'The foundational paper on chain-of-thought prompting by Wei et al.', relevance_score: '95', difficulty_level: 'Intermediate' },
    { title: 'Prompt Engineering Guide - CoT', source: 'DAIR.AI', url: 'https://promptingguide.ai/techniques/cot', type: 'doc', description: 'Comprehensive guide covering CoT prompting techniques with examples.', relevance_score: '90', difficulty_level: 'Beginner' },
    { title: 'Advanced Prompting Strategies', source: 'DeepLearning.AI', url: 'https://www.deeplearning.ai/short-courses/', type: 'video', description: 'Video course on advanced prompting including CoT, ToT, and self-consistency.', relevance_score: '85', difficulty_level: 'Advanced' }
  ],
  skill_assessment: {
    overall_proficiency: '62',
    strengths: ['Basic prompt construction', 'Understanding of zero-shot prompting', 'Good instinct for context setting'],
    improvement_areas: ['Multi-step reasoning chains', 'Self-consistency techniques', 'Prompt iteration workflow'],
    recommendations: ['Practice building 3-5 step reasoning chains daily', 'Experiment with temperature settings for CoT', 'Study the original CoT paper for deeper understanding'],
    feedback: 'You show strong foundational understanding. Focus on structuring more complex reasoning chains to unlock the full potential of CoT prompting.',
    next_steps: 'Complete the exercises in this session, then move on to Tree-of-Thought prompting for more advanced reasoning patterns.',
    skill_scores: [
      { skill_name: 'Chain-of-Thought', score: '65', trend: 'up' },
      { skill_name: 'Zero-shot Prompting', score: '78', trend: 'stable' },
      { skill_name: 'Few-shot Prompting', score: '55', trend: 'up' },
      { skill_name: 'Structured Output', score: '60', trend: 'up' },
      { skill_name: 'System Prompts', score: '50', trend: 'stable' }
    ]
  },
  milestones: [
    { title: 'CoT Fundamentals', description: 'Master basic chain-of-thought prompting patterns', target_date: '2025-01-20', status: 'in_progress', linked_skills: 'Chain-of-Thought, Reasoning' },
    { title: 'Advanced Reasoning', description: 'Complete all advanced CoT exercises and apply to real projects', target_date: '2025-02-01', status: 'not_started', linked_skills: 'Chain-of-Thought, Structured Output' },
    { title: 'Prompt Portfolio', description: 'Build a portfolio of 10 production-quality prompts', target_date: '2025-02-15', status: 'not_started', linked_skills: 'All Skills' }
  ]
}

// --- Skill focus options ---
const SKILL_OPTIONS = [
  'Reasoning', 'Multi-step', 'Few-shot', 'Chain-of-Thought',
  'Structured Output', 'System Prompts', 'Zero-shot', 'Role Prompting'
]

// --- Helpers ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getDifficultyColor(diff: string): string {
  const d = (diff ?? '').toLowerCase()
  if (d.includes('beginner') || d.includes('easy')) return 'bg-green-500/20 text-green-400 border-green-500/30'
  if (d.includes('intermediate') || d.includes('medium')) return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
  if (d.includes('advanced') || d.includes('hard')) return 'bg-red-500/20 text-red-400 border-red-500/30'
  return 'bg-primary/20 text-primary border-primary/30'
}

function getResourceTypeColor(type: string): string {
  const t = (type ?? '').toLowerCase()
  if (t.includes('article')) return 'bg-blue-500/20 text-blue-400 border-blue-500/30'
  if (t.includes('video')) return 'bg-pink-500/20 text-pink-400 border-pink-500/30'
  if (t.includes('doc')) return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
  return 'bg-muted text-muted-foreground border-border'
}

function getStatusBadge(status: string) {
  const s = (status ?? '').toLowerCase().replace(/[_-]/g, ' ')
  if (s.includes('complete') || s.includes('done')) return { color: 'bg-green-500/20 text-green-400 border-green-500/30', label: 'Complete' }
  if (s.includes('progress') || s.includes('active')) return { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', label: 'In Progress' }
  return { color: 'bg-muted text-muted-foreground border-border', label: 'Not Started' }
}

function getTrendIcon(trend: string) {
  const t = (trend ?? '').toLowerCase()
  if (t.includes('up')) return <FiArrowUp className="w-3 h-3 text-green-400" />
  if (t.includes('down')) return <FiArrowDown className="w-3 h-3 text-red-400" />
  return <FiMinus className="w-3 h-3 text-muted-foreground" />
}

function generateId(): string {
  return 'session-' + Math.random().toString(36).substring(2, 11)
}

// --- ErrorBoundary ---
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
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Circular Progress ---
function CircularProgress({ value, size = 120, label }: { value: number; size?: number; label?: string }) {
  const radius = (size - 12) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="hsl(232 16% 28%)" strokeWidth="8" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="hsl(265 89% 72%)" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-700" />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold tracking-tight">{value}%</span>
        {label && <span className="text-xs text-muted-foreground">{label}</span>}
      </div>
    </div>
  )
}

// --- Sidebar Navigation Item ---
function NavItem({ icon, label, active, collapsed, onClick }: { icon: React.ReactNode; label: string; active: boolean; collapsed: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm font-medium", active ? "bg-primary/15 text-primary shadow-lg shadow-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50")}>
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span className="tracking-tight">{label}</span>}
    </button>
  )
}

// --- Loading Skeleton for Session ---
function SessionLoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3 mb-4">
        <FiCpu className="w-5 h-5 text-primary animate-pulse" />
        <span className="text-sm text-muted-foreground">Your mentor is preparing your session...</span>
      </div>
      <Skeleton className="h-8 w-3/4 bg-muted" />
      <Skeleton className="h-4 w-full bg-muted" />
      <Skeleton className="h-4 w-5/6 bg-muted" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        <Skeleton className="h-32 bg-muted rounded-lg" />
        <Skeleton className="h-32 bg-muted rounded-lg" />
        <Skeleton className="h-32 bg-muted rounded-lg" />
        <Skeleton className="h-32 bg-muted rounded-lg" />
      </div>
      <Skeleton className="h-24 w-full bg-muted rounded-lg" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-40 bg-muted rounded-lg" />
        <Skeleton className="h-40 bg-muted rounded-lg" />
        <Skeleton className="h-40 bg-muted rounded-lg" />
      </div>
    </div>
  )
}

// --- Agent Status Panel ---
function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: MENTOR_COORDINATOR, name: 'Mentor Coordinator', desc: 'Generates learning sessions', icon: <FiCpu className="w-4 h-4" /> },
    { id: EMAIL_RESOURCE, name: 'Email Resource', desc: 'Sends resources via Gmail', icon: <FiMail className="w-4 h-4" /> },
    { id: CALENDAR_SCHEDULING, name: 'Calendar Scheduling', desc: 'Creates calendar events', icon: <FiCalendar className="w-4 h-4" /> },
    { id: GITHUB_EXERCISE, name: 'GitHub Exercise', desc: 'Pushes exercises to GitHub', icon: <FiGithub className="w-4 h-4" /> },
  ]
  return (
    <Card className="bg-card border-border shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <FiLayers className="w-4 h-4 text-primary" />
          Agent Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className={cn("flex items-center gap-3 p-2 rounded-lg transition-all duration-200 text-xs", activeAgentId === agent.id ? "bg-primary/10 border border-primary/30" : "")}>
            <div className={cn("flex-shrink-0", activeAgentId === agent.id ? "text-primary" : "text-muted-foreground")}>{agent.icon}</div>
            <div className="flex-1 min-w-0">
              <p className={cn("font-medium truncate", activeAgentId === agent.id ? "text-primary" : "text-foreground")}>{agent.name}</p>
              <p className="text-muted-foreground truncate">{agent.desc}</p>
            </div>
            <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === agent.id ? "bg-green-400 animate-pulse" : "bg-muted-foreground/30")} />
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// ===================== MAIN PAGE =====================
export default function Page() {
  // --- Navigation ---
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'session' | 'progress' | 'settings'>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // --- Sample Data Toggle ---
  const [showSampleData, setShowSampleData] = useState(false)

  // --- Session Form State ---
  const [topicInput, setTopicInput] = useState('')
  const [domainInput, setDomainInput] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])

  // --- Session Data ---
  const [currentSession, setCurrentSession] = useState<SessionData | null>(null)
  const [sessions, setSessions] = useState<SessionData[]>([])

  // --- Loading / Status ---
  const [sessionLoading, setSessionLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  // --- Modal states ---
  const [emailModalOpen, setEmailModalOpen] = useState(false)
  const [calendarModalOpen, setCalendarModalOpen] = useState(false)
  const [githubModalOpen, setGithubModalOpen] = useState(false)

  // --- Email form ---
  const [emailTo, setEmailTo] = useState('')
  const [emailCustomMsg, setEmailCustomMsg] = useState('')
  const [emailLoading, setEmailLoading] = useState(false)
  const [emailResult, setEmailResult] = useState<{ status: string; message: string; email_sent_to?: string; subject_line?: string; resources_count?: string } | null>(null)

  // --- Calendar form ---
  const [calEventDate, setCalEventDate] = useState('')
  const [calEventTime, setCalEventTime] = useState('09:00')
  const [calDuration, setCalDuration] = useState('60')
  const [calLoading, setCalLoading] = useState(false)
  const [calResult, setCalResult] = useState<{ status: string; message: string; event_title?: string; event_date?: string; event_duration?: string; calendar_name?: string } | null>(null)

  // --- GitHub form ---
  const [ghRepoName, setGhRepoName] = useState('')
  const [ghBranch, setGhBranch] = useState('main')
  const [ghLoading, setGhLoading] = useState(false)
  const [ghResult, setGhResult] = useState<{ status: string; message: string; repository_name?: string; repository_url?: string; issues_created?: string; exercise_titles?: string[] } | null>(null)

  // --- Settings ---
  const [settings, setSettings] = useState<SettingsData>({ name: '', email: '', domain: '', learningStyle: 'guided' })

  // --- Load from localStorage on mount ---
  useEffect(() => {
    try {
      const savedSessions = localStorage.getItem('mentor_sessions')
      if (savedSessions) {
        const parsed = JSON.parse(savedSessions)
        if (Array.isArray(parsed)) setSessions(parsed)
      }
      const savedSettings = localStorage.getItem('mentor_settings')
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings)
        if (parsed && typeof parsed === 'object') setSettings(prev => ({ ...prev, ...parsed }))
      }
    } catch { /* ignore */ }
  }, [])

  // --- Save session ---
  const saveSession = useCallback((session: SessionData) => {
    setSessions(prev => {
      const updated = [session, ...prev].slice(0, 50)
      try { localStorage.setItem('mentor_sessions', JSON.stringify(updated)) } catch { /* ignore */ }
      return updated
    })
  }, [])

  // --- Save settings ---
  const saveSettings = useCallback((s: SettingsData) => {
    setSettings(s)
    try { localStorage.setItem('mentor_settings', JSON.stringify(s)) } catch { /* ignore */ }
  }, [])

  // --- Toggle skill ---
  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev => prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill])
  }

  // --- Effective session (sample or real) ---
  const displaySession = showSampleData && !currentSession ? SAMPLE_SESSION : currentSession
  const displaySessions = showSampleData && sessions.length === 0 ? [SAMPLE_SESSION] : sessions

  // --- Generate Learning Session ---
  const handleGenerateSession = async () => {
    if (!topicInput.trim()) {
      setErrorMessage('Please enter a topic for your learning session.')
      return
    }
    setErrorMessage('')
    setStatusMessage('')
    setSessionLoading(true)
    setActiveAgentId(MENTOR_COORDINATOR)
    setCurrentSession(null)

    const skillsStr = selectedSkills.length > 0 ? selectedSkills.join(', ') : 'general prompt engineering'
    const domainStr = domainInput.trim() || 'general'
    const message = `Create a comprehensive learning session on the topic: "${topicInput.trim()}". Focus areas: ${skillsStr}. Domain: ${domainStr}. Please provide a complete session with learning path, exercises, resources, skill assessment, and milestones.`

    try {
      const result = await callAIAgent(message, MENTOR_COORDINATOR)
      setActiveAgentId(null)

      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') {
          parsed = parseLLMJson(parsed)
        }

        const sessionData: SessionData = {
          id: generateId(),
          date: new Date().toISOString().split('T')[0],
          topic: topicInput.trim(),
          domain: domainStr,
          skillAreas: [...selectedSkills],
          session_overview: parsed?.session_overview ?? '',
          welcome_message: parsed?.welcome_message ?? '',
          learning_path: Array.isArray(parsed?.learning_path) ? parsed.learning_path : [],
          exercises: Array.isArray(parsed?.exercises) ? parsed.exercises : [],
          resources: Array.isArray(parsed?.resources) ? parsed.resources : [],
          skill_assessment: {
            overall_proficiency: parsed?.skill_assessment?.overall_proficiency ?? '0',
            strengths: Array.isArray(parsed?.skill_assessment?.strengths) ? parsed.skill_assessment.strengths : [],
            improvement_areas: Array.isArray(parsed?.skill_assessment?.improvement_areas) ? parsed.skill_assessment.improvement_areas : [],
            recommendations: Array.isArray(parsed?.skill_assessment?.recommendations) ? parsed.skill_assessment.recommendations : [],
            feedback: parsed?.skill_assessment?.feedback ?? '',
            next_steps: parsed?.skill_assessment?.next_steps ?? '',
            skill_scores: Array.isArray(parsed?.skill_assessment?.skill_scores) ? parsed.skill_assessment.skill_scores : [],
          },
          milestones: Array.isArray(parsed?.milestones) ? parsed.milestones : [],
        }

        setCurrentSession(sessionData)
        saveSession(sessionData)
        setStatusMessage('Session generated successfully!')
        setActiveScreen('session')
      } else {
        setErrorMessage(result?.error ?? 'Failed to generate session. Please try again.')
      }
    } catch (err) {
      setErrorMessage('An error occurred while generating the session.')
    } finally {
      setSessionLoading(false)
      setActiveAgentId(null)
    }
  }

  // --- Send Email ---
  const handleSendEmail = async () => {
    if (!emailTo.trim()) return
    if (!displaySession) return
    setEmailLoading(true)
    setEmailResult(null)
    setActiveAgentId(EMAIL_RESOURCE)

    const resourcesList = (displaySession.resources ?? []).map(r => `- ${r?.title ?? 'Resource'}: ${r?.url ?? ''} (${r?.type ?? 'link'})`).join('\n')
    const message = `Send an email to ${emailTo.trim()} with subject "Prompt Engineering Resources: ${displaySession.topic ?? 'Learning Session'}" containing the following learning resources:\n\nSession: ${displaySession.topic ?? ''}\n\nResources:\n${resourcesList}\n\n${emailCustomMsg ? `Additional note: ${emailCustomMsg}` : ''}`

    try {
      const result = await callAIAgent(message, EMAIL_RESOURCE)
      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') parsed = parseLLMJson(parsed)
        setEmailResult({
          status: parsed?.status ?? 'success',
          message: parsed?.message ?? 'Email sent successfully',
          email_sent_to: parsed?.email_sent_to ?? emailTo,
          subject_line: parsed?.subject_line ?? '',
          resources_count: parsed?.resources_count ?? String((displaySession.resources ?? []).length),
        })
      } else {
        setEmailResult({ status: 'error', message: result?.error ?? 'Failed to send email' })
      }
    } catch {
      setEmailResult({ status: 'error', message: 'Network error sending email' })
    } finally {
      setEmailLoading(false)
      setActiveAgentId(null)
    }
  }

  // --- Schedule Calendar ---
  const handleScheduleCalendar = async () => {
    if (!calEventDate) return
    if (!displaySession) return
    setCalLoading(true)
    setCalResult(null)
    setActiveAgentId(CALENDAR_SCHEDULING)

    const durationLabel = calDuration === '30' ? '30 minutes' : calDuration === '60' ? '1 hour' : calDuration === '90' ? '1.5 hours' : '2 hours'
    const exerciseList = (displaySession.exercises ?? []).map(e => e?.title ?? 'Exercise').join(', ')
    const message = `Create a Google Calendar event titled "Prompt Engineering Study: ${displaySession.topic ?? 'Session'}" on ${calEventDate} at ${calEventTime} for ${durationLabel}. Description: Study session covering ${displaySession.topic ?? 'prompt engineering'}. Exercises: ${exerciseList}.`

    try {
      const result = await callAIAgent(message, CALENDAR_SCHEDULING)
      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') parsed = parseLLMJson(parsed)
        setCalResult({
          status: parsed?.status ?? 'success',
          message: parsed?.message ?? 'Event created successfully',
          event_title: parsed?.event_title ?? '',
          event_date: parsed?.event_date ?? calEventDate,
          event_duration: parsed?.event_duration ?? durationLabel,
          calendar_name: parsed?.calendar_name ?? '',
        })
      } else {
        setCalResult({ status: 'error', message: result?.error ?? 'Failed to create event' })
      }
    } catch {
      setCalResult({ status: 'error', message: 'Network error creating event' })
    } finally {
      setCalLoading(false)
      setActiveAgentId(null)
    }
  }

  // --- Push to GitHub ---
  const handlePushGithub = async () => {
    if (!ghRepoName.trim()) return
    if (!displaySession) return
    setGhLoading(true)
    setGhResult(null)
    setActiveAgentId(GITHUB_EXERCISE)

    const exercisesStr = (displaySession.exercises ?? []).map((e, i) => `Exercise ${i + 1}: ${e?.title ?? 'Exercise'}\nInstructions: ${e?.instructions ?? ''}\nPrompt Template: ${e?.prompt_template ?? ''}\nExpected Output: ${e?.expected_output ?? ''}\nDifficulty: ${e?.difficulty ?? ''}\nTips: ${e?.tips ?? ''}`).join('\n\n---\n\n')
    const message = `Push the following prompt engineering exercises to GitHub repository "${ghRepoName.trim()}" on branch "${ghBranch || 'main'}":\n\nTopic: ${displaySession.topic ?? 'Prompt Engineering'}\n\n${exercisesStr}`

    try {
      const result = await callAIAgent(message, GITHUB_EXERCISE)
      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') parsed = parseLLMJson(parsed)
        setGhResult({
          status: parsed?.status ?? 'success',
          message: parsed?.message ?? 'Exercises pushed successfully',
          repository_name: parsed?.repository_name ?? ghRepoName,
          repository_url: parsed?.repository_url ?? '',
          issues_created: parsed?.issues_created ?? '',
          exercise_titles: Array.isArray(parsed?.exercise_titles) ? parsed.exercise_titles : [],
        })
      } else {
        setGhResult({ status: 'error', message: result?.error ?? 'Failed to push to GitHub' })
      }
    } catch {
      setGhResult({ status: 'error', message: 'Network error pushing to GitHub' })
    } finally {
      setGhLoading(false)
      setActiveAgentId(null)
    }
  }

  // --- Compute progress stats ---
  const totalSessions = displaySessions.length
  const overallProficiency = displaySession ? parseInt(displaySession.skill_assessment?.overall_proficiency ?? '0', 10) || 0 : 0
  const totalExercises = displaySessions.reduce((acc, s) => acc + (Array.isArray(s?.exercises) ? s.exercises.length : 0), 0)

  // ===================== RENDER =====================
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* --- SIDEBAR --- */}
        <aside className={cn("flex flex-col bg-card border-r border-border transition-all duration-300 flex-shrink-0", sidebarCollapsed ? "w-16" : "w-60")}>
          {/* Brand */}
          <div className="flex items-center gap-3 px-4 py-5 border-b border-border">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
              <FiCode className="w-4 h-4 text-primary" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="text-sm font-bold tracking-tight truncate">Prontix</h1>
                <p className="text-xs text-muted-foreground truncate">Learn. Practice. Master.</p>
              </div>
            )}
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-3 space-y-1">
            <NavItem icon={<FiHome className="w-4 h-4" />} label="Dashboard" active={activeScreen === 'dashboard'} collapsed={sidebarCollapsed} onClick={() => setActiveScreen('dashboard')} />
            <NavItem icon={<FiBookOpen className="w-4 h-4" />} label="Sessions" active={activeScreen === 'session'} collapsed={sidebarCollapsed} onClick={() => { if (displaySession) setActiveScreen('session'); else setActiveScreen('dashboard') }} />
            <NavItem icon={<FiTrendingUp className="w-4 h-4" />} label="Progress" active={activeScreen === 'progress'} collapsed={sidebarCollapsed} onClick={() => setActiveScreen('progress')} />
            <NavItem icon={<FiSettings className="w-4 h-4" />} label="Settings" active={activeScreen === 'settings'} collapsed={sidebarCollapsed} onClick={() => setActiveScreen('settings')} />
          </nav>

          {/* Collapse button */}
          <div className="p-3 border-t border-border">
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="w-full flex items-center justify-center p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors">
              {sidebarCollapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* --- MAIN CONTENT --- */}
        <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Top bar */}
          <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/50 flex-shrink-0">
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {activeScreen === 'dashboard' && 'Dashboard'}
                {activeScreen === 'session' && 'Session Review'}
                {activeScreen === 'progress' && 'Progress Tracker'}
                {activeScreen === 'settings' && 'Settings'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeScreen === 'dashboard' && 'Launch a new learning session or review past ones'}
                {activeScreen === 'session' && (displaySession ? displaySession.topic : 'No active session')}
                {activeScreen === 'progress' && 'Track your prompt engineering skill development'}
                {activeScreen === 'settings' && 'Manage your profile and integrations'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
          </header>

          {/* Content area */}
          <ScrollArea className="flex-1">
            <div className="p-6">
              {/* ============ DASHBOARD ============ */}
              {activeScreen === 'dashboard' && (
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* Left Column - 3/5 */}
                  <div className="lg:col-span-3 space-y-6">
                    {/* Session Launcher */}
                    <Card className="bg-card border-border shadow-xl">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <FiZap className="w-5 h-5 text-primary" />
                          Launch a Learning Session
                        </CardTitle>
                        <CardDescription className="text-xs">Enter a prompt engineering topic to generate a personalized learning session with exercises, resources, and skill assessments.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label htmlFor="topic" className="text-xs font-medium">Topic</Label>
                          <Input id="topic" placeholder="e.g., Chain-of-Thought Prompting, Few-shot Learning, System Prompts..." value={topicInput} onChange={(e) => setTopicInput(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
                        </div>
                        <div>
                          <Label className="text-xs font-medium">Skill Focus</Label>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {SKILL_OPTIONS.map(skill => (
                              <button key={skill} onClick={() => toggleSkill(skill)} className={cn("px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200", selectedSkills.includes(skill) ? "bg-primary/20 text-primary border-primary/40 shadow-md shadow-primary/10" : "bg-secondary/50 text-muted-foreground border-border hover:border-primary/30 hover:text-foreground")}>
                                {skill}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label htmlFor="domain" className="text-xs font-medium">Domain (optional)</Label>
                          <Input id="domain" placeholder="e.g., Software Engineering, Data Science, Marketing..." value={domainInput} onChange={(e) => setDomainInput(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
                        </div>

                        {errorMessage && (
                          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs">
                            <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                            {errorMessage}
                          </div>
                        )}
                        {statusMessage && (
                          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-xs">
                            <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                            {statusMessage}
                          </div>
                        )}

                        <Button onClick={handleGenerateSession} disabled={sessionLoading || !topicInput.trim()} className="w-full shadow-lg shadow-primary/20">
                          {sessionLoading ? (
                            <><FiCpu className="w-4 h-4 mr-2 animate-spin" /> Generating Session...</>
                          ) : (
                            <><FiPlay className="w-4 h-4 mr-2" /> Generate Learning Session</>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* Loading state */}
                    {sessionLoading && <SessionLoadingSkeleton />}

                    {/* Recent Sessions */}
                    <Card className="bg-card border-border shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <FiBookmark className="w-4 h-4 text-primary" />
                          Recent Sessions
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {displaySessions.length === 0 ? (
                          <div className="text-center py-8">
                            <FiBookOpen className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                            <p className="text-sm text-muted-foreground">No sessions yet. Launch your first learning session above!</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {displaySessions.slice(0, 5).map((session) => {
                              const prof = parseInt(session?.skill_assessment?.overall_proficiency ?? '0', 10) || 0
                              return (
                                <button key={session.id} onClick={() => { setCurrentSession(session); setActiveScreen('session') }} className="w-full flex items-center gap-4 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/60 border border-transparent hover:border-border transition-all duration-200 text-left">
                                  <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center flex-shrink-0">
                                    <FiBookOpen className="w-4 h-4 text-primary" />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{session?.topic ?? 'Untitled Session'}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-xs text-muted-foreground">{session?.date ?? ''}</span>
                                      {session?.domain && <Badge variant="outline" className="text-xs px-1.5 py-0">{session.domain}</Badge>}
                                    </div>
                                  </div>
                                  <div className="text-right flex-shrink-0">
                                    <span className="text-sm font-bold text-primary">{prof}%</span>
                                    <p className="text-xs text-muted-foreground">score</p>
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Column - 2/5 */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Progress Snapshot */}
                    <Card className="bg-card border-border shadow-xl">
                      <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <FiTarget className="w-4 h-4 text-primary" />
                          Progress Snapshot
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="flex flex-col items-center">
                        <CircularProgress value={overallProficiency} label="Proficiency" />
                        <div className="w-full mt-6 space-y-3">
                          {displaySession?.milestones && displaySession.milestones.length > 0 ? (
                            displaySession.milestones.slice(0, 3).map((ms, i) => {
                              const sb = getStatusBadge(ms?.status ?? '')
                              return (
                                <div key={i} className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
                                  <FiTarget className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium truncate">{ms?.title ?? 'Milestone'}</p>
                                    <p className="text-xs text-muted-foreground truncate">{ms?.target_date ?? ''}</p>
                                  </div>
                                  <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", sb.color)}>{sb.label}</Badge>
                                </div>
                              )
                            })
                          ) : (
                            <p className="text-xs text-muted-foreground text-center py-2">Generate a session to see milestones</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Upcoming Study */}
                    <Card className="bg-card border-border shadow-lg">
                      <CardHeader>
                        <CardTitle className="text-sm flex items-center gap-2">
                          <FiCalendar className="w-4 h-4 text-primary" />
                          Upcoming Study
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {displaySession && (displaySession.learning_path ?? []).length > 0 ? (
                          <div className="space-y-3">
                            {displaySession.learning_path.slice(0, 3).map((step, i) => (
                              <div key={i} className="flex items-start gap-3 p-2 rounded-lg bg-secondary/30">
                                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                  <span className="text-xs font-bold text-primary">{step?.step ?? i + 1}</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium">{step?.title ?? ''}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-muted-foreground flex items-center gap-1"><FiClock className="w-3 h-3" />{step?.estimated_time ?? ''}</span>
                                    <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", getDifficultyColor(step?.difficulty ?? ''))}>{step?.difficulty ?? ''}</Badge>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-6">
                            <FiCalendar className="w-6 h-6 text-muted-foreground/50 mx-auto mb-2" />
                            <p className="text-xs text-muted-foreground">No upcoming study sessions</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Agent Status */}
                    <AgentStatusPanel activeAgentId={activeAgentId} />
                  </div>
                </div>
              )}

              {/* ============ SESSION REVIEW ============ */}
              {activeScreen === 'session' && (
                <div className="max-w-4xl mx-auto pb-24">
                  {!displaySession ? (
                    <div className="text-center py-16">
                      <FiBookOpen className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Active Session</h3>
                      <p className="text-sm text-muted-foreground mb-4">Generate a learning session from the Dashboard, or enable Sample Data to preview.</p>
                      <Button onClick={() => setActiveScreen('dashboard')}><FiHome className="w-4 h-4 mr-2" /> Go to Dashboard</Button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {/* Welcome / Overview */}
                      {displaySession.welcome_message && (
                        <Card className="bg-gradient-to-br from-primary/10 via-card to-card border-primary/20 shadow-xl shadow-primary/5">
                          <CardContent className="pt-6">
                            <div className="flex items-start gap-4">
                              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                                <FiZap className="w-5 h-5 text-primary" />
                              </div>
                              <div className="flex-1">
                                <h3 className="text-base font-bold mb-2">{displaySession.topic}</h3>
                                <div className="text-sm text-muted-foreground">{renderMarkdown(displaySession.welcome_message)}</div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Session Overview */}
                      {displaySession.session_overview && (
                        <Card className="bg-card border-border shadow-lg">
                          <CardHeader>
                            <CardTitle className="text-sm flex items-center gap-2">
                              <FiLayers className="w-4 h-4 text-primary" />
                              Session Overview
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-sm text-muted-foreground">{renderMarkdown(displaySession.session_overview)}</div>
                          </CardContent>
                        </Card>
                      )}

                      <Separator className="bg-border" />

                      {/* Learning Path */}
                      {(displaySession.learning_path ?? []).length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <FiTarget className="w-4 h-4 text-primary" />
                            Learning Path
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {displaySession.learning_path.map((step, i) => (
                              <Card key={i} className="bg-card border-border shadow-lg hover:shadow-xl transition-shadow duration-200">
                                <CardContent className="pt-5">
                                  <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                                      <span className="text-sm font-bold text-primary">{step?.step ?? i + 1}</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <h4 className="text-sm font-semibold mb-1">{step?.title ?? ''}</h4>
                                      <p className="text-xs text-muted-foreground mb-2">{step?.description ?? ''}</p>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs text-muted-foreground flex items-center gap-1"><FiClock className="w-3 h-3" />{step?.estimated_time ?? ''}</span>
                                        <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", getDifficultyColor(step?.difficulty ?? ''))}>{step?.difficulty ?? ''}</Badge>
                                      </div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}

                      <Separator className="bg-border" />

                      {/* Exercises */}
                      {(displaySession.exercises ?? []).length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <FiCode className="w-4 h-4 text-primary" />
                            Exercises ({displaySession.exercises.length})
                          </h3>
                          <Accordion type="single" collapsible className="space-y-3">
                            {displaySession.exercises.map((ex, i) => (
                              <AccordionItem key={i} value={`exercise-${i}`} className="border border-border rounded-lg bg-card shadow-lg overflow-hidden">
                                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-secondary/30">
                                  <div className="flex items-center gap-3 text-left flex-1 min-w-0">
                                    <div className="w-7 h-7 rounded-md bg-primary/15 flex items-center justify-center flex-shrink-0">
                                      <FiCode className="w-3.5 h-3.5 text-primary" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <span className="text-sm font-medium truncate block">{ex?.title ?? 'Exercise'}</span>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", getDifficultyColor(ex?.difficulty ?? ''))}>{ex?.difficulty ?? ''}</Badge>
                                        <span className="text-xs text-muted-foreground flex items-center gap-1"><FiClock className="w-3 h-3" />{ex?.estimated_time ?? ''}</span>
                                      </div>
                                    </div>
                                  </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-4 pb-4">
                                  <div className="space-y-4">
                                    <div>
                                      <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Instructions</h5>
                                      <div className="text-sm">{renderMarkdown(ex?.instructions ?? '')}</div>
                                    </div>
                                    <div>
                                      <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Prompt Template</h5>
                                      <div className="p-3 rounded-lg bg-secondary/50 border border-border font-mono text-xs whitespace-pre-wrap">{ex?.prompt_template ?? ''}</div>
                                    </div>
                                    <div>
                                      <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Expected Output</h5>
                                      <div className="text-sm text-muted-foreground">{renderMarkdown(ex?.expected_output ?? '')}</div>
                                    </div>
                                    {ex?.tips && (
                                      <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                                        <FiStar className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                                        <p className="text-xs text-yellow-300/90">{ex.tips}</p>
                                      </div>
                                    )}
                                  </div>
                                </AccordionContent>
                              </AccordionItem>
                            ))}
                          </Accordion>
                        </div>
                      )}

                      <Separator className="bg-border" />

                      {/* Resources */}
                      {(displaySession.resources ?? []).length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <FiBookmark className="w-4 h-4 text-primary" />
                            Curated Resources ({displaySession.resources.length})
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {displaySession.resources.map((res, i) => (
                              <Card key={i} className="bg-card border-border shadow-lg hover:shadow-xl hover:border-primary/20 transition-all duration-200">
                                <CardContent className="pt-5 space-y-3">
                                  <div className="flex items-start justify-between gap-2">
                                    <h4 className="text-sm font-semibold flex-1">{res?.title ?? 'Resource'}</h4>
                                    <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border flex-shrink-0", getResourceTypeColor(res?.type ?? ''))}>{res?.type ?? 'link'}</Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground">{res?.description ?? ''}</p>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">{res?.source ?? ''}</span>
                                    <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", getDifficultyColor(res?.difficulty_level ?? ''))}>{res?.difficulty_level ?? ''}</Badge>
                                  </div>
                                  <div className="flex items-center justify-between pt-1">
                                    <div className="flex items-center gap-1">
                                      <FiStar className="w-3 h-3 text-yellow-400" />
                                      <span className="text-xs font-medium">{res?.relevance_score ?? '0'}% relevant</span>
                                    </div>
                                    {res?.url && (
                                      <a href={res.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
                                        Open <FiExternalLink className="w-3 h-3" />
                                      </a>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        </div>
                      )}

                      <Separator className="bg-border" />

                      {/* Skill Assessment */}
                      {displaySession.skill_assessment && (
                        <div>
                          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <FiAward className="w-4 h-4 text-primary" />
                            Skill Assessment
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Overall & Scores */}
                            <Card className="bg-card border-border shadow-lg">
                              <CardContent className="pt-5">
                                <div className="flex items-center gap-4 mb-4">
                                  <CircularProgress value={parseInt(displaySession.skill_assessment?.overall_proficiency ?? '0', 10) || 0} size={80} />
                                  <div>
                                    <p className="text-sm font-semibold">Overall Proficiency</p>
                                    <p className="text-xs text-muted-foreground">{displaySession.skill_assessment?.overall_proficiency ?? '0'}% mastery level</p>
                                  </div>
                                </div>
                                <Separator className="bg-border mb-4" />
                                <div className="space-y-3">
                                  {(Array.isArray(displaySession.skill_assessment?.skill_scores) ? displaySession.skill_assessment.skill_scores : []).map((ss, i) => {
                                    const score = parseInt(ss?.score ?? '0', 10) || 0
                                    return (
                                      <div key={i}>
                                        <div className="flex items-center justify-between mb-1">
                                          <span className="text-xs font-medium">{ss?.skill_name ?? 'Skill'}</span>
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-bold">{score}%</span>
                                            {getTrendIcon(ss?.trend ?? '')}
                                          </div>
                                        </div>
                                        <Progress value={score} className="h-2" />
                                      </div>
                                    )
                                  })}
                                </div>
                              </CardContent>
                            </Card>

                            {/* Feedback */}
                            <Card className="bg-card border-border shadow-lg">
                              <CardContent className="pt-5 space-y-4">
                                {(displaySession.skill_assessment?.strengths ?? []).length > 0 && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-green-400 uppercase tracking-wider mb-2 flex items-center gap-1"><FiCheckCircle className="w-3 h-3" /> Strengths</h5>
                                    <ul className="space-y-1">
                                      {displaySession.skill_assessment.strengths.map((s, i) => (
                                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2"><span className="text-green-400 mt-0.5">-</span>{s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {(displaySession.skill_assessment?.improvement_areas ?? []).length > 0 && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-yellow-400 uppercase tracking-wider mb-2 flex items-center gap-1"><FiAlertCircle className="w-3 h-3" /> Areas to Improve</h5>
                                    <ul className="space-y-1">
                                      {displaySession.skill_assessment.improvement_areas.map((s, i) => (
                                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2"><span className="text-yellow-400 mt-0.5">-</span>{s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {(displaySession.skill_assessment?.recommendations ?? []).length > 0 && (
                                  <div>
                                    <h5 className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 flex items-center gap-1"><FiStar className="w-3 h-3" /> Recommendations</h5>
                                    <ul className="space-y-1">
                                      {displaySession.skill_assessment.recommendations.map((s, i) => (
                                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-2"><span className="text-primary mt-0.5">-</span>{s}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </div>

                          {/* Feedback & Next Steps */}
                          {(displaySession.skill_assessment?.feedback || displaySession.skill_assessment?.next_steps) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                              {displaySession.skill_assessment.feedback && (
                                <Card className="bg-card border-border shadow-lg">
                                  <CardContent className="pt-5">
                                    <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Feedback</h5>
                                    <div className="text-sm">{renderMarkdown(displaySession.skill_assessment.feedback)}</div>
                                  </CardContent>
                                </Card>
                              )}
                              {displaySession.skill_assessment.next_steps && (
                                <Card className="bg-card border-border shadow-lg">
                                  <CardContent className="pt-5">
                                    <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Next Steps</h5>
                                    <div className="text-sm">{renderMarkdown(displaySession.skill_assessment.next_steps)}</div>
                                  </CardContent>
                                </Card>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <Separator className="bg-border" />

                      {/* Milestones */}
                      {(displaySession.milestones ?? []).length > 0 && (
                        <div>
                          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                            <FiAward className="w-4 h-4 text-primary" />
                            Milestones
                          </h3>
                          <div className="space-y-3">
                            {displaySession.milestones.map((ms, i) => {
                              const sb = getStatusBadge(ms?.status ?? '')
                              return (
                                <Card key={i} className="bg-card border-border shadow-lg">
                                  <CardContent className="pt-5">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="text-sm font-semibold">{ms?.title ?? 'Milestone'}</h4>
                                          <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", sb.color)}>{sb.label}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground mb-2">{ms?.description ?? ''}</p>
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                          <span className="flex items-center gap-1"><FiCalendar className="w-3 h-3" />{ms?.target_date ?? ''}</span>
                                          {ms?.linked_skills && <span className="flex items-center gap-1"><FiCode className="w-3 h-3" />{ms.linked_skills}</span>}
                                        </div>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Sticky Action Bar */}
                  {displaySession && (
                    <div className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-lg border-t border-border shadow-2xl z-40">
                      <div className="max-w-4xl mx-auto px-6 py-3 flex items-center justify-center gap-3 flex-wrap">
                        <Button variant="outline" onClick={() => { setEmailResult(null); setEmailModalOpen(true) }} className="shadow-lg border-border hover:border-primary/40 hover:bg-primary/10">
                          <FiMail className="w-4 h-4 mr-2" /> Share via Email
                        </Button>
                        <Button variant="outline" onClick={() => { setCalResult(null); setCalendarModalOpen(true) }} className="shadow-lg border-border hover:border-primary/40 hover:bg-primary/10">
                          <FiCalendar className="w-4 h-4 mr-2" /> Schedule Study
                        </Button>
                        <Button variant="outline" onClick={() => { setGhResult(null); setGithubModalOpen(true) }} className="shadow-lg border-border hover:border-primary/40 hover:bg-primary/10">
                          <FiGithub className="w-4 h-4 mr-2" /> Push to GitHub
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============ PROGRESS TRACKER ============ */}
              {activeScreen === 'progress' && (
                <div className="max-w-4xl mx-auto space-y-6">
                  {/* Stats Row */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="bg-card border-border shadow-lg">
                      <CardContent className="pt-5 flex flex-col items-center">
                        <FiBookOpen className="w-6 h-6 text-primary mb-2" />
                        <span className="text-2xl font-bold tracking-tight">{totalSessions}</span>
                        <span className="text-xs text-muted-foreground">Total Sessions</span>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-lg">
                      <CardContent className="pt-5 flex flex-col items-center">
                        <FiZap className="w-6 h-6 text-yellow-400 mb-2" />
                        <span className="text-2xl font-bold tracking-tight">{Math.min(totalSessions, 7)}</span>
                        <span className="text-xs text-muted-foreground">Day Streak</span>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-lg">
                      <CardContent className="pt-5 flex flex-col items-center">
                        <FiAward className="w-6 h-6 text-green-400 mb-2" />
                        <span className="text-2xl font-bold tracking-tight">{overallProficiency}%</span>
                        <span className="text-xs text-muted-foreground">Skill Level</span>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-lg">
                      <CardContent className="pt-5 flex flex-col items-center">
                        <FiCode className="w-6 h-6 text-cyan-400 mb-2" />
                        <span className="text-2xl font-bold tracking-tight">{totalExercises}</span>
                        <span className="text-xs text-muted-foreground">Exercises</span>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Tabbed View */}
                  <Tabs defaultValue="milestones" className="w-full">
                    <TabsList className="w-full grid grid-cols-3 bg-secondary/50">
                      <TabsTrigger value="milestones">Milestones</TabsTrigger>
                      <TabsTrigger value="skills">Skill History</TabsTrigger>
                      <TabsTrigger value="assessments">Assessments</TabsTrigger>
                    </TabsList>

                    {/* Milestones Tab */}
                    <TabsContent value="milestones">
                      <Card className="bg-card border-border shadow-lg">
                        <CardContent className="pt-6">
                          {displaySessions.length === 0 ? (
                            <div className="text-center py-8">
                              <FiTarget className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                              <p className="text-sm text-muted-foreground">Complete sessions to track milestones</p>
                            </div>
                          ) : (
                            <div className="relative">
                              {/* Vertical timeline line */}
                              <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                              <div className="space-y-6">
                                {displaySessions.flatMap(s => Array.isArray(s?.milestones) ? s.milestones : []).slice(0, 10).map((ms, i) => {
                                  const sb = getStatusBadge(ms?.status ?? '')
                                  return (
                                    <div key={i} className="relative pl-10">
                                      <div className={cn("absolute left-2.5 w-3 h-3 rounded-full border-2 border-card", sb.label === 'Complete' ? 'bg-green-400' : sb.label === 'In Progress' ? 'bg-yellow-400' : 'bg-muted-foreground/40')} />
                                      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
                                        <div className="flex items-center gap-2 mb-1">
                                          <h4 className="text-sm font-semibold">{ms?.title ?? 'Milestone'}</h4>
                                          <Badge variant="outline" className={cn("text-xs px-1.5 py-0 border", sb.color)}>{sb.label}</Badge>
                                        </div>
                                        <p className="text-xs text-muted-foreground mb-2">{ms?.description ?? ''}</p>
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                          <span className="flex items-center gap-1"><FiCalendar className="w-3 h-3" />{ms?.target_date ?? ''}</span>
                                          {ms?.linked_skills && <span className="flex items-center gap-1"><FiCode className="w-3 h-3" />{ms.linked_skills}</span>}
                                        </div>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Skills Tab */}
                    <TabsContent value="skills">
                      <Card className="bg-card border-border shadow-lg">
                        <CardContent className="pt-6">
                          {displaySession && Array.isArray(displaySession.skill_assessment?.skill_scores) && displaySession.skill_assessment.skill_scores.length > 0 ? (
                            <div className="space-y-5">
                              {displaySession.skill_assessment.skill_scores.map((ss, i) => {
                                const score = parseInt(ss?.score ?? '0', 10) || 0
                                return (
                                  <div key={i} className="p-4 rounded-lg bg-secondary/30 border border-border">
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-2">
                                        <FiCode className="w-4 h-4 text-primary" />
                                        <span className="text-sm font-semibold">{ss?.skill_name ?? 'Skill'}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm font-bold text-primary">{score}%</span>
                                        <div className="flex items-center gap-1 text-xs">
                                          {getTrendIcon(ss?.trend ?? '')}
                                          <span className="text-muted-foreground capitalize">{ss?.trend ?? 'stable'}</span>
                                        </div>
                                      </div>
                                    </div>
                                    <Progress value={score} className="h-3" />
                                    <div className="flex justify-between mt-1">
                                      <span className="text-xs text-muted-foreground">Beginner</span>
                                      <span className="text-xs text-muted-foreground">Expert</span>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          ) : (
                            <div className="text-center py-8">
                              <FiTrendingUp className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                              <p className="text-sm text-muted-foreground">Generate a session to see skill scores</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Assessments Tab */}
                    <TabsContent value="assessments">
                      <Card className="bg-card border-border shadow-lg">
                        <CardContent className="pt-6">
                          {displaySessions.length === 0 ? (
                            <div className="text-center py-8">
                              <FiAward className="w-8 h-8 text-muted-foreground/50 mx-auto mb-3" />
                              <p className="text-sm text-muted-foreground">Complete sessions to view assessments</p>
                            </div>
                          ) : (
                            <Accordion type="single" collapsible className="space-y-3">
                              {displaySessions.slice(0, 10).map((session, i) => {
                                const assessment = session?.skill_assessment
                                const prof = parseInt(assessment?.overall_proficiency ?? '0', 10) || 0
                                return (
                                  <AccordionItem key={i} value={`assessment-${i}`} className="border border-border rounded-lg bg-secondary/20 overflow-hidden">
                                    <AccordionTrigger className="px-4 py-3 hover:no-underline">
                                      <div className="flex items-center gap-3 text-left flex-1">
                                        <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                                          <span className="text-xs font-bold text-primary">{prof}%</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <span className="text-sm font-medium truncate block">{session?.topic ?? 'Session'}</span>
                                          <span className="text-xs text-muted-foreground">{session?.date ?? ''}</span>
                                        </div>
                                      </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="px-4 pb-4">
                                      <div className="space-y-3">
                                        {assessment?.feedback && (
                                          <div>
                                            <h5 className="text-xs font-semibold text-muted-foreground uppercase mb-1">Feedback</h5>
                                            <div className="text-sm">{renderMarkdown(assessment.feedback)}</div>
                                          </div>
                                        )}
                                        {(assessment?.strengths ?? []).length > 0 && (
                                          <div>
                                            <h5 className="text-xs font-semibold text-green-400 mb-1">Strengths</h5>
                                            <ul className="space-y-0.5">{assessment.strengths.map((s: string, j: number) => <li key={j} className="text-xs text-muted-foreground">- {s}</li>)}</ul>
                                          </div>
                                        )}
                                        {(assessment?.improvement_areas ?? []).length > 0 && (
                                          <div>
                                            <h5 className="text-xs font-semibold text-yellow-400 mb-1">Improvement Areas</h5>
                                            <ul className="space-y-0.5">{assessment.improvement_areas.map((s: string, j: number) => <li key={j} className="text-xs text-muted-foreground">- {s}</li>)}</ul>
                                          </div>
                                        )}
                                        {assessment?.next_steps && (
                                          <div>
                                            <h5 className="text-xs font-semibold text-primary mb-1">Next Steps</h5>
                                            <div className="text-xs text-muted-foreground">{renderMarkdown(assessment.next_steps)}</div>
                                          </div>
                                        )}
                                      </div>
                                    </AccordionContent>
                                  </AccordionItem>
                                )
                              })}
                            </Accordion>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>

                  {/* Agent Status */}
                  <AgentStatusPanel activeAgentId={activeAgentId} />
                </div>
              )}

              {/* ============ SETTINGS ============ */}
              {activeScreen === 'settings' && (
                <div className="max-w-2xl mx-auto space-y-6">
                  {/* Profile */}
                  <Card className="bg-card border-border shadow-xl">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FiSettings className="w-4 h-4 text-primary" />
                        Profile
                      </CardTitle>
                      <CardDescription className="text-xs">Your learning profile information</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="settings-name" className="text-xs font-medium">Name</Label>
                        <Input id="settings-name" placeholder="Your name" value={settings.name} onChange={(e) => setSettings(prev => ({ ...prev, name: e.target.value }))} className="mt-1 bg-secondary/50 border-border" />
                      </div>
                      <div>
                        <Label htmlFor="settings-email" className="text-xs font-medium">Email</Label>
                        <Input id="settings-email" type="email" placeholder="your@email.com" value={settings.email} onChange={(e) => setSettings(prev => ({ ...prev, email: e.target.value }))} className="mt-1 bg-secondary/50 border-border" />
                      </div>
                      <div>
                        <Label htmlFor="settings-domain" className="text-xs font-medium">Domain</Label>
                        <Input id="settings-domain" placeholder="e.g., Software Engineering" value={settings.domain} onChange={(e) => setSettings(prev => ({ ...prev, domain: e.target.value }))} className="mt-1 bg-secondary/50 border-border" />
                      </div>
                      <div>
                        <Label className="text-xs font-medium">Learning Style</Label>
                        <div className="flex gap-2 mt-2">
                          {['guided', 'exploratory', 'adaptive'].map(style => (
                            <button key={style} onClick={() => setSettings(prev => ({ ...prev, learningStyle: style }))} className={cn("px-4 py-2 rounded-lg text-xs font-medium border transition-all duration-200 capitalize", settings.learningStyle === style ? "bg-primary/20 text-primary border-primary/40" : "bg-secondary/50 text-muted-foreground border-border hover:border-primary/30")}>
                              {style}
                            </button>
                          ))}
                        </div>
                      </div>
                      <Button onClick={() => saveSettings(settings)} className="w-full shadow-lg shadow-primary/20">
                        <FiCheckCircle className="w-4 h-4 mr-2" /> Save Profile
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Integrations */}
                  <Card className="bg-card border-border shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FiLayers className="w-4 h-4 text-primary" />
                        Integrations
                      </CardTitle>
                      <CardDescription className="text-xs">Connected services for enhanced workflow</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { name: 'Gmail', desc: 'Send learning resources via email', icon: <FiMail className="w-5 h-5" /> },
                        { name: 'Google Calendar', desc: 'Schedule study sessions', icon: <FiCalendar className="w-5 h-5" /> },
                        { name: 'GitHub', desc: 'Push exercises to repositories', icon: <FiGithub className="w-5 h-5" /> },
                      ].map(integration => (
                        <div key={integration.name} className="flex items-center gap-4 p-4 rounded-lg bg-secondary/30 border border-border">
                          <div className="w-10 h-10 rounded-lg bg-primary/15 flex items-center justify-center text-primary flex-shrink-0">
                            {integration.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{integration.name}</p>
                            <p className="text-xs text-muted-foreground">{integration.desc}</p>
                          </div>
                          <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Connected</Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Notification Preferences */}
                  <Card className="bg-card border-border shadow-lg">
                    <CardHeader>
                      <CardTitle className="text-base flex items-center gap-2">
                        <FiSend className="w-4 h-4 text-primary" />
                        Notifications
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {[
                        { label: 'Session reminders', desc: 'Get reminded before scheduled study sessions' },
                        { label: 'Progress updates', desc: 'Weekly summary of your skill development' },
                        { label: 'New resources', desc: 'Notifications when new relevant resources are found' },
                      ].map((pref, i) => (
                        <div key={i} className="flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-medium">{pref.label}</p>
                            <p className="text-xs text-muted-foreground">{pref.desc}</p>
                          </div>
                          <Switch defaultChecked={true} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Agent Status */}
                  <AgentStatusPanel activeAgentId={activeAgentId} />
                </div>
              )}
            </div>
          </ScrollArea>
        </main>

        {/* ============ EMAIL MODAL ============ */}
        <Dialog open={emailModalOpen} onOpenChange={setEmailModalOpen}>
          <DialogContent className="bg-card border-border shadow-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FiMail className="w-5 h-5 text-primary" />
                Share Resources via Email
              </DialogTitle>
              <DialogDescription>Send curated learning resources to any email address.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="email-to" className="text-xs font-medium">Recipient Email *</Label>
                <Input id="email-to" type="email" placeholder="colleague@example.com" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
              </div>
              <div>
                <Label htmlFor="email-msg" className="text-xs font-medium">Custom Message (optional)</Label>
                <Textarea id="email-msg" placeholder="Add a personal note..." value={emailCustomMsg} onChange={(e) => setEmailCustomMsg(e.target.value)} rows={3} className="mt-1 bg-secondary/50 border-border" />
              </div>
              {emailResult && (
                <div className={cn("flex items-start gap-2 p-3 rounded-lg border text-xs", emailResult.status === 'error' ? "bg-destructive/10 border-destructive/30 text-destructive" : "bg-green-500/10 border-green-500/30 text-green-400")}>
                  {emailResult.status === 'error' ? <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <FiCheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                  <div>
                    <p className="font-medium">{emailResult.message}</p>
                    {emailResult.email_sent_to && <p className="mt-1">Sent to: {emailResult.email_sent_to}</p>}
                    {emailResult.subject_line && <p>Subject: {emailResult.subject_line}</p>}
                    {emailResult.resources_count && <p>Resources included: {emailResult.resources_count}</p>}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEmailModalOpen(false)} className="border-border">Cancel</Button>
              <Button onClick={handleSendEmail} disabled={emailLoading || !emailTo.trim()} className="shadow-lg shadow-primary/20">
                {emailLoading ? <><FiCpu className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : <><FiSend className="w-4 h-4 mr-2" /> Send Email</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ============ CALENDAR MODAL ============ */}
        <Dialog open={calendarModalOpen} onOpenChange={setCalendarModalOpen}>
          <DialogContent className="bg-card border-border shadow-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FiCalendar className="w-5 h-5 text-primary" />
                Schedule Study Session
              </DialogTitle>
              <DialogDescription>Create a Google Calendar event for your study session.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="cal-date" className="text-xs font-medium">Date *</Label>
                <Input id="cal-date" type="date" value={calEventDate} onChange={(e) => setCalEventDate(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
              </div>
              <div>
                <Label htmlFor="cal-time" className="text-xs font-medium">Time *</Label>
                <Input id="cal-time" type="time" value={calEventTime} onChange={(e) => setCalEventTime(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
              </div>
              <div>
                <Label className="text-xs font-medium">Duration</Label>
                <Select value={calDuration} onValueChange={setCalDuration}>
                  <SelectTrigger className="mt-1 bg-secondary/50 border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {calResult && (
                <div className={cn("flex items-start gap-2 p-3 rounded-lg border text-xs", calResult.status === 'error' ? "bg-destructive/10 border-destructive/30 text-destructive" : "bg-green-500/10 border-green-500/30 text-green-400")}>
                  {calResult.status === 'error' ? <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <FiCheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                  <div>
                    <p className="font-medium">{calResult.message}</p>
                    {calResult.event_title && <p className="mt-1">Event: {calResult.event_title}</p>}
                    {calResult.event_date && <p>Date: {calResult.event_date}</p>}
                    {calResult.event_duration && <p>Duration: {calResult.event_duration}</p>}
                    {calResult.calendar_name && <p>Calendar: {calResult.calendar_name}</p>}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCalendarModalOpen(false)} className="border-border">Cancel</Button>
              <Button onClick={handleScheduleCalendar} disabled={calLoading || !calEventDate} className="shadow-lg shadow-primary/20">
                {calLoading ? <><FiCpu className="w-4 h-4 mr-2 animate-spin" /> Scheduling...</> : <><FiCalendar className="w-4 h-4 mr-2" /> Create Event</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ============ GITHUB MODAL ============ */}
        <Dialog open={githubModalOpen} onOpenChange={setGithubModalOpen}>
          <DialogContent className="bg-card border-border shadow-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FiGithub className="w-5 h-5 text-primary" />
                Push Exercises to GitHub
              </DialogTitle>
              <DialogDescription>Create issues with exercise content in your GitHub repository.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label htmlFor="gh-repo" className="text-xs font-medium">Repository Name *</Label>
                <Input id="gh-repo" placeholder="e.g., prompt-engineering-exercises" value={ghRepoName} onChange={(e) => setGhRepoName(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
              </div>
              <div>
                <Label htmlFor="gh-branch" className="text-xs font-medium">Branch (optional)</Label>
                <Input id="gh-branch" placeholder="main" value={ghBranch} onChange={(e) => setGhBranch(e.target.value)} className="mt-1 bg-secondary/50 border-border" />
              </div>
              {ghResult && (
                <div className={cn("flex items-start gap-2 p-3 rounded-lg border text-xs", ghResult.status === 'error' ? "bg-destructive/10 border-destructive/30 text-destructive" : "bg-green-500/10 border-green-500/30 text-green-400")}>
                  {ghResult.status === 'error' ? <FiAlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> : <FiCheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                  <div>
                    <p className="font-medium">{ghResult.message}</p>
                    {ghResult.repository_name && <p className="mt-1">Repository: {ghResult.repository_name}</p>}
                    {ghResult.repository_url && (
                      <a href={ghResult.repository_url} target="_blank" rel="noopener noreferrer" className="text-primary flex items-center gap-1 hover:underline mt-1">
                        Open Repository <FiExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {ghResult.issues_created && <p>Issues created: {ghResult.issues_created}</p>}
                    {Array.isArray(ghResult.exercise_titles) && ghResult.exercise_titles.length > 0 && (
                      <div className="mt-1">
                        <p className="font-medium">Exercises pushed:</p>
                        <ul className="ml-2">{ghResult.exercise_titles.map((t, i) => <li key={i}>- {t}</li>)}</ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGithubModalOpen(false)} className="border-border">Cancel</Button>
              <Button onClick={handlePushGithub} disabled={ghLoading || !ghRepoName.trim()} className="shadow-lg shadow-primary/20">
                {ghLoading ? <><FiCpu className="w-4 h-4 mr-2 animate-spin" /> Pushing...</> : <><FiGithub className="w-4 h-4 mr-2" /> Push to GitHub</>}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
