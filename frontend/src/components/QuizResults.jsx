const COUNTS = [5, 10, 15, 20]

function message(percent) {
  if (percent === 100) return 'Perfect score! You know your stadiums.'
  if (percent >= 70) return 'Great round!'
  if (percent >= 40) return 'Not bad. Try another round.'
  return 'Tough round. Practice makes perfect.'
}

// Score summary shown at the end of a round, with a review of every answer.
export default function QuizResults({ score, history, count, onCountChange, onPlayAgain }) {
  const total = history.length
  const percent = Math.round((score / total) * 100)

  return (
    <div>
      <div className="card shadow-sm text-center p-4 mb-4">
        <h2>Round complete</h2>
        <p className="display-4 fw-bold mb-0">
          {score} / {total}
        </p>
        <p className="text-body-secondary">{percent}% correct</p>
        <p className="fs-5">{message(percent)}</p>
        <div className="d-flex flex-wrap justify-content-center align-items-center gap-2">
          <label htmlFor="quiz-count" className="mb-0">
            Questions per round
          </label>
          <select
            id="quiz-count"
            className="form-select w-auto"
            value={count}
            onChange={(e) => onCountChange(Number(e.target.value))}
          >
            {COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" onClick={onPlayAgain}>
            Play again
          </button>
        </div>
      </div>

      <h3 className="h5">Review</h3>
      <ul className="list-group">
        {history.map((item, i) => (
          <li key={item.id} className="list-group-item">
            <span className={`badge me-2 text-bg-${item.correct ? 'success' : 'danger'}`}>
              {item.correct ? 'Correct' : 'Missed'}
            </span>
            {i + 1}. {item.hint}
            <div className="text-body-secondary small mt-1">
              Answer: {item.correctTeam}
              {!item.correct && ` (you chose ${item.picked})`}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
