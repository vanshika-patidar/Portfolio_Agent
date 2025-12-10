import { Link } from 'react-router-dom'
import dashboardImg from '../assets/mock-dashboard.svg'
import preview from '../assets/Portfolio Agent.mp4'
import useAuth from '../store/auth'

export default function Home(){
  const token = useAuth((s)=>s.token)
  return (
    <div>
      {/* Unified Navbar */}
      <header className="site-nav">
        <div className="site-nav-inner">
          <div className="brand">
            <Link to="/" className="brand-link">Portfolio Agent</Link>
          </div>
          <nav className="nav-links">
            {token ? (
              <>
                <Link to="/dashboard" className="nav-link"><span className="nav-label">Dashboard</span><span className="nav-underline"/></Link>
                <Link to="/upload" className="nav-link"><span className="nav-label">Upload</span><span className="nav-underline"/></Link>
                <Link to="/skills" className="nav-link"><span className="nav-label">Skills</span><span className="nav-underline"/></Link>
                <Link to="/profile" className="nav-link"><span className="nav-label">Profile</span><span className="nav-underline"/></Link>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-link"><span className="nav-label">Login</span><span className="nav-underline"/></Link>
                <Link to="/register" className="nav-link primary"><span className="nav-label">Register</span><span className="nav-underline"/></Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero: cloned layout */}
      <div className="hero">
        <div className="hero-grid">
          <div>
            <div className="badge">NEW • AI Portfolio Agent</div>
            <h1>Automate Your Portfolio, Build Your Brand</h1>
            <p className="muted" style={{maxWidth:560}}>
            Automate your professional presence across LinkedIn, GitHub, and personal websites with AI-powered content optimization and real-time synchronization.
            </p>
            <div className="hero-cta">
              {token ? (
                <Link className="btn btn-primary" to="/dashboard">Open Dashboard</Link>
              ) : (
                <>
                  <Link className="btn btn-primary" to="/register">Get Started</Link>
                  <Link className="btn btn-secondary" to="/login">Already have an account?</Link>
                </>
              )}
            </div>
            <div className="hero-stats">
              <div>⏱ Saves hours weekly</div>
              <div>⚡ Instant sync</div>
              <div>🔒 Secure by design</div>
            </div>
          </div>
          <div>
            <div className="mockup">
            <video src={preview} autoPlay loop muted playsInline style={{width:'100%', height:'100%', objectFit:'cover'}} />
              {/* <div className="mockup-inner">
                <div className="sidebar">
                  <div className="skeleton" style={{width:'100%'}}></div>
                  <div className="skeleton" style={{width:'80%'}}></div>
                  <div className="skeleton" style={{width:'90%'}}></div>
                </div>
                <div className="content">
                  <div className="skeleton" style={{height:56}}></div>
                  <div className="skeleton"></div>
                  <div className="skeleton"></div>
                  <div className="skeleton"></div>
                </div>
              </div> */}
            </div>
            <div className="logos" style={{marginTop:12}}>
              <span className="muted">Syncs with</span>
              <img className="logo" alt="GitHub" src="https://upload.wikimedia.org/wikipedia/commons/9/91/Octicons-mark-github.svg" />
              <img className="logo1" alt="LinkedIn" src="https://upload.wikimedia.org/wikipedia/commons/8/81/LinkedIn_icon.svg" />
              {/* <img className="logo" alt="Globe" src="https://upload.wikimedia.org/wikipedia/commons/d/d3/Globe_icon.svg" /> */}
            </div>
          </div>
        </div>
      </div>

      <div className="home-ref">
        {/* Features (exact structure) */}
        <section className="features">
          <div className="container">
            <h2 className="section-title">Powered by <span>AI Innovation</span></h2>
            <p className="section-desc">Experience the future of portfolio management with cutting-edge artificial intelligence that understands your career goals and optimizes your professional presence.</p>

            <div className="grid">
              <article className="card">
                <div className="icon">🧠</div>
                <h3>AI Content Optimization</h3>
                <p>Advanced NLP algorithms automatically refine your portfolio content for clarity, keyword optimization, and professional impact.</p>
              </article>
              <article className="card">
                <div className="icon">🔄</div>
                <h3>Real-time Synchronization</h3>
                <p>Update once, reflect everywhere. Changes instantly propagate across LinkedIn, GitHub repositories, and resumes.</p>
              </article>
              <article className="card">
                <div className="icon">🧩</div>
                <h3>Adaptive Design Templates</h3>
                <p>Dynamic responsive designs that automatically adjust to your branding preferences.</p>
              </article>
              <article className="card">
                <div className="icon">🔗</div>
                <h3>Multi-platform Integration</h3>
                <p>Seamlessly connects with LinkedIn, GitHub, personal websites, and portfolio platforms through robust API integrations.</p>
              </article>
              <article className="card">
                <div className="icon">📄</div>
                <h3>Smart Resume Generation</h3>
                <p>Automatically generates tailored resumes for different job applications using your portfolio data and AI optimization.</p>
              </article>
              <article className="card">
                <div className="icon">🎯</div>
                <h3>Career Goal Alignment</h3>
                <p>Machine learning personalizes your portfolio to align with your career trajectory, target industries, and audience.</p>
              </article>
            </div>
          </div>
        </section>

        {/* Command Center (exact structure) */}
        <section className="dashboard">
          <div className="container dashboard-inner">
            <div className="dashboard-copy">
              <div className="chip">Intelligent Dashboard</div>
              <h2>Your Career<br />Command Center</h2>
              <p>Monitor your professional growth with real-time analytics, AI-generated insights, and automated portfolio optimization across all platforms.</p>
              <ul className="bullets">
                <li><span>Live Analytics</span> Track portfolio views, engagement rates, and career milestone progress.</li>
                <li><span>Audience Insights</span> Understand who’s viewing your profiles and optimize for your target audience.</li>
                <li><span>Growth Metrics</span> Visualize your professional growth and identify optimization opportunities.</li>
                <li><span>Time Savings</span> See how much time you’ve saved with automated portfolio management.</li>
              </ul>
            </div>
            <div className="dashboard-visual">
              <img src={dashboardImg} alt="AI Dashboard" />
            </div>
          </div>
        </section>

        {/* CTA (exact structure, with React behavior for button) */}
        <section className="cta">
          <div className="container">
            <h2>Ready to <span>Revolutionize Your</span><br/>Portfolio?</h2>
            <p>Join the beta program and be among the first to experience AI-powered portfolio management. Save hours of manual work and boost your professional presence.</p>
            <ul className="cta-badges">
              <li>Free during beta</li>
              <li>Early access features</li>
              <li>Priority support</li>
            </ul>
            <form className="cta-form" onSubmit={(e)=>e.preventDefault()}>
              <div className="field">
                <input type="email" placeholder="Enter your email address" required />
              </div>
              <Link className="btn btn-primary" to={token?'/dashboard':'/register'}>Get Access</Link>
            </form>
            <small className="privacy">We respect your privacy. No spam, unsubscribe anytime.</small>
          </div>
        </section>
      </div>
    </div>
  )
}


