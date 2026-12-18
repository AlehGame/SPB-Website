import { useCallback, useState } from 'react'
import { useUploadedImage } from '../../hooks/useUploadedImage'
import { ACCEPT_ATTRIBUTE } from '../../lib/imageFormats'
import {
  calcQuote,
  formatArea,
  formatHours,
  formatPrice,
  formatPriceRange,
  formatTierPrice,
  MIN_ORDER,
  PRICE_TIERS,
} from '../../lib/pricing'
import { Button } from '../ui/Button'
import { buttonClass } from '../ui/buttonClass'
import { Toast } from '../ui/Toast'
import { UploadIcon } from '../ui/UploadIcon'
import { WallPreview } from '../ui/WallPreview'

function parseMeters(value: string) {
  const decimal = value.trim().replace(',', '.')
  if (!/^\d*\.?\d+$/.test(decimal)) return 0
  const meters = Number(decimal)
  return Number.isFinite(meters) ? meters : 0
}

interface DimensionFieldsProps {
  label: string
  value: { width: string; height: string }
  onChange: (value: { width: string; height: string }) => void
}

function DimensionFields({ label, value, onChange }: DimensionFieldsProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold text-black">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        {(['height', 'width'] as const).map((dimension) => {
          const caption = dimension === 'height' ? 'Высота' : 'Ширина'
          return (
            <label key={dimension} className="flex min-w-0 items-center rounded-full border border-line px-3 focus-within:border-black">
              <span className="sr-only">{label}, {caption.toLowerCase()} в метрах</span>
              {value[dimension] && <span aria-hidden className="mr-1 text-xs text-body">{caption}</span>}
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={value[dimension]}
                placeholder={`${caption}: 0,00 м`}
                onChange={(event) => onChange({ ...value, [dimension]: event.target.value })}
                className="min-w-0 flex-1 bg-transparent py-2.5 font-sans text-sm text-black caret-black outline-none placeholder:text-body focus:text-black"
              />
              {value[dimension] && <span aria-hidden className="ml-1 text-sm text-body">м</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function Calculator() {
  const [wallSize, setWallSize] = useState({ width: '', height: '' })
  const [printSize, setPrintSize] = useState({ width: '', height: '' })
  const [error, setError] = useState<string | null>(null)
  const closeError = useCallback(() => setError(null), [])
  const wall = useUploadedImage(setError)
  const print = useUploadedImage(setError)

  const wallWidth = parseMeters(wallSize.width)
  const wallHeight = parseMeters(wallSize.height)
  const printWidth = parseMeters(printSize.width)
  const printHeight = parseMeters(printSize.height)
  const hasWallSize = wallWidth > 0 && wallHeight > 0
  const printTooLarge = (wallWidth > 0 && printWidth > wallWidth) || (wallHeight > 0 && printHeight > wallHeight)
  const hasPrintSize = printWidth > 0 && printHeight > 0 && Number.isFinite(printWidth * printHeight * 100)
  const quote = hasPrintSize && !printTooLarge ? calcQuote(printWidth, printHeight) : null
  const total = quote?.total
  const price = quote?.price
  const isRange = total && total.from !== total.to
  const headline = total ? formatPriceRange(total.from, total.to) : 'Индивидуальный расчёт'
  const details =
    price?.kind === 'fixed'
      ? 'Минимальный выезд'
      : quote && price?.kind === 'perM2'
        ? `${formatArea(quote.area)} x ${formatTierPrice(price)}`
        : quote && formatArea(quote.area)

  return (
    <section id="prices" className="flex min-h-svh w-full items-center bg-bg-1 py-22 md:py-section">
      <div className="mx-auto flex w-full max-w-[1920px] flex-col gap-block px-page">
        <div className="flex flex-col justify-between gap-gap-lg lg:flex-row lg:items-end">
          <h2 className="max-w-[7.3em] text-hero leading-none font-extrabold text-black">Примерьте на своей стене</h2>
          <p className="max-w-101.25 text-base text-body">
            Загрузите фото стены и рисунок, укажите размеры стены и печати. Перетащите рисунок на нужное место.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-gap lg:grid-cols-[minmax(0,1fr)_calc(var(--spacing)*96)]">
          <WallPreview
            wallRatio={hasWallSize ? wallWidth / wallHeight : undefined}
            printScale={hasWallSize && hasPrintSize && !printTooLarge
              ? { x: printWidth / wallWidth, y: printHeight / wallHeight }
              : null}
            wall={wall.image}
            print={print.image}
          />

          {/* Калькулятор */}
          <div className="flex flex-col gap-6 rounded-card bg-white px-4 py-6 md:p-6">
            <div className="flex flex-col gap-4">
              <p className="text-sm font-bold text-black">Загрузите фото стены и изображение</p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { label: 'Фото стены', image: wall },
                  { label: 'Изображение', image: print },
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
            <DimensionFields label="Размер стены" value={wallSize} onChange={setWallSize} />
            <DimensionFields label="Размер изображения" value={printSize} onChange={setPrintSize} />
            {print.image && hasPrintSize && !hasWallSize && !printTooLarge && (
              <p className="text-sm text-body">Укажите размеры стены, чтобы увидеть примерку.</p>
            )}
            <div className="flex flex-col gap-1 rounded-card bg-black px-4 pt-3 pb-4.25 text-white" aria-live="polite">
              <p className="text-sm leading-6 font-medium">Ориентировочно</p>
              {quote ? (
                <>
                  <p className={`${isRange ? 'text-2xl' : 'text-3xl'} leading-tight font-bold`}>{headline}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-xs leading-3.5">
                    <span>{details}</span>
                    <span aria-hidden>•</span>
                    <span>Печать: {formatHours(quote.hoursMin, quote.hoursMax)}</span>
                  </p>
                </>
              ) : (
                <p className="text-sm">
                  {printTooLarge ? 'Изображение больше стены. Уменьшите размер печати.' : 'Укажите ширину и высоту изображения.'}
                </p>
              )}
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
