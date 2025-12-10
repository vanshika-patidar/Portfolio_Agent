import { useEffect, useState } from 'react'
import api from '../api'
import Nav from '../components/Nav'

export default function Profile(){
  const [user, setUser] = useState(null)
  const [form, setForm] = useState({ name:'', headline:'', githubUsername:'', portfolioUrl:'', linkedinProfile:'' })
  const [saving, setSaving] = useState(false)
  const set = (k,v)=> setForm(prev=>({...prev,[k]:v}))

  useEffect(()=>{
    (async()=>{
      const { data } = await api.get('/users/me')
      setUser(data.user)
      const i = data.user?.integrations || {}
      setForm({ name:data.user?.name||'', headline:data.user?.headline||'', githubUsername:i.githubUsername||'', portfolioUrl:i.portfolioUrl||'', linkedinProfile:i.linkedinProfile||'' })
    })()
  },[])

  const save = async () => {
    setSaving(true)
    try {
      await api.put('/users/profile', { name: form.name, headline: form.headline })
      const { data } = await api.put('/users/integrations', { githubUsername: form.githubUsername, portfolioUrl: form.portfolioUrl, linkedinProfile: form.linkedinProfile })
      setUser(data.user)
      alert('Profile updated successfully!')
    } catch(e) {
      alert('Failed to update profile')
    }
    setSaving(false)
  }

  return (
    <div>
      <Nav />
      <div className="section" style={{maxWidth:720}}>
        <h1 style={{marginBottom:12}}>Profile & Integrations</h1>
        <div className="card" style={{padding:24}}>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Name</label>
            <input className="input" placeholder="Your full name" value={form.name} onChange={e=>set('name',e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Headline</label>
            <input className="input" placeholder="e.g. Full Stack Developer" value={form.headline} onChange={e=>set('headline',e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Email</label>
            <input className="input" value={user?.email || ''} disabled style={{opacity:0.6}} />
          </div>
          <hr style={{border:'none',borderTop:'1px solid rgba(255,255,255,0.1)',margin:'20px 0'}} />
          <h3 style={{marginBottom:12}}>Integrations</h3>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">GitHub Username</label>
            <input className="input" placeholder="octocat" value={form.githubUsername} onChange={e=>set('githubUsername',e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Portfolio URL</label>
            <input className="input" placeholder="https://your-site.com" value={form.portfolioUrl} onChange={e=>set('portfolioUrl',e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">LinkedIn Profile</label>
            <input className="input" placeholder="https://linkedin.com/in/username" value={form.linkedinProfile} onChange={e=>set('linkedinProfile',e.target.value)} />
          </div>
          <div className="actions" style={{marginTop:20}}>
            <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}


