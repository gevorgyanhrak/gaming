import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ChipPackages } from '@/features/payments/ChipPackages'
import { useTranslation } from 'react-i18next'
import { fetchFishkaHistory, walletHistoryKey, type FishkaTransaction } from '@/features/wallet/api'
import { DailyBonusCard } from '@/features/wallet/components/DailyBonusCard'
import { FishkaIcon } from '@/features/wallet/components/FishkaIcon'
import { useWallet } from '@/features/wallet/hooks'
import { openOutOfFishkas } from '@/features/wallet/outOfFishkas'
import { Button } from '@/shared/ui/Button'
import { Container } from '@/shared/ui/Container'
import { Skeleton } from '@/shared/ui/Skeleton'
import { EmptyState, QueryErrorState } from '@/shared/ui/States'
import { formatDate } from '@/shared/lib/dates'

/** The player's Fishkas: balance, totals, how fees work, and every change (newest first). */
export function WalletPage() {
  const { t, i18n } = useTranslation()
  const wallet = useWallet()
  const [page, setPage] = useState(1)
  const history = useQuery({
    queryKey: [...walletHistoryKey, page],
    queryFn: ({ signal }) => fetchFishkaHistory(page, signal),
  })
  const format = (n: number) => n.toLocaleString(i18n.language)
  // A total with its direction, but a plain 0 when nothing moved.
  const signed = (n: number, sign: string) => (n === 0 ? format(0) : `${sign}${format(n)}`)

  return (
    <Container className="space-y-4 py-4 sm:space-y-6 sm:py-10">
      <title>{t('fishka.walletTitle')}</title>
      <h1 className="text-gold-gradient text-2xl font-extrabold sm:text-3xl">
        {t('fishka.walletTitle')}
      </h1>

      {wallet.isPending ? (
        <Skeleton className="h-36 w-full" />
      ) : wallet.isError ? (
        <QueryErrorState error={wallet.error} onRetry={() => void wallet.refetch()} />
      ) : (
        <section className="club-panel grid grid-cols-2 gap-3 rounded-panel p-4 sm:grid-cols-3 sm:gap-4 sm:p-6">
          <div className="surface-reward col-span-2 flex flex-wrap items-center gap-4 rounded-card p-4 sm:col-span-3 sm:p-5">
            {/* The coin and the number stay side by side on any phone; the number scales with the width. */}
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <FishkaIcon className="size-12 shrink-0 drop-shadow-[0_6px_16px_rgb(245_192_79/0.45)] sm:size-14" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted">{t('fishka.balance')}</p>
                <p className="text-gold-gradient font-display text-[clamp(1.75rem,9vw,2.25rem)] font-bold tabular-nums sm:text-5xl">
                  {format(wallet.data.balance)}
                </p>
              </div>
            </div>
            {wallet.data.refill.available ? (
              <Button variant="gold" className="ml-auto min-h-11" onClick={openOutOfFishkas}>
                {t('fishka.getBonus', {
                  count: wallet.data.refill.amount,
                  amount: format(wallet.data.refill.amount),
                })}
              </Button>
            ) : null}
          </div>
          <Stat
            label={t('fishka.totalEarned')}
            value={signed(wallet.data.total_earned, '+')}
            tone={wallet.data.total_earned ? 'text-success' : ''}
          />
          <Stat
            label={t('fishka.totalSpent')}
            value={signed(wallet.data.total_spent, '−')}
            tone={wallet.data.total_spent ? 'text-danger' : ''}
          />
          {/* The rules, folded: the balance and the history are what people open this page for. */}
          <details className="group col-span-2 text-sm sm:col-span-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-gold-light [&::-webkit-details-marker]:hidden">
              {t('fishka.howItWorks')}
              <span aria-hidden="true" className="transition-transform group-open:rotate-180">
                ▾
              </span>
            </summary>
            <p className="pb-1 text-muted">
              {t('fishka.rules')} {t('fishka.note')}
            </p>
          </details>
        </section>
      )}

      <DailyBonusCard />

      <section className="club-panel rounded-panel p-4 sm:p-6">
        <ChipPackages />
      </section>

      <section aria-labelledby="fishka-history" className="space-y-3">
        <h2 id="fishka-history" className="text-xl font-bold">
          {t('fishka.history')}
        </h2>
        {history.isPending ? (
          <Skeleton className="h-48 w-full" />
        ) : history.isError ? (
          <QueryErrorState error={history.error} onRetry={() => void history.refetch()} />
        ) : history.data.data.length === 0 ? (
          <EmptyState title={t('fishka.historyEmpty')} />
        ) : (
          <>
            <ul
              aria-labelledby="fishka-history"
              className="club-panel divide-y divide-gold/10 rounded-panel"
            >
              {history.data.data.map((entry) => (
                <Entry key={entry.id} entry={entry} />
              ))}
            </ul>
            {history.data.meta.last_page > 1 ? (
              <div className="flex items-center justify-between">
                <Button
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  {t('history.previous')}
                </Button>
                <span className="text-sm text-muted">
                  {t('history.page', { page, total: history.data.meta.last_page })}
                </span>
                <Button
                  variant="secondary"
                  disabled={page >= history.data.meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  {t('history.next')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </Container>
  )
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-2xl bg-black/20 p-3">
      <p className="text-xs font-semibold text-muted sm:tracking-wider sm:uppercase">{label}</p>
      <p className={`text-lg font-bold tabular-nums sm:text-xl ${tone}`}>{value}</p>
    </div>
  )
}

function Entry({ entry }: { entry: FishkaTransaction }) {
  const { t, i18n } = useTranslation()
  const gain = entry.amount > 0
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {t(`fishka.type.${entry.type}`)}
          {entry.day ? ` · ${t('daily.day', { day: entry.day })}` : null}
        </p>
        <p className="text-xs text-muted">
          {formatDate(entry.created_at, i18n.language, 'mediumTime')}
        </p>
      </div>
      <div className="text-right tabular-nums">
        <p className={`font-bold ${gain ? 'text-success' : 'text-danger'}`}>
          {gain ? '+' : '−'}
          {Math.abs(entry.amount).toLocaleString(i18n.language)}
        </p>
        <p className="text-xs text-muted">{entry.balance_after.toLocaleString(i18n.language)}</p>
      </div>
    </li>
  )
}
