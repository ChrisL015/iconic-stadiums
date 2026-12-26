import { useState } from 'react'

// A form built from a list of field settings:
// { name, label, type: 'text' | 'textarea' | 'number' | 'select' | 'custom', required, maxLength,
//   integer, min, max, options, emptyValue, half, help }
// A 'custom' field brings its own input: render({ id, value, onChange, invalid, describedBy })
// and an optional validate(value) that returns an error message.
// Checks every field, then calls onSubmit(payload). onSubmit should throw if saving fails;
// the server's per-field errors (error.data.errors) are shown next to their fields.

const toValues = (fields, initial = {}) =>
  Object.fromEntries(fields.map((f) => [f.name, initial[f.name] == null ? '' : String(initial[f.name])]))

function validate(fields, values) {
  const errors = {}
  const payload = {}
  for (const f of fields) {
    if (f.type === 'custom') {
      const value = values[f.name]
      const message = value ? f.validate?.(value) : f.required ? `${f.label} is required` : ''
      if (message) errors[f.name] = message
      else payload[f.name] = value || (f.emptyValue ?? null)
      continue
    }
    const text = values[f.name].trim()
    if (!text) {
      if (f.required) errors[f.name] = `${f.label} is required`
      else payload[f.name] = f.emptyValue ?? null
      continue
    }
    if (f.type === 'number') {
      const n = Number(text)
      if (!Number.isFinite(n)) errors[f.name] = `${f.label} must be a number`
      else if (f.integer && !Number.isInteger(n)) errors[f.name] = `${f.label} must be a whole number`
      else if (f.min !== undefined && n < f.min) errors[f.name] = `${f.label} must be at least ${f.min}`
      else if (f.max !== undefined && n > f.max) errors[f.name] = `${f.label} must be ${f.max} or less`
      else payload[f.name] = n
    } else if (f.maxLength && text.length > f.maxLength) {
      errors[f.name] = `${f.label} must be ${f.maxLength} characters or fewer`
    } else {
      payload[f.name] = text
    }
  }
  return { errors, payload }
}

export default function EntityForm({ fields, initial, submitLabel, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toValues(fields, initial))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function change(name, value) {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const result = validate(fields, values)
    setErrors(result.errors)
    setFormError('')
    if (Object.keys(result.errors).length) return

    setSaving(true)
    try {
      await onSubmit(result.payload)
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors)
        setFormError('Please fix the highlighted fields.')
      } else {
        setFormError(err.message)
      }
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row g-3">
        {fields.map((f) => {
          const id = `field-${f.name}`
          const error = errors[f.name]
          const props = {
            id,
            value: values[f.name],
            onChange: (e) => change(f.name, e.target.value),
            className: `${f.type === 'select' ? 'form-select' : 'form-control'}${error ? ' is-invalid' : ''}`,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? `${id}-error` : f.help ? `${id}-help` : undefined,
          }
          let control
          if (f.type === 'select') {
            control = (
              <select {...props}>
                <option value="">Choose...</option>
                {f.options.map((o) => {
                  const option = typeof o === 'string' ? { value: o, label: o } : o
                  return (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  )
                })}
              </select>
            )
          } else if (f.type === 'custom') {
            control = f.render({
              id,
              value: values[f.name],
              onChange: (value) => change(f.name, value),
              invalid: Boolean(error),
              describedBy: props['aria-describedby'],
            })
          } else if (f.type === 'textarea') {
            control = <textarea rows={f.rows || 4} {...props} />
          } else {
            control = <input type={f.type === 'number' ? 'number' : 'text'} {...props} />
          }
          return (
            <div key={f.name} className={f.half ? 'col-md-6' : 'col-12'}>
              <label htmlFor={id} className="form-label">
                {f.label}
                {!f.required && <span className="text-body-secondary"> (optional)</span>}
              </label>
              {control}
              {error && (
                <div id={`${id}-error`} className="invalid-feedback">
                  {error}
                </div>
              )}
              {f.help && (
                <div id={`${id}-help`} className="form-text">
                  {f.help}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {formError && (
        <div className="alert alert-danger mt-3 mb-0" role="alert">
          {formError}
        </div>
      )}
      <div className="d-flex justify-content-end gap-2 mt-4">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
