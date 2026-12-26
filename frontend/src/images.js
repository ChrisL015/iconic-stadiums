import { API_URL } from './api'

// Turns a saved image value into a URL the browser can load.
// Accepts a full URL, or any path ending in the file name ("assets/images/x.jpg",
// "/images/x.jpg", "x.jpg"). The backend serves every image at /assets/images/<file name>.
export function imageUrl(image) {
  if (!image) return ''
  if (/^https?:\/\//i.test(image)) return image
  const file = image.split('/').pop()
  return encodeURI(`${API_URL}/assets/images/${file}`)
}
