import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, ChevronRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/utils'
import { toast } from '../../hooks/useToast'
import type { AddonGroup, AddonOption } from '../../../../shared/types'

// ─── Schemas ──────────────────────────────────────────────────────────────────

const groupSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['single', 'multiple']),
  isRequired: z.boolean(),
  minSelect: z.coerce.number().optional(),
  maxSelect: z.coerce.number().optional(),
  sortOrder: z.number().default(0)
})
const optionSchema = z.object({
  name: z.string().min(1),
  code: z.string().optional(),
  priceAdjustment: z.coerce.number().default(0),
  isAvailable: z.boolean()
})

type GroupForm = z.infer<typeof groupSchema>
type OptionForm = z.infer<typeof optionSchema>

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AddonsPage(): React.ReactElement {
  const qc = useQueryClient()
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [editingOptionId, setEditingOptionId] = useState<string | null>(null)
  const [showGroupForm, setShowGroupForm] = useState(false)
  const [showOptionForm, setShowOptionForm] = useState(false)

  const { data: groups = [] } = useQuery<AddonGroup[]>({
    queryKey: ['addonGroups'],
    queryFn: () => window.api.addonGroups.getAll()
  })

  const { data: options = [] } = useQuery<AddonOption[]>({
    queryKey: ['addonOptions', selectedGroupId],
    queryFn: () => selectedGroupId ? window.api.addonOptions.getByGroup(selectedGroupId) : Promise.resolve([]),
    enabled: !!selectedGroupId
  })

  const selectedGroup = groups.find((g) => g._id === selectedGroupId)

  // ─── Group mutations ───────────────────────────────────────────────────────

  const groupForm = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
    defaultValues: { type: 'single', isRequired: false, sortOrder: groups.length }
  })

  const createGroup = useMutation({
    mutationFn: (data: GroupForm) => window.api.addonGroups.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addonGroups'] }); setShowGroupForm(false); groupForm.reset() }
  })

  const updateGroup = useMutation({
    mutationFn: ({ id, data }: { id: string; data: GroupForm }) =>
      window.api.addonGroups.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addonGroups'] }); setShowGroupForm(false); setEditingGroupId(null) }
  })

  const deleteGroup = useMutation({
    mutationFn: (id: string) => window.api.addonGroups.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addonGroups'] }); if (selectedGroupId === editingGroupId) setSelectedGroupId(null) }
  })

  // ─── Option mutations ──────────────────────────────────────────────────────

  const optionForm = useForm<OptionForm>({
    resolver: zodResolver(optionSchema),
    defaultValues: { priceAdjustment: 0, isAvailable: true }
  })

  const createOption = useMutation({
    mutationFn: (data: OptionForm) =>
      window.api.addonOptions.create({ ...data, addonGroupId: selectedGroupId!, sortOrder: options.length }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addonOptions', selectedGroupId] }); setShowOptionForm(false); optionForm.reset({ isAvailable: true, priceAdjustment: 0 }) }
  })

  const updateOption = useMutation({
    mutationFn: ({ id, data }: { id: string; data: OptionForm }) =>
      window.api.addonOptions.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addonOptions', selectedGroupId] }); setShowOptionForm(false); setEditingOptionId(null) }
  })

  const deleteOption = useMutation({
    mutationFn: (id: string) => window.api.addonOptions.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['addonOptions', selectedGroupId] })
  })

  function openEditGroup(g: AddonGroup): void {
    groupForm.reset({ name: g.name, type: g.type, isRequired: g.isRequired, minSelect: g.minSelect, maxSelect: g.maxSelect, sortOrder: g.sortOrder })
    setEditingGroupId(g._id)
    setShowGroupForm(true)
  }

  function openEditOption(o: AddonOption): void {
    optionForm.reset({ name: o.name, code: o.code ?? '', priceAdjustment: o.priceAdjustment, isAvailable: o.isAvailable })
    setEditingOptionId(o._id)
    setShowOptionForm(true)
  }

  return (
    <div className="flex h-full">
      {/* 群組列表 */}
      <div className="w-72 border-r border-border p-4 flex flex-col gap-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-sm text-muted-foreground uppercase">加料群組</h3>
          <Button size="sm" variant="ghost" onClick={() => { groupForm.reset({ type: 'single', isRequired: false, sortOrder: groups.length }); setEditingGroupId(null); setShowGroupForm(true) }}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {groups.map((g) => (
          <div
            key={g._id}
            onClick={() => setSelectedGroupId(g._id)}
            className={cn('flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors border',
              selectedGroupId === g._id ? 'bg-primary/10 border-primary/30 text-foreground' : 'border-transparent hover:bg-muted text-foreground')}
          >
            <span className="flex-1 text-sm font-medium">{g.name}</span>
            <span className="text-xs text-muted-foreground">{g.type === 'single' ? '單選' : '複選'}</span>
            <button onClick={(e) => { e.stopPropagation(); openEditGroup(g) }} className="opacity-0 group-hover:opacity-100 hover:opacity-100 p-0.5 rounded text-muted-foreground hover:text-foreground">
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); deleteGroup.mutate(g._id) }} className="p-0.5 rounded text-muted-foreground hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* 選項列表 */}
      <div className="flex-1 p-6 flex flex-col overflow-hidden">
        {selectedGroup ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">{selectedGroup.name} — 選項</h2>
              <Button size="sm" onClick={() => { optionForm.reset({ isAvailable: true, priceAdjustment: 0 }); setEditingOptionId(null); setShowOptionForm(true) }}>
                <Plus className="h-4 w-4 mr-1.5" />新增選項
              </Button>
            </div>
            <div className="flex flex-col gap-2 overflow-y-auto">
              {options.map((o) => (
                <div key={o._id} className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-card">
                  <div className="flex-1">
                    <span className="font-medium">{o.name}</span>
                    {o.code && <span className="ml-2 text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{o.code}</span>}
                    {o.priceAdjustment !== 0 && (
                      <span className={cn('ml-2 text-xs', o.priceAdjustment > 0 ? 'text-green-600' : 'text-destructive')}>
                        {o.priceAdjustment > 0 ? '+' : ''}{o.priceAdjustment}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => openEditOption(o)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => deleteOption.mutate(o._id)} className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
              {options.length === 0 && <div className="text-center text-muted-foreground py-12">尚無選項</div>}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">請選擇左側加料群組</div>
        )}
      </div>

      {/* 群組表單 */}
      {showGroupForm && (
        <div className="w-72 border-l border-border bg-card p-5 overflow-y-auto">
          <h3 className="font-semibold mb-4">{editingGroupId ? '編輯群組' : '新增群組'}</h3>
          <form onSubmit={groupForm.handleSubmit((data) => {
            if (editingGroupId) updateGroup.mutate({ id: editingGroupId, data })
            else createGroup.mutate(data)
          })} className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1">群組名稱 *</label>
              <input {...groupForm.register('name')} className={inputCls} placeholder="溫度" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">選擇類型</label>
              <select {...groupForm.register('type')} className={inputCls}>
                <option value="single">單選</option>
                <option value="multiple">複選</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...groupForm.register('isRequired')} />必選
            </label>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowGroupForm(false)} className="flex-1">取消</Button>
              <Button type="submit" className="flex-1">儲存</Button>
            </div>
          </form>
        </div>
      )}

      {/* 選項表單 */}
      {showOptionForm && (
        <div className="w-72 border-l border-border bg-card p-5 overflow-y-auto">
          <h3 className="font-semibold mb-4">{editingOptionId ? '編輯選項' : '新增選項'}</h3>
          <form onSubmit={optionForm.handleSubmit((data) => {
            if (editingOptionId) updateOption.mutate({ id: editingOptionId, data })
            else createOption.mutate(data)
          })} className="space-y-3">
            <div>
              <label className="text-sm font-medium block mb-1">名稱 *</label>
              <input {...optionForm.register('name')} className={inputCls} placeholder="熱" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">代碼</label>
              <input {...optionForm.register('code')} className={inputCls} placeholder="H" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">價格調整</label>
              <input {...optionForm.register('priceAdjustment')} type="number" className={inputCls} placeholder="0" />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" {...optionForm.register('isAvailable')} />可選
            </label>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowOptionForm(false)} className="flex-1">取消</Button>
              <Button type="submit" className="flex-1">儲存</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

const inputCls = 'w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring'
