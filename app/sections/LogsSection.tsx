'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { VscOutput, VscSearch, VscClearAll, VscFilter } from 'react-icons/vsc'
import type { LogEntry } from './DashboardSection'

interface LogsSectionProps {
  allLogs: LogEntry[]
}

export default function LogsSection({ allLogs }: LogsSectionProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilters, setActiveFilters] = useState<Set<string>>(new Set(['INFO', 'WARN', 'ERROR']))
  const [autoScroll, setAutoScroll] = useState(true)
  const logEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [allLogs, autoScroll])

  const toggleFilter = (level: string) => {
    setActiveFilters(prev => {
      const next = new Set(prev)
      if (next.has(level)) {
        next.delete(level)
      } else {
        next.add(level)
      }
      return next
    })
  }

  const filteredLogs = useMemo(() => {
    const logs = Array.isArray(allLogs) ? allLogs : []
    return logs.filter(log => {
      const level = (log?.level ?? 'INFO').toUpperCase()
      const normalizedLevel = level === 'WARNING' ? 'WARN' : level
      if (!activeFilters.has(normalizedLevel)) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const msg = (log?.message ?? '').toLowerCase()
        const ts = (log?.timestamp ?? '').toLowerCase()
        if (!msg.includes(q) && !ts.includes(q)) return false
      }
      return true
    })
  }, [allLogs, activeFilters, searchQuery])

  const clearFilters = () => {
    setSearchQuery('')
    setActiveFilters(new Set(['INFO', 'WARN', 'ERROR']))
  }

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-center gap-2 mb-2">
        <VscOutput className="w-5 h-5 text-foreground" />
        <h2 className="text-lg font-semibold tracking-wider text-foreground uppercase">Logs</h2>
      </div>

      {/* Search and Filter */}
      <Card className="border-border bg-card">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-muted-foreground uppercase tracking-wider font-mono block mb-1">Search</label>
              <div className="relative">
                <VscSearch className="absolute left-2 top-2.5 w-4 h-4 text-muted-foreground" />
                <Input className="font-mono text-sm bg-input border-border text-foreground pl-8" placeholder="Search log messages..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              </div>
            </div>
            <div className="flex items-center gap-1">
              <VscFilter className="w-4 h-4 text-muted-foreground mr-1" />
              <Button variant={activeFilters.has('INFO') ? 'default' : 'outline'} size="sm" onClick={() => toggleFilter('INFO')} className="font-mono text-xs h-8">INFO</Button>
              <Button variant={activeFilters.has('WARN') ? 'default' : 'outline'} size="sm" onClick={() => toggleFilter('WARN')} className="font-mono text-xs h-8 border-yellow-600 text-yellow-400 hover:bg-yellow-700 hover:text-yellow-100 data-[state=active]:bg-yellow-700">WARN</Button>
              <Button variant={activeFilters.has('ERROR') ? 'default' : 'outline'} size="sm" onClick={() => toggleFilter('ERROR')} className="font-mono text-xs h-8 border-red-600 text-red-400 hover:bg-red-700 hover:text-red-100">ERROR</Button>
            </div>
            <Button variant="outline" size="sm" onClick={clearFilters} className="font-mono text-xs uppercase h-8">
              <VscClearAll className="w-4 h-4 mr-1" /> Clear
            </Button>
            <Button variant={autoScroll ? 'default' : 'outline'} size="sm" onClick={() => setAutoScroll(!autoScroll)} className="font-mono text-xs uppercase h-8">
              Auto-scroll: {autoScroll ? 'ON' : 'OFF'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Log Viewer */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">Log Output</CardTitle>
            <span className="text-xs text-muted-foreground font-mono">{filteredLogs.length} entries</span>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <ScrollArea className="h-[500px] w-full border border-border bg-background p-3">
            {filteredLogs.length === 0 ? (
              <p className="text-xs text-muted-foreground font-mono">NO LOGS AVAILABLE</p>
            ) : (
              <div className="space-y-0.5">
                {filteredLogs.map((log, i) => {
                  const level = (log?.level ?? 'INFO').toUpperCase()
                  const normalizedLevel = level === 'WARNING' ? 'WARN' : level
                  const colorClass = normalizedLevel === 'ERROR' ? 'text-red-500' : normalizedLevel === 'WARN' ? 'text-yellow-400' : 'text-foreground'
                  return (
                    <div key={i} className={`text-xs font-mono ${colorClass} leading-tight`}>
                      <span className="text-muted-foreground">[{log?.timestamp ?? '--'}]</span>{' '}
                      <span className={colorClass}>[{normalizedLevel}]</span>{' '}
                      {log?.job_id && <span className="text-muted-foreground">({log.job_id.slice(0, 8)})</span>}{' '}
                      {log?.message ?? ''}
                    </div>
                  )
                })}
                <div ref={logEndRef} />
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
