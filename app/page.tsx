'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { VscTerminal, VscDashboard, VscHistory, VscSettingsGear, VscOutput, VscSync } from 'react-icons/vsc'

import DashboardSection from './sections/DashboardSection'
import JobHistorySection from './sections/JobHistorySection'
import ConfigurationSection from './sections/ConfigurationSection'
import LogsSection from './sections/LogsSection'
import type { PipelineResult, LogEntry } from './sections/DashboardSection'
import type { AppConfig } from './sections/ConfigurationSection'

const AGENT_ID = '69a31b12235af8082e3d8d28'

const DEFAULT_CONFIG: AppConfig = {
  s3: { bucket: '', region: 'us-east-1', accessKey: '', secretKey: '', pathPrefix: '' },
  pg: { host: '', port: '5432', database: '', table: '', username: '', password: '', upsertKey: '' },
  schemaMapping: [
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
  ],
}

function parseAgentResponse(result: any): PipelineResult {
  let data = result?.response?.result
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { data = {} }
  }
  if (!data || typeof data !== 'object') data = {}
  return {
    job_id: data.job_id || '',
    status: data.status || 'unknown',
    started_at: data.started_at || '',
    completed_at: data.completed_at || '',
    duration_seconds: data.duration_seconds || 0,
    files_found: data.files_found || 0,
    files_processed: data.files_processed || 0,
    total_records: data.total_records || 0,
    records_inserted: data.records_inserted || 0,
    records_updated: data.records_updated || 0,
    records_skipped: data.records_skipped || 0,
    records_failed: data.records_failed || 0,
    error_rate: data.error_rate || 0,
    errors: Array.isArray(data.errors) ? data.errors : [],
    logs: Array.isArray(data.logs) ? data.logs : [],
    summary: data.summary || '',
  }
}

const SAMPLE_JOBS: PipelineResult[] = [
  {
    job_id: 'job_a3f8c1d2e4',
    status: 'success',
    started_at: '2026-02-28T09:15:00Z',
    completed_at: '2026-02-28T09:17:42Z',
    duration_seconds: 162,
    files_found: 12,
    files_processed: 12,
    total_records: 4850,
    records_inserted: 4200,
    records_updated: 500,
    records_skipped: 140,
    records_failed: 10,
    error_rate: 0.21,
    errors: [{ file: 'data_007.json', record: 'row_331', error_message: 'Invalid timestamp format' }],
    logs: [
      { timestamp: '09:15:00', level: 'INFO', message: 'Pipeline started -- scanning s3://analytics-data/incoming/' },
      { timestamp: '09:15:02', level: 'INFO', message: 'Found 12 JSON files matching pattern *.json' },
      { timestamp: '09:16:30', level: 'WARN', message: 'Slow read on data_007.json (2.3s)' },
      { timestamp: '09:17:40', level: 'INFO', message: 'Pipeline complete: 4850 records processed' },
    ],
    summary: 'Successfully processed 12 files with 4,850 total records. 4,200 inserted, 500 updated, 140 skipped, 10 failed. Overall error rate: 0.21%.',
  },
  {
    job_id: 'job_b7e2f9a1c3',
    status: 'partial_success',
    started_at: '2026-02-27T14:30:00Z',
    completed_at: '2026-02-27T14:35:12Z',
    duration_seconds: 312,
    files_found: 8,
    files_processed: 6,
    total_records: 2100,
    records_inserted: 1800,
    records_updated: 100,
    records_skipped: 50,
    records_failed: 150,
    error_rate: 7.14,
    errors: [
      { file: 'export_03.json', record: 'all', error_message: 'Malformed JSON: unexpected token at position 4521' },
      { file: 'export_05.json', record: 'rows_80-120', error_message: 'Schema mismatch: expected INTEGER got STRING for column age' },
    ],
    logs: [
      { timestamp: '14:30:00', level: 'INFO', message: 'Pipeline started -- scanning s3://exports/daily/' },
      { timestamp: '14:31:00', level: 'ERROR', message: 'Failed to parse export_03.json: malformed JSON' },
      { timestamp: '14:33:45', level: 'WARN', message: 'Schema mismatch in export_05.json, 40 records affected' },
      { timestamp: '14:35:10', level: 'INFO', message: 'Pipeline finished with errors' },
    ],
    summary: 'Partial success: 6 of 8 files processed. 2 files had parsing or schema errors. 150 records failed insertion.',
  },
  {
    job_id: 'job_c4d6e8f0a2',
    status: 'failed',
    started_at: '2026-02-26T08:00:00Z',
    completed_at: '2026-02-26T08:00:15Z',
    duration_seconds: 15,
    files_found: 0,
    files_processed: 0,
    total_records: 0,
    records_inserted: 0,
    records_updated: 0,
    records_skipped: 0,
    records_failed: 0,
    error_rate: 0,
    errors: [{ file: 'N/A', record: 'N/A', error_message: 'S3 bucket not found: invalid-bucket-name' }],
    logs: [
      { timestamp: '08:00:00', level: 'INFO', message: 'Pipeline started' },
      { timestamp: '08:00:05', level: 'ERROR', message: 'S3 connection failed: bucket not found' },
      { timestamp: '08:00:15', level: 'ERROR', message: 'Pipeline aborted' },
    ],
    summary: 'Pipeline failed: S3 bucket "invalid-bucket-name" does not exist or access is denied.',
  },
]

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
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground font-mono">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">SYSTEM ERROR</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm font-mono uppercase tracking-wider">
              Retry
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

