import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, Save } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { Table, TableCell } from '../../../../shared/types'

export default function TableLayoutPage(): React.ReactElement {
  const qc = useQueryClient()
  const [newNumber, setNewNumber] = useState('')
  const [newCapacity, setNewCapacity] = useState(4)
  const [selectedCells, setSelectedCells] = useState<TableCell[]>([])

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => window.api.settings.get()
  })

  const { data: tables = [] } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: () => window.api.tables.getAll()
  })

  const rows = settings?.tableGridRows ?? 5
  const cols = settings?.tableGridCols ?? 7

  // cell → table map
  const cellMap = new Map<string, Table>()
  for (const t of tables) {
    for (const c of t.cells) cellMap.set(`${c.row}-${c.col}`, t)
  }

  const createMutation = useMutation({
    mutationFn: () =>
      window.api.tables.create({
        number: newNumber,
        capacity: newCapacity,
        cells: selectedCells,
        isActive: true
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tables'] })
      setNewNumber('')
      setSelectedCells([])
      toast({ title: `桌位 ${newNumber} 已建立`, variant: 'success' })
    },
    onError: () => toast({ title: '建立失敗（桌號可能重複）', variant: 'destructive' })
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => window.api.tables.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tables'] })
  })

  function toggleCell(row: number, col: number): void {
    const key = `${row}-${col}`
    const occupiedTable = cellMap.get(key)
    if (occupiedTable) return // 已佔用，不能選
    setSelectedCells((prev) => {
      const exists = prev.find((c) => c.row === row && c.col === col)
      if (exists) return prev.filter((c) => !(c.row === row && c.col === col))
      return [...prev, { row, col }]
    })
  }

  const isSelected = (row: number, col: number): boolean =>
    selectedCells.some((c) => c.row === row && c.col === col)

  return (
    <div className="flex h-full">
      {/* 網格 */}
      <div className="flex-1 p-6 overflow-auto">
        <h2 className="text-xl font-bold mb-4">桌位配置</h2>
        <div
          className="inline-grid gap-2"
          style={{ gridTemplateColumns: `repeat(${cols}, 80px)` }}
        >
          {Array.from({ length: rows }, (_, row) =>
            Array.from({ length: cols }, (_, col) => {
              const key = `${row}-${col}`
              const table = cellMap.get(key)
              const selected = isSelected(row, col)

              return (
                <div
                  key={key}
                  onClick={() => table ? null : toggleCell(row, col)}
                  className={cn(
                    'h-16 rounded-xl border-2 flex flex-col items-center justify-center text-sm transition-all cursor-pointer select-none',
                    table
                      ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/40 cursor-default'
                      : selected
                      ? 'border-primary bg-primary/10 cursor-pointer'
                      : 'border-dashed border-border hover:border-primary/50 hover:bg-muted'
                  )}
                >
                  {table ? (
                    <>
                      <span className="font-bold text-blue-700 dark:text-blue-300">{table.number}</span>
                      <span className="text-xs text-muted-foreground">{table.capacity}人</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(table._id) }}
                        className="text-destructive hover:text-destructive/70 mt-0.5"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  ) : selected ? (
                    <span className="text-primary text-xs font-medium">已選</span>
                  ) : (
                    <Plus className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* 側邊建立面板 */}
      <div className="w-64 border-l border-border bg-card p-5">
        <h3 className="font-semibold mb-4">新增桌位</h3>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">桌號 *</label>
            <input
              value={newNumber}
              onChange={(e) => setNewNumber(e.target.value)}
              placeholder="A1"
              className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">容納人數</label>
            <input
              type="number"
              min={1}
              value={newCapacity}
              onChange={(e) => setNewCapacity(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">已選格子</label>
            <div className="text-sm text-muted-foreground">
              {selectedCells.length === 0
                ? '請在網格點擊選擇格子'
                : selectedCells.map((c) => `(${c.row},${c.col})`).join(' ')}
            </div>
          </div>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!newNumber || selectedCells.length === 0 || createMutation.isPending}
            className="w-full"
          >
            <Save className="h-4 w-4 mr-1.5" />建立桌位
          </Button>
        </div>

        {/* 現有桌位列表 */}
        <div className="mt-6">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2">已建立桌位</h4>
          <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
            {tables.map((t) => (
              <div key={t._id} className="flex items-center justify-between px-2 py-1.5 rounded text-sm">
                <span className="font-medium">{t.number}</span>
                <span className="text-xs text-muted-foreground">{t.capacity}人</span>
                <button
                  onClick={() => deleteMutation.mutate(t._id)}
                  className="text-destructive hover:text-destructive/70"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
