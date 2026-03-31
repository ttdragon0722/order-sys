import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Category, Item } from '../../../../shared/types'

interface Props {
  categories: Category[]
  items: Item[]
  selectedCategoryId: string | null
  collapsed: boolean
  onSelectCategory: (id: string) => void
  onToggleCollapse: () => void
  onItemClick: (item: Item) => void
}

export default function CategorySidebar({
  categories,
  items,
  selectedCategoryId,
  collapsed,
  onSelectCategory,
  onToggleCollapse,
  onItemClick
}: Props): React.ReactElement {
  const selectedCategory = categories.find((c) => c._id === selectedCategoryId)
  const categoryItems = selectedCategoryId
    ? items.filter((i) => i.categoryId === selectedCategoryId && i.isAvailable)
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
            分類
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
        // 收合狀態：只顯示分類首字
        <div className="flex flex-col gap-1 p-1 overflow-y-auto">
          {categories.map((cat) => (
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
          ))}
        </div>
      ) : (
        // 展開狀態：分類 + 品項列表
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
                <button
                  key={item._id}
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
