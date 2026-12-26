import { useEffect, useState } from 'react'
import { apiFetch } from '../api'
import QuizCard from '../components/QuizCard'
import QuizResults from '../components/QuizResults'

export default function Quiz() {
  const [round, setRound] = useState(0)
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [history, setHistory] = useState([])
  const [count, setCount] = useState(10)
  const [feedback, setFeedback] = useState(null)
  const [checking, setChecking] = useState('')
  const [answerError, setAnswerError] = useState('')

  // The saved result remembers which round it belongs to; anything else means loading
  const [loaded, setLoaded] = useState({ round: null })
  const loading = loaded.round !== round

  useEffect(() => {
    let ignore = false
    apiFetch(`/api/quiz/questions?count=${count}`)
      .then((data) => !ignore && setLoaded({ round, questions: data.questions }))
      .catch((err) => !ignore && setLoaded({ round, error: err.message }))
    return () => {
      ignore = true
    }
    // count is read only when a round starts, so changing it does not refetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round])

  function startRound() {
    setRound((r) => r + 1)
    setIndex(0)
    setScore(0)
    setHistory([])
    setFeedback(null)
    setAnswerError('')
  }

  // The server checks the guess, so the browser never has the answer beforehand
  async function choose(option) {
    const question = loaded.questions[index]
    setChecking(option)
    setAnswerError('')
    try {
      const result = await apiFetch('/api/quiz/answer', {
        method: 'POST',
        body: { quizQuestionId: question.quizQuestionId, answer: option },
      })
      setFeedback({ picked: option, ...result })
      if (result.correct) setScore((s) => s + 1)
      setHistory((h) => [...h, { id: question.quizQuestionId, hint: question.hint, picked: option, ...result }])
    } catch (err) {
      setAnswerError(err.message)
    } finally {
      setChecking('')
    }
  }

  function next() {
    setIndex((i) => i + 1)
    setFeedback(null)
  }

  let content
  if (loading) {
    content = (
      <div className="text-center py-5" role="status">
        <div className="spinner-border text-primary" aria-hidden="true" />
        <span className="visually-hidden">Loading questions</span>
      </div>
    )
  } else if (loaded.error) {
    content = (
      <div className="alert alert-danger" role="alert">
        {loaded.error}{' '}
        <button type="button" className="btn btn-sm btn-outline-danger ms-2" onClick={startRound}>
          Try again
        </button>
      </div>
    )
  } else if (!loaded.questions.length) {
    content = <p className="text-center py-5">There are no quiz questions yet. Check back soon!</p>
  } else if (index >= loaded.questions.length) {
    content = (
      <QuizResults
        score={score}
        history={history}
        count={count}
        onCountChange={setCount}
        onPlayAgain={startRound}
      />
    )
  } else {
    content = (
      <>
        <div
          className="progress mb-3"
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin={0}
          aria-valuemax={loaded.questions.length}
          aria-valuenow={index}
        >
          <div className="progress-bar" style={{ width: `${(index / loaded.questions.length) * 100}%` }} />
        </div>
        <p className="text-end text-body-secondary">Score: {score}</p>
      <QuizCard
        key={loaded.questions[index].quizQuestionId}
        question={loaded.questions[index]}
        number={index + 1}
        total={loaded.questions.length}
        feedback={feedback}
        checking={checking}
        error={answerError}
        onChoose={choose}
        onNext={next}
      />
      </>
    )
  }

  return (
    <div className="mx-auto" style={{ maxWidth: 720 }}>
      <h1 className="mb-4">Stadium Quiz</h1>
      {content}
    </div>
  )
}
