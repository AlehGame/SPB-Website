import { useCallback, useState } from 'react'
import { useUploadedImage } from '../../hooks/useUploadedImage'
import { ACCEPT_ATTRIBUTE } from '../../lib/imageFormats'
import {
  calcQuote,
  formatArea,
  formatHours,
  formatMeters,
  formatPrice,
  formatPriceRange,
  formatTierPrice,
  HEIGHT_RANGE,
  MIN_ORDER,
  PRICE_TIERS,
  WIDTH_RANGE,
} from '../../lib/pricing'
import { Button } from '../ui/Button'
import { buttonClass } from '../ui/buttonClass'
import { RangeSlider } from '../ui/RangeSlider'
import { Toast } from '../ui/Toast'
import { UploadIcon } from '../ui/UploadIcon'
import { WallPreview } from '../ui/WallPreview'

export function Calculator() {
  const [width, setWidth] = useState(2.5)
  const [height, setHeight] = useState(2.7)
  const [error, setError] = useState<string | null>(null)
  const closeError = useCallback(() => setError(null), [])
  const wall = useUploadedImage(setError)
  const print = useUploadedImage(setError)

  const quote = calcQuote(width, height)
  const { total, price } = quote
  const isRange = !total || total.from !== total.to
  const headline = total ? formatPriceRange(total.from, total.to) : 'Индивидуальный расчет'
  const details =
    price.kind === 'fixed'
      ? 'Минимальный выезд'
      : price.kind === 'perM2'
        ? `${formatArea(quote.area)} x ${formatTierPrice(price)}`
        : formatArea(quote.area)

  return (
    <section id="prices" className="flex min-h-svh w-full items-center bg-bg-1 py-22 md:py-section">
      <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-block px-page">
        <div className="flex flex-col justify-between gap-gap-lg lg:flex-row lg:items-end">
          <h2 className="max-w-[7.3em] text-hero leading-none font-extrabold text-black">Примерьте на своей стене</h2>
          <p className="max-w-101.25 text-base text-body">
            Загрузите фото стены и изображение для печати, затем перетащите изображение на нужное место.
            Задайте размеры для расчёта цены и времени печати.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-gap lg:grid-cols-[minmax(0,1fr)_calc(var(--spacing)*96)]">
          <WallPreview width={width} height={height} wall={wall.image} print={print.image} />

          {/* Калькулятор */}
          <div className="flex flex-col gap-6 rounded-card bg-white px-4 py-6 md:p-6">
            <div className="flex flex-col gap-3">
              <RangeSlider
                label="Ширина"
                valueText={formatMeters(width)}
                {...WIDTH_RANGE}
                value={width}
                onChange={setWidth}
              />
              <RangeSlider
                label="Высота (до 4,8 м / за проход)"
                valueText={formatMeters(height)}
                {...HEIGHT_RANGE}
                value={height}
                onChange={setHeight}
              />
            </div>
            <div className="flex flex-col gap-4">
              <p className="text-sm font-bold text-black">Загрузите фото стены и изображение</p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { label: 'Фото стены', image: wall },
                  { label: 'Фото для печати', image: print },
                ].map(({ label, image }) => (
                  <div key={label} className="contents">
                    <input
                      ref={image.inputRef}
                      type="file"
                      accept={`${ACCEPT_ATTRIBUTE},.png,.webp,.jpeg,.jpg`}
                      className="sr-only"
                      tabIndex={-1}
                      aria-label={label}
                      onChange={image.onChange}
                    />
                    <Button
                      variant="outline"
                      className="px-3"
                      leftIcon={<UploadIcon />}
                      aria-pressed={image.image !== null}
                      onClick={image.open}
                    >
                      {label}
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-center text-xs font-medium text-body">
                PNG, WebP, JPEG, JPG. Прозрачность PNG и WebP сохраняется.
              </p>
            </div>
            <div className="flex flex-col gap-1 rounded-card bg-black px-4 pt-3 pb-4.25 text-white" aria-live="polite">
              <p className="text-sm leading-6 font-medium">Ориентировочно</p>
              <p className={`${isRange ? 'text-2xl' : 'text-3xl'} leading-tight font-bold`}>{headline}</p>
              <p className="flex flex-wrap items-center gap-x-3 text-xs leading-3.5">
                <span>{details}</span>
                <span aria-hidden>•</span>
                <span>Печать: {formatHours(quote.hoursMin, quote.hoursMax)}</span>
              </p>
            </div>
            <ul className="flex flex-col gap-3 text-xs leading-4 text-black">
              {PRICE_TIERS.map((tier) => (
                <li key={tier.label} className="grid grid-cols-[calc(var(--u)*97)_1fr_auto] items-center">
                  <span>{tier.label}</span>
                  {/* Линии одной толщины в целых пикселях, иначе при дробном масштабе они рендерятся по-разному */}
                  {tier.bar ? (
                    <span
                      aria-hidden
                      className="h-[4px] rounded-full bg-black"
                      style={{ width: `calc(var(--u) * ${tier.bar})` }}
                    />
                  ) : (
                    <span aria-hidden className="dots h-[4px] w-[calc(var(--u)*132)]" />
                  )}
                  <span>{formatTierPrice(tier.price)}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-4">
              <p className="text-xs text-body">
                Минимальный заказ: <b className="font-bold text-black">От {formatPrice(MIN_ORDER)}</b>
              </p>
              <a href="#contacts" className={`${buttonClass('fill')} w-full`}>
                Отправить расчет
              </a>
            </div>{' '}
          </div>
        </div>
      </div>
      {error && <Toast message={error} onClose={closeError} />}
    </section>
  )
}
