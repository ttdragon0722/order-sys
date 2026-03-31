# CLAUDE.md — pos-sys-v2

餐廳 POS 桌面應用，Electron + React + NeDB。

## 技術棧

| 層級 | 技術 |
|------|------|
| 桌面殼 | Electron 34.x + electron-vite 2.3 |
| UI | React 18 + TypeScript 5.6 |
| 樣式 | Tailwind CSS + Radix UI |
| 狀態 | Zustand + Immer（購物車）+ TanStack React Query（伺服器資料） |
| 資料庫 | NeDB（@seald-io/nedb），檔案存於專案根目錄 `data/` |
| 表單 | React Hook Form + Zod |
| 路由 | React Router v6（HashRouter） |

## 目錄結構

```
src/
├── main/               # Electron 主程序
│   ├── db/             # NeDB 資料庫初始化（含月份分片邏輯）
│   ├── ipc/            # IPC handler（每模組一檔）
│   └── repositories/   # Repository pattern 資料存取層
├── preload/            # contextBridge 橋接（window.api）
├── renderer/src/
│   ├── components/ui/  # 通用 UI 元件（Button, Dialog…）
│   ├── hooks/          # useToast
│   ├── lib/            # utils（cn, formatPrice, formatAddonCodes）
│   ├── pages/
│   │   ├── OrderPage/  # 主點餐頁（預設路由 /）
│   │   ├── MainPage/   # 桌位總覽（/tables）
│   │   └── admin/      # 後台管理（/admin/*）
│   ├── store/
│   │   └── cartStore.ts  # Zustand 購物車狀態
│   └── App.tsx         # 路由定義
└── shared/
    └── types/          # 共用 TypeScript 型別
```

## 路由

| 路徑 | 頁面 |
|------|------|
| `/` | OrderPage（主點餐） |
| `/tables` | MainPage（桌位總覽） |
| `/admin/menu/categories` | 分類管理 |
| `/admin/menu/items` | 餐點管理 |
| `/admin/menu/addons` | 加料管理 |
| `/admin/table-layout` | 桌位編排 |
| `/admin/reports` | 銷售報表 |
| `/admin/settings` | 系統設定 |
| `/license` | 授權管理 |

## IPC API（window.api）

所有 IPC 通道均透過 `src/preload/index.ts` 的 contextBridge 暴露，型別定義在 `src/shared/types/electron.d.ts`。

模組：`categories` | `items` | `addonGroups` | `addonOptions` | `tables` | `orders` | `reports` | `settings` | `license`

## 資料庫

- NeDB 檔案路徑：`<project-root>/data/`
- 靜態 DB：`categories.db`、`items.db`、`addonGroups.db`、`addonOptions.db`、`tables.db`、`settings.db`、`license.db`
- 訂單按月分片：`orders_YYYY_MM.db`、`order_items_YYYY_MM.db`（防止長期使用後效能劣化）

## 購物車狀態（cartStore）

```ts
{
  items: CartItem[]         // 暫存未出單品項
  orderType: 'dine-in' | 'takeout'
  tableId: string | null
  tableNumber: string | null
  existingOrderId: string | null  // 目前正在加點的已成立訂單 ID
}
```

**重要規則：**
- `setOrderType` 切換時會同時清除 tableId / tableNumber / existingOrderId
- `clearCart` 只清 items，不清桌位與訂單關聯
- `setExistingOrder(null)` 在結帳完成後呼叫

## OrderPage 關鍵邏輯

### existingOrder 推導（雙重 fallback）

```ts
// 1. 優先用 existingOrderId 精確比對
// 2. 無則以 tableId 查找同桌的 open/printed 訂單
const existingOrder = cartStore.existingOrderId
  ? activeOrders.find(o => o._id === cartStore.existingOrderId)
  : cartStore.tableId
      ? activeOrders.find(o => o.tableId === cartStore.tableId && ['open','printed'].includes(o.status))
      : null
```

### 出單邏輯

- 有 `existingOrder` → `orders.addItems` + `orders.print`（追加品項）
- 無 → `orders.create` + `orders.print`（建立新訂單）

### 結帳邏輯

- 從 NewOrderPanel 結帳：`checkoutTarget = existingOrder`，帶入 `cartStore.items` 作為新品項
- 從 ExistingOrderGrid 結帳：直接傳入該訂單，不帶新品項（除非該訂單就是加點中的訂單）

## ExistingOrderGrid

- 每張訂單顯示為一個 Card
- **加點中** badge + primary 色框：目前 `existingOrderId` 對應的訂單
- 按鈕規則：`open/printed` → 加點 + 結帳；`paid` → 完成
- 每個品項可單獨打勾（本地 UI 狀態，僅供出餐追蹤，不寫入 DB）

## 開發指令

```bash
npm run dev       # 開發模式（熱更新）
npm run build     # 生產 build
npm run package   # 打包成安裝檔
```

## 型別檢查

```bash
npx tsc -p tsconfig.web.json --noEmit   # renderer
npx tsc -p tsconfig.node.json --noEmit  # main + preload
```
