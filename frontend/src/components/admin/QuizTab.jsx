import { useState } from 'react'
import { apiFetch } from '../../api'
import useApi from '../../useApi'
import Modal from './Modal'
import EntityForm from './EntityForm'
import ConfirmDelete from './ConfirmDelete'

const DIFFICULTY_BADGE = { easy: 'success', medium: 'warning', hard: 'danger' }

export default function QuizTab() {
  const questions = useApi('/api/quiz/questions/all')
  const stadiums = useApi('/api/stadiums?limit=100&sort=name') // for the stadium choice in the form
  const [editing, setEditing] = useState(null) // null, 'new', or a question
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')

  const fields = [
    {
      name: 'stadium',
      label: 'Stadium',
      type: 'select',
      required: true,
      options: (stadiums.data?.stadiums ?? []).map((s) => ({ value: s._id, label: `${s.name} (${s.team})` })),
      help: 'The correct answer is this stadium’s team.',
    },
    { name: 'hint', label: 'Hint', type: 'textarea', required: true, maxLength: 300, rows: 3 },
    { name: 'difficulty', label: 'Difficulty', type: 'select', required: true, options: ['easy', 'medium', 'hard'] },
  ]

  async function save(payload) {
    if (editing === 'new') {
      await apiFetch('/api/quiz/questions', { method: 'POST', body: payload })
      setNotice('Question added.')
    } else {
      await apiFetch(`/api/quiz/questions/${editing._id}`, { method: 'PUT', body: payload })
      setNotice('Question saved.')
    }
    setEditing(null)
    questions.reload()
  }

  async function remove() {
    await apiFetch(`/api/quiz/questions/${deleting._id}`, { method: 'DELETE' })
    setNotice('Question deleted.')
    setDeleting(null)
    questions.reload()
  }

  let content
  if (questions.loading) {
    content = (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading questions</span>
      </div>
    )
  } else if (questions.error) {
    content = (
      <div className="alert alert-danger" role="alert">
        {questions.error}
        <button type="button" className="btn btn-sm btn-outline-danger ms-3" onClick={questions.reload}>
          Try again
        </button>
      </div>
    )
  } else if (!questions.data.questions.length) {
    content = <p className="text-center py-5">There are no quiz questions yet.</p>
  } else {
    content = (
      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead>
            <tr>
              <th scope="col">Stadium</th>
              <th scope="col">Hint</th>
              <th scope="col">Difficulty</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {questions.data.questions.map((q) => (
              <tr key={q._id}>
                <th scope="row" className="fw-semibold">
                  {q.stadium ? q.stadium.name : '(deleted stadium)'}
                  {q.stadium && <div className="fw-normal text-body-secondary small">{q.stadium.team}</div>}
                </th>
                <td>{q.hint}</td>
                <td>
                  <span className={`badge text-bg-${DIFFICULTY_BADGE[q.difficulty] || 'secondary'}`}>{q.difficulty}</span>
                </td>
                <td className="text-nowrap text-end">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary me-2"
                    aria-label={`Edit question about ${q.stadium?.name ?? 'a deleted stadium'}`}
                    onClick={() => setEditing(q)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    aria-label={`Delete question about ${q.stadium?.name ?? 'a deleted stadium'}`}
                    onClick={() => setDeleting(q)}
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

  const canAdd = !stadiums.loading && !stadiums.error && stadiums.data.stadiums.length > 0

  return (
    <section aria-labelledby="quiz-heading">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 id="quiz-heading" className="h4 mb-0">
          Quiz questions{questions.data ? ` (${questions.data.total})` : ''}
        </h2>
        <button type="button" className="btn btn-primary" disabled={!canAdd} onClick={() => setEditing('new')}>
          Add question
        </button>
      </div>
      {stadiums.error && (
        <div className="alert alert-warning" role="alert">
          Could not load the stadium list, so questions can&apos;t be added or edited. {stadiums.error}
        </div>
      )}

      {notice && (
        <div className="alert alert-success d-flex justify-content-between align-items-center" role="status">
          {notice}
          <button type="button" className="btn-close" aria-label="Dismiss" onClick={() => setNotice('')} />
        </div>
      )}

      {content}

      {editing && (
        <Modal title={editing === 'new' ? 'Add question' : 'Edit question'} onClose={() => setEditing(null)}>
          <EntityForm
            fields={fields}
            initial={editing === 'new' ? { difficulty: 'medium' } : { ...editing, stadium: editing.stadium?._id }}
            submitLabel={editing === 'new' ? 'Add question' : 'Save changes'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {deleting && (
        <ConfirmDelete title="Delete question?" onConfirm={remove} onCancel={() => setDeleting(null)}>
          <p className="mb-0">
            Delete the question with the hint <q>{deleting.hint}</q>? This can&apos;t be undone.
          </p>
        </ConfirmDelete>
      )}
    </section>
  )
}
