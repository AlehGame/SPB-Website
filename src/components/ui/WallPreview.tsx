import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import type { UploadedImage } from '../../hooks/useUploadedImage'

// Шаг сдвига изображения стрелками, доля свободного места
const KEY_STEP = 0.05

// Область визуализатора условно показывает стену 10 × 3 м (независимо от диапазона ползунков):
// изображение занимает ту же долю области, что выбранный размер — от стены. Больше стены — на всю область.
const REFERENCE_WALL = { width: 10, height: 3 }

const clamp = (value: number) => Math.min(1, Math.max(0, value))

interface WallPreviewProps {
  width: number
  height: number
  wall: UploadedImage | null
  print: UploadedImage | null
}

interface Drag {
  startX: number
  startY: number
  from: { x: number; y: number }
}

export function WallPreview({ width, height, wall, print }: WallPreviewProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [dragging, setDragging] = useState(false)
  // Положение слоя: доля свободного места в области (0 — слева/сверху, 1 — справа/снизу)
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 })

  const wallRatio = wall?.aspectRatio ?? 792 / 640
  const maxWidth = clamp(width / REFERENCE_WALL.width)
  const maxHeight = clamp(height / REFERENCE_WALL.height)
  // Рамка перетаскивания совпадает с изображением для печати.
  const relativeRatio = print ? print.aspectRatio / wallRatio : maxWidth / maxHeight
  const scaleX = Math.min(maxWidth, maxHeight * relativeRatio)
  const scaleY = Math.min(maxHeight, maxWidth / relativeRatio)
  const movable = scaleX < 1 || scaleY < 1

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!movable || drag.current || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { startX: event.clientX, startY: event.clientY, from: position }
    setDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    const area = areaRef.current
    if (!start || !area) return
    const rect = area.getBoundingClientRect()
    const freeX = rect.width * (1 - scaleX)
    const freeY = rect.height * (1 - scaleY)
    setPosition({
      x: freeX > 0 ? clamp(start.from.x + (event.clientX - start.startX) / freeX) : start.from.x,
      y: freeY > 0 ? clamp(start.from.y + (event.clientY - start.startY) / freeY) : start.from.y,
    })
  }

  const endDrag = () => {
    drag.current = null
    setDragging(false)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (!step || !movable) return
    event.preventDefault()
    setPosition(({ x, y }) => ({ x: clamp(x + step[0] * KEY_STEP), y: clamp(y + step[1] * KEY_STEP) }))
  }

  return (
    <div className="relative overflow-hidden rounded-card bg-white max-md:aspect-[361/291] md:aspect-[792/640] lg:aspect-auto">
      <div className="absolute inset-0 grid place-items-center [container-type:size]">
        <div
          ref={areaRef}
          className="relative bg-bg-1"
          style={{ width: `min(100cqw, calc(100cqh * ${wallRatio}))`, aspectRatio: wallRatio }}
        >
          {wall && (
            <img
              src={wall.url}
              alt="Фото вашей стены"
              className="absolute inset-0 size-full object-contain select-none"
              draggable={false}
            />
          )}
          <div
            role="group"
            tabIndex={movable ? 0 : -1}
            aria-label="Изображение для печати: перетащите или сдвиньте стрелками"
            className={`absolute outline-offset-2 focus-visible:outline-2 focus-visible:outline-black ${
              movable ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : ''
            } ${dragging ? '' : 'transition-[width,height,left,top] duration-150 ease-out'}`}
            style={{
              width: `${scaleX * 100}%`,
              height: `${scaleY * 100}%`,
              left: `${position.x * (1 - scaleX) * 100}%`,
              top: `${position.y * (1 - scaleY) * 100}%`,
              // На телефоне жест по слою двигает его; когда двигать нечего, страница скроллится как обычно
              touchAction: movable ? 'none' : 'auto',
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onKeyDown={onKeyDown}
          >
            {print ? (
              <img
                src={print.url}
                alt="Изображение для печати"
                className="size-full object-contain select-none"
                draggable={false}
              />
            ) : (
              <div className="flex size-full items-center justify-center border border-dashed border-line bg-bg-2/80 p-2 text-center text-sm text-body">
                Изображение для печати
              </div>
            )}
          </div>
        </div>
      </div>
      {print && movable && (
        <p className="pointer-events-none absolute inset-x-2 bottom-2 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-center text-xs text-white">
          Перетащите изображение, чтобы выбрать место
        </p>
      )}
    </div>
  )
}
