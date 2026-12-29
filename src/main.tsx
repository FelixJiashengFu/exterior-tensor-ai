import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

class CourseBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="wrap inner-page">
        <div className="page-title">
          <div>
            <h1>此页未能加载</h1>
            <p>请重新加载当前页面。如果网络不稳定，也可以保存单文件版继续学习。</p>
          </div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={() => location.reload()}>
            重新加载
          </button>
          <a
            className="btn"
            href={location.pathname + '#home'}
            onClick={(e) => {
              e.preventDefault()
              location.hash = 'home'
              location.reload()
            }}
          >
            返回首页
          </a>
          {location.protocol !== 'file:' && (
            <a className="btn" download="geometry-atlas.html" href="./geometry-atlas.html">
              下载离线版
            </a>
          )}
        </div>
      </main>
    )
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CourseBoundary>
      <App />
    </CourseBoundary>
  </React.StrictMode>,
)
