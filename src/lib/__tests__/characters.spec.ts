import { describe, expect, it } from 'vitest'
import { findPartyMember, partyFrom } from '@/lib/characters'
import type { CampaignMember } from '@/types/campaign'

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

describe('partyFrom', () => {
  const members = [
    member({ id: 1, name: 'Aria', character: { id: 7, character_name: "Gor'thar", class_name: 'Barbarian', profile_picture_url: 'http://x/g.png' } }),
    member({ id: 2, name: 'Bram' }),
    member({ id: 3, name: 'Dee', role: 'dm' }), // DM without a character: runs the monsters
  ]

  it('shows players as their character, or their account name until they make one', () => {
    expect(partyFrom(members)).toEqual([
      { userId: 1, name: "Gor'thar", className: 'Barbarian', avatarUrl: 'http://x/g.png', hasCharacter: true },
      { userId: 2, name: 'Bram', className: null, avatarUrl: null, hasCharacter: false },
    ])
  })

  it('finds a log line’s character by name, case-insensitively', () => {
    const party = partyFrom(members)
    expect(findPartyMember(party, "gor'THAR")?.avatarUrl).toBe('http://x/g.png')
    expect(findPartyMember(party, 'Party')).toBeNull()
    expect(findPartyMember(party, null)).toBeNull()
  })
})
