import { useTranslation } from 'react-i18next'
import { Segmented } from '@/components/ui/Chip'
import { DropdownButton } from '@/components/ui/Menu'
import { Switch } from '@/components/ui/Switch'
import { useLayout } from '@/hooks/useLayout'
import { cn, searchShortcut } from '@/lib/utils'
import { usePreferences, type Density, type ProjectView, type StartPage, type TimeFormat } from '@/stores/preferences'
import { useTheme, type ThemePreference } from '@/stores/theme'
import { useUi, type SidebarMode } from '@/stores/ui'

/** Impostazioni › Aspetto: tema, densità, pagina iniziale, vista progetti, formato orari, barra laterale e trasparenza. */
export function AppearanceSection() {
  const { t } = useTranslation()
  const phone = useLayout() === 'phone'
  const theme = useTheme((s) => s.preference)
  const setTheme = useTheme((s) => s.setPreference)
  const prefs = usePreferences()
  const sidebar = useUi((s) => s.sidebar)
  const setSidebar = useUi((s) => s.setSidebar)

  const themes: [ThemePreference, string, string][] = [
    ['light', t('settings.themeLight'), 'linear-gradient(135deg,#F3F5FA,#E3E8F5)'],
    ['dark', t('settings.themeDark'), 'linear-gradient(135deg,#151922,#07090E)'],
    ['system', phone ? t('settings.themeSystemShort') : t('settings.themeSystem'), 'linear-gradient(135deg,#F3F5FA 50%,#07090E 50%)'],
  ]
  const starts: [StartPage, string][] = [['overview', t('nav.overview')], ['dependabot', t('nav.dependabot')], ['board', t('nav.board')]]
  const row = (title: string, hint: string | null, control: React.ReactNode) => (
    <div className="item" style={{ cursor: 'default', flexWrap: 'wrap' }}>
      <div className="col grow">
        <span className="b">{title}</span>
        {hint ? <span className="muted sm">{hint}</span> : null}
      </div>
      {control}
    </div>
  )

  return (
    <>
      <div className="card pad-l col" style={{ gap: 16 }}>
        <h3 className="md">{t('settings.theme')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 12 }}>
          {themes.map(([value, label, bg]) => (
            <button key={value} type="button" className={cn('theme-card', theme === value && 'on')} aria-pressed={theme === value} onClick={() => setTheme(value)}>
              <div className="mini" style={{ background: bg }} />
              <span className="b">{label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card list gi">
        {row(t('settings.density'), t('settings.densityHint'), (
          <Segmented<Density> full={false} value={prefs.density} onChange={(v) => prefs.set({ density: v })} options={[{ value: 'comfortable', label: t('settings.densityComfortable') }, { value: 'compact', label: t('settings.densityCompact') }]} />
        ))}
        {row(t('settings.startPage'), null, (
          <DropdownButton label={starts.find((s) => s[0] === prefs.startPage)![1]} items={starts.map(([v, l]) => ({ label: l, on: prefs.startPage === v, onSelect: () => prefs.set({ startPage: v }) }))} />
        ))}
        {row(t('settings.projectView'), null, (
          <Segmented<ProjectView> full={false} value={prefs.projectView} onChange={(v) => prefs.set({ projectView: v })} options={[{ value: 'grid', label: t('settings.viewGrid') }, { value: 'list', label: t('settings.viewList') }]} />
        ))}
        {row(t('settings.timeFormat'), null, (
          <Segmented<TimeFormat> full={false} value={prefs.timeFormat} onChange={(v) => prefs.set({ timeFormat: v })} options={[{ value: 'relative', label: t('settings.timeRelative') }, { value: 'absolute', label: t('settings.timeAbsolute') }]} />
        ))}
        {phone
          ? null
          : row(t('settings.sidebar'), t('settings.sidebarHint', { key: searchShortcut.startsWith('⌘') ? '⌘\\' : 'Ctrl \\' }), (
              <Segmented<SidebarMode> full={false} value={sidebar} onChange={setSidebar} options={[{ value: 'full', label: t('settings.sidebarFull') }, { value: 'rail', label: t('settings.sidebarRail') }, { value: 'hidden', label: t('settings.sidebarHidden') }]} />
            ))}
        {row(t('settings.reduceGlass'), t('settings.reduceGlassHint'), (
          <Switch checked={prefs.reduceGlass} onCheckedChange={(v) => prefs.set({ reduceGlass: v })} label={t('settings.reduceGlass')} />
        ))}
      </div>
    </>
  )
}
