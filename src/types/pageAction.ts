import type { Component } from 'vue'
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import type { RouteLocationRaw } from 'vue-router'
import type { ArcaneColor, Intent } from '@/lib/intent'
import type { PanelIconType } from './panelTitle'

// Something you can do on a page: a button in its Actions panel, or behind the round button on phones.
export interface PageAction {
    label: string
    // Give EITHER `to` (navigates) OR `onClick` (runs a function).
    to?: RouteLocationRaw
    onClick?: () => void
    disabled?: boolean // the feature doesn't exist yet
    icon: string | Component | IconDefinition
    iconType?: PanelIconType // default 'rpg'
    intent?: Intent // default 'secondary'
    tone?: string
    color?: ArcaneColor // a category's colour; overrides intent and tone
}
