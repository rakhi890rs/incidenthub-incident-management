import {
  ArrowRight,
  CircleCheck,
  CirclePlus,
  MessageSquareText,
  PencilLine,
  SearchCheck,
  UserCheck,
} from 'lucide-react'
import { formatDateTime } from '../utils/format.js'

const kinds = {
  incident_created: ['reported this incident', CirclePlus],
  incident_edited: ['edited the details', PencilLine],
  incident_assigned: ['changed the assignee', UserCheck],
  status_changed: ['changed the status', ArrowRight],
  note_added: ['added a note', MessageSquareText],
  root_cause_recorded: ['recorded the root cause', SearchCheck],
  incident_resolved: ['resolved the incident', CircleCheck],
}

export function Timeline({ entries }) {
  return (
    <ol className="px-5 py-5">
      {entries.map((entry) => {
        const [action, Icon] = kinds[entry.type]
        return (
          <li key={entry._id} className="group relative flex gap-4 pb-6 last:pb-0">
            <span className="absolute top-8 bottom-0 left-4 w-px bg-line group-last:hidden" />
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-canvas">
              <Icon className="size-4 text-muted" />
            </span>
            <div className="min-w-0 grow pt-1">
              <p className="text-sm">
                <span className="font-medium">{entry.performedBy.name}</span> {action}
              </p>
              <time dateTime={entry.createdAt} className="font-mono text-xs text-muted">
                {formatDateTime(entry.createdAt)}
              </time>
              <p className="mt-1.5 text-sm break-words whitespace-pre-wrap text-muted">
                {entry.message}
              </p>
              {entry.previousStatus && (
                <p className="mt-1 flex items-center gap-1.5 text-sm">
                  {entry.previousStatus}
                  <ArrowRight className="size-3.5 text-muted" aria-label="to" />
                  <span className="font-medium">{entry.newStatus}</span>
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
