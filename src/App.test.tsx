import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const LIVE = {
  goldPricePerGramRm: 491.07,
  derivedNisabRm: 41740.95,
  fetchedAt: '2026-12-18T11:34:17.295Z',
  source: 'live',
}

async function renderApp() {
  render(<App />)
  // The toggle only appears once live rates have loaded.
  await screen.findByRole('button', { name: 'Use live gold price' })
}

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const openTab = (name: RegExp) => fireEvent.click(screen.getByRole('tab', { name }))
const summaryRow = (label: string) =>
  within(document.querySelector('dl')!).getByText(label).parentElement!

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('zakat_locale', 'en')
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(LIVE))
  })

  it('starts empty with nothing payable', async () => {
    await renderApp()
    for (const input of within(screen.getByRole('tabpanel')).getAllByRole('spinbutton')) {
      expect(input).toHaveValue(null)
    }
    expect(within(document.querySelector('dl')!).getAllByText('Not entered')).toHaveLength(5)
  })

  it('uses the state nisab even when live gold is available', async () => {
    await renderApp()
    openTab(/Savings/)
    type(/Bank Savings/, '40000')
    expect(summaryRow('Savings')).toHaveTextContent('1,000.00')

    fireEvent.click(screen.getByRole('button', { name: 'Use live gold price' }))
    expect(summaryRow('Savings')).toHaveTextContent('Below Nisab')
    expect(screen.getByText(/not your state's official nisab/)).toBeInTheDocument()
  })

  it.each(['', '0'])('ignores a nisab override of "%s"', async (value) => {
    await renderApp()
    type(/Gross Annual Salary/, '1000')
    fireEvent.click(screen.getByRole('button', { name: /Override rates/ }))
    type(/Current Nisab \(RM\)/, value)
    expect(summaryRow('Income')).toHaveTextContent('Below Nisab')
  })

  it('applies a positive nisab override', async () => {
    await renderApp()
    type(/Gross Annual Salary/, '1000')
    fireEvent.click(screen.getByRole('button', { name: /Override rates/ }))
    type(/Current Nisab \(RM\)/, '900')
    await waitFor(() => expect(summaryRow('Income')).toHaveTextContent('25.00'))
  })

  it('shows the disclaimer', async () => {
    await renderApp()
    expect(screen.getByText(/does not represent any state/)).toBeInTheDocument()
  })

  it('hides unconfirmed states and says which are pending', async () => {
    await renderApp()
    const options = within(screen.getByLabelText('State / Federal Territory')).getAllByRole('option')
    expect(options).toHaveLength(9)
    expect(options.map((o) => o.textContent).join()).not.toMatch(
      /Kedah|Pahang|Negeri Sembilan|Perlis|Sabah/,
    )
    expect(
      screen.getByText(/being confirmed: Kedah, Pahang, Negeri Sembilan, Perlis, Sabah/),
    ).toBeInTheDocument()
  })

  it('asks for the closing or lowest balance according to the state', async () => {
    await renderApp()
    openTab(/Savings/)
    type(/Balance at End of Haul/, '80000')
    expect(summaryRow('Savings')).toHaveTextContent('2,000.00')

    const select = screen.getByLabelText('State / Federal Territory')
    fireEvent.change(select, { target: { value: 'wp' } })
    expect(screen.getByLabelText(/Balance at End of Haul/)).toHaveValue(80000)

    fireEvent.change(select, { target: { value: 'johor' } })
    expect(screen.getByLabelText(/Bank Savings — Lowest Balance/)).toHaveValue(null)
    expect(summaryRow('Savings')).toHaveTextContent('Not entered')
  })

  it.each([
    ['selangor', /Latest recorded balance/, 80000],
    ['johor', /Lowest recorded balance/, 60000],
  ])('applies the haul tracker balance %s uses', async (id, label, expected) => {
    localStorage.setItem(
      'zakat_haul_tracker_v1',
      JSON.stringify({
        startDateIso: '2025-01-01',
        snapshots: [
          { id: '1', dateIso: '2025-02-01', balanceRm: 60000 },
          { id: '2', dateIso: '2025-12-01', balanceRm: 80000 },
        ],
      }),
    )
    await renderApp()
    fireEvent.change(screen.getByLabelText('State / Federal Territory'), { target: { value: id } })
    expect(screen.getByText(label)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Apply to Zakat on Savings/ }))
    expect(screen.getByLabelText(/^Bank Savings/)).toHaveValue(expected)
  })
})
