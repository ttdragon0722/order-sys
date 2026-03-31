import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

export function formatPrice(amount: number): string {
  return `$${amount.toLocaleString('zh-TW')}`
}

/** 將 SelectedAddon 陣列轉為 "+code1+code2" 格式 */
export function formatAddonCodes(addons: { addonOptionCode?: string; addonOptionName: string }[]): string {
  if (addons.length === 0) return ''
  return addons.map((a) => `+${a.addonOptionCode ?? a.addonOptionName}`).join('')
}

/** 產生購物車項目的顯示代碼，如 "VA +1+2 *2 280$" */
export function formatCartLabel(params: {
  code?: string
  name: string
  addons: { addonOptionCode?: string; addonOptionName: string }[]
  quantity: number
  unitPrice: number
}): string {
  const { code, name, addons, quantity, unitPrice } = params
  const itemLabel = code ?? name
  const addonStr = formatAddonCodes(addons)
  return `${itemLabel}${addonStr} *${quantity} ${formatPrice(unitPrice * quantity)}`
}
