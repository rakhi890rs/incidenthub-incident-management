import { Link } from 'react-router-dom'
import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { api } from '../api/client.js'
import { HealthBadge, SeverityBadge, StatusBadge } from '../components/Badges.jsx'
import { Card, PageHeader } from '../components/Card.jsx'
import { EmptyState, ErrorState, Loading } from '../components/States.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useFetch } from '../hooks/useFetch.js'
import { formatDuration, plural, timeAgo } from '../utils/format.js'

export default function DashboardPage() {
  const { isAdmin } = useAuth()
  const { data, error, loading, reload } = useFetch(api.dashboard, 'dashboard')

  if (loading) return <Loading label="Loading dashboard" />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const { services, incidents, averageResolutionMs, topServices, recentIncidents } = data
  const active = incidents.byStatus.Open + incidents.byStatus.Investigating

  return (
    <>
      <PageHeader
        title={active === 0 ? 'Nothing is on fire' : `${plural(active, 'active incident')}`}
        description={
          isAdmin
            ? 'Current state of your services and incidents.'
            : `You have ${plural(incidents.assignedToMe, 'active incident')} assigned to you.`
        }
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="Active SEV1"
          value={incidents.activeCritical}
          alert={incidents.activeCritical > 0}
        />
        <Stat label="Open" value={incidents.byStatus.Open} to="/incidents?status=Open" />
        <Stat
          label="Investigating"
          value={incidents.byStatus.Investigating}
          to="/incidents?status=Investigating"
        />
        <Stat
          label="Resolved"
          value={incidents.byStatus.Resolved}
          to="/incidents?status=Resolved"
        />
        <Stat label="All incidents" value={incidents.total} to="/incidents" />
        <Stat label="Average time to resolve" value={formatDuration(averageResolutionMs)} />
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card
          title="Recent incidents"
          action={
            <Link to="/incidents" className="text-sm text-accent underline">
              View all
            </Link>
          }
        >
          {recentIncidents.length === 0 ? (
            <EmptyState title="No incidents yet">
              When something breaks, use “Report incident” at the top of the page.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {recentIncidents.map((incident) => (
                <li
                  key={incident._id}
                  className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 hover:bg-canvas/60"
                >
                  <SeverityBadge value={incident.severity} />
                  <div className="order-first w-full min-w-0 sm:order-none sm:w-auto sm:grow sm:basis-0">
                    <Link
                      to={`/incidents/${incident._id}`}
                      className="block font-medium after:absolute after:inset-0 sm:truncate"
                    >
                      {incident.title}
                    </Link>
                    <p className="text-sm text-muted">
                      {incident.service?.name}, {timeAgo(incident.createdAt)}
                    </p>
                  </div>
                  <StatusBadge value={incident.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card title="Service health">
            <CountRows
              rows={Object.entries(services.byHealth).map(([status, count]) => ({
                key: status,
                count,
                badge: <HealthBadge value={status} />,
              }))}
            />
          </Card>
          <Card title="Active incidents by severity">
            <CountRows
              rows={Object.entries(incidents.activeBySeverity).map(([severity, count]) => ({
                key: severity,
                count,
                badge: <SeverityBadge value={severity} />,
              }))}
            />
          </Card>
        </div>
      </div>

      <Card title="Services with the most incidents" className="mt-6">
        {topServices.length === 0 ? (
          <EmptyState title="No data yet" />
        ) : (
          <div className="px-5 py-4" style={{ height: topServices.length * 44 + 32 }}>
            <ResponsiveContainer>
              <BarChart data={topServices} layout="vertical" margin={{ right: 32 }}>
                <XAxis type="number" hide domain={[0, 'dataMax']} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={140}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--color-ink)', fontSize: 14 }}
                />
                <Bar
                  dataKey="count"
                  fill="var(--color-accent)"
                  barSize={18}
                  radius={[0, 3, 3, 0]}
                  isAnimationActive={false}
                >
                  <LabelList
                    dataKey="count"
                    position="right"
                    fill="var(--color-ink)"
                    fontSize={14}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </>
  )
}

function Stat({ label, value, to, alert = false }) {
  return (
    <div className={`relative p-4 ${alert ? 'bg-bad text-white' : 'bg-surface'}`}>
      <dt className={`text-sm ${alert ? 'text-white/85' : 'text-muted'}`}>
        {to ? (
          <Link to={to} className="after:absolute after:inset-0 hover:underline">
            {label}
          </Link>
        ) : (
          label
        )}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function CountRows({ rows }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map(({ key, badge, count }) => (
        <li key={key} className="flex items-center justify-between px-5 py-2.5">
          {badge}
          <span className="font-semibold tabular-nums">{count}</span>
        </li>
      ))}
    </ul>
  )
}
