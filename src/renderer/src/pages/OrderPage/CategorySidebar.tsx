import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Category, Item } from '../../../../shared/types'

interface Props {
  categories: Category[]
  items: Item[]
  selectedCategoryId: string | null
  collapsed: boolean
  orderType?: 'dine-in' | 'takeout'
  onSelectCategory: (id: string) => void
  onToggleCollapse: () => void
  onItemClick: (item: Item) => void
}

export default function CategorySidebar({
  categories,
  items,
  selectedCategoryId,
  collapsed,
  orderType = 'dine-in',
  onSelectCategory,
  onToggleCollapse,
  onItemClick
}: Props): React.ReactElement {
  const isTakeout = orderType === 'takeout'
  const selectedCategory = categories.find((c) => c._id === selectedCategoryId)
  const availableItems = items.filter((i) => i.isAvailable)

  // 外帶模式：只顯示 menuType === 'takeout' 分類下的品項
  const takeoutCategoryIds = new Set(
    categories.filter((c) => c.menuType === 'takeout').map((c) => c._id)
  )
  const takeoutItems = availableItems.filter((i) => takeoutCategoryIds.has(i.categoryId))

  const categoryItems = selectedCategoryId
    ? availableItems.filter((i) => i.categoryId === selectedCategoryId)
    : []

  return (
    <div
      className={cn(
        'flex flex-col border-r border-border bg-card transition-all duration-200 shrink-0 overflow-hidden',
        collapsed ? 'w-12' : 'w-56'
      )}
    >
      {/* 收合按鈕 */}
      <div className="flex items-center justify-between px-3 h-10 border-b border-border shrink-0">
        {!collapsed && (
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {isTakeout ? '所有品項' : '分類'}
          </span>
        )}
        <button
          onClick={onToggleCollapse}
          className="ml-auto p-1 rounded hover:bg-muted transition-colors text-muted-foreground"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {collapsed ? (
        // 收合狀態
        <div className="flex flex-col gap-1 p-1 overflow-y-auto">
          {isTakeout ? (
            // 外帶收合：顯示品項首字
            takeoutItems.map((item) => (
              <button
                key={item._id}
                onClick={() => onItemClick(item)}
                title={item.name}
                className="w-8 h-8 mx-auto rounded-lg text-xs font-bold transition-colors hover:bg-muted text-foreground"
              >
                {item.code?.slice(0, 2) ?? item.name.slice(0, 1)}
              </button>
            ))
          ) : (
            // 內用收合：顯示分類首字
            categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => onSelectCategory(cat._id)}
                title={cat.name}
                className={cn(
                  'w-8 h-8 mx-auto rounded-lg text-xs font-bold transition-colors',
                  selectedCategoryId === cat._id
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted text-foreground'
                )}
              >
                {cat.icon ?? cat.name.slice(0, 1)}
              </button>
            ))
          )}
        </div>
      ) : isTakeout ? (
        // 外帶展開：顯示外帶分類的品項（無分類切換）
        <div className="flex-1 overflow-y-auto p-2">
          <div className="flex flex-col gap-0.5">
            {takeoutItems.length === 0 && (
              <div className="text-xs text-muted-foreground text-center py-4">無可供應品項</div>
            )}
            {takeoutItems.map((item) => (
              <ItemButton key={item._id} item={item} onItemClick={onItemClick} />
            ))}
          </div>
        </div>
      ) : (
        // 內用展開：分類 + 品項列表
        <div className="flex flex-col overflow-hidden flex-1">
          {/* 分類列表 */}
          <div className="flex flex-col gap-0.5 p-2 border-b border-border shrink-0">
            {categories.map((cat) => (
              <button
                key={cat._id}
                onClick={() => onSelectCategory(cat._id)}
                className={cn(
                  'text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full',
                  selectedCategoryId === cat._id
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted text-foreground'
                )}
              >
                {cat.icon && <span className="mr-1.5">{cat.icon}</span>}
                {cat.name}
              </button>
            ))}
          </div>

          {/* 品項列表 */}
          <div className="flex-1 overflow-y-auto p-2">
            {selectedCategory && (
              <div className="text-xs text-muted-foreground mb-2 px-1">{selectedCategory.name}</div>
            )}
            <div className="flex flex-col gap-0.5">
              {categoryItems.map((item) => (
                <ItemButton key={item._id} item={item} onItemClick={onItemClick} />
              ))}
              {selectedCategoryId && categoryItems.length === 0 && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  此分類無可供應品項
                </div>
              )}
              {!selectedCategoryId && (
                <div className="text-xs text-muted-foreground text-center py-4">
                  請選擇分類
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ItemButton({ item, onItemClick }: { item: Item; onItemClick: (item: Item) => void }): React.ReactElement {
  return (
    <button
      onClick={() => onItemClick(item)}
      className="text-left px-3 py-2.5 rounded-lg hover:bg-muted transition-colors w-full group"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
          {item.code ?? item.name}
        </span>
        <span className="text-xs text-muted-foreground shrink-0">
          ${item.price}
        </span>
      </div>
      {item.code && (
        <div className="text-xs text-muted-foreground mt-0.5 truncate">
          {item.name}
        </div>
      )}
    </button>
  )
}
