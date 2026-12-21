import { computed } from 'vue'
import { useCampaignStore } from '@/stores/campaign'
import { useRulesStore } from '@/stores/rules'
import type { Ruleset } from '@/types/rules'

// The races and classes of the current campaign's ruleset. Call rules.load(ruleset) before use;
// the store caches them, so that only costs a request the first time.
export function useRuleset() {
  const campaign = useCampaignStore()
  const rules = useRulesStore()

  const ruleset = computed<Ruleset>(() => (campaign.current?.ruleset === '2024' ? '2024' : '2014'))
  const races = computed(() => rules.races[ruleset.value] ?? [])
  const classes = computed(() => rules.classes[ruleset.value] ?? [])

  return { rules, ruleset, races, classes }
}
