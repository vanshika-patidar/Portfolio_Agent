import { useEffect, useState } from 'react'
import api from '../api'
import Nav from '../components/Nav'

export default function Skills(){
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [level, setLevel] = useState('intermediate')

  const refresh = async ()=>{
    const { data } = await api.get('/skills')
    setItems(data.items)
  }

  useEffect(()=>{ refresh() },[])

  const add = async (e)=>{
    e.preventDefault()
    await api.post('/skills/add', { name, level })
    setName('')
    refresh()
  }

  return (
    <div>
      <Nav />
      <div className="section">
        <h1 style={{marginBottom:12}}>Skills</h1>
        <form className="card" onSubmit={add} style={{display:'grid', gap:12, maxWidth:480}}>
          <input className="input" placeholder="Skill name" value={name} onChange={e=>setName(e.target.value)} />
          <select className="input" value={level} onChange={e=>setLevel(e.target.value)}>
            <option>beginner</option>
            <option>intermediate</option>
            <option>advanced</option>
            <option>expert</option>
          </select>
          <button className="btn btn-primary">Add</button>
        </form>

        <div className="grid" style={{gridTemplateColumns:'repeat(auto-fill,minmax(220px,1fr))', marginTop:16}}>
          {items.map(s=> (
            <div className="card" key={s._id}>
              <div style={{fontWeight:700}}>{s.name}</div>
              <div style={{color:'#94a3b8'}}>{s.level}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}


