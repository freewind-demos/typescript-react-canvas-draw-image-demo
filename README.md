# Canvas 2D：`drawImage` 绘制本地图片

## 简介

这个 Demo 用 **Vite + React + TypeScript** 演示：把一张事先从网上下载、放在项目 `public/` 目录下的 JPEG，通过 `HTMLImageElement` 加载后，用 **`CanvasRenderingContext2D.drawImage`** 画到 `<canvas>` 上。适合对照 MDN 理解「图片 → 画布」的最小闭环。

## 快速开始

### 环境要求

- Node.js 18+（建议 LTS）
- [pnpm](https://pnpm.io/) 9+

### 运行

```bash
pnpm install
pnpm dev
```

浏览器打开终端里提示的本地地址即可。

生产构建：

```bash
pnpm build
pnpm preview
```

### 本地图片从哪来

仓库里已包含 `public/demo-photo.jpg`（示例用图）。若要自己换一张，可把任意图片放到 `public/`，并把代码里的路径改成对应文件名。

若要从网上重新拉取当前示例图（固定尺寸 600×400，来源 [Lorem Picsum](https://picsum.photos/)）：

```bash
mkdir -p public
curl -fsSL -o public/demo-photo.jpg "https://picsum.photos/id/292/600/400"
```

## 概念讲解

### 第一部分：为什么图片放在 `public/`

Vite 会把 `public/` 下的文件原样复制到构建产物根目录，开发时也能通过 **站点根路径** 访问。例如 `public/demo-photo.jpg` 对应 URL `/demo-photo.jpg`，在代码里写：

```ts
const LOCAL_IMAGE = '/demo-photo.jpg'
```

这与 `import url from './x.png'` 不同：后者由打包器处理哈希与路径；前者适合「固定文件名、当静态资源」的场景，和原生 `new Image()`、`img.src = '...'` 的写法一致。

### 第二部分：`drawImage` 在做什么

`drawImage` 有多种重载。这里用最常见的一种：把整张图贴到画布从 `(0, 0)` 开始的区域，并把画布像素尺寸设为与图片一致：

```ts
canvas.width = img.naturalWidth
canvas.height = img.naturalHeight
ctx.drawImage(img, 0, 0)
```

`naturalWidth` / `naturalHeight` 是图片文件本身的像素尺寸。设置 `canvas.width` / `canvas.height` 会重置画布内容并决定位图分辨率；再用 CSS（如 `width: 100%`）缩放显示，不会增加像素，只是放大缩小显示。

### 第三部分：在 React 里何时画图

必须在浏览器已经创建好 `<canvas>` 节点、且图片已解码完成后再调用 `drawImage`。典型写法是：

- 用 `useRef` 拿到 `HTMLCanvasElement`
- 在 `useEffect` 里 `new Image()`，在 `onload` 里取 `getContext('2d')` 并绘制
- 在 `useEffect` 的清理函数里设 `cancelled = true`，避免 Strict Mode 双调用或卸载后仍回调

### 第四部分：其它 `drawImage` 形式（本仓库未演示，可自学）

你还可以把大图的一部分裁切后画到画布上，或指定在画布上的显示宽高，例如九参数形式大致为：源矩形 `(sx, sy, sw, sh)` 映射到目标矩形 `(dx, dy, dw, dh)`。详见 [MDN drawImage](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/drawImage)。

## 完整示例

下面是与本仓库行为一致的组件核心逻辑（省略了页面文案与样式类名，便于阅读）。

```tsx
import { useEffect, useRef, useState } from 'react'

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
      ctx.drawImage(img, 0, 0)

      setStatus('ok')
      setMessage(`${w}×${h} 像素`)
    }

    img.onerror = () => {
      if (cancelled) return
      setStatus('error')
      setMessage('图片加载失败')
    }

    img.src = LOCAL_IMAGE

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div>
      <p>{status === 'loading' && '正在加载…'}</p>
      <canvas ref={canvasRef} />
    </div>
  )
}
```

逐段说明：

- `LOCAL_IMAGE` 使用以 `/` 开头的路径，指向 `public` 里的静态文件。
- `useEffect` 依赖项为 `[]`，只在挂载后执行一次加载与绘制逻辑。
- `cancelled` 防止组件卸载后仍执行 `setState`。
- `canvas.width` / `height` 使用图片自然尺寸，保证一一像素绘制，不拉伸模糊。
- `drawImage(img, 0, 0)` 将图像左上角对齐画布 `(0,0)`。

## 注意事项

- 若需要从画布 **读取跨域图片的像素**（如 `getImageData`），图片必须带 CORS 头，并设置 `img.crossOrigin = 'anonymous'`，且服务器允许跨域。本 Demo 仅绘制同源 `public` 文件，不涉及该问题。
- 开发环境下 React 18 Strict Mode 会重复挂载，使用 `cancelled` 标志可避免重复回调导致的状态错乱。

## 完整讲解（中文）

这个 Demo 要解决的事情其实就一件：**让网页里的一块画布，显示出你磁盘（项目）里的一张图**。

浏览器里不能直接把「文件路径」塞给画布。正确路径是：先有一个可用的 **`Image` 对象**（或 `HTMLImageElement`），等它加载完成，再交给画布的 **`drawImage`**。`Image` 的 `src` 可以指向我们放在 `public` 里的文件，这样地址简单、也和打包结果一致。

**`public` 是干什么的？** 你可以把它理解成「网站根目录的静态文件夹」。里面的 `demo-photo.jpg` 在运行时就是 `/demo-photo.jpg`。Vite 不会对它改名或加哈希，所以适合放示例图、`favicon` 这类资源。

**画布大小怎么定？** `<canvas>` 有两个概念容易混：一个是标签上的 `width` / `height` 属性（位图像素宽高），一个是 CSS 里的宽高（页面上的显示大小）。这里我们把位图设成和图片一样大，再用 CSS 让画布在窄屏上缩宽，这样放大缩小时只是显示缩放，逻辑上仍是「一张图铺满画布」。

**为什么写在 `useEffect` 里？** React 渲染只负责把 DOM（这里是 canvas 节点）放到页面上；真正画图要等 DOM 存在，并且图片异步加载完。`useEffect` 在浏览器完成布局之后执行，正好用来绑 `img.onload`，避免还没节点就画图、或图还没来就 `drawImage`。

**`cancelled` 是干什么的？** 在开发模式，React 可能会严格地多次挂载、卸载组件来帮你发现副作用问题。如果第一次加载的 `onload` 晚于卸载才触发，不检查「是否已取消」就可能对已卸载组件 `setState`，产生警告。用布尔标记关掉后续逻辑，是常见写法。

看完以上段落，再对照仓库里的 `src/App.tsx` 读一遍，就能把「静态图片 → Image → Canvas」这条链路串起来。若你要做裁剪、缩放或贴多张小图，只需要换用 `drawImage` 的其它参数形式即可，加载图片这一段不用变。
