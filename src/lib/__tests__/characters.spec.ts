import { describe, expect, it } from 'vitest'
import { findPartyMember, heroesFirst, partyFrom } from '@/lib/characters'
import type { CampaignMember, PartyCharacter } from '@/types/campaign'

const member = (over: Partial<CampaignMember>): CampaignMember => ({
  id: 1,
  name: 'Account',
  role: 'player',
  is_admin: false,
  is_story_writer: false,
  has_character: false,
  character: null,
  ...over,
})

const hero = (over: Partial<PartyCharacter>): PartyCharacter => ({
  id: 7,
  character_name: 'Hero',
  class_name: null,
  class_slug: null,
  race_name: null,
  level: 1,
  current_hit_points: null,
  max_hit_points: null,
  character_image_url: null,
  profile_picture_url: null,
  ...over,
})

describe('partyFrom', () => {
  const members = [
    member({ id: 1, name: 'Aria', character: hero({ character_name: "Gor'thar", class_name: 'Barbarian', profile_picture_url: 'http://x/g.png' }) }),
    member({ id: 2, name: 'Bram' }),
    member({ id: 3, name: 'Dee', role: 'dm' }), // DM without a character: runs the monsters
  ]

  it('shows players as their character, or their account name until they make one', () => {
    expect(partyFrom(members)).toEqual([
      { userId: 1, characterId: members[0]!.character!.id, name: "Gor'thar", className: 'Barbarian', avatarUrl: 'http://x/g.png', hasCharacter: true },
      { userId: 2, characterId: null, name: 'Bram', className: null, avatarUrl: null, hasCharacter: false },
    ])
  })

  it('finds a log line’s character by name, case-insensitively', () => {
    const party = partyFrom(members)
    expect(findPartyMember(party, "gor'THAR")?.avatarUrl).toBe('http://x/g.png')
    expect(findPartyMember(party, 'Party')).toBeNull()
    expect(findPartyMember(party, null)).toBeNull()
  })
})

describe('heroesFirst', () => {
  it('puts members with a character first and keeps the order inside each group', () => {
    const members = [
      member({ id: 1 }),
      member({ id: 2, character: hero({}) }),
      member({ id: 3 }),
      member({ id: 4, character: hero({}) }),
    ]
    expect(heroesFirst(members).map((m) => m.id)).toEqual([2, 4, 1, 3])
    expect(members[0]!.id).toBe(1) // the store's own list is left alone
  })
})
