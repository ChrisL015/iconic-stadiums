import { useState } from 'react'
import StadiumsTab from '../components/admin/StadiumsTab'
import QuizTab from '../components/admin/QuizTab'
import FaqTab from '../components/admin/FaqTab'

const TABS = [
  { id: 'stadiums', label: 'Stadiums', Component: StadiumsTab },
  { id: 'quiz', label: 'Quiz Questions', Component: QuizTab },
  { id: 'faq', label: 'FAQ', Component: FaqTab },
]

export default function AdminDashboard() {
  const [active, setActive] = useState(TABS[0].id)
  const { Component } = TABS.find((tab) => tab.id === active)

  return (
    <>
      <h1 className="mb-4">Admin Dashboard</h1>
      <ul className="nav nav-tabs mb-4">
        {TABS.map((tab) => (
          <li className="nav-item" key={tab.id}>
            <button
              type="button"
              className={`nav-link${tab.id === active ? ' active' : ''}`}
              aria-current={tab.id === active ? 'page' : undefined}
              onClick={() => setActive(tab.id)}
            >
              {tab.label}
            </button>
          </li>
        ))}
      </ul>
      <Component />
    </>
  )
}
