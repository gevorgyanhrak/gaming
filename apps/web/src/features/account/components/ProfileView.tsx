import { PlayerAchievements } from '@/features/achievements/PlayerAchievements'
import { RankEmblem } from '@/features/levels/components/RankEmblem'
import { tierOf } from '@/features/levels/ranks'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { badgeLabel } from '@/features/levels/items'
import { countryName } from '@/shared/lib/countries'
import { Avatar } from '@/shared/ui/Avatar'
import type { PublicUser } from '../api'
import { formatDate } from '@/shared/lib/dates'

/** A player's public profile card; `actions` shows owner-only controls. */
export function ProfileView({ user, actions }: { user: PublicUser; actions?: ReactNode }) {
  const { t, i18n } = useTranslation()
  const name = user.display_name ?? user.username
  const date = (iso: string) => formatDate(iso, i18n.language, 'long')

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 sm:p-8">
      <title>{name}</title>
      <div className="flex items-center gap-4 max-sm:flex-wrap sm:gap-6">
        <Avatar
          url={user.avatar_url}
          name={name}
          size="lg"
          level={user.level}
          frame={user.looks.frame}
        />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="truncate text-xl font-bold sm:text-2xl">{name}</h1>
            {/* The player's rank emblem and name (earned by playing). */}
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-light">
              <RankEmblem level={user.level} size={26} />
              {t(`ranks.${tierOf(user.level).key}`)}
            </span>
            {user.looks.badge ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold/15 px-2.5 py-0.5 text-xs font-bold text-gold-light">
                <span aria-hidden="true">★</span>
                {badgeLabel(t, user.looks.badge)}
              </span>
            ) : null}
          </div>
          <p className="text-muted">@{user.username}</p>
          <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted sm:mt-3 sm:text-sm">
            {user.country ? (
              <div className="flex gap-1.5">
                <dt>{t('profile.country')}:</dt>
                <dd className="text-fg">{countryName(user.country, i18n.language)}</dd>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-x-1.5">
              <dt>{t('profile.memberSince')}</dt>
              <dd className="text-fg">{date(user.created_at)}</dd>
            </div>
            {user.last_active_at ? (
              <div className="flex gap-1.5 max-sm:hidden">
                <dt>{t('profile.lastActive')}</dt>
                <dd className="text-fg">{date(user.last_active_at)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {actions ? <div className="max-sm:w-full max-sm:[&>*]:w-full">{actions}</div> : null}
      </div>
      {user.bio ? <p className="mt-4 whitespace-pre-line text-fg/90">{user.bio}</p> : null}
      <PlayerAchievements achievements={user.achievements ?? []} />
    </article>
  )
}
