import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Copy, CheckCircle2, XCircle, Clock, ShieldOff, Home } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn, formatPrice } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import { format } from 'date-fns'
import type { LicenseInfo } from '../../../../shared/types'

export default function LicensePage(): React.ReactElement {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [licenseKey, setLicenseKey] = useState('')
  const [copied, setCopied] = useState(false)

  const { data: machineId = '' } = useQuery<string>({
    queryKey: ['license', 'machineId'],
    queryFn: () => window.api.license.getMachineId()
  })

  const { data: licenseInfo } = useQuery<LicenseInfo>({
    queryKey: ['license', 'status'],
    queryFn: () => window.api.license.getStatus()
  })

  const activateMutation = useMutation({
    mutationFn: (key: string) => window.api.license.activate(key),
    onSuccess: (info) => {
      qc.invalidateQueries({ queryKey: ['license'] })
      if (info.status === 'active') {
        toast({ title: '授權啟動成功', variant: 'success' })
        setLicenseKey('')
      } else {
        toast({ title: '授權無效，請確認序號是否正確', variant: 'destructive' })
      }
    },
    onError: () => toast({ title: '啟動失敗', variant: 'destructive' })
  })

  function copyMachineId(): void {
    navigator.clipboard.writeText(machineId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function formatKey(value: string): string {
    const clean = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 20)
    return clean.match(/.{1,4}/g)?.join('-') ?? clean
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* 頂部 */}
      <div className="flex items-center gap-3 px-6 h-14 border-b border-border bg-card shrink-0">
        <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
          <Home className="h-5 w-5" />
        </Button>
        <h2 className="text-lg font-bold">授權管理</h2>
      </div>

      <div className="flex-1 overflow-y-auto flex items-start justify-center p-8">
        <div className="w-full max-w-lg space-y-6">
          {/* 授權狀態卡片 */}
          <div className={cn(
            'rounded-2xl border-2 p-6',
            licenseInfo?.status === 'active'
              ? 'border-green-400 bg-green-50 dark:bg-green-950/30'
              : licenseInfo?.status === 'expired'
              ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30'
              : licenseInfo?.status === 'invalid'
              ? 'border-destructive bg-destructive/5'
              : 'border-border bg-card'
          )}>
            <div className="flex items-center gap-3 mb-4">
              <StatusIcon status={licenseInfo?.status ?? 'none'} />
              <div>
                <div className="font-semibold text-lg text-foreground">
                  {statusLabel(licenseInfo?.status ?? 'none')}
                </div>
                {licenseInfo?.status === 'active' && licenseInfo.daysRemaining !== undefined && (
                  <div className="text-sm text-muted-foreground">
                    剩餘 {licenseInfo.daysRemaining} 天
                  </div>
                )}
              </div>
            </div>

            {licenseInfo?.status === 'active' && (
              <div className="space-y-2 text-sm">
                {licenseInfo.expireDate && (
                  <InfoRow label="到期日" value={format(new Date(licenseInfo.expireDate), 'yyyy-MM-dd')} />
                )}
                {licenseInfo.activatedAt && (
                  <InfoRow label="啟動時間" value={format(new Date(licenseInfo.activatedAt), 'yyyy-MM-dd HH:mm')} />
                )}
                {licenseInfo.customerId && (
                  <InfoRow label="客戶 ID" value={licenseInfo.customerId} />
                )}
              </div>
            )}
          </div>

          {/* 機器 ID */}
          <div className="rounded-xl border border-border bg-card p-5">
            <label className="block text-sm font-semibold text-foreground mb-2">
              機器識別碼
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 bg-muted rounded-lg text-sm font-mono text-foreground break-all">
                {machineId || '讀取中...'}
              </code>
              <Button
                variant="outline"
                size="icon"
                onClick={copyMachineId}
                title="複製"
              >
                {copied ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              請將此機器識別碼提供給授權方，以產生專屬序號。
            </p>
          </div>

          {/* 序號輸入 */}
          <div className="rounded-xl border border-border bg-card p-5">
            <label className="block text-sm font-semibold text-foreground mb-2">
              輸入授權序號
            </label>
            <input
              value={licenseKey}
              onChange={(e) => setLicenseKey(formatKey(e.target.value))}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              maxLength={24}
              className="w-full px-3 py-2.5 rounded-lg border border-input bg-background text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-ring mb-3"
            />
            <Button
              onClick={() => activateMutation.mutate(licenseKey.replace(/-/g, ''))}
              disabled={licenseKey.replace(/-/g, '').length !== 20 || activateMutation.isPending}
              className="w-full"
            >
              {activateMutation.isPending ? '驗證中...' : '啟動授權'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusIcon({ status }: { status: string }): React.ReactElement {
  switch (status) {
    case 'active':
      return <CheckCircle2 className="h-8 w-8 text-green-500" />
    case 'expired':
      return <Clock className="h-8 w-8 text-yellow-500" />
    case 'invalid':
      return <XCircle className="h-8 w-8 text-destructive" />
    default:
      return <ShieldOff className="h-8 w-8 text-muted-foreground" />
  }
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: '授權有效',
    expired: '授權已過期',
    invalid: '授權無效',
    none: '尚未授權'
  }
  return map[status] ?? status
}

function InfoRow({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  )
}