type Section = 'dashboard' | 'history' | 'config' | 'logs'

export default function Page() {
  const [activeSection, setActiveSection] = useState<Section>('dashboard')
  const [jobHistory, setJobHistory] = useState<PipelineResult[]>([])
  const [allLogs, setAllLogs] = useState<LogEntry[]>([])
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG)
  const [loading, setLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [lastResult, setLastResult] = useState<PipelineResult | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleData, setSampleData] = useState(false)

  // Load persisted data from localStorage
  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('s3pg_job_history')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) setJobHistory(parsed)
      }
      const savedLogs = localStorage.getItem('s3pg_logs')
      if (savedLogs) {
        const parsed = JSON.parse(savedLogs)
        if (Array.isArray(parsed)) setAllLogs(parsed)
      }
      const savedConfig = localStorage.getItem('s3pg_config')
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig)
        if (parsed && typeof parsed === 'object') setConfig(parsed)
      }
    } catch { /* ignore parse errors */ }
  }, [])

  // Persist job history and logs
  useEffect(() => {
    try { localStorage.setItem('s3pg_job_history', JSON.stringify(jobHistory)) } catch { /* ignore */ }
  }, [jobHistory])

  useEffect(() => {
    try { localStorage.setItem('s3pg_logs', JSON.stringify(allLogs)) } catch { /* ignore */ }
  }, [allLogs])

  const handleSaveConfig = useCallback((newConfig: AppConfig) => {
    setConfig(newConfig)
    try { localStorage.setItem('s3pg_config', JSON.stringify(newConfig)) } catch { /* ignore */ }
  }, [])

  const handleRunPipeline = useCallback(async (pipelineConfig: { s3Path: string; filePattern: string; duplicateHandling: string; batchSize: number }) => {
    setLoading(true)
    setStatusMessage('INITIALIZING PIPELINE...')
    setActiveAgentId(AGENT_ID)

    const message = `Run the S3-to-PostgreSQL data pipeline with the following configuration:
- S3 Path: ${pipelineConfig.s3Path || config.s3.pathPrefix || 's3://default-bucket/data/'}
- File Pattern: ${pipelineConfig.filePattern || '*.json'}
- Duplicate Handling: ${pipelineConfig.duplicateHandling || 'upsert'}
- Batch Size: ${pipelineConfig.batchSize || 100}
${config.pg.host ? `- PostgreSQL Host: ${config.pg.host}` : ''}
${config.pg.database ? `- Database: ${config.pg.database}` : ''}
${config.pg.table ? `- Target Table: ${config.pg.table}` : ''}
Process the JSON files and provide a detailed summary with job_id, status, file counts, record counts, errors, and logs.`

    try {
      setStatusMessage('CONNECTING TO AGENT...')
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result)
        setLastResult(parsed)
        setJobHistory(prev => [...prev, parsed])

        const newLogs: LogEntry[] = (Array.isArray(parsed.logs) ? parsed.logs : []).map(l => ({
          timestamp: l?.timestamp ?? new Date().toISOString(),
          level: l?.level ?? 'INFO',
          message: l?.message ?? '',
          job_id: parsed.job_id,
        }))
        setAllLogs(prev => [...prev, ...newLogs])
        setStatusMessage(`PIPELINE COMPLETE -- STATUS: ${(parsed.status || 'unknown').toUpperCase()}`)
      } else {
        setStatusMessage(`ERROR: ${result?.error ?? 'Unknown agent error'}`)
      }
    } catch (err) {
      setStatusMessage(`FATAL ERROR: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [config])

  // Determine which data to show
  const displayHistory = sampleData ? SAMPLE_JOBS : jobHistory
  const displayLogs = sampleData
    ? SAMPLE_JOBS.flatMap(j => (Array.isArray(j.logs) ? j.logs : []).map(l => ({ timestamp: l?.timestamp ?? '', level: l?.level ?? 'INFO', message: l?.message ?? '', job_id: j.job_id })))
    : allLogs
  const displayLastResult = sampleData ? SAMPLE_JOBS[0] : lastResult

  const s3Configured = !!(config?.s3?.bucket || config?.s3?.accessKey)
  const pgConfigured = !!(config?.pg?.host || config?.pg?.database)

  const navItems: { key: Section; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <VscDashboard className="w-4 h-4" /> },
    { key: 'history', label: 'Job History', icon: <VscHistory className="w-4 h-4" /> },
    { key: 'config', label: 'Configuration', icon: <VscSettingsGear className="w-4 h-4" /> },
    { key: 'logs', label: 'Logs', icon: <VscOutput className="w-4 h-4" /> },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-mono flex">
        {/* Sidebar */}
        <aside className="w-60 min-h-screen border-r border-border bg-card flex flex-col flex-shrink-0">
          {/* Title */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <VscTerminal className="w-6 h-6 text-foreground" />
              <span className="text-sm font-semibold tracking-widest text-foreground uppercase">S3-PG Pipeline</span>
            </div>
          </div>

          {/* Connection status */}
          <div className="px-4 py-3 border-b border-border space-y-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className={`w-2 h-2 inline-block ${s3Configured ? 'bg-green-500' : 'bg-primary/50'}`} />
              <span className="text-muted-foreground uppercase tracking-wider">S3 {s3Configured ? 'Configured' : 'Unconfigured'}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`w-2 h-2 inline-block ${pgConfigured ? 'bg-green-500' : 'bg-primary/50'}`} />
              <span className="text-muted-foreground uppercase tracking-wider">PG {pgConfigured ? 'Configured' : 'Unconfigured'}</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-2 space-y-0.5">
            {navItems.map(item => (
              <button key={item.key} onClick={() => setActiveSection(item.key)} className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs uppercase tracking-wider transition-colors ${activeSection === item.key ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-secondary'}`}>
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {/* Agent Status */}
          <div className="p-4 border-t border-border space-y-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Agent Status</p>
            <div className="flex items-center gap-2 text-xs">
              {activeAgentId ? (
                <><VscSync className="w-3 h-3 animate-spin text-foreground" /><span className="text-foreground">Processing...</span></>
              ) : (
                <><span className="w-2 h-2 bg-green-500 inline-block" /><span className="text-muted-foreground">Idle</span></>
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate" title={AGENT_ID}>ID: {AGENT_ID.slice(0, 12)}...</p>
            <p className="text-xs text-muted-foreground">Pipeline Orchestrator</p>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen overflow-y-auto">
          {/* Top Bar */}
          <div className="border-b border-border px-6 py-3 flex items-center justify-between bg-card">
            <div className="text-xs text-muted-foreground uppercase tracking-wider">
              {navItems.find(n => n.key === activeSection)?.label ?? 'Dashboard'}
            </div>
            <div className="flex items-center gap-3">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono cursor-pointer" htmlFor="sample-toggle">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
            </div>
          </div>

          {/* Content Area */}
          <div className="p-6">
            {activeSection === 'dashboard' && (
              <DashboardSection
                jobHistory={displayHistory}
                loading={loading}
                statusMessage={statusMessage}
                onRunPipeline={handleRunPipeline}
                lastResult={displayLastResult}
                allLogs={displayLogs}
              />
            )}
            {activeSection === 'history' && (
              <JobHistorySection jobHistory={displayHistory} />
            )}
            {activeSection === 'config' && (
              <ConfigurationSection config={config} onSaveConfig={handleSaveConfig} />
            )}
            {activeSection === 'logs' && (
              <LogsSection allLogs={displayLogs} />
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
