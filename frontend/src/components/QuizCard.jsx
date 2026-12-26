import { useState } from 'react'
import { imageUrl } from '../images'
import './QuizCard.css'

const DIFFICULTY_BADGE = { easy: 'success', medium: 'warning', hard: 'danger' }

// One question. `feedback` is null until the server has checked the guess.
export default function QuizCard({ question, number, total, feedback, checking, error, onChoose, onNext }) {
  const answered = Boolean(feedback)
  // The parent keys this card by question, so the hint is hidden again on every new question
  const [showHint, setShowHint] = useState(false)

  function optionClass(option) {
    if (answered && option === feedback.correctTeam) return 'btn-success'
    if (answered && option === feedback.picked) return 'btn-danger'
    return answered ? 'btn-outline-secondary' : 'btn-outline-primary'
  }

  return (
    <div className="card shadow-sm overflow-hidden">
      <img src={imageUrl(question.image)} alt="A stadium to identify" className="quiz-card__image" />
      <div className="card-body p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="text-body-secondary">
            Question {number} of {total}
          </span>
          <span className={`badge text-bg-${DIFFICULTY_BADGE[question.difficulty] || 'secondary'}`}>
            {question.difficulty}
          </span>
        </div>

        <h2 className="h5">Which team plays here?</h2>
        <p className="mb-1">
          <strong>Capacity:</strong> {question.capacity.toLocaleString('en-US')} &middot; <strong>Built:</strong>{' '}
          {question.yearBuilt}
        </p>
        {showHint ? (
          <p className="text-body-secondary">Hint: {question.hint}</p>
        ) : (
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowHint(true)}>
            Show hint
          </button>
        )}

        <div className="d-grid gap-2 my-4">
          {question.options.map((option) => (
            <button
              key={option}
              type="button"
              className={`btn ${optionClass(option)}`}
              disabled={answered || Boolean(checking)}
              onClick={() => onChoose(option)}
            >
              {option}
            </button>
          ))}
        </div>

        <div role="status">
          {checking && <p className="mb-0">Checking...</p>}
          {answered && (
            <p className={`fw-semibold mb-0 ${feedback.correct ? 'text-success' : 'text-danger'}`}>
              {feedback.correct ? 'Correct!' : `Not quite. It's the ${feedback.correctTeam}.`}
            </p>
          )}
        </div>
        {error && (
          <div className="alert alert-danger mt-3 mb-0" role="alert">
            {error}
          </div>
        )}
        {answered && (
          <button type="button" className="btn btn-primary mt-3" onClick={onNext}>
            {number === total ? 'See results' : 'Next question'}
          </button>
        )}
      </div>
    </div>
  )
}
