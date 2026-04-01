import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, ChevronUp, ChevronDown, Lock } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { toast } from '../../hooks/useToast'
import type { Category, AddonGroup } from '../../../../shared/types'

const schema = z.object({
  name: z.string().min(1, '必填').max(20),
  nameEn: z.string().optional(),
  icon: z.string().optional(),
  menuType: z.enum(['dine-in', 'takeout']),
  defaultAddonGroupIds: z.array(z.string()),
  isActive: z.boolean()
})
type FormValues = z.infer<typeof schema>

export default function CategoriesPage(): React.ReactElement {
  const qc = useQueryClient()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingIsSystem, setEditingIsSystem] = useState(false)

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => window.api.categories.getAll()
  })

  const { data: addonGroups = [] } = useQuery<AddonGroup[]>({
    queryKey: ['addonGroups'],
    queryFn: () => window.api.addonGroups.getAll()
  })

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { menuType: 'dine-in', defaultAddonGroupIds: [], isActive: true }
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) =>
      window.api.categories.create({ ...data, sortOrder: categories.length }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); closeForm(); toast({ title: '已新增分類', variant: 'success' }) },
    onError: () => toast({ title: '新增失敗', variant: 'destructive' })
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormValues }) =>
      window.api.categories.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); closeForm(); toast({ title: '已更新', variant: 'success' }) },
    onError: () => toast({ title: '更新失敗', variant: 'destructive' })
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => window.api.categories.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); toast({ title: '已刪除', variant: 'success' }) }
  })

  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => window.api.categories.reorder(ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] })
  })

  function openCreate(): void {
    reset({ menuType: 'dine-in', defaultAddonGroupIds: [], isActive: true })
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(cat: Category): void {
    reset({
      name: cat.name,
      nameEn: cat.nameEn ?? '',
      icon: cat.icon ?? '',
      menuType: cat.menuType,
      defaultAddonGroupIds: cat.defaultAddonGroupIds,
      isActive: cat.isActive
    })
    setEditingId(cat._id)
    setEditingIsSystem(!!cat.isSystem)
    setShowForm(true)
  }

  function closeForm(): void {
    setShowForm(false)
    setEditingId(null)
    setEditingIsSystem(false)
    reset()
  }

  function onSubmit(data: FormValues): void {
    if (editingId) updateMutation.mutate({ id: editingId, data })
    else createMutation.mutate(data)
  }

  function move(index: number, direction: -1 | 1): void {
    const ids = categories.map((c) => c._id)
    const newIdx = index + direction
    if (newIdx < 0 || newIdx >= ids.length) return;
    [ids[index], ids[newIdx]] = [ids[newIdx], ids[index]]
    reorderMutation.mutate(ids)
  }

  const selectedGroupIds = watch('defaultAddonGroupIds') ?? []

  return (
    <div className="flex h-full">
      {/* 列表 */}
      <div className="flex-1 flex flex-col overflow-hidden p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-foreground">分類管理</h2>
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4 mr-1.5" />新增分類
          </Button>
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto">
          {categories.map((cat, i) => (
            <div
              key={cat._id}
              className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-card hover:shadow-sm transition-shadow"
            >
              <div className="flex flex-col gap-0.5">
                <button onClick={() => move(i, -1)} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => move(i, 1)} disabled={i === categories.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <span className="text-xl w-8">{cat.icon ?? '📋'}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{cat.name}</span>
                  {cat.isSystem && (
                    <span className="inline-flex items-center gap-0.5 text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                      <Lock className="h-3 w-3" />系統
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {cat.menuType === 'dine-in' ? '內用' : '外帶'} · {cat.isActive ? '啟用' : '停用'}
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(cat)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMutation.mutate(cat._id)}
                  className="text-destructive hover:text-destructive"
                  disabled={!!cat.isSystem}
                  title={cat.isSystem ? '系統分類不可刪除' : undefined}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
          {categories.length === 0 && (
            <div className="text-center text-muted-foreground py-12">尚未建立任何分類</div>
          )}
        </div>
      </div>

      {/* 側邊表單 */}
      {showForm && (
        <div className="w-80 border-l border-border bg-card p-6 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">{editingId ? '編輯分類' : '新增分類'}</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="名稱 *" error={errors.name?.message}>
              <input {...register('name')} className={inputCls} placeholder="主食" />
            </Field>
            <Field label="英文名稱">
              <input {...register('nameEn')} className={inputCls} placeholder="Main Course" />
            </Field>
            <Field label="Emoji 圖示">
              <input {...register('icon')} className={inputCls} placeholder="🍽️" />
            </Field>
            <Field label="菜單類型">
              <select {...register('menuType')} className={inputCls} disabled={editingIsSystem}>
                <option value="dine-in">內用</option>
                <option value="takeout">外帶</option>
              </select>
              {editingIsSystem && (
                <p className="text-xs text-amber-600 mt-1">系統分類的菜單類型不可更改</p>
              )}
            </Field>
            <Field label="預設加料群組">
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {addonGroups.map((g) => (
                  <label key={g._id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedGroupIds.includes(g._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setValue('defaultAddonGroupIds', [...selectedGroupIds, g._id])
                        } else {
                          setValue('defaultAddonGroupIds', selectedGroupIds.filter((id) => id !== g._id))
                        }
                      }}
                    />
                    {g.name}
                  </label>
                ))}
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...register('isActive')} />
              啟用此分類
            </label>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeForm} className="flex-1">取消</Button>
              <Button type="submit" className="flex-1" disabled={createMutation.isPending || updateMutation.isPending}>
                {editingId ? '更新' : '新增'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring'
