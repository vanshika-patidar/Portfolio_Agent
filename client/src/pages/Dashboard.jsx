import { useEffect, useState, useRef } from 'react'
import api from '../api'
import Nav from '../components/Nav'

export default function Dashboard(){
  const [projects, setProjects] = useState([])
  const [selected, setSelected] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({ name:'', description:'', tags:'' })
  const [menuOpen, setMenuOpen] = useState(null)
  const detailPollRef = useRef(null)

  const refresh = async () => {
    try{
      const { data } = await api.get('/projects')
      setProjects(data.items)
    }catch(e){ /* ignore */ }
  }

  useEffect(()=>{
    refresh()
    const interval = setInterval(refresh, 3000)
    return () => clearInterval(interval)
  },[])

  const openProject = async (id) => {
    try {
      const { data } = await api.get(`/projects/${id}`)
      setSelected(data.project)
      setEditForm({ name: data.project.name, description: data.project.description || '', tags: (data.project.tags || []).join(', ') })
    } catch(e) {}
  }

  // Poll the selected project while LinkedIn draft is being generated
  useEffect(()=>{
    if (!selected) return;
    if (detailPollRef.current) { clearInterval(detailPollRef.current); detailPollRef.current = null; }
    if (selected.syncStatus?.linkedin === 'generating' || !selected.linkedinDraft) {
      detailPollRef.current = setInterval(async ()=>{
        try {
          const { data } = await api.get(`/projects/${selected._id}`)
          setSelected(data.project)
          // Stop polling when drafted or error
          const s = data.project.syncStatus?.linkedin
          if (s === 'drafted' || s === 'error') {
            clearInterval(detailPollRef.current); detailPollRef.current = null;
          }
        } catch(e) {}
      }, 2000)
    }
    return () => { if (detailPollRef.current) { clearInterval(detailPollRef.current); detailPollRef.current = null; } }
  }, [selected?. _id, selected?.syncStatus?.linkedin, selected?.linkedinDraft])

  const saveEdit = async () => {
    try {
      await api.put(`/projects/${selected._id}`, editForm)
      await refresh()
      setEditing(false)
      if (selected) openProject(selected._id)
    } catch(e) {
      alert('Failed to update project')
    }
  }

  const getStatusBadge = (status) => {
    const colors = {
      idle: '#94a3b8', queued: '#fbbf24', uploading: '#3b82f6', synced: '#10b981',
      done: '#10b981', generating: '#8b5cf6', drafted: '#10b981', error: '#ef4444'
    }
    return { color: colors[status] || '#94a3b8', text: status || 'idle' }
  }

  return (
    <div>
      <Nav />
      <div className="section">
        <div className="hero" style={{padding:'16px 0'}}>
          <h1>Your Career Command Center</h1>
          <p>Track updates, sync status and manage your portfolio.</p>
        </div>
        <div className="grid" style={{gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))'}}>
          {projects.map(p=> {
            const ghStatus = getStatusBadge(p.syncStatus?.github)
            const liStatus = getStatusBadge(p.syncStatus?.linkedin)
            return (
              <div className="card" key={p._id} style={{position:'relative', cursor:'pointer', padding:'20px 20px 24px'}} onClick={()=>openProject(p._id)}>
                <div style={{position:'absolute', top:12, right:12}} onClick={(e)=>{e.stopPropagation(); setMenuOpen(menuOpen===p._id ? null : p._id)}}>
                  <button style={{background:'transparent',border:'none',color:'#94a3b8',cursor:'pointer',padding:'4px 6px',fontSize:18,lineHeight:1}}>⋯</button>
                  {menuOpen===p._id && (
                    <div style={{position:'absolute',right:0,top:28,background:'rgba(15,22,48,0.95)',border:'1px solid rgba(255,255,255,0.06)',borderRadius:12,padding:8,minWidth:140,zIndex:10,boxShadow:'0 15px 35px rgba(0,0,0,0.35)'}}>
                      <button onClick={(e)=>{e.stopPropagation(); setEditing(true); setMenuOpen(null); openProject(p._id)}} style={{display:'block',width:'100%',textAlign:'left',background:'transparent',border:'none',color:'#e2e8f0',padding:'8px 10px',cursor:'pointer',fontSize:13}}>Edit</button>
                    </div>
                  )}
                </div>
                <div style={{fontWeight:700, marginBottom:10, fontSize:16}}>{p.name}</div>
                <div style={{color:'#94a3b8', minHeight:48, marginBottom:16, fontSize:13}}>{p.description || 'No description provided.'}</div>
                <div style={{display:'flex', justifyContent:'space-between', fontSize:12, color:'#94a3b8'}}>
                  <span style={{color:ghStatus.color}}>GitHub: {ghStatus.text}</span>
                  <span style={{color:liStatus.color}}>LinkedIn: {liStatus.text}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {selected && (
        <div style={{position:'fixed',inset:0,background:'rgba(5,8,20,0.86)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'24px',zIndex:1000}} onClick={()=>{setSelected(null); setEditing(false)}}>
          <div className="card" style={{maxWidth:700,width:'100%',maxHeight:'90vh',overflow:'auto',position:'relative',padding:'28px 32px'}} onClick={(e)=>e.stopPropagation()}>
            <button onClick={()=>{setSelected(null); setEditing(false)}} style={{position:'absolute',top:16,right:20,background:'transparent',border:'none',color:'#94a3b8',cursor:'pointer',fontSize:26,fontWeight:300}}>×</button>
            {editing ? (
              <div>
                <h2 style={{marginBottom:20,fontSize:24,fontWeight:700}}>Edit Project</h2>
                <div className="field" style={{marginBottom:16}}>
                  <label className="label">Name</label>
                  <input className="input" value={editForm.name} onChange={e=>setEditForm({...editForm,name:e.target.value})} />
                </div>
                <div className="field" style={{marginBottom:16}}>
                  <label className="label">Description</label>
                  <textarea className="input" rows="4" value={editForm.description} onChange={e=>setEditForm({...editForm,description:e.target.value})} />
                </div>
                <div className="field" style={{marginBottom:16}}>
                  <label className="label">Tags</label>
                  <input className="input" value={editForm.tags} onChange={e=>setEditForm({...editForm,tags:e.target.value})} placeholder="comma separated" />
                </div>
                <div className="actions" style={{justifyContent:'flex-end'}}>
                  <button className="btn btn-secondary" onClick={()=>setEditing(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={saveEdit}>Save</button>
                </div>
              </div>
            ) : (
              <div>
                <h2 style={{marginBottom:12,fontSize:26,fontWeight:700}}>{selected.name}</h2>
                <p style={{color:'#94a3b8',marginBottom:20,fontSize:14,lineHeight:1.7}}>{selected.description || 'No description provided.'}</p>
                {selected.tags && selected.tags.length > 0 && (
                  <div style={{marginBottom:20,display:'flex',flexWrap:'wrap',gap:8}}>
                    {selected.tags.map((t,i)=><span key={i} className="chip" style={{marginRight:0}}>{t}</span>)}
                  </div>
                )}
                <div style={{marginBottom:24}}>
                  <div style={{fontSize:14,color:'#94a3b8',marginBottom:8,letterSpacing:'0.03em',textTransform:'uppercase'}}>Sync Status</div>
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10,fontSize:12}}>
                    <div style={{background:'rgba(91,140,255,0.08)',border:'1px solid rgba(91,140,255,0.2)',borderRadius:10,padding:'10px 12px'}}>GitHub: <span style={{color:getStatusBadge(selected.syncStatus?.github).color}}>{getStatusBadge(selected.syncStatus?.github).text}</span></div>
                    <div style={{background:'rgba(139,92,246,0.08)',border:'1px solid rgba(139,92,246,0.2)',borderRadius:10,padding:'10px 12px'}}>LinkedIn: <span style={{color:getStatusBadge(selected.syncStatus?.linkedin).color}}>{getStatusBadge(selected.syncStatus?.linkedin).text}</span></div>
                    <div style={{background:'rgba(14,165,233,0.08)',border:'1px solid rgba(14,165,233,0.2)',borderRadius:10,padding:'10px 12px'}}>Portfolio: <span style={{color:getStatusBadge(selected.syncStatus?.portfolio).color}}>{getStatusBadge(selected.syncStatus?.portfolio).text}</span></div>
                  </div>
                </div>
                {selected.repoUrl && (
                  <div style={{marginBottom:20}}>
                    <a href={selected.repoUrl} target="_blank" rel="noopener noreferrer" style={{color:'#5b8cff',fontWeight:600,letterSpacing:'0.02em'}}>View on GitHub</a>
                  </div>
                )}
                {selected.linkedinDraft && (
                  <div style={{marginBottom:24}}>
                    <div style={{fontSize:14,color:'#94a3b8',marginBottom:8,letterSpacing:'0.03em',textTransform:'uppercase'}}>LinkedIn Post Draft</div>
                    <div style={{background:'rgba(15,22,48,0.9)',padding:16,borderRadius:12,fontSize:13,color:'#e2e8f0',lineHeight:1.6,border:'1px solid rgba(255,255,255,0.08)'}}>{selected.linkedinDraft}</div>
                  </div>
                )}
                <div className="actions" style={{justifyContent:'flex-end'}}>
                  <button className="btn btn-primary" onClick={()=>setEditing(true)}>Edit</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}


