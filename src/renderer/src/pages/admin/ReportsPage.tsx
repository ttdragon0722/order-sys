import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { Download, TrendingUp, ShoppingBag, DollarSign, Star } from 'lucide-react'
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, format } from 'date-fns'
import { Button } from '../../components/ui/Button'
import { cn, formatPrice } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { SummaryData, DailySalesData, TopItemData, DateRange } from '../../../../shared/types'

type RangeKey = 'today' | 'week' | 'month'

function getRange(key: RangeKey): DateRange {
  const now = new Date()
  switch (key) {
    case 'today': return { start: startOfDay(now), end: endOfDay(now) }
    case 'week': return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
    case 'month': return { start: startOfMonth(now), end: endOfMonth(now) }
  }
}

const RANGE_LABELS: { key: RangeKey; label: string }[] = [
  { key: 'today', label: '今日' },
  { key: 'week', label: '本週' },
  { key: 'month', label: '本月' }
]

export default function ReportsPage(): React.ReactElement {
  const [rangeKey, setRangeKey] = useState<RangeKey>('today')
  const [exporting, setExporting] = useState(false)
  const range = getRange(rangeKey)

  const { data: summary } = useQuery<SummaryData>({
    queryKey: ['reports', 'summary', rangeKey],
    queryFn: () => window.api.reports.getSummary(range)
  })

  const { data: sales = [] } = useQuery<DailySalesData[]>({
    queryKey: ['reports', 'sales', rangeKey],
    queryFn: () => window.api.reports.getSales(range)
  })

  const { data: topItems = [] } = useQuery<TopItemData[]>({
    queryKey: ['reports', 'topItems', rangeKey],
    queryFn: () => window.api.reports.getTopItems(range, 8)
  })

  async function handleExport(): Promise<void> {
    setExporting(true)
    try {
      const filePath = await window.api.reports.exportExcel(range)
      if (filePath) toast({ title: `已匯出至 ${filePath}`, variant: 'success' })
    } catch {
      toast({ title: '匯出失敗', variant: 'destructive' })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* 頂部列 */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-border bg-card shrink-0">
        <h2 className="text-xl font-bold">銷售報表</h2>
        <div className="flex items-center gap-3">
          {/* 時間範圍切換 */}
          <div className="flex rounded-lg border border-border overflow-hidden text-sm">
            {RANGE_LABELS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setRangeKey(key)}
                className={cn(
                  'px-4 py-1.5 transition-colors',
                  rangeKey === key
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
            <Download className="h-4 w-4 mr-1.5" />
            {exporting ? '匯出中...' : '匯出 Excel'}
          </Button>
        </div>
      </div>

      {/* 內容區 */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* 摘要卡片 */}
        <div className="grid grid-cols-4 gap-4">
          <SummaryCard
            icon={<DollarSign className="h-5 w-5" />}
            label="總營收"
            value={formatPrice(summary?.totalRevenue ?? 0)}
            color="text-green-600"
          />
          <SummaryCard
            icon={<ShoppingBag className="h-5 w-5" />}
            label="訂單數"
            value={String(summary?.totalOrders ?? 0)}
            color="text-blue-600"
          />
          <SummaryCard
            icon={<TrendingUp className="h-5 w-5" />}
            label="平均客單價"
            value={formatPrice(Math.round(summary?.averageOrderValue ?? 0))}
            color="text-purple-600"
          />
          <SummaryCard
            icon={<Star className="h-5 w-5" />}
            label="最暢銷"
            value={summary?.topItem?.code ?? summary?.topItem?.name ?? '-'}
            sub={summary?.topItem ? `${summary.topItem.quantity} 份` : undefined}
            color="text-orange-600"
          />
        </div>

        {/* 銷售趨勢圖 */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-base font-semibold mb-4">銷售趨勢</h3>
          {sales.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              暫無資料
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sales} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  tickFormatter={(v) => format(new Date(v), 'MM/dd')}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  formatter={(value: number) => [formatPrice(value), '營收']}
                  labelFormatter={(label) => format(new Date(label), 'yyyy-MM-dd')}
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '13px'
                  }}
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* 下方兩欄 */}
        <div className="grid grid-cols-2 gap-4">
          {/* 暢銷排行 */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-base font-semibold mb-4">暢銷排行 Top 8</h3>
            <div className="space-y-2">
              {topItems.length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-6">暫無資料</div>
              )}
              {topItems.map((item, i) => (
                <div key={item.itemId} className="flex items-center gap-3">
                  <span className={cn(
                    'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
                    i < 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  )}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">
                      {item.itemCode ?? item.itemName}
                    </div>
                    <div className="text-xs text-muted-foreground">{formatPrice(item.revenue)}</div>
                  </div>
                  <span className="text-sm font-semibold text-foreground shrink-0">
                    ×{item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 日期範圍資訊 */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-base font-semibold mb-4">統計區間</h3>
            <div className="space-y-3 text-sm">
              <InfoRow label="開始" value={format(range.start, 'yyyy-MM-dd HH:mm')} />
              <InfoRow label="結束" value={format(range.end, 'yyyy-MM-dd HH:mm')} />
              <InfoRow label="訂單數" value={String(summary?.totalOrders ?? 0)} />
              <InfoRow label="總營收" value={formatPrice(summary?.totalRevenue ?? 0)} />
              <InfoRow label="平均客單" value={formatPrice(Math.round(summary?.averageOrderValue ?? 0))} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SummaryCard({
  icon, label, value, sub, color
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
  color: string
}): React.ReactElement {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className={cn('mb-2', color)}>{icon}</div>
      <div className="text-xs text-muted-foreground mb-1">{label}</div>
      <div className="text-2xl font-bold text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }): React.ReactElement {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
  )
}
