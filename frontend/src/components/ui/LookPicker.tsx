import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Icon } from './Icon'
import { cn } from '@/lib/utils'
import { GROUP_COLORS, LABEL_ICONS, type GroupColor, type LabelIconName } from '@/types/api'

/** Scelta di colore e icona condivisa da ruoli e tag: otto colori e una riga di icone, espandibile. */
export function LookPicker({ color, icon, onColor, onIcon }: { color: GroupColor; icon: LabelIconName; onColor: (c: GroupColor) => void; onIcon: (i: LabelIconName) => void }) {
  const { t } = useTranslation()
  const [all, setAll] = useState(false)
  const list = all ? [...LABEL_ICONS] : [icon, ...LABEL_ICONS.filter((i) => i !== icon)]
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('settings.color')}</span>
        <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-label={t('settings.color')}>
          {GROUP_COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={c === color} className={cn('swatch', `pc-${c}`, c === color && 'on')} aria-label={t('colors.label', { name: t(`colors.${c}`) })} title={t(`colors.${c}`)} onClick={() => onColor(c)}>
              {c === color ? <Icon name="check" size="s" /> : null}
            </button>
          ))}
        </div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <span className="label" style={{ margin: 0 }}>{t('settings.icon')}</span>
        <div className={cn('iconpick', all && 'open')} role="radiogroup" aria-label={t('settings.icon')}>
          {list.map((i) => (
            <button key={i} type="button" role="radio" aria-checked={icon === i} className={cn('ltile', `pc-${color}`, icon === i ? 'on' : 'off')} aria-label={t('settings.iconNamed', { name: i })} title={i} onClick={() => onIcon(i)}>
              <Icon name={i} size="s" />
            </button>
          ))}
        </div>
        <Button size="sm" variant="ghost" className="acc" style={{ alignSelf: 'flex-start' }} aria-expanded={all} onClick={() => setAll(!all)}>
          <Icon name={all ? 'up' : 'down'} size="s" />
          {all ? t('settings.showLess') : t('settings.showAllIcons', { count: LABEL_ICONS.length })}
        </Button>
      </div>
    </div>
  )
}
