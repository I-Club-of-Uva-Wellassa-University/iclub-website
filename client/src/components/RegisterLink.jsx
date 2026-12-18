import { Link } from 'react-router-dom'
import { USE_NEW_REGISTRATION, GOOGLE_FORM_URL } from '../config'

// Use this instead of a plain <a> for every "Register" button.
// It opens /register, or the old Google Form, depending on src/config.js.
export default function RegisterLink({ children, ...props }) {
  if (USE_NEW_REGISTRATION) {
    return (
      <Link to="/register" {...props}>
        {children}
      </Link>
    )
  }
  return (
    <a href={GOOGLE_FORM_URL} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  )
}
