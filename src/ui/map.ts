import type { Race } from '../physics/race.ts'
import { Frame } from '../world/track.ts'

export function minimap(canvas: HTMLCanvasElement, race: Race) {
  canvas.width = 420
  canvas.height = 420
  const ctx = canvas.getContext('2d')!
  const route = new Path2D(), pose = new Frame()
  const x = (n: number) => 198 + .537 * n, y = (n: number) => 186 + .537 * n
  for (let i = 0; i < race.track.nodes.length; i += 6) {
    const { point } = race.track.nodes[i]
    route.lineTo(x(point.x), y(point.z))
  }
  route.closePath()
  ctx.lineJoin = 'round'
  return () => {
    ctx.clearRect(0, 0, 420, 420)
    ctx.strokeStyle = '#0a1127be'
    ctx.lineWidth = 22
    ctx.stroke(route)
    ctx.lineWidth = 9.5
    ctx.strokeStyle = '#ffffffce'
    ctx.stroke(route)
    ctx.fillStyle = '#ffc275'
    ctx.fillRect(x(-275) - 15, y(90), 30, 7)
    for (let i = race.field.length - 1; i >= 0; i--) {
      const car = race.field[i]
      const { point, dir } = race.track.frame(car.distance, pose)
      ctx.save()
      ctx.translate(x(point.x), y(point.z))
      ctx.fillStyle = i ? '#45d8ff' : '#ff5a18'
      ctx.strokeStyle = i ? '#122445' : '#fffbef'
      ctx.lineWidth = i ? 3 : 4
      ctx.beginPath()
      if (i) ctx.arc(0, 0, 9.4, 0, 2 * Math.PI)
      else {
        ctx.rotate(Math.atan2(dir.x, -dir.z))
        ctx.moveTo(0, -24)
        ctx.lineTo(17, 16)
        ctx.lineTo(0, 10)
        ctx.lineTo(-17, 16)
        ctx.closePath()
      }
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }
}
