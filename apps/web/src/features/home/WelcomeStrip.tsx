import { useTranslation } from 'react-i18next'
import type { CurrentUser } from '@/features/auth/api'
import { GiftTiles } from '@/features/gifts/FreeGifts'
import { NightSky } from '@/features/home/NightSky'
import { LevelCard } from '@/features/levels/components/LevelCard'
import { OnlineCounter } from '@/features/presence/OnlineCounter'
import { FishkaIcon } from '@/features/wallet/components/FishkaIcon'
import { openDailyBonus, useDailyBonus } from '@/features/wallet/dailyBonus'
import { formatDate } from '@/shared/lib/dates'
import { Avatar } from '@/shared/ui/Avatar'
import { ButtonLink } from '@/shared/ui/Button'
import { Container } from '@/shared/ui/Container'
import { Skeleton } from '@/shared/ui/Skeleton'

/**
 * The top of the home page for a signed-in player (in place of the guest hero): who you are, your level, a way into
 * the games section, and today's free Fishkas.
 */
export function WelcomeStrip({ user }: { user: CurrentUser }) {
  const { t, i18n } = useTranslation()
  const name = user.profile.display_name ?? user.username
  const memberSince = formatDate(user.created_at, i18n.language, 'long')

  return (
    <>
      {/* A compact welcome strip: who you are, your level (owner: in the banner), and today's free Fishkas. */}
      <section className="relative isolate overflow-hidden border-b border-white/6">
        <NightSky />
        <Container className="py-3 lg:py-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar
                url={user.profile.avatar_url}
                name={name}
                size="md"
                level={user.level}
                frame={user.looks.frame}
              />
              <div className="min-w-0">
                <h1 className="text-gold-gradient font-display text-lg leading-tight font-bold break-words sm:text-xl lg:text-2xl">
                  {t('dashboard.welcome', { name })}
                </h1>
                <p className="truncate text-xs text-muted max-sm:hidden">
                  {t('dashboard.memberSince', { date: memberSince })}
                </p>
              </div>
              {/* On phones the header has no room for it (the balance and the account come first). */}
              <OnlineCounter className="ml-auto shrink-0 sm:hidden" />
            </div>
            <LevelCard compact className="w-full bg-black/25 sm:w-80 lg:w-96" />
            <ButtonLink to="/dashboard" variant="gold" className="shrink-0 max-sm:hidden">
              {t('dashboard.play')}
            </ButtonLink>
          </div>
          <ul className="mt-3 grid grid-cols-3 gap-2" aria-label={t('dashboard.perks')}>
            <DailyBonusTile tileClassName={PERK_TILE} />
            <GiftTiles tileClassName={PERK_TILE} />
          </ul>
        </Container>
      </section>
    </>
  )
}

/** A perk tile in the welcome strip: icon, label and state, all one button. */
const PERK_TILE =
  'flex min-h-14 w-full flex-col items-center gap-1 rounded-2xl border border-gold/30 bg-black/35 px-1.5 py-2 text-center text-fg transition-colors hover:border-gold/70 hover:bg-black/50 aria-disabled:cursor-default aria-disabled:hover:border-gold/30 aria-disabled:hover:bg-black/35 sm:flex-row sm:gap-3 sm:px-3 sm:text-left'

/** Today's daily bonus as a tile: opens the bonus popup (collect, or see the streak). */
function DailyBonusTile({ tileClassName }: { tileClassName: string }) {
  const { t, i18n } = useTranslation()
  const bonus = useDailyBonus()
  if (bonus.isLoading) {
    return (
      <li>
        <Skeleton className="h-14 rounded-2xl" />
      </li>
    )
  }
  if (!bonus.data) return null
  const { claimed, amount } = bonus.data

  return (
    <li>
      <button type="button" className={tileClassName} onClick={openDailyBonus}>
        <FishkaIcon className="size-7 shrink-0" />
        <span className="min-w-0 leading-tight sm:text-left">
          <span className="block text-[11px] font-semibold sm:truncate sm:text-sm">
            {t('daily.title')}
          </span>
          <span
            className={`block text-[11px] sm:truncate sm:text-xs ${claimed ? 'text-muted' : 'font-bold text-gold-light'}`}
          >
            {claimed ? t('daily.collected') : `+${amount.toLocaleString(i18n.language)}`}
          </span>
        </span>
      </button>
    </li>
  )
}
