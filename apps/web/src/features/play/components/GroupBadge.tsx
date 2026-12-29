import { useTranslation } from 'react-i18next'
import type { Room } from '../api'
import { traitsOf } from '@/games/registry'
import { groupColor } from '../groups'

/**
 * A table's group with what it plays for: the bet (stake games), or for chip games what the game says
 * (poker: the blinds; blackjack: the smallest bet).
 */
export function GroupBadge({
  room,
  bare = false,
}: {
  room: Pick<Room, 'group' | 'stake' | 'game'>
  /** Only what the table plays for, as plain text (the phone's table bar, under the game's name). */
  bare?: boolean
}) {
  const { t, i18n } = useTranslation()
  const group = room.group
  if (!group) return null
  const format = (n: number) => n.toLocaleString(i18n.language)
  const terms =
    group.kind === 'chips'
      ? t(traitsOf(room.game.slug).tableTerms ?? 'play.tableBlinds', {
          small: format(Math.max(1, Math.floor(group.min_bet / 2))),
          big: format(group.min_bet),
        })
      : t('play.tableBet', { amount: format(room.stake) })
  if (bare) {
    return (
      <span className="font-semibold whitespace-nowrap text-gold-light tabular-nums">{terms}</span>
    )
  }

  return (
    // On a narrow screen the group's name gives way (truncates); what the table plays for stays whole.
    <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-gold/25 bg-black/30 px-2.5 py-0.5 text-xs font-semibold">
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{ background: groupColor(group) }}
      />
      <span className="truncate">
        {t('play.groupBadge', { group: t(`groups.${group.slug}` as 'groups.beginner') })}
      </span>
      <span className="shrink-0 whitespace-nowrap text-gold-light tabular-nums">· {terms}</span>
    </span>
  )
}
