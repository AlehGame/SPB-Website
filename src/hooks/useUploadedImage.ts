import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { ACCEPTED_IMAGE_TYPES } from '../lib/imageFormats'

export interface UploadedImage {
  url: string
  aspectRatio: number
}

// Выбор изображения пользователем: превью через object URL (файл никуда не отправляется).
// Если формат не подходит, вызывается onReject с текстом ошибки.
export function useUploadedImage(onReject: (message: string) => void) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [image, setImage] = useState<UploadedImage | null>(null)
  const selection = useRef(0)

  // Освобождаем предыдущий object URL при замене файла и при размонтировании
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.url)
  }, [image])
  useEffect(() => () => { selection.current += 1 }, [])

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // чтобы можно было выбрать тот же файл повторно
    if (!file) return

    const request = ++selection.current
    const supported = file.type
      ? ACCEPTED_IMAGE_TYPES.includes(file.type)
      : /\.(png|jpe?g|webp)$/i.test(file.name)
    if (!supported) {
      onReject(`Формат файла «${file.name}» не поддерживается. Загрузите PNG, WebP, JPEG или JPG.`)
      return
    }

    const url = URL.createObjectURL(file)
    const preview = new Image()
    preview.src = url
    try {
      await preview.decode()
      if (request === selection.current) {
        setImage({ url, aspectRatio: preview.naturalWidth / preview.naturalHeight })
        return
      }
    } catch {
      if (request === selection.current) onReject(`Не удалось открыть изображение «${file.name}».`)
    }
    URL.revokeObjectURL(url)
  }

  return { image, inputRef, onChange, open: () => inputRef.current?.click() }
}
