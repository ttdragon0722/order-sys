import { useState } from 'react'
import { Download, Upload, Database, FileJson, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from '../../hooks/useToast'
import type { ExportOptions, ImportResult } from '../../../../shared/types'

const DEFAULT_OPTIONS: ExportOptions = {
  includeMenu: true,
  includeTables: true,
  includeSettings: true
}

type ExportFormat = 'json' | 'excel'

function ScopeCheckbox({
  label,
  description,
  checked,
  onChange
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer group">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-border accent-primary cursor-pointer"
      />
      <div>
        <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
          {label}
        </div>
        <div className="text-xs text-muted-foreground">{description}</div>
      </div>
    </label>
  )
}

function ImportResultCard({ result }: { result: ImportResult }) {
  const { counts } = result
  const entries = [
    { label: '分類', count: counts.categories },
    { label: '餐點', count: counts.items },
    { label: '加料組', count: counts.addonGroups },
    { label: '加料選項', count: counts.addonOptions },
    { label: '桌位', count: counts.tables }
  ].filter((e) => e.count > 0)

  return (
    <div className="mt-4 rounded-lg border border-green-500/30 bg-green-500/5 p-4">
      <div className="flex items-center gap-2 text-green-600 dark:text-green-400 mb-3">
        <CheckCircle2 className="h-4 w-4" />
        <span className="text-sm font-medium">匯入成功</span>
      </div>
      <div className="flex flex-wrap gap-3">
        {entries.map(({ label, count }) => (
          <div key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Database className="h-3 w-3" />
            <span>
              {label} <span className="font-medium text-foreground">{count}</span> 筆
            </span>
          </div>
        ))}
        {counts.settings && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Database className="h-3 w-3" />
            <span>系統設定 <span className="font-medium text-foreground">已匯入</span></span>
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">請重新啟動應用程式以確保資料完全載入。</p>
    </div>
  )
}

export default function DataTransferPage(): React.ReactElement {
  const [options, setOptions] = useState<ExportOptions>(DEFAULT_OPTIONS)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json')
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)

  const hasAnyOption = options.includeMenu || options.includeTables || options.includeSettings

  async function handleExport() {
    if (!hasAnyOption) {
      toast({ title: '請至少選擇一項匯出內容', variant: 'destructive' })
      return
    }
    setExporting(true)
    try {
      const filePath =
        exportFormat === 'json'
          ? await window.api.dataTransfer.exportJson(options)
          : await window.api.dataTransfer.exportExcel(options)

      if (filePath) {
        toast({ title: `已匯出至：${filePath}` })
      }
    } catch (err) {
      toast({ title: `匯出失敗：${err instanceof Error ? err.message : '未知錯誤'}`, variant: 'destructive' })
    } finally {
      setExporting(false)
    }
  }

  async function handleImport() {
    const confirmed = window.confirm(
      '匯入將會覆蓋現有的對應資料（菜單、桌位、設定）。\n\n確定要繼續嗎？'
    )
    if (!confirmed) return

    setImporting(true)
    setImportResult(null)
    try {
      const result = await window.api.dataTransfer.import()
      if (result.success) {
        setImportResult(result)
        toast({ title: '資料匯入成功' })
      } else if (result.message !== '已取消') {
        toast({ title: `匯入失敗：${result.message}`, variant: 'destructive' })
      }
    } catch (err) {
      toast({ title: `匯入失敗：${err instanceof Error ? err.message : '未知錯誤'}`, variant: 'destructive' })
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-background p-6">
      <div className="max-w-2xl mx-auto w-full space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">資料匯出／匯入</h1>
          <p className="text-sm text-muted-foreground mt-1">
            備份設定資料、準備預設資料，或提供給技術支援使用。
          </p>
        </div>

        {/* 匯出區塊 */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="flex items-center gap-2 text-foreground">
            <Download className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">匯出資料</h2>
          </div>

          {/* 匯出範圍 */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">匯出內容</p>
            <ScopeCheckbox
              label="菜單資料"
              description="分類、餐點、加料組、加料選項"
              checked={options.includeMenu}
              onChange={(v) => setOptions((o) => ({ ...o, includeMenu: v }))}
            />
            <ScopeCheckbox
              label="桌位設定"
              description="所有桌位與座位配置"
              checked={options.includeTables}
              onChange={(v) => setOptions((o) => ({ ...o, includeTables: v }))}
            />
            <ScopeCheckbox
              label="系統設定"
              description="餐廳名稱、稅率、收據備註等"
              checked={options.includeSettings}
              onChange={(v) => setOptions((o) => ({ ...o, includeSettings: v }))}
            />
          </div>

          {/* 格式選擇 */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">匯出格式</p>
            <div className="flex gap-2">
              <button
                onClick={() => setExportFormat('json')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm transition-colors ${
                  exportFormat === 'json'
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                }`}
              >
                <FileJson className="h-4 w-4" />
                JSON（完整備份）
              </button>
              <button
                onClick={() => setExportFormat('excel')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm transition-colors ${
                  exportFormat === 'excel'
                    ? 'border-primary bg-primary/10 text-primary font-medium'
                    : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel（可編輯）
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {exportFormat === 'json'
                ? 'JSON 格式保留完整資料結構，適合備份與還原。'
                : 'Excel 格式可用 Excel 編輯後再匯入，適合批次修改菜單。'}
            </p>
          </div>

          <button
            onClick={handleExport}
            disabled={exporting || !hasAnyOption}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-4 w-4" />
            {exporting ? '匯出中…' : '選擇儲存位置並匯出'}
          </button>
        </div>

        {/* 匯入區塊 */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Upload className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">匯入資料</h2>
          </div>

          <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-400">
              匯入將會覆蓋現有的對應資料，此操作無法復原。建議匯入前先備份現有資料。
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">支援格式：JSON（.json）或 Excel（.xlsx）</p>
            <p className="text-xs text-muted-foreground">
              系統會根據備份檔案內容自動判斷匯入哪些資料。
            </p>
          </div>

          <button
            onClick={handleImport}
            disabled={importing}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-background text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="h-4 w-4" />
            {importing ? '匯入中…' : '選擇備份檔案並匯入'}
          </button>

          {importResult && <ImportResultCard result={importResult} />}
        </div>
      </div>
    </div>
  )
}
