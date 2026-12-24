type UnitInfo = {
  shortCode?: string | null
  name?: string | null
  conversionUnitName?: string | null
  conversionQty?: number | null
}

const numberText = (n: number) => String(Number(n.toPrecision(12)))

export function saleUnits(qty: number, unit?: UnitInfo | null, savedBase?: number | null) {
  const base = unit?.shortCode?.trim() || unit?.name?.trim() || 'unit'
  const configured = Number(unit?.conversionQty)
  const factor = configured > 0 ? configured : 1
  const total = savedBase ?? qty * factor
  const converted = Math.abs(total - qty) > 1e-10
  const sameRate = Math.abs(total - qty * factor) < 1e-9
  // A stored base amount takes priority over today's conversion setting.
  const label = unit?.conversionUnitName?.trim()
  const code = converted ? (label || 'unit') :
    (label && configured === 1 && sameRate ? label : base)
  const detail = converted || code !== base ? numberText(total) + ' ' + base : ''
  const amount = numberText(qty) + ' ' + code
  return { code, detail, amount, text: detail ? amount + ' (' + detail + ')' : amount }
}

export function lineUnits(item: {
  qty: number; baseQty?: number | null; soldUnit?: UnitInfo | null
  product?: {unit?: UnitInfo | null} | null
}) {
  return saleUnits(item.qty, item.soldUnit ?? item.product?.unit, item.baseQty)
}
