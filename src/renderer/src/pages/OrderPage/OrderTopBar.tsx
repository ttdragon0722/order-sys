import { useState, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Home, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import type { MenuType, Table, Settings } from '../../../../shared/types'

interface Props {
  orderType: MenuType
  tableId: string | null
  tableNumber: string | null
  onOrderTypeChange: (type: MenuType) => void
  onTableChange: (id: string, number: string) => void
  onTableClear: () => void
}

export default function OrderTopBar({
  orderType,
  tableId,
  tableNumber,
  onOrderTypeChange,
  onTableChange,
  onTableClear
}: Props): React.ReactElement {
  const navigate = useNavigate()
  const [tablePickerOpen, setTablePickerOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handlePickerEnter(): void {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setTablePickerOpen(true)
  }

  function handlePickerLeave(): void {
    closeTimer.current = setTimeout(() => setTablePickerOpen(false), 200)
  }

  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: () => window.api.tables.getAll()
  })

  const { data: settings } = useQuery<Settings>({
    queryKey: ['settings'],
    queryFn: () => window.api.settings.get()
  })

  const gridRows = settings?.tableGridRows ?? 5
  const gridCols = settings?.tableGridCols ?? 7

  const tablePickerCellMap = new Map<string, Table>()
  for (const t of tables) {
    for (const c of t.cells) tablePickerCellMap.set(`${c.row}-${c.col}`, t)
  }

  return (
    <div className="flex items-center gap-3 px-4 h-14 border-b border-border bg-card shrink-0">
      {/* 返回主頁 */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate('/tables')}
        title="桌位總覽"
      >
        <Home className="h-5 w-5" />
      </Button>

      {/* 內用 / 外帶 Toggle */}
      <div className="flex rounded-lg border border-border overflow-hidden text-sm font-medium">
        <button
          onClick={() => onOrderTypeChange('dine-in')}
          className={cn(
            'px-4 py-1.5 transition-colors',
            orderType === 'dine-in'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          )}
        >
          內用
        </button>
        <button
          onClick={() => onOrderTypeChange('takeout')}
          className={cn(
            'px-4 py-1.5 transition-colors',
            orderType === 'takeout'
              ? 'bg-primary text-primary-foreground'
              : 'bg-card text-foreground hover:bg-muted'
          )}
        >
          外帶
        </button>
      </div>

      {/* 桌號選擇（內用時顯示） */}
      {orderType === 'dine-in' && (
        <div
          className="relative"
          onMouseEnter={handlePickerEnter}
          onMouseLeave={handlePickerLeave}
        >
          <button
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm transition-colors',
              tableId
                ? 'border-primary bg-accent text-accent-foreground font-semibold'
                : 'border-border bg-card text-muted-foreground hover:bg-muted'
            )}
          >
            {tableNumber ? `桌 ${tableNumber}` : '選擇桌號'}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {tablePickerOpen && (
            <>
              {/* 透明橋接區，防止按鈕與面板之間的間隙造成 hover 中斷 */}
              <div className="absolute top-full left-0 w-full h-2" />
              <div className="absolute top-full left-0 mt-2 z-20 bg-card border border-border rounded-xl shadow-lg p-3">
              <div className="text-xs text-muted-foreground mb-2">選擇桌位</div>
              
              {tableId && (
                <button
                  onClick={() => {
                    onTableClear()
                    setTablePickerOpen(false)
                  }}
                  className="my-2 w-full px-3 py-1.5 rounded-lg text-xs border border-destructive text-destructive hover:bg-destructive/10 transition-colors"
                >
                  清除桌號
                </button>
              )}

              <div
                className="grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${gridCols}, 52px)`,
                  gridAutoRows: 'minmax(40px, auto)'
                }}
              >
                {/* 空格占位 */}
                {Array.from({ length: gridRows * gridCols }, (_, idx) => {
                  const r = Math.floor(idx / gridCols)
                  const c = idx % gridCols
                  const key = `${r}-${c}`
                  if (tablePickerCellMap.has(key)) return null
                  return (
                    <div
                      key={key}
                      className="rounded border border-dashed border-border/40"
                      style={{ gridRow: r + 1, gridColumn: c + 1 }}
                    />
                  )
                })}

                {/* 桌位按鈕（含 span） */}
                {tables.map((t) => {
                  const allRows = t.cells.map((c) => c.row)
                  const allCols = t.cells.map((c) => c.col)
                  const minRow = Math.min(...allRows)
                  const minCol = Math.min(...allCols)
                  const rowSpan = Math.max(...allRows) - minRow + 1
                  const colSpan = Math.max(...allCols) - minCol + 1
                  return (
                    <button
                      key={t._id}
                      onClick={() => {
                        onTableChange(t._id, t.number)
                        setTablePickerOpen(false)
                      }}
                      style={{
                        gridRow: `${minRow + 1} / span ${rowSpan}`,
                        gridColumn: `${minCol + 1} / span ${colSpan}`
                      }}
                      className={cn(
                        'rounded-lg border-2 text-xs font-bold transition-colors flex items-center justify-center',
                        tableId === t._id
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:border-primary hover:bg-primary/10'
                      )}
                    >
                      {t.number}
                    </button>
                  )
                })}
              </div>

            </div>
            </>
          )}
        </div>
      )}

      <div className="flex-1" />
    </div>
  )
}
