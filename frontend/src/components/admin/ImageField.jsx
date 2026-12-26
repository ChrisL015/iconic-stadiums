import { useEffect, useState } from 'react'
import { imageUrl } from '../../images'

// File picker with a preview. The value is a File (just chosen) or a file name (already saved).
export default function ImageField({ id, value, onChange, invalid, describedBy }) {
  const [preview, setPreview] = useState({ file: null, url: '' })

  useEffect(() => {
    if (!(value instanceof File)) return
    let ignore = false
    const reader = new FileReader()
    reader.onload = () => !ignore && setPreview({ file: value, url: reader.result })
    reader.readAsDataURL(value)
    return () => {
      ignore = true
    }
  }, [value])

  let src = ''
  if (value instanceof File) src = preview.file === value ? preview.url : ''
  else if (value) src = imageUrl(value)

  return (
    <div>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className={`form-control${invalid ? ' is-invalid' : ''}`}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          const file = e.target.files[0]
          if (file) onChange(file)
        }}
      />
      {src && <img src={src} alt="Preview of the stadium" className="img-thumbnail mt-2" style={{ maxHeight: 140 }} />}
    </div>
  )
}
