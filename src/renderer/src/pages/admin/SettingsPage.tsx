import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Save } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { toast } from '../../hooks/useToast'
import type { Settings } from '../../../../shared/types'

const schema = z.object({
  restaurantName: z.string().min(1, '必填'),
  restaurantAddress: z.string().optional(),
  restaurantPhone: z.string().optional(),
  receiptNote: z.string().optional(),
  taxRate: z.coerce.number().min(0).max(1),
  theme: z.enum(['light', 'dark', 'system']),
  defaultMenuType: z.enum(['dine-in', 'takeout']),
  tableGridRows: z.coerce.number().min(1).max(20),
  tableGridCols: z.coerce.number().min(1).max(20)
})

type FormValues = z.infer<typeof schema>

export default function SettingsPage(): React.ReactElement {
  const qc = useQueryClient()

  const { data: settings } = useQuery<Settings>({
    queryKey: ['settings'],
    queryFn: () => window.api.settings.get()
  })

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      restaurantName: '',
      taxRate: 0.05,
      theme: 'system',
      defaultMenuType: 'dine-in',
      tableGridRows: 5,
      tableGridCols: 7
    }
  })

  useEffect(() => {
    if (settings) {
      reset({
        restaurantName: settings.restaurantName,
        restaurantAddress: settings.restaurantAddress ?? '',
        restaurantPhone: settings.restaurantPhone ?? '',
        receiptNote: settings.receiptNote ?? '',
        taxRate: settings.taxRate,
        theme: settings.theme,
        defaultMenuType: settings.defaultMenuType,
        tableGridRows: settings.tableGridRows,
        tableGridCols: settings.tableGridCols
      })
    }
  }, [settings, reset])

  const updateMutation = useMutation({
    mutationFn: (data: FormValues) => window.api.settings.update(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      toast({ title: '設定已儲存', variant: 'success' })
    },
    onError: () => toast({ title: '儲存失敗', variant: 'destructive' })
  })

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-6 h-14 border-b border-border bg-card shrink-0">
        <h2 className="text-xl font-bold">系統設定</h2>
        <Button
          onClick={handleSubmit((data) => updateMutation.mutate(data))}
          disabled={!isDirty || updateMutation.isPending}
          size="sm"
        >
          <Save className="h-4 w-4 mr-1.5" />
          {updateMutation.isPending ? '儲存中...' : '儲存設定'}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <form className="max-w-2xl space-y-8">
          {/* 餐廳資訊 */}
          <Section title="餐廳資訊">
            <Field label="餐廳名稱 *" error={errors.restaurantName?.message}>
              <input {...register('restaurantName')} className={inputCls} placeholder="我的餐廳" />
            </Field>
            <Field label="地址">
              <input {...register('restaurantAddress')} className={inputCls} placeholder="台北市..." />
            </Field>
            <Field label="電話">
              <input {...register('restaurantPhone')} className={inputCls} placeholder="02-1234-5678" />
            </Field>
            <Field label="收據備註">
              <textarea
                {...register('receiptNote')}
                className={`${inputCls} resize-none`}
                rows={2}
                placeholder="感謝光臨，歡迎再次光顧！"
              />
            </Field>
          </Section>

          {/* 計費設定 */}
          <Section title="計費設定">
            <Field label="稅率" error={errors.taxRate?.message}>
              <div className="flex items-center gap-2">
                <input
                  {...register('taxRate')}
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  className={`${inputCls} w-32`}
                  placeholder="0.05"
                />
                <span className="text-sm text-muted-foreground">（例：0.05 = 5%）</span>
              </div>
            </Field>
          </Section>

          {/* 介面設定 */}
          <Section title="介面設定">
            <Field label="主題">
              <div className="flex gap-3">
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <label key={t} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" value={t} {...register('theme')} />
                    <span className="text-sm capitalize">
                      {t === 'light' ? '淺色' : t === 'dark' ? '深色' : '跟隨系統'}
                    </span>
                  </label>
                ))}
              </div>
            </Field>
            <Field label="預設模式">
              <div className="flex gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="dine-in" {...register('defaultMenuType')} />
                  <span className="text-sm">內用</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="radio" value="takeout" {...register('defaultMenuType')} />
                  <span className="text-sm">外帶</span>
                </label>
              </div>
            </Field>
          </Section>

          {/* 桌位設定 */}
          <Section title="桌位網格">
            <div className="grid grid-cols-2 gap-4">
              <Field label="列數（行）" error={errors.tableGridRows?.message}>
                <input
                  {...register('tableGridRows')}
                  type="number"
                  min={1}
                  max={20}
                  className={inputCls}
                />
              </Field>
              <Field label="欄數（列）" error={errors.tableGridCols?.message}>
                <input
                  {...register('tableGridCols')}
                  type="number"
                  min={1}
                  max={20}
                  className={inputCls}
                />
              </Field>
            </div>
          </Section>
        </form>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div>
      <h3 className="text-base font-semibold text-foreground mb-4 pb-2 border-b border-border">
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </div>
  )
}

function Field({
  label, error, children
}: {
  label: string
  error?: string
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1.5">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  )
}

const inputCls =
  'w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring'
