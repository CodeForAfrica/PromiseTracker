'use client'

import { useEffect, useRef } from 'react'
import type { Ribbon } from './ribbonShader'
import { hexToRgb, RIBBON_FRAGMENT, RIBBON_VERTEX } from './ribbonShader'

/**
 * The animated ribbon behind the homepage hero, from the redesign. It draws at
 * half resolution, stops while off screen, holds one frame for readers who
 * ask for less motion, and leaves the CSS gradient under it showing where
 * WebGL is missing.
 */
export function RibbonGradient({ colours }: { colours: Ribbon }) {
  const ref = useRef<HTMLCanvasElement>(null)
  // A key rather than the array, so a new array with the same colours does not rebuild the program.
  const key = colours.join(',')

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const gl = cv.getContext('webgl', {
      antialias: false,
      alpha: false,
    })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)
      if (!s) return null
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }
    const vs = compile(gl.VERTEX_SHADER, RIBBON_VERTEX)
    const fs = compile(gl.FRAGMENT_SHADER, RIBBON_FRAGMENT)
    const prog = gl.createProgram()
    const release = () => {
      if (vs) gl.deleteShader(vs)
      if (fs) gl.deleteShader(fs)
      if (prog) gl.deleteProgram(prog)
    }
    if (!vs || !fs || !prog) return release()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    // Where the program does not link, the CSS gradient underneath stays.
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return release()
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL's useProgram, not a React hook
    gl.useProgram(prog)
    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const u = (k: string) => gl.getUniformLocation(prog, k)
    key.split(',').forEach((c, i) => {
      gl.uniform3fv(u(`c${i}`), hexToRgb(c))
    })
    const uR = u('r')
    const uT = u('t')
    const uPx = u('px')

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const t0 = performance.now()
    let raf = 0
    let visible = true
    cv.style.opacity = '1'

    const draw = () => {
      const t = still ? 18 : (performance.now() - t0) / 1000
      gl.uniform2f(uR, cv.width, cv.height)
      gl.uniform1f(uT, t)
      gl.uniform1f(uPx, cv.width / Math.max(1, cv.clientWidth))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const frame = () => {
      raf = 0
      if (!visible) return
      draw()
      if (!still) raf = requestAnimationFrame(frame)
    }
    const resize = () => {
      const w = Math.max(2, Math.round(cv.clientWidth * 0.5))
      const h = Math.max(2, Math.round(cv.clientHeight * 0.5))
      if (cv.width !== w || cv.height !== h) {
        cv.width = w
        cv.height = h
        gl.viewport(0, 0, w, h)
      }
      draw()
    }

    const ro = new ResizeObserver(resize)
    ro.observe(cv)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      if (visible && !raf && !still) raf = requestAnimationFrame(frame)
    })
    io.observe(cv)
    resize()

    return () => {
      ro.disconnect()
      io.disconnect()
      cancelAnimationFrame(raf)
      gl.deleteBuffer(buffer)
      release()
      // The context itself is kept: the canvas can only ever have one, and a remount reuses it.
      cv.style.opacity = '0'
    }
  }, [key])

  return (
    <canvas
      ref={ref}
      className="absolute inset-0 -z-10 block size-full opacity-0 transition-opacity duration-500 rtl:-scale-x-100"
    />
  )
}
