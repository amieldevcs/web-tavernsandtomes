// Money is always a whole number of copper pieces, the smallest coin, so nothing gets rounded away.
//
// Rates from the Player's Handbook: 10 cp = 1 sp, 5 sp = 1 ep, 2 ep = 1 gp, 10 gp = 1 pp.
// The astral diamond isn't in 5e; our table uses its old value of 10,000 gp.
export const COINS = {
  cp: { label: 'Copper', copper: 1 },
  sp: { label: 'Silver', copper: 10 },
  ep: { label: 'Electrum', copper: 50 },
  gp: { label: 'Gold', copper: 100 },
  pp: { label: 'Platinum', copper: 1_000 },
  ad: { label: 'Astral Diamond', copper: 1_000_000 },
} as const
export type Coin = keyof typeof COINS

export const COIN_KEYS = Object.keys(COINS) as Coin[]

export const toCopper = (amount: number, coin: Coin): number => Math.round(amount * COINS[coin].copper)

// What a purse holds, coin by coin. The API keeps count: silver stays silver until it's exchanged,
// so the coins can't be worked out from the worth (App\Services\Inventory\Coins).
export type CoinCounts = Partial<Record<Coin, number>>

export const COIN_COLORS: Record<Coin, string> = { ad: '#9be7ff', pp: '#dfe7ee', gp: '#f2be3a', ep: '#c9d39a', sp: '#b9bec4', cp: '#d08a5a' }

// Biggest first, only the ones there are: [['gp', 12], ['sp', 5]].
export const coinList = (coins: CoinCounts): [Coin, number][] =>
  [...COIN_KEYS].reverse().flatMap((coin): [Coin, number][] => (coins[coin] ? [[coin, coins[coin]]] : []))

// "12 gp 5 sp"; below zero "−12 gp 5 sp". Coins that went both ways: "−1 pp +7 gp".
export function formatCoins(coins: CoinCounts): string {
  const list = coinList(coins)
  if (!list.length) return '0 gp'
  const text = ([coin, count]: [Coin, number]) => `${Math.abs(count).toLocaleString('en-US')} ${coin}`
  const signs = new Set(list.map(([, count]) => Math.sign(count)))
  if (signs.size === 2) return list.map((c) => (c[1] < 0 ? '−' : '+') + text(c)).join(' ')
  return (signs.has(-1) ? '−' : '') + list.map(text).join(' ')
}

// What an amount is worth: "1,234 gp 5 sp". Gold is the biggest coin here, because that's how
// prices are talked about. `top` = the coin it was named in: 2.5 pp is "2 pp 5 gp".
export const formatMoney = (copper: number, top: Coin = 'gp'): string => (copper < 0 ? '−' : '') + formatCoins(moneyCoins(copper, top))

// The same, coin by coin, for where each coin gets its own colour.
export function moneyCoins(copper: number, top: Coin = 'gp'): CoinCounts {
  let rest = Math.abs(copper)
  const coins: CoinCounts = {}
  for (const coin of new Set<Coin>([top, 'gp', 'sp', 'cp'])) {
    if (COINS[coin].copper > COINS[top].copper) continue
    const count = Math.floor(rest / COINS[coin].copper)
    if (count) coins[coin] = count
    rest -= count * COINS[coin].copper
  }
  return coins
}

// "15 gp", "2.5pp", "-5 sp", or only a number: the coin stays what it was. null = not an amount.
export function readMoney(text: string): { amount: string; coin: Coin | null } | null {
  const match = /^([-−]?\d*(?:[.,]\d*)?)\s*([a-z]*)$/i.exec(text.trim())
  if (!match) return null
  const coin = match[2]!.toLowerCase()
  // Half a coin ("15 g") is still being typed.
  if (coin && !COIN_KEYS.some((c) => c.startsWith(coin))) return null
  return { amount: match[1]!.replace('−', '-').replace(',', '.'), coin: COIN_KEYS.find((c) => c === coin) ?? null }
}

export const formatChange = (copper: number, top: Coin = 'gp') => (copper > 0 ? '+' : '') + formatMoney(copper, top)

// The amount in the biggest coin that needs no decimals, to fill a form with.
export function biggestCoin(copper: number): { amount: number; coin: Coin } {
  const coin = (['gp', 'sp', 'cp'] as const).find((c) => copper % COINS[c].copper === 0) ?? 'cp'
  return { amount: copper / COINS[coin].copper, coin }
}
