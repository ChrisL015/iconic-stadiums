import { useState } from 'react'
import { apiFetch } from '../../api'
import { imageUrl } from '../../images'
import useApi from '../../useApi'
import Pagination from '../Pagination'
import Modal from './Modal'
import ImageField from './ImageField'
import EntityForm from './EntityForm'
import ConfirmDelete from './ConfirmDelete'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // same limits as the backend

// A chosen file is checked here first; an existing image (a file name) needs no check
function checkImage(value) {
  if (!(value instanceof File)) return ''
  if (!IMAGE_TYPES.includes(value.type)) return 'Choose a JPEG, PNG, or WebP image'
  if (value.size > MAX_IMAGE_BYTES) return 'Image must be 2 MB or smaller'
  return ''
}

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text', required: true, maxLength: 100 },
  { name: 'team', label: 'Team', type: 'text', required: true, maxLength: 100, half: true },
  { name: 'city', label: 'City', type: 'text', required: true, maxLength: 100, half: true },
  { name: 'league', label: 'League', type: 'select', required: true, options: ['NFL', 'MLB', 'MLS'], half: true },
  { name: 'capacity', label: 'Capacity', type: 'number', required: true, integer: true, min: 1, half: true },
  {
    name: 'yearBuilt',
    label: 'Year built',
    type: 'number',
    required: true,
    integer: true,
    min: 1800,
    max: new Date().getFullYear(),
    half: true,
  },
  { name: 'rank', label: 'Midterm rank', type: 'number', integer: true, min: 1, emptyValue: null, half: true },
  {
    name: 'image',
    label: 'Image',
    type: 'custom',
    required: true,
    validate: checkImage,
    help: 'JPEG, PNG or WebP, up to 2 MB. It can’t be changed after the stadium is added.',
    render: (props) => <ImageField {...props} />,
  },
  { name: 'description', label: 'Description', type: 'textarea', required: true, maxLength: 1000 },
]

// The picture is chosen when a stadium is added and can't be changed afterwards
const EDIT_FIELDS = FIELDS.filter((f) => f.name !== 'image')

export default function StadiumsTab() {
  const [page, setPage] = useState(1)
  const { loading, data, error, reload } = useApi(`/api/stadiums?limit=10&page=${page}`)
  const [editing, setEditing] = useState(null) // null, 'new', or a stadium
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')

  async function save(payload) {
    if (editing === 'new') {
      // A form, not JSON, because it carries the picture
      const form = new FormData()
      for (const [key, value] of Object.entries(payload)) {
        if (value !== null) form.append(key, value)
      }
      await apiFetch('/api/stadiums', { method: 'POST', body: form })
      setNotice(`Added ${payload.name}.`)
    } else {
      await apiFetch(`/api/stadiums/${editing._id}`, { method: 'PUT', body: payload })
      setNotice(`Saved changes to ${payload.name}.`)
    }
    setEditing(null)
    reload()
  }

  async function remove() {
    await apiFetch(`/api/stadiums/${deleting._id}`, { method: 'DELETE' })
    setNotice(`Deleted ${deleting.name}.`)
    setDeleting(null)
    // Don't stay on a page that just became empty
    if (data.stadiums.length === 1 && page > 1) setPage(page - 1)
    else reload()
  }

  let content
  if (loading) {
    content = (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading stadiums</span>
      </div>
    )
  } else if (error) {
    content = (
      <div className="alert alert-danger" role="alert">
        {error}
        <button type="button" className="btn btn-sm btn-outline-danger ms-3" onClick={reload}>
          Try again
        </button>
      </div>
    )
  } else if (!data.stadiums.length) {
    content = <p className="text-center py-5">There are no stadiums yet.</p>
  } else {
    content = (
      <>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">Image</th>
                <th scope="col">Name</th>
                <th scope="col">Team</th>
                <th scope="col">League</th>
                <th scope="col">Capacity</th>
                <th scope="col">Built</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.stadiums.map((s) => (
                <tr key={s._id}>
                  <td>
                    <img src={imageUrl(s.image)} alt="" width="64" height="40" className="rounded" style={{ objectFit: 'cover' }} />
                  </td>
                  <th scope="row" className="fw-semibold">
                    {s.name}
                  </th>
                  <td>{s.team}</td>
                  <td>
                    <span className="badge text-bg-secondary">{s.league}</span>
                  </td>
                  <td>{s.capacity.toLocaleString('en-US')}</td>
                  <td>{s.yearBuilt}</td>
                  <td className="text-nowrap text-end">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary me-2"
                      aria-label={`Edit ${s.name}`}
                      onClick={() => setEditing(s)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      aria-label={`Delete ${s.name}`}
                      onClick={() => setDeleting(s)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
      </>
    )
  }

  return (
    <section aria-labelledby="stadiums-heading">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 id="stadiums-heading" className="h4 mb-0">
          Stadiums{data ? ` (${data.total})` : ''}
        </h2>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          Add stadium
        </button>
      </div>

      {notice && (
        <div className="alert alert-success d-flex justify-content-between align-items-center" role="status">
          {notice}
          <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setNotice('')} />
        </div>
      )}

      {content}

      {editing && (
        <Modal title={editing === 'new' ? 'Add stadium' : `Edit ${editing.name}`} size="modal-lg" onClose={() => setEditing(null)}>
          {editing !== 'new' && (
            <p className="text-body-secondary small">
              The picture can&apos;t be changed. To use a different one, delete this stadium and add it again.
            </p>
          )}
          <EntityForm
            fields={editing === 'new' ? FIELDS : EDIT_FIELDS}
            initial={editing === 'new' ? {} : editing}
            submitLabel={editing === 'new' ? 'Add stadium' : 'Save changes'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDelete title="Delete stadium?" onConfirm={remove} onCancel={() => setDeleting(null)}>
          <p className="mb-0">
            Delete <strong>{deleting.name}</strong>? Its quiz questions and picture will be deleted too. This can&apos;t be undone.
          </p>
        </ConfirmDelete>
      )}
    </section>
  )
}
