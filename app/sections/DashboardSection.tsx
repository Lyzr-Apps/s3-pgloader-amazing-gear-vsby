'use client'

import React, { useRef, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { VscPlay, VscSync, VscCheck, VscError, VscWarning, VscTerminal } from 'react-icons/vsc'

export interface PipelineResult {
  job_id: string
  status: string
  started_at: string
  completed_at: string
  duration_seconds: number
  files_found: number
  files_processed: number
  total_records: number
  records_inserted: number
  records_updated: number
  records_skipped: number
  records_failed: number
  error_rate: number
  errors: Array<{ file?: string; record?: string; error_message?: string }>
  logs: Array<{ timestamp?: string; level?: string; message?: string }>
  summary: string
}

export interface LogEntry {
  timestamp: string
  level: string
  message: string
  job_id?: string
}

interface DashboardSectionProps {
  jobHistory: PipelineResult[]
  loading: boolean
  statusMessage: string
  onRunPipeline: (config: { s3Path: string; filePattern: string; duplicateHandling: string; batchSize: number }) => void
  lastResult: PipelineResult | null
  allLogs: LogEntry[]
}

function getStatusBadge(status: string) {
  const s = (status || '').toLowerCase()
  if (s === 'success') return <Badge className="bg-green-700 text-green-100 font-mono text-xs border-0">SUCCESS</Badge>
  if (s === 'failed') return <Badge className="bg-red-700 text-red-100 font-mono text-xs border-0">FAILED</Badge>
  if (s === 'partial_success') return <Badge className="bg-yellow-700 text-yellow-100 font-mono text-xs border-0">PARTIAL</Badge>
  if (s === 'running') return <Badge className="bg-primary/20 text-foreground font-mono text-xs border border-primary animate-pulse">RUNNING</Badge>
  return <Badge variant="outline" className="font-mono text-xs">N/A</Badge>
}

export default function DashboardSection({ jobHistory, loading, statusMessage, onRunPipeline, lastResult, allLogs }: DashboardSectionProps) {
  const [s3Path, setS3Path] = React.useState('')
  const [filePattern, setFilePattern] = React.useState('*.json')
  const [duplicateHandling, setDuplicateHandling] = React.useState('upsert')
  const [batchSize, setBatchSize] = React.useState(100)
  const logEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [allLogs])

  const totalRuns = jobHistory.length
  const lastStatus = jobHistory.length > 0 ? jobHistory[jobHistory.length - 1]?.status ?? 'unknown' : 'N/A'
  const totalRecords = jobHistory.reduce((acc, j) => acc + (j?.records_inserted ?? 0) + (j?.records_updated ?? 0), 0)
  const avgErrorRate = jobHistory.length > 0
    ? (jobHistory.reduce((acc, j) => acc + (j?.error_rate ?? 0), 0) / jobHistory.length)
    : 0

  const handleRun = () => {
    onRunPipeline({ s3Path, filePattern, duplicateHandling, batchSize })
  }

  const recentLogs = allLogs.slice(-50)

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-center gap-2 mb-2">
        <VscTerminal className="w-5 h-5 text-foreground" />
        <h2 className="text-lg font-semibold tracking-wider text-foreground uppercase">Dashboard</h2>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Runs</p>
            <p className="text-2xl font-semibold text-foreground mt-1">{totalRuns}</p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Last Status</p>
            <div className="mt-2">{getStatusBadge(lastStatus)}</div>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Records Processed</p>
            <p className="text-2xl font-semibold text-foreground mt-1">{totalRecords.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg Error Rate</p>
            <p className="text-2xl font-semibold text-foreground mt-1">{avgErrorRate.toFixed(2)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Pipeline Trigger */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">Run Pipeline</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">S3 Path</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="s3://bucket/path/" value={s3Path} onChange={(e) => setS3Path(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">File Pattern</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="*.json" value={filePattern} onChange={(e) => setFilePattern(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Duplicate Handling</Label>
              <Select value={duplicateHandling} onValueChange={setDuplicateHandling}>
                <SelectTrigger className="font-mono text-sm bg-input border-border text-foreground mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="font-mono bg-popover border-border">
                  <SelectItem value="upsert">UPSERT</SelectItem>
                  <SelectItem value="skip">SKIP</SelectItem>
                  <SelectItem value="overwrite">OVERWRITE</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Batch Size</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" type="number" min={1} value={batchSize} onChange={(e) => setBatchSize(parseInt(e.target.value) || 100)} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={handleRun} disabled={loading} className="font-mono uppercase tracking-wider text-xs">
              {loading ? (
                <><VscSync className="w-4 h-4 animate-spin mr-1" /> Processing...</>
              ) : (
                <><VscPlay className="w-4 h-4 mr-1" /> Run Pipeline</>
              )}
            </Button>
            {statusMessage && (
              <span className="text-xs text-muted-foreground font-mono">{statusMessage}</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Live Processing Log */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">Processing Log</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <ScrollArea className="h-64 w-full border border-border bg-background p-2">
            <div className="space-y-0.5">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground font-mono">NO LOG ENTRIES -- RUN A PIPELINE TO BEGIN</p>
              ) : (
                recentLogs.map((log, i) => {
                  const level = (log?.level ?? 'INFO').toUpperCase()
                  const colorClass = level === 'ERROR' ? 'text-red-500' : level === 'WARN' || level === 'WARNING' ? 'text-yellow-400' : 'text-foreground'
                  return (
                    <div key={i} className={`text-xs font-mono ${colorClass} leading-tight`}>
                      [{log?.timestamp ?? '--'}] [{level}] {log?.message ?? ''}
                    </div>
                  )
                })
              )}
              <div ref={logEndRef} />
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Last Run Summary */}
      {lastResult && (
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">Last Run Summary</CardTitle>
              {getStatusBadge(lastResult.status)}
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-muted-foreground uppercase">Job ID</span>
                <p className="text-foreground mt-0.5 truncate">{lastResult.job_id || 'N/A'}</p>
              </div>
              <div>
                <span className="text-muted-foreground uppercase">Duration</span>
                <p className="text-foreground mt-0.5">{lastResult.duration_seconds ?? 0}s</p>
              </div>
              <div>
                <span className="text-muted-foreground uppercase">Files Processed</span>
                <p className="text-foreground mt-0.5">{lastResult.files_processed ?? 0} / {lastResult.files_found ?? 0}</p>
              </div>
              <div>
                <span className="text-muted-foreground uppercase">Error Rate</span>
                <p className="text-foreground mt-0.5">{(lastResult.error_rate ?? 0).toFixed(2)}%</p>
              </div>
            </div>

            {/* Record breakdown bars */}
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Record Breakdown</p>
              {(() => {
                const inserted = lastResult.records_inserted ?? 0
                const updated = lastResult.records_updated ?? 0
                const skipped = lastResult.records_skipped ?? 0
                const failed = lastResult.records_failed ?? 0
                const total = inserted + updated + skipped + failed
                if (total === 0) return <p className="text-xs text-muted-foreground font-mono">No records processed</p>
                return (
                  <div className="space-y-1">
                    <div className="flex h-4 w-full overflow-hidden border border-border">
                      {inserted > 0 && <div className="bg-green-600 h-full" style={{ width: `${(inserted / total) * 100}%` }} />}
                      {updated > 0 && <div className="bg-blue-600 h-full" style={{ width: `${(updated / total) * 100}%` }} />}
                      {skipped > 0 && <div className="bg-yellow-600 h-full" style={{ width: `${(skipped / total) * 100}%` }} />}
                      {failed > 0 && <div className="bg-red-600 h-full" style={{ width: `${(failed / total) * 100}%` }} />}
                    </div>
                    <div className="flex gap-4 text-xs font-mono flex-wrap">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-600 inline-block" /> Inserted: {inserted}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 bg-blue-600 inline-block" /> Updated: {updated}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 bg-yellow-600 inline-block" /> Skipped: {skipped}</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-600 inline-block" /> Failed: {failed}</span>
                    </div>
                  </div>
                )
              })()}
            </div>

            {/* Summary text */}
            {lastResult.summary && (
              <div className="border-t border-border pt-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Summary</p>
                <p className="text-xs text-foreground font-mono whitespace-pre-wrap">{lastResult.summary}</p>
              </div>
            )}

            {/* Errors list */}
            {Array.isArray(lastResult.errors) && lastResult.errors.length > 0 && (
              <div className="border-t border-border pt-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
                  <VscError className="w-3 h-3 text-red-500" /> Errors ({lastResult.errors.length})
                </p>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {lastResult.errors.map((err, i) => (
                    <div key={i} className="text-xs font-mono text-red-400">
                      [{err?.file ?? 'unknown'}] {err?.error_message ?? 'Unknown error'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
