import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCurrentUser } from '@/features/auth/hooks'
import { GameIcon } from '@/features/catalog/components/GameArt'
import { FishkaBalance } from '@/features/wallet/components/FishkaBalance'
import { SoundToggle } from '@/features/sound/SoundToggle'
import { BackIcon } from '@/shared/ui/icons'
import { Skeleton } from '@/shared/ui/Skeleton'
import type { Room } from '../api'
import { GroupBadge } from './GroupBadge'

/**
 * The one bar at a table (TASK-048), in place of the site header: the way back, the game and its mode,
 * the group with what the table plays for, whose turn it is (wide screens), and your Fishkas (the chips
 * that fly to the balance aim at it). Without a room yet (loading, an error): the way back and the balance.
 */
export function TableBar({
  room,
  status = null,
  compact = false,
}: {
  room?: Room
  status?: ReactNode
  /** A phone held sideways: the group shows here too (the room drops its row under the bar). */
  compact?: boolean
}) {
  const { t } = useTranslation()
  const { data: user } = useCurrentUser()

  return (
    <header className="sticky top-0 z-20 flex h-header items-center gap-2.5 border-b border-gold/20 bg-emerald-900 px-2.5 max-md:h-14 sm:px-6">
      <Link
        to="/dashboard"
        className="flex size-11 shrink-0 items-center justify-center rounded-control border border-border-strong/50 bg-emerald-800 text-fg transition-colors hover:border-gold-light"
        aria-label={t('nav.back')}
      >
        <BackIcon />
      </Link>
      {room ? (
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className="hidden size-9 shrink-0 items-center justify-center rounded-control bg-gold/15 min-[420px]:flex">
            <GameIcon slug={room.game.slug} name={room.game.name} className="size-5 text-gold" />
          </span>
          {/* From md, with the group badge beside it, the game keeps its name up to half the row: the badge is cut first. */}
          <div className="min-w-0 md:max-w-[50%] md:shrink-0">
            <h1 className="truncate text-base leading-tight font-bold sm:text-lg">
              {room.game.name}
            </h1>
            <p className="truncate text-xs text-muted">
              {/* Phones: what the table plays for, here instead of a row of its own over the table. */}
              {room.group && !compact ? (
                <span className="md:hidden">
                  <GroupBadge room={room} bare />
                </span>
              ) : (
                <span className="md:hidden">{room.mode.name}</span>
              )}
              <span className="max-md:hidden">{room.mode.name}</span>
            </p>
          </div>
          <span className={`ml-1 min-w-0 ${compact ? 'inline-flex' : 'hidden md:inline-flex'}`}>
            <GroupBadge room={room} />
          </span>
        </div>
      ) : (
        <div className="flex-1">
          <Skeleton className="h-5 w-32" />
        </div>
      )}
      {status}
      <SoundToggle className="size-9" />
      {user ? <FishkaBalance key={user.id} /> : null}
    </header>
  )
}
