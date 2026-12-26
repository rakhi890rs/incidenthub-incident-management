import { ButtonLink } from '../components/Button.jsx'
import { EmptyState } from '../components/States.jsx'

export default function NotFoundPage() {
  return (
    <EmptyState
      title="This page doesn’t exist"
      action={<ButtonLink to="/">Go to dashboard</ButtonLink>}
    >
      The link may be old or mistyped.
    </EmptyState>
  )
}
