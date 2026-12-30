import type { Component } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import type { ArcaneColor, Intent } from '@/lib/intent'

export type { ArcaneColor, Intent }

// Who is looking at the page, relative to the CURRENT campaign.
//   member       = anyone in the campaign
//   admin        = campaign admin (creator starts as admin)
//   dm           = the assigned Dungeon Master
//   story_writer = flagged story writer (read from the members list)
//   creator      = the user who created the campaign
//   guest        = logged in but has no campaign yet
export type PanelRole = 'member' | 'admin' | 'dm' | 'story_writer' | 'creator' | 'guest'

// Which button component renders the action.
//   glyph  -> GlyphButton   (diamond icon + letter glow)
//   arcane -> ArcaneButton  (leather with a faded colour and a diamond icon)
//   button -> Buttons       (plain arcane text button)
export type PanelButtonVariant = 'glyph' | 'arcane' | 'button'

export type PanelIconType = 'rpg' | 'fontawesome' | 'material'

export interface PanelTitleButton {
    label: string
    variant?: PanelButtonVariant // default 'glyph'
    // Give EITHER `to` (navigates, use a named route) OR `onClick` (runs a function).
    to?: RouteLocationRaw
    onClick?: (event: MouseEvent) => void
    icon?: string | Component
    iconType?: PanelIconType // default 'material' when icon is a component, 'rpg' when it's a string
    // What the action means (see src/lib/intent.ts). Default 'secondary'.
    intent?: Intent
    tone?: string // one of the intent's tones, e.g. 'cyan' for secondary
    color?: ArcaneColor // explicit category colour; overrides intent/tone. Rarely needed.
    loading?: boolean // busy: shows a turning ring and can't be pressed
    // Only these roles see the button. Leave out = everyone who can see the banner settings.
    roles?: PanelRole[]
}

// The settings object passed to <PanelTitle :settings="...">.
export interface PanelTitleSettings {
    description?: string
    buttons?: PanelTitleButton[]
    // Gates the whole settings block (description + buttons). Leave out = everyone.
    roles?: PanelRole[]
}
