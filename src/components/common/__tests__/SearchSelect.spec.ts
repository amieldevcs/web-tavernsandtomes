import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import SearchSelect from '../SearchSelect.vue'

const options = [
  { value: 1, label: 'Dwarf (Hill)' },
  { value: 2, label: 'Dwarf (Mountain)' },
  { value: 3, label: 'Elf (High)' },
]

function setup(props: Record<string, unknown> = {}) {
  const wrapper = mount(SearchSelect, {
    props: {
      options,
      modelValue: null,
      // Act like v-model in a parent: write each emitted value back into the prop.
      'onUpdate:modelValue': (v: number | null) => wrapper.setProps({ modelValue: v }),
      ...props,
    },
  })
  return wrapper
}

describe('SearchSelect', () => {
  it('filters by any part of the label, ignoring case', async () => {
    const wrapper = setup()
    await wrapper.find('input').setValue('hill')
    const items = wrapper.findAll('[role="option"]')
    expect(items.map((i) => i.text())).toEqual(['Dwarf (Hill)'])
  })

  it('picks with arrow keys and Enter', async () => {
    const wrapper = setup()
    const input = wrapper.find('input')
    await input.setValue('dwarf')
    await input.trigger('keydown', { key: 'ArrowDown' }) // first -> second match
    await input.trigger('keydown', { key: 'Enter' })
    const emitted = wrapper.emitted('update:modelValue') ?? []
    expect(emitted[emitted.length - 1]).toEqual([2])
    expect((input.element as HTMLInputElement).value).toBe('Dwarf (Mountain)')
  })

  it('throws away typed text that was not picked', async () => {
    const wrapper = setup({ modelValue: 3 })
    const input = wrapper.find('input')
    await input.setValue('Orc')
    await input.trigger('blur')
    expect((input.element as HTMLInputElement).value).toBe('Elf (High)')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('does not open while disabled', async () => {
    const wrapper = setup({ disabled: true })
    await wrapper.find('input').trigger('focus')
    expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false)
  })
})
