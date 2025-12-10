import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api'
import useAuth from '../store/auth'

export default function Register(){
  const [form, setForm] = useState({ name:'', email:'', password:'', githubUsername:'', portfolioUrl:'', linkedinProfile:'' })
  const [error, setError] = useState('')
  const setAuth = useAuth((s)=>s.setAuth)
  const navigate = useNavigate()
  const [stateId, setStateId] = useState('')
  const [connected, setConnected] = useState({ github:false, linkedin:false })

  const ensureState = async () => {
    if (stateId) return stateId
    const cached = localStorage.getItem('oauth_state')
    if (cached) { setStateId(cached); return cached }
    const { data } = await api.get('/auth/oauth/create-state')
    setStateId(data.state)
    localStorage.setItem('oauth_state', data.state)
    return data.state
  }

  const openConnect = async (provider) => {
    // Force new state on each connection attempt to avoid race conditions
    localStorage.removeItem('oauth_state');
    const { data } = await api.get('/auth/oauth/create-state');
    const s = data.state;
    setStateId(s);
    localStorage.setItem('oauth_state', s);

    const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace('/api','');
    const url = provider === 'github' ? `${base}/api/auth/github/start?state=${s}` : `${base}/api/auth/linkedin/start?state=${s}`;
    const w = window.open(url, '_blank', 'width=600,height=700');
    const interval = setInterval(async () => {
      try{
        const { data } = await api.get(`/auth/oauth/status?state=${s}`);
        setConnected(data.connected);
        if (data.connected.github) { clearInterval(interval); if (w && !w.closed) w.close() }
      }catch(_){ /* ignore */ }
      if (w && w.closed) clearInterval(interval)
    }, 1000);
  }

  const submit = async (e)=>{
    e.preventDefault()
    setError('')
    try{
      const s = stateId || await ensureState()
      // Fetch last status to ensure server still has the state cached
      try { const { data } = await api.get(`/auth/oauth/status?state=${s}`); setConnected(data.connected) } catch {}
      if (!connected.github) { setError('Please connect GitHub'); return }
      const { data } = await api.post('/auth/register', { ...form, oauthState: s })
      setAuth({ token: data.token, user: data.user })
      navigate('/')
    }catch(err){ setError(err.response?.data?.error || 'Registration failed') }
  }

  const set = (k,v)=> setForm(prev=>({...prev,[k]:v}))

  return (
    <div className="auth">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-title">Create your account</div>
        <div className="auth-sub">Connect GitHub, your portfolio site, and LinkedIn for auto-sync.</div>
        {error && <div className="error">{error}</div>}
        <div className="field">
          <label className="label">Name</label>
          <input className="input" placeholder="Your full name" value={form.name} onChange={e=>set('name',e.target.value)} />
        </div>
        <div className="field" style={{marginTop:10}}>
          <label className="label">Email</label>
          <input className="input" placeholder="you@example.com" value={form.email} onChange={e=>set('email',e.target.value)} />
        </div>
        <div className="field" style={{marginTop:10}}>
          <label className="label">Password</label>
          <input className="input" type="password" placeholder="••••••••" value={form.password} onChange={e=>set('password',e.target.value)} />
        </div>
        <div className="row" style={{marginTop:10}}>
          <div className="field">
            <label className="label">GitHub</label>
            <button className="btn btn-secondary" type="button" onClick={()=>openConnect('github')}>
              {connected.github ? 'GitHub Connected ✔' : 'Connect GitHub'}
            </button>
          </div>
          <div className="field">
            <label className="label">Portfolio URL</label>
            <input className="input" placeholder="https://your-site.com" value={form.portfolioUrl} onChange={e=>set('portfolioUrl',e.target.value)} />
          </div>
        </div>
        <div className="field" style={{marginTop:10}}>
          <label className="label">LinkedIn</label>
          <button className="btn btn-secondary" type="button" onClick={()=>openConnect('linkedin')}>
            {connected.linkedin ? 'LinkedIn Connected ✔' : 'Connect LinkedIn'}
          </button>
        </div>
        <div className="actions">
          <Link className="link" to="/login">Already have an account?</Link>
          <button className="btn-primary" type="submit">Create account</button>
        </div>
      </form>
    </div>
  )
}


