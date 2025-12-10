import { NavLink, Link } from 'react-router-dom'
import useAuth from '../store/auth'

export default function Nav(){
  const token = useAuth((s)=>s.token)
  const logout = useAuth((s)=>s.logout)

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <div className="brand">
          <Link to="/" className="brand-link">Portfolio Agent</Link>
        </div>
        <nav className="nav-links">
          {token ? (
            <>
              <NavItem to="/dashboard" label="Dashboard" />
              <NavItem to="/upload" label="Upload" />
              <NavItem to="/skills" label="Skills" />
              <NavItem to="/profile" label="Profile" />
              <button className="btn btn-secondary" onClick={logout}>Logout</button>
            </>
          ) : (
            <>
              <NavItem to="/login" label="Login" />
              <NavItem to="/register" label="Register" primary />
            </>
          )}
        </nav>
      </div>
    </header>
  )
}

function NavItem({ to, label, primary }){
  return (
    <NavLink to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}${primary ? ' primary' : ''}`}>
      <span className="nav-label">{label}</span>
      <span className="nav-underline" />
    </NavLink>
  )
}


