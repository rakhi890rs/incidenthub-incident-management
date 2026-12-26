import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client.js'
import { Button } from '../components/Button.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { inputClass } from '../components/Field.jsx'
import { IncidentList } from '../components/IncidentList.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { plural } from '../utils/format.js'
import { SEVERITIES, STATUSES } from '../utils/options.js'

export default function IncidentsPage() {
  const { isAdmin } = useAuth()
  // The filters live in the URL, so a filtered list can be refreshed,
  // bookmarked or sent to a teammate.
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)

  const services = useFetch(api.services, 'services')
  const { data, error, loading, reload } = useFetch(
    () => api.incidents(filters),
    params.toString(),
    { keepPrevious: true },
  )

  function setFilter(name, value) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (value) next.set(name, value)
        else next.delete(name)
        if (name !== 'page') next.delete('page') // new filter, back to page 1
        return next
      },
      { replace: true },
    )
  }

  const mine = filters.assignedTo === 'me'
  const hasFilters = ['search', 'severity', 'status', 'service'].some((name) => filters[name])

  return (
    <>
      <PageHeader
        title="Incidents"
        description={data ? `${plural(data.pagination.total, 'incident')} found` : 'Loading'}
      />

      {!isAdmin && (
        <div className="mb-4 flex gap-2">
          {[
            ['Assigned to me', 'me', mine],
            ['All incidents', '', !mine],
          ].map(([label, value, selected]) => (
            <Button
              key={label}
              variant={selected ? 'primary' : 'secondary'}
              aria-pressed={selected}
              onClick={() => setFilter('assignedTo', value)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      <Card>
        <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_12rem]">
          <SearchBox
            value={filters.search ?? ''}
            onSearch={(value) => setFilter('search', value)}
          />
          <FilterSelect
            label="severities"
            value={filters.severity}
            onChange={(value) => setFilter('severity', value)}
            options={SEVERITIES}
          />
          <FilterSelect
            label="statuses"
            value={filters.status}
            onChange={(value) => setFilter('status', value)}
            options={STATUSES.map((status) => ({ value: status, label: status }))}
          />
          <FilterSelect
            label="services"
            value={filters.service}
            onChange={(value) => setFilter('service', value)}
            options={(services.data ?? []).map((s) => ({ value: s._id, label: s.name }))}
          />
        </div>

        {error && <ErrorState error={error} onRetry={reload} />}
        {!data && loading && <Loading label="Loading incidents" />}
        {data?.items.length === 0 && (
          <EmptyState
            title={hasFilters ? 'No incidents match these filters' : 'No incidents here'}
            action={
              hasFilters && (
                <Button
                  variant="secondary"
                  onClick={() => setParams(mine ? { assignedTo: 'me' } : {})}
                >
                  Clear filters
                </Button>
              )
            }
          >
            {!hasFilters && mine && 'Nothing is assigned to you right now.'}
          </EmptyState>
        )}
        {data?.items.length > 0 && (
          <div className={loading ? 'opacity-60' : ''}>
            <IncidentList incidents={data.items} />
          </div>
        )}
        {data?.pagination.pages > 1 && (
          <Pagination {...data.pagination} onChange={(page) => setFilter('page', String(page))} />
        )}
      </Card>
    </>
  )
}

// The box keeps its own text so typing feels instant, and updates the URL
// shortly after typing stops.
function SearchBox({ value, onSearch }) {
  const [text, setText] = useState(value)
  const [applied, setApplied] = useState(value) // the last search this box knows about

  // The search changed from outside (for example "Clear filters"): follow it.
  const [previousValue, setPreviousValue] = useState(value)
  if (value !== previousValue) {
    setPreviousValue(value)
    if (value !== applied) {
      setText(value)
      setApplied(value)
    }
  }

  // Wait until typing pauses, instead of sending a request for every letter.
  useEffect(() => {
    const next = text.trim()
    if (next === applied) return undefined
    const timer = setTimeout(() => {
      setApplied(next)
      onSearch(next)
    }, 350)
    return () => clearTimeout(timer)
  })

  return (
    <div className="relative sm:col-span-3 lg:col-span-1">
      <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted" />
      <input
        type="search"
        aria-label="Search incidents by title"
        placeholder="Search by title"
        className={`${inputClass} pl-9`}
        value={text}
        maxLength={120}
        onChange={(event) => setText(event.target.value)}
      />
    </div>
  )
}

function FilterSelect({ label, value = '', onChange, options }) {
  return (
    <select
      aria-label={`Filter ${label}`}
      className={inputClass}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">All {label}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

function Pagination({ page, pages, onChange }) {
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-sm"
    >
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="text-muted">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  )
}
