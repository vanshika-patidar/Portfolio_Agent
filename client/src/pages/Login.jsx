import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import useAuth from '../store/auth'

export default function Login(){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const setAuth = useAuth((s)=>s.setAuth)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try{
      const { data } = await api.post('/auth/login', { email, password })
      setAuth({ token: data.token, user: data.user })
      navigate('/')
    }catch(err){ setError(err.response?.data?.error || 'Login failed') }
  }

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-title">Welcome back</div>
        <div className="auth-sub">Login to manage and sync your portfolio everywhere.</div>
        {error && <div className="error">{error}</div>}
        <div className="field">
          <label className="label">Email</label>
          <input className="input" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
        </div>
        <div className="field" style={{marginTop:10}}>
          <label className="label">Password</label>
          <input className="input" type="password" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)} />
        </div>
        <div className="actions">
          <Link className="link" to="/register">Don't have an account?</Link>
          <button className="btn btn-primary" type="submit">Login</button>
        </div>
      </form>
    </div>
  )
}


