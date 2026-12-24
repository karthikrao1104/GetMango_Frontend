import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  autoComplete = 'current-password',
  placeholder = '',
  required = true,
  error = '',
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-wrap">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        required={required}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
