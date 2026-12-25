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

function split(copper: number, coins: Coin[]): [Coin, number][] {
  let rest = Math.abs(copper)
  return coins.map((coin) => {
    const count = Math.floor(rest / COINS[coin].copper)
    rest -= count * COINS[coin].copper
    return [coin, count]
  })
}

// How the money would look as as few coins as possible. No electrum: it's half a gold piece and
// nobody wants it as change.
export const coinsOf = (copper: number) => split(copper, ['ad', 'pp', 'gp', 'sp', 'cp'])

// "1,234 gp 5 sp". Gold is the biggest coin here, because that's how prices are talked about.
export function formatMoney(copper: number): string {
  const text = split(copper, ['gp', 'sp', 'cp'])
    .filter(([, count]) => count > 0)
    .map(([coin, count]) => `${count.toLocaleString('en-US')} ${coin}`)
    .join(' ')
  return (copper < 0 ? '−' : '') + (text || '0 gp')
}

export const formatChange = (copper: number) => (copper > 0 ? '+' : '') + formatMoney(copper)

// The amount in the biggest coin that needs no decimals, to fill a form with.
export function biggestCoin(copper: number): { amount: number; coin: Coin } {
  const coin = (['gp', 'sp', 'cp'] as const).find((c) => copper % COINS[c].copper === 0) ?? 'cp'
  return { amount: copper / COINS[coin].copper, coin }
}
