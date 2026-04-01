/**
 * 授權序號產生器
 * 用法：node scripts/generate-license.mjs <machineId> <days>
 *
 * 範例：node scripts/generate-license.mjs abc12345-def6-7890-ghij-klmnopqrstuv 365
 */

const CROCKFORD_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function encodeBase32(num, len) {
  let result = ''
  let n = num
  while (result.length < len) {
    result = CROCKFORD_ALPHABET[n % 32] + result
    n = Math.floor(n / 32)
  }
  return result
}

function generateLicenseKey(machineId, days, startDate = new Date()) {
  // 取 machineId 前 8 字元（去除連字符後大寫）
  const machinePrefix = machineId.replace(/-/g, '').slice(0, 8).toUpperCase()

  // 編碼開始日期（YYMMDD）
  const yy = startDate.getFullYear() - 2000
  const mm = startDate.getMonth() + 1
  const dd = startDate.getDate()
  const dateEncoded = encodeBase32(yy, 2) + encodeBase32(mm, 2) + encodeBase32(dd, 2)

  // 編碼天數
  const daysEncoded = encodeBase32(days, 4)

  // checksum（填 00，驗證邏輯未使用）
  const checksum = '00'

  const raw = machinePrefix + dateEncoded + daysEncoded + checksum
  // 每 4 字元加一個連字符顯示
  return raw.match(/.{1,4}/g).join('-')
}

// --- 主程式 ---
const [,, machineId, daysArg] = process.argv

if (!machineId || !daysArg) {
  console.error('用法：node scripts/generate-license.mjs <machineId> <days>')
  console.error('範例：node scripts/generate-license.mjs abc12345defg 365')
  process.exit(1)
}

const days = parseInt(daysArg, 10)
if (isNaN(days) || days <= 0) {
  console.error('天數必須為正整數')
  process.exit(1)
}

const today = new Date()
const expireDate = new Date(today)
expireDate.setDate(expireDate.getDate() + days)

const key = generateLicenseKey(machineId, days, today)

console.log('授權序號：', key)
console.log('開始日期：', today.toLocaleDateString('zh-TW'))
console.log('到期日期：', expireDate.toLocaleDateString('zh-TW'))
console.log('有效天數：', days)
