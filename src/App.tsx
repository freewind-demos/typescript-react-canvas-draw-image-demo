import { useEffect, useRef, useState } from 'react'
import './App.css'

/** 放在 `public/` 下的静态资源，开发/构建后都以站点根路径访问 */
const LOCAL_IMAGE = '/demo-photo.jpg'

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let cancelled = false
    const img = new Image()
    // 与跨域像素读取无关时不必设 crossOrigin；本地同源文件不需要
    img.onload = () => {
      if (cancelled) return
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setStatus('error')
        setMessage('无法获取 2D 上下文')
        return
      }

      const w = img.naturalWidth
      const h = img.naturalHeight
      canvas.width = w
      canvas.height = h

      // 整图绘制到画布左上角，与画布同尺寸
      ctx.drawImage(img, 0, 0)

      setStatus('ok')
      setMessage(`${w}×${h} 像素`)
    }
    img.onerror = () => {
      if (cancelled) return
      setStatus('error')
      setMessage('图片加载失败，请确认 public/demo-photo.jpg 存在')
    }
    img.src = LOCAL_IMAGE

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="app">
      <header className="header">
        <h1>Canvas drawImage</h1>
        <p className="lede">
          使用 <code>CanvasRenderingContext2D.drawImage</code> 将本地（由网上下载放入{' '}
          <code>public/demo-photo.jpg</code>）的图片绘制到画布上。
        </p>
      </header>

      <section className="panel" aria-live="polite">
        <p className={`status status-${status}`}>
          {status === 'loading' && '正在加载图片…'}
          {status === 'ok' && `已绘制。${message}`}
          {status === 'error' && message}
        </p>
        <canvas
          ref={canvasRef}
          className="canvas"
          role="img"
          aria-label="由 demo-photo.jpg 绘制的内容"
        />
      </section>

      <section className="code-hint">
        <h2>核心代码</h2>
        <pre className="snippet">
          <code>{`const img = new Image()
img.onload = () => {
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  ctx.drawImage(img, 0, 0)
}
img.src = '/demo-photo.jpg'`}</code>
        </pre>
      </section>
    </div>
  )
}
