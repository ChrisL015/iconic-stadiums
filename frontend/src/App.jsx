import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import StadiumExplorer from './pages/StadiumExplorer'
import StadiumDetails from './pages/StadiumDetails'
import VisitedStadiums from './pages/VisitedStadiums'
import Quiz from './pages/Quiz'
import AdminDashboard from './pages/AdminDashboard'
import AboutFAQ from './pages/AboutFAQ'
import NotFound from './pages/NotFound'
import ServerError from './pages/ServerError'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/stadiums" element={<StadiumExplorer />} />
        <Route path="/stadiums/:id" element={<StadiumDetails />} />
        <Route path="/visits" element={<ProtectedRoute><VisitedStadiums /></ProtectedRoute>} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/about" element={<AboutFAQ />} />
        <Route path="/500" element={<ServerError />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}