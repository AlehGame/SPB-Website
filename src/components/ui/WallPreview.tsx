import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import type { UploadedImage } from '../../hooks/useUploadedImage'

// Шаг сдвига изображения стрелками, доля свободного места
const KEY_STEP = 0.05

const clamp = (value: number) => Math.min(1, Math.max(0, value))

interface WallPreviewProps {
  wallRatio?: number
  printScale: { x: number; y: number } | null
  wall: UploadedImage | null
  print: UploadedImage | null
}

interface Drag {
  pointerId: number
  startX: number
  startY: number
  from: { x: number; y: number }
}

export function WallPreview({ wallRatio, printScale, wall, print }: WallPreviewProps) {
  const areaRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [dragging, setDragging] = useState(false)
  // Положение слоя: доля свободного места в области (0 — слева/сверху, 1 — справа/снизу)
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 })

  // Фото остаётся целиком, а его края задают границы измеренной стены.
  const aspectRatio = wall?.aspectRatio ?? wallRatio
  const scaleX = printScale?.x ?? 0
  const scaleY = printScale?.y ?? 0
  const showPrint = Boolean(print && printScale)
  const movable = showPrint && (scaleX < 1 || scaleY < 1)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!movable || drag.current || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, from: position }
    setDragging(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    const area = areaRef.current
    if (!start || start.pointerId !== event.pointerId || !area) return
    const rect = area.getBoundingClientRect()
    const freeX = rect.width * (1 - scaleX)
    const freeY = rect.height * (1 - scaleY)
    setPosition({
      x: freeX > 0 ? clamp(start.from.x + (event.clientX - start.startX) / freeX) : start.from.x,
      y: freeY > 0 ? clamp(start.from.y + (event.clientY - start.startY) / freeY) : start.from.y,
    })
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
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
      <div className="absolute inset-3 grid place-items-center overflow-hidden rounded-2xl bg-bg-1 [container-type:size] md:inset-4">
        <div
          ref={areaRef}
          className="relative bg-bg-1"
          style={aspectRatio ? {
            width: `min(100cqw, calc(100cqh * ${aspectRatio}))`,
            aspectRatio,
          } : undefined}
        >
          {wall && (
            <img
              src={wall.url}
              alt="Фото вашей стены"
              className="absolute inset-0 size-full object-contain select-none"
              draggable={false}
            />
          )}
          {print && printScale && (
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
              <img
                src={print.url}
                alt="Изображение для печати"
                className="size-full object-contain select-none"
                draggable={false}
              />
            </div>
          )}
        </div>
      </div>
      {movable && (
        <p className="pointer-events-none absolute inset-x-4 bottom-4 mx-auto w-fit rounded-full bg-black/70 px-3 py-1 text-center text-xs text-white md:bottom-5">
          Перетащите изображение, чтобы выбрать место
        </p>
      )}
    </div>
  )
}
