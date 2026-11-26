import { Link } from 'react-router-dom'
import { Empty } from '../components/ui'

export const NotFoundPage = () => (
  <Empty title="Page not found" text="This page does not exist or has moved." action={<Link to="/dashboard" className="btn-primary">Go to dashboard</Link>} />
)
