'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { VscSettingsGear, VscDatabase, VscClose, VscCheck, VscSync } from 'react-icons/vsc'

interface SchemaMapping {
  jsonKey: string
  pgColumn: string
  dataType: string
}

export interface AppConfig {
  s3: {
    bucket: string
    region: string
    accessKey: string
    secretKey: string
    pathPrefix: string
  }
  pg: {
    host: string
    port: string
    database: string
    table: string
    username: string
    password: string
    upsertKey: string
  }
  schemaMapping: SchemaMapping[]
}

interface ConfigurationSectionProps {
  config: AppConfig
  onSaveConfig: (config: AppConfig) => void
}

const DEFAULT_CONFIG: AppConfig = {
  s3: { bucket: '', region: 'us-east-1', accessKey: '', secretKey: '', pathPrefix: '' },
  pg: { host: '', port: '5432', database: '', table: '', username: '', password: '', upsertKey: '' },
  schemaMapping: [
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
    { jsonKey: '', pgColumn: '', dataType: 'TEXT' },
  ],
}

const AWS_REGIONS = ['us-east-1', 'us-east-2', 'us-west-1', 'us-west-2', 'eu-west-1', 'eu-west-2', 'eu-central-1', 'ap-southeast-1', 'ap-northeast-1']
const PG_DATA_TYPES = ['TEXT', 'INTEGER', 'BIGINT', 'NUMERIC', 'BOOLEAN', 'TIMESTAMP', 'JSONB', 'VARCHAR', 'UUID']

