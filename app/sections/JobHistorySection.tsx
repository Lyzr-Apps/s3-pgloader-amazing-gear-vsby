'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ScrollArea } from '@/components/ui/scroll-area'
import { VscHistory, VscSearch, VscClearAll, VscCloudDownload, VscChevronDown, VscChevronRight, VscError } from 'react-icons/vsc'
import type { PipelineResult } from './DashboardSection'

interface JobHistorySectionProps {
  jobHistory: PipelineResult[]
}

function getStatusBadge(status: string) {
  const s = (status || '').toLowerCase()
  if (s === 'success') return <Badge className="bg-green-700 text-green-100 font-mono text-xs border-0">SUCCESS</Badge>
  if (s === 'failed') return <Badge className="bg-red-700 text-red-100 font-mono text-xs border-0">FAILED</Badge>
  if (s === 'partial_success') return <Badge className="bg-yellow-700 text-yellow-100 font-mono text-xs border-0">PARTIAL</Badge>
  if (s === 'running') return <Badge className="bg-primary/20 text-foreground font-mono text-xs border border-primary animate-pulse">RUNNING</Badge>
  return <Badge variant="outline" className="font-mono text-xs">{status || 'UNKNOWN'}</Badge>
}

type SortField = 'started_at' | 'status' | 'files_processed' | 'records_inserted' | 'records_failed' | 'duration_seconds'
type SortDir = 'asc' | 'desc'

