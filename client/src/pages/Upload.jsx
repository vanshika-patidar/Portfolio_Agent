import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import Nav from '../components/Nav'

export default function Upload(){
  const [name,setName] = useState('')
  const [description,setDescription] = useState('')
  const [tags,setTags] = useState('')
  const [file,setFile] = useState(null)
  const [status,setStatus] = useState('')
  const [uploading,setUploading] = useState(false)
  const navigate = useNavigate()

  const submit = async (e)=>{
    e.preventDefault()
    if (!name || !file) {
      setStatus('Please provide project name and file')
      return
    }
    const fd = new FormData()
    fd.append('name', name)
    fd.append('description', description)
    fd.append('tags', tags)
    fd.append('archive', file)
    setUploading(true)
    setStatus('Uploading project...')
    try{
      const { data } = await api.post('/projects/create', fd, {
        onUploadProgress: (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          setStatus(`Uploading... ${percent}%`)
        }
      })
      setStatus('✓ Uploaded! AI agent is now syncing to GitHub, generating LinkedIn post, and updating portfolio...')
      setTimeout(() => {
        navigate('/dashboard')
      }, 2000)
    }catch(e){ 
      setStatus('✗ Upload failed: ' + (e.response?.data?.error || 'Unknown error'))
      setUploading(false)
    }
  }

  return (
    <div>
      <Nav />
      <div className="section" style={{maxWidth:720}}>
        <h1 style={{marginBottom:12}}>Upload Project</h1>
        <form className="card" onSubmit={submit} style={{padding:24}}>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Project Name *</label>
            <input className="input" placeholder="My Awesome Project" value={name} onChange={e=>setName(e.target.value)} required />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Description</label>
            <textarea className="input" placeholder="Describe your project..." rows="4" value={description} onChange={e=>setDescription(e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Tags</label>
            <input className="input" placeholder="react, javascript, portfolio (comma separated)" value={tags} onChange={e=>setTags(e.target.value)} />
          </div>
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Project Files * (ZIP archive or single file)</label>
            <input className="input" type="file" onChange={e=>setFile(e.target.files[0])} required />
            {file && <div style={{fontSize:12,color:'#94a3b8',marginTop:4}}>Selected: {file.name}</div>}
          </div>
          <button className="btn btn-primary" type="submit" disabled={uploading}>
            {uploading ? 'Uploading...' : 'Upload & Sync'}
          </button>
          {status && (
            <div style={{marginTop:12,padding:12,background:status.includes('✓')?'rgba(16,185,129,0.1)':status.includes('✗')?'rgba(239,68,68,0.1)':'rgba(59,130,246,0.1)',borderRadius:8,color:status.includes('✓')?'#10b981':status.includes('✗')?'#ef4444':'#3b82f6',fontSize:14}}>
              {status}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}


