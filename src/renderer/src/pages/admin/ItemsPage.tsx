import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { Item, Category, AddonGroup } from '../../../../shared/types'

const schema = z.object({
  categoryId: z.string().min(1, '請選擇分類'),
  name: z.string().min(1, '必填').max(50),
  nameEn: z.string().optional(),
  code: z.string().optional(),
  price: z.coerce.number().min(0),
  isAvailable: z.boolean(),
  addonGroupIds: z.array(z.string())
})
type FormValues = z.infer<typeof schema>

export default function ItemsPage(): React.ReactElement {
  const qc = useQueryClient()
  const [filterCategoryId, setFilterCategoryId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: () => window.api.categories.getAll()
  })

  const { data: items = [] } = useQuery<Item[]>({
    queryKey: ['items'],
    queryFn: () => window.api.items.getAll()
  })

  const { data: addonGroups = [] } = useQuery<AddonGroup[]>({
    queryKey: ['addonGroups'],
    queryFn: () => window.api.addonGroups.getAll()
  })

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { isAvailable: true, addonGroupIds: [], price: 0 }
  })

  const createMutation = useMutation({
    mutationFn: (data: FormValues) =>
      window.api.items.create({ ...data, sortOrder: items.length }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['items'] }); closeForm(); toast({ title: '已新增餐點', variant: 'success' }) }
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormValues }) =>
      window.api.items.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['items'] }); closeForm(); toast({ title: '已更新', variant: 'success' }) }
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => window.api.items.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['items'] }); toast({ title: '已刪除', variant: 'success' }) }
  })

  const toggleMutation = useMutation({
    mutationFn: (id: string) => window.api.items.toggleAvailable(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['items'] })
  })

  const displayItems = filterCategoryId
    ? items.filter((i) => i.categoryId === filterCategoryId)
    : items

  function openCreate(): void {
    reset({ isAvailable: true, addonGroupIds: [], price: 0, categoryId: filterCategoryId ?? '' })
    setEditingId(null)
    setShowForm(true)
  }

  function openEdit(item: Item): void {
    reset({
      categoryId: item.categoryId,
      name: item.name,
      nameEn: item.nameEn ?? '',
      code: item.code ?? '',
      price: item.price,
      isAvailable: item.isAvailable,
      addonGroupIds: item.addonGroupIds
    })
    setEditingId(item._id)
    setShowForm(true)
  }

  function closeForm(): void { setShowForm(false); setEditingId(null) }

  function onSubmit(data: FormValues): void {
    if (editingId) updateMutation.mutate({ id: editingId, data })
    else createMutation.mutate(data)
  }

  const selectedGroupIds = watch('addonGroupIds') ?? []

  return (
    <div className="flex h-full">
      <div className="flex-1 flex flex-col overflow-hidden p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">餐點管理</h2>
          <Button onClick={openCreate} size="sm"><Plus className="h-4 w-4 mr-1.5" />新增餐點</Button>
        </div>

        {/* 分類篩選 */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            onClick={() => setFilterCategoryId(null)}
            className={cn('px-3 py-1.5 rounded-lg text-sm border transition-colors',
              !filterCategoryId ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted')}
          >全部</button>
          {categories.map((c) => (
            <button
              key={c._id}
              onClick={() => setFilterCategoryId(c._id)}
              className={cn('px-3 py-1.5 rounded-lg text-sm border transition-colors',
                filterCategoryId === c._id ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted')}
            >{c.name}</button>
          ))}
        </div>

        <div className="flex flex-col gap-2 overflow-y-auto">
          {displayItems.map((item) => {
            const cat = categories.find((c) => c._id === item.categoryId)
            return (
              <div key={item._id} className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl border bg-card hover:shadow-sm transition-all',
                !item.isAvailable && 'opacity-50'
              )}>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{item.name}</span>
                    {item.code && <span className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{item.code}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{cat?.name} · ${item.price}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => toggleMutation.mutate(item._id)} className="text-muted-foreground hover:text-foreground">
                    {item.isAvailable
                      ? <ToggleRight className="h-6 w-6 text-green-500" />
                      : <ToggleLeft className="h-6 w-6" />}
                  </button>
                  <Button variant="ghost" size="icon" onClick={() => openEdit(item)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item._id)} className="text-destructive hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
          {displayItems.length === 0 && <div className="text-center text-muted-foreground py-12">尚無餐點</div>}
        </div>
      </div>

      {showForm && (
        <div className="w-80 border-l border-border bg-card p-6 overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">{editingId ? '編輯餐點' : '新增餐點'}</h3>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label="分類 *" error={errors.categoryId?.message}>
              <select {...register('categoryId')} className={inputCls}>
                <option value="">請選擇</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="名稱 *" error={errors.name?.message}>
              <input {...register('name')} className={inputCls} />
            </Field>
            <Field label="代碼">
              <input {...register('code')} className={inputCls} placeholder="VA" />
            </Field>
            <Field label="價格 *" error={errors.price?.message}>
              <input {...register('price')} type="number" min={0} className={inputCls} />
            </Field>
            <Field label="額外加料群組">
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {addonGroups.map((g) => (
                  <label key={g._id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedGroupIds.includes(g._id)}
                      onChange={(e) => {
                        if (e.target.checked) setValue('addonGroupIds', [...selectedGroupIds, g._id])
                        else setValue('addonGroupIds', selectedGroupIds.filter((id) => id !== g._id))
                      }}
                    />
                    {g.name}
                  </label>
                ))}
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...register('isAvailable')} />供應中
            </label>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeForm} className="flex-1">取消</Button>
              <Button type="submit" className="flex-1">儲存</Button>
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
      <label className="block text-sm font-medium mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive mt-1">{error}</p>}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring'