export default function JobHistorySection({ jobHistory }: JobHistorySectionProps) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedJob, setExpandedJob] = useState<string | null>(null)
  const [sortField, setSortField] = useState<SortField>('started_at')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const filteredJobs = useMemo(() => {
    let jobs = [...jobHistory]
    if (statusFilter !== 'all') {
      jobs = jobs.filter(j => (j?.status ?? '').toLowerCase() === statusFilter)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      jobs = jobs.filter(j => (j?.job_id ?? '').toLowerCase().includes(q))
    }
    jobs.sort((a, b) => {
      const aVal = a?.[sortField] ?? ''
      const bVal = b?.[sortField] ?? ''
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDir === 'asc' ? aVal - bVal : bVal - aVal
      }
      const aStr = String(aVal)
      const bStr = String(bVal)
      return sortDir === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
    })
    return jobs
  }, [jobHistory, statusFilter, searchQuery, sortField, sortDir])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const handleExportCSV = () => {
    if (filteredJobs.length === 0) return
    const headers = ['Job ID', 'Status', 'Started At', 'Duration (s)', 'Files Processed', 'Records Inserted', 'Records Updated', 'Records Skipped', 'Records Failed', 'Error Rate']
    const rows = filteredJobs.map(j => [
      j.job_id ?? '', j.status ?? '', j.started_at ?? '', j.duration_seconds ?? 0,
      j.files_processed ?? 0, j.records_inserted ?? 0, j.records_updated ?? 0,
      j.records_skipped ?? 0, j.records_failed ?? 0, j.error_rate ?? 0
    ])
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'pipeline_job_history.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const clearFilters = () => {
    setStatusFilter('all')
    setSearchQuery('')
  }

  const sortIndicator = (field: SortField) => {
    if (sortField !== field) return ''
    return sortDir === 'asc' ? ' [ASC]' : ' [DESC]'
  }

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-center gap-2 mb-2">
        <VscHistory className="w-5 h-5 text-foreground" />
        <h2 className="text-lg font-semibold tracking-wider text-foreground uppercase">Job History</h2>
      </div>

      {/* Filters */}
      <Card className="border-border bg-card">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="text-xs text-muted-foreground uppercase tracking-wider font-mono block mb-1">Search Job ID</label>
              <div className="relative">
                <VscSearch className="absolute left-2 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input className="font-mono text-sm bg-input border-border text-foreground pl-8" placeholder="job_id..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>
            <div className="min-w-[150px]">
              <label className="text-xs text-muted-foreground uppercase tracking-wider font-mono block mb-1">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="font-mono text-sm bg-input border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="font-mono bg-popover border-border">
                  <SelectItem value="all">ALL</SelectItem>
                  <SelectItem value="success">SUCCESS</SelectItem>
                  <SelectItem value="failed">FAILED</SelectItem>
                  <SelectItem value="partial_success">PARTIAL</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="sm" onClick={clearFilters} className="font-mono text-xs uppercase">
              <VscClearAll className="w-4 h-4 mr-1" /> Clear
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={filteredJobs.length === 0} className="font-mono text-xs uppercase">
              <VscCloudDownload className="w-4 h-4 mr-1" /> Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Jobs Table */}
      <Card className="border-border bg-card">
        <CardContent className="p-0">
          {filteredJobs.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-muted-foreground font-mono">NO JOBS FOUND -- RUN YOUR FIRST PIPELINE</p>
            </div>
          ) : (
            <ScrollArea className="w-full">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase w-8"></TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('started_at')}>Job ID{sortIndicator('started_at')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('started_at')}>Timestamp{sortIndicator('started_at')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('status')}>Status{sortIndicator('status')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('files_processed')}>Files{sortIndicator('files_processed')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('records_inserted')}>Inserted{sortIndicator('records_inserted')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('records_failed')}>Failed{sortIndicator('records_failed')}</TableHead>
                    <TableHead className="font-mono text-xs text-muted-foreground uppercase cursor-pointer" onClick={() => handleSort('duration_seconds')}>Duration{sortIndicator('duration_seconds')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredJobs.map((job, idx) => {
                    const isExpanded = expandedJob === (job?.job_id ?? `idx-${idx}`)
                    const jobKey = job?.job_id ?? `idx-${idx}`
                    return (
                      <React.Fragment key={jobKey}>
                        <TableRow className="border-border cursor-pointer hover:bg-secondary/50" onClick={() => setExpandedJob(isExpanded ? null : jobKey)}>
                          <TableCell className="font-mono text-xs p-2">
                            {isExpanded ? <VscChevronDown className="w-4 h-4" /> : <VscChevronRight className="w-4 h-4" />}
                          </TableCell>
                          <TableCell className="font-mono text-xs p-2 truncate max-w-[120px]">{job?.job_id ?? 'N/A'}</TableCell>
                          <TableCell className="font-mono text-xs p-2">{job?.started_at ? new Date(job.started_at).toLocaleString() : 'N/A'}</TableCell>
                          <TableCell className="p-2">{getStatusBadge(job?.status ?? '')}</TableCell>
                          <TableCell className="font-mono text-xs p-2">{job?.files_processed ?? 0}</TableCell>
                          <TableCell className="font-mono text-xs p-2">{job?.records_inserted ?? 0}</TableCell>
                          <TableCell className="font-mono text-xs p-2">{job?.records_failed ?? 0}</TableCell>
                          <TableCell className="font-mono text-xs p-2">{job?.duration_seconds ?? 0}s</TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow className="border-border">
                            <TableCell colSpan={8} className="p-4 bg-secondary/20">
                              <div className="space-y-3 font-mono text-xs">
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                  <div><span className="text-muted-foreground">TOTAL RECORDS:</span> <span className="text-foreground">{job?.total_records ?? 0}</span></div>
                                  <div><span className="text-muted-foreground">INSERTED:</span> <span className="text-green-400">{job?.records_inserted ?? 0}</span></div>
                                  <div><span className="text-muted-foreground">UPDATED:</span> <span className="text-blue-400">{job?.records_updated ?? 0}</span></div>
                                  <div><span className="text-muted-foreground">SKIPPED:</span> <span className="text-yellow-400">{job?.records_skipped ?? 0}</span></div>
                                </div>
                                {job?.summary && (
                                  <div>
                                    <p className="text-muted-foreground uppercase mb-1">Summary:</p>
                                    <p className="text-foreground whitespace-pre-wrap">{job.summary}</p>
                                  </div>
                                )}
                                {Array.isArray(job?.errors) && job.errors.length > 0 && (
                                  <div>
                                    <p className="text-muted-foreground uppercase mb-1 flex items-center gap-1">
                                      <VscError className="w-3 h-3 text-red-500" /> Errors ({job.errors.length}):
                                    </p>
                                    <div className="space-y-0.5 max-h-24 overflow-y-auto">
                                      {job.errors.map((err, ei) => (
                                        <div key={ei} className="text-red-400">[{err?.file ?? 'unknown'}] {err?.error_message ?? 'Error'}</div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {Array.isArray(job?.logs) && job.logs.length > 0 && (
                                  <div>
                                    <p className="text-muted-foreground uppercase mb-1">Logs ({job.logs.length}):</p>
                                    <div className="space-y-0.5 max-h-32 overflow-y-auto border border-border bg-background p-2">
                                      {job.logs.map((log, li) => {
                                        const level = (log?.level ?? 'INFO').toUpperCase()
                                        const lc = level === 'ERROR' ? 'text-red-500' : level === 'WARN' || level === 'WARNING' ? 'text-yellow-400' : 'text-foreground'
                                        return <div key={li} className={lc}>[{log?.timestamp ?? '--'}] [{level}] {log?.message ?? ''}</div>
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    )
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
