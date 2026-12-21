import type { CampaignMember } from '@/types/campaign'

// The party as the session page sees it: one entry per player, shown as their CHARACTER
// (name, class, picture) once they've made one, or by their account name until then.
//
// Every character dropdown, the initiative modal, "Characters Present" and the log avatars
// read this one shape (through composables/useParty.ts), so the rules live in one place.
export interface PartyMember {
  userId: number
  name: string // character name, or the account name when there's no character yet
  className: string | null
  avatarUrl: string | null
  hasCharacter: boolean
}

// What gets written as log_characters when no single character was picked.
export const WHOLE_PARTY = 'Party'

export function toPartyMember(member: CampaignMember): PartyMember {
  const character = member.character
  return {
    userId: member.id,
    name: character?.character_name || member.name,
    className: character?.class_name ?? null,
    avatarUrl: character?.profile_picture_url ?? null,
    hasCharacter: !!character,
  }
}

// Who plays at the table: every player, plus anyone else (e.g. a DM) who made a character.
// A DM without a character runs the monsters, so they aren't a party member.
export function partyFrom(members: CampaignMember[]): PartyMember[] {
  return members.filter((m) => m.role !== 'dm' || m.character).map(toPartyMember)
}

// Log lines store the character by NAME (log_characters), so this is how a line finds its
// player again, e.g. for the profile picture. Case-insensitive; "Party" or a monster = none.
export function findPartyMember(party: PartyMember[], name: string | null | undefined): PartyMember | null {
  const key = name?.trim().toLowerCase()
  if (!key) return null
  return party.find((p) => p.name.toLowerCase() === key) ?? null
}

export function roleLabel(role: string): string {
  return role === 'dm' ? 'Dungeon Master' : role === 'co_dm' ? 'Co-DM' : 'Player'
}

// The DM runs the table and doesn't need a character, so only players are told they lack one.
export function needsCharacter(member: CampaignMember): boolean {
  return member.role !== 'dm' && !member.has_character
}

// The party cards: heroes first, then who still has to make one. Keeps the API's order (by
// name) inside each group.
export function heroesFirst(members: CampaignMember[]): CampaignMember[] {
  return [...members].sort((a, b) => Number(!a.character) - Number(!b.character))
}