export default function ConfigurationSection({ config, onSaveConfig }: ConfigurationSectionProps) {
  const [localConfig, setLocalConfig] = useState<AppConfig>(config || DEFAULT_CONFIG)
  const [s3TestStatus, setS3TestStatus] = useState('')
  const [pgTestStatus, setPgTestStatus] = useState('')
  const [saveStatus, setSaveStatus] = useState('')

  useEffect(() => {
    setLocalConfig(config || DEFAULT_CONFIG)
  }, [config])

  const updateS3 = (field: keyof AppConfig['s3'], value: string) => {
    setLocalConfig(prev => ({ ...prev, s3: { ...prev.s3, [field]: value } }))
  }

  const updatePg = (field: keyof AppConfig['pg'], value: string) => {
    setLocalConfig(prev => ({ ...prev, pg: { ...prev.pg, [field]: value } }))
  }

  const updateMapping = (index: number, field: keyof SchemaMapping, value: string) => {
    setLocalConfig(prev => {
      const mappings = [...(Array.isArray(prev.schemaMapping) ? prev.schemaMapping : [])]
      if (mappings[index]) {
        mappings[index] = { ...mappings[index], [field]: value }
      }
      return { ...prev, schemaMapping: mappings }
    })
  }

  const addMappingRow = () => {
    setLocalConfig(prev => ({
      ...prev,
      schemaMapping: [...(Array.isArray(prev.schemaMapping) ? prev.schemaMapping : []), { jsonKey: '', pgColumn: '', dataType: 'TEXT' }]
    }))
  }

  const removeMappingRow = (index: number) => {
    setLocalConfig(prev => ({
      ...prev,
      schemaMapping: (Array.isArray(prev.schemaMapping) ? prev.schemaMapping : []).filter((_, i) => i !== index)
    }))
  }

  const handleTestS3 = () => {
    setS3TestStatus('TESTING...')
    setTimeout(() => {
      if (localConfig.s3.bucket && localConfig.s3.accessKey && localConfig.s3.secretKey) {
        setS3TestStatus('CONNECTION SIMULATED -- OK')
      } else {
        setS3TestStatus('MISSING REQUIRED FIELDS')
      }
    }, 1000)
  }

  const handleTestPg = () => {
    setPgTestStatus('TESTING...')
    setTimeout(() => {
      if (localConfig.pg.host && localConfig.pg.database && localConfig.pg.username) {
        setPgTestStatus('CONNECTION SIMULATED -- OK')
      } else {
        setPgTestStatus('MISSING REQUIRED FIELDS')
      }
    }, 1000)
  }

  const handleSave = () => {
    onSaveConfig(localConfig)
    setSaveStatus('CONFIGURATION SAVED')
    setTimeout(() => setSaveStatus(''), 3000)
  }

  const mappings = Array.isArray(localConfig?.schemaMapping) ? localConfig.schemaMapping : []

  return (
    <div className="space-y-4 font-mono">
      <div className="flex items-center gap-2 mb-2">
        <VscSettingsGear className="w-5 h-5 text-foreground" />
        <h2 className="text-lg font-semibold tracking-wider text-foreground uppercase">Configuration</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* S3 Config */}
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
              <VscDatabase className="w-4 h-4" /> S3 Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Bucket Name</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="my-data-bucket" value={localConfig.s3.bucket} onChange={(e) => updateS3('bucket', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Region</Label>
              <Select value={localConfig.s3.region} onValueChange={(v) => updateS3('region', v)}>
                <SelectTrigger className="font-mono text-sm bg-input border-border text-foreground mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="font-mono bg-popover border-border">
                  {AWS_REGIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Access Key</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" type="password" placeholder="AKIAIOSFODNN7..." value={localConfig.s3.accessKey} onChange={(e) => updateS3('accessKey', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Secret Key</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" type="password" placeholder="wJalrXUtnFEMI..." value={localConfig.s3.secretKey} onChange={(e) => updateS3('secretKey', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Default Path Prefix</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="data/incoming/" value={localConfig.s3.pathPrefix} onChange={(e) => updateS3('pathPrefix', e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleTestS3} className="font-mono text-xs uppercase">
                <VscSync className="w-3 h-3 mr-1" /> Test Connection
              </Button>
              {s3TestStatus && <span className="text-xs text-muted-foreground font-mono">{s3TestStatus}</span>}
            </div>
          </CardContent>
        </Card>

        {/* PostgreSQL Config */}
        <Card className="border-border bg-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
              <VscDatabase className="w-4 h-4" /> PostgreSQL Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-2 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Host</Label>
                <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="localhost" value={localConfig.pg.host} onChange={(e) => updatePg('host', e.target.value)} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Port</Label>
                <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="5432" value={localConfig.pg.port} onChange={(e) => updatePg('port', e.target.value)} />
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Database Name</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="my_database" value={localConfig.pg.database} onChange={(e) => updatePg('database', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Table Name</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="target_table" value={localConfig.pg.table} onChange={(e) => updatePg('table', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Username</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="postgres" value={localConfig.pg.username} onChange={(e) => updatePg('username', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Password</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" type="password" placeholder="password" value={localConfig.pg.password} onChange={(e) => updatePg('password', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">Upsert Key Column</Label>
              <Input className="font-mono text-sm bg-input border-border text-foreground mt-1" placeholder="id" value={localConfig.pg.upsertKey} onChange={(e) => updatePg('upsertKey', e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleTestPg} className="font-mono text-xs uppercase">
                <VscSync className="w-3 h-3 mr-1" /> Test Connection
              </Button>
              {pgTestStatus && <span className="text-xs text-muted-foreground font-mono">{pgTestStatus}</span>}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Schema Mapping */}
      <Card className="border-border bg-card">
        <CardHeader className="p-4 pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">Schema Mapping</CardTitle>
            <Button variant="outline" size="sm" onClick={addMappingRow} className="font-mono text-xs uppercase">+ Add Row</Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-2">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="font-mono text-xs text-muted-foreground uppercase">JSON Key</TableHead>
                <TableHead className="font-mono text-xs text-muted-foreground uppercase">PostgreSQL Column</TableHead>
                <TableHead className="font-mono text-xs text-muted-foreground uppercase">Data Type</TableHead>
                <TableHead className="font-mono text-xs text-muted-foreground uppercase w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mappings.map((mapping, idx) => (
                <TableRow key={idx} className="border-border">
                  <TableCell className="p-2">
                    <Input className="font-mono text-xs bg-input border-border text-foreground" placeholder="json_field" value={mapping?.jsonKey ?? ''} onChange={(e) => updateMapping(idx, 'jsonKey', e.target.value)} />
                  </TableCell>
                  <TableCell className="p-2">
                    <Input className="font-mono text-xs bg-input border-border text-foreground" placeholder="pg_column" value={mapping?.pgColumn ?? ''} onChange={(e) => updateMapping(idx, 'pgColumn', e.target.value)} />
                  </TableCell>
                  <TableCell className="p-2">
                    <Select value={mapping?.dataType ?? 'TEXT'} onValueChange={(v) => updateMapping(idx, 'dataType', v)}>
                      <SelectTrigger className="font-mono text-xs bg-input border-border text-foreground">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="font-mono bg-popover border-border">
                        {PG_DATA_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="p-2">
                    <Button variant="ghost" size="icon" onClick={() => removeMappingRow(idx)} className="h-8 w-8">
                      <VscClose className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} className="font-mono uppercase tracking-wider text-xs">
          <VscCheck className="w-4 h-4 mr-1" /> Save Configuration
        </Button>
        {saveStatus && <span className="text-xs text-green-400 font-mono">{saveStatus}</span>}
      </div>
    </div>
  )
}
