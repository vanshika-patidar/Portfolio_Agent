import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Profile from './pages/Profile'
import Upload from './pages/Upload'
import Skills from './pages/Skills'
import Home from './pages/Home'
import useAuth from './store/auth'

function Protected({ children }) {
  const token = useAuth((s) => s.token)
  if (!token) return <Navigate to="/login" />
  return children
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
        <Route
          path="/profile"
          element={
            <Protected>
              <Profile />
            </Protected>
          }
        />
        <Route
          path="/upload"
          element={
            <Protected>
              <Upload />
            </Protected>
          }
        />
        <Route
          path="/skills"
          element={
            <Protected>
              <Skills />
            </Protected>
          }
        />
      </Routes>
    </div>
  )
}


