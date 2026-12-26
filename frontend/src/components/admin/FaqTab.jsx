import { useState } from 'react'
import { apiFetch } from '../../api'
import useApi from '../../useApi'
import Modal from './Modal'
import EntityForm from './EntityForm'
import ConfirmDelete from './ConfirmDelete'

const FIELDS = [
  { name: 'question', label: 'Question', type: 'textarea', required: true, maxLength: 300, rows: 2 },
  { name: 'answer', label: 'Answer', type: 'textarea', required: true, maxLength: 2000, rows: 6 },
  {
    name: 'order',
    label: 'Display order',
    type: 'number',
    integer: true,
    min: 0,
    emptyValue: 0,
    help: 'Lower numbers appear first on the About & FAQ page. Leave blank for 0.',
  },
]

export default function FaqTab() {
  const { loading, data, error, reload } = useApi('/api/faqs')
  const [editing, setEditing] = useState(null) // null, 'new', or an FAQ
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')

  async function save(payload) {
    if (editing === 'new') {
      await apiFetch('/api/faqs', { method: 'POST', body: payload })
      setNotice('FAQ added.')
    } else {
      await apiFetch(`/api/faqs/${editing._id}`, { method: 'PUT', body: payload })
      setNotice('FAQ saved.')
    }
    setEditing(null)
    reload()
  }

  async function remove() {
    await apiFetch(`/api/faqs/${deleting._id}`, { method: 'DELETE' })
    setNotice('FAQ deleted.')
    setDeleting(null)
    reload()
  }

  let content
  if (loading) {
    content = (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading FAQs</span>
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
  } else if (!data.length) {
    content = <p className="text-center py-5">There are no FAQs yet.</p>
  } else {
    content = (
      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col">Order</th>
              <th scope="col">Question</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((faq) => (
              <tr key={faq._id}>
                <td>{faq.order}</td>
                <th scope="row" className="fw-semibold">
                  {faq.question}
                </th>
                <td className="text-nowrap text-end">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary me-2"
                    aria-label={`Edit FAQ: ${faq.question}`}
                    onClick={() => setEditing(faq)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    aria-label={`Delete FAQ: ${faq.question}`}
                    onClick={() => setDeleting(faq)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <section aria-labelledby="faq-heading">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 id="faq-heading" className="h4 mb-0">
          FAQs{data ? ` (${data.length})` : ''}
        </h2>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
          Add FAQ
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
        <Modal title={editing === 'new' ? 'Add FAQ' : 'Edit FAQ'} size="modal-lg" onClose={() => setEditing(null)}>
          <EntityForm
            fields={FIELDS}
            initial={editing === 'new' ? {} : editing}
            submitLabel={editing === 'new' ? 'Add FAQ' : 'Save changes'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDelete title="Delete FAQ?" onConfirm={remove} onCancel={() => setDeleting(null)}>
          <p className="mb-0">
            Delete <q>{deleting.question}</q>? This can&apos;t be undone.
          </p>
        </ConfirmDelete>
      )}
    </section>
  )
}
