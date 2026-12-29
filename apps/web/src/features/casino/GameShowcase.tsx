import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { GameArtwork } from '@/features/catalog/components/GameArtwork'
import { useGames, type GameSummary } from '@/features/catalog/queries'
import { themeOf } from '@/games/themes'
import { Skeleton } from '@/shared/ui/Skeleton'
import { MAIN_GAMES } from './mainGames'

/**
 * The main games, by weight (owner, 2026-12-29: Blot is the product, then Poker, then Durak): the first is one large
 * card, the others stand beside it — under it on phones, side by side, so all three are on the first screens. Each is
 * a single link with its art, its TOP place and a Play button. Names and descriptions come from the catalog.
 */
export function GameShowcase() {
  const games = useGames()
  const grid = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[1.7fr_1fr]'

  if (games.isPending) {
    return (
      <div className={grid}>
        <Skeleton className="col-span-2 h-72 rounded-3xl lg:col-span-1 lg:row-span-2 lg:h-[30rem]" />
        <Skeleton className="h-52 rounded-3xl lg:h-auto" />
        <Skeleton className="h-52 rounded-3xl lg:h-auto" />
      </div>
    )
  }
  const list = games.data ?? []
  const main = MAIN_GAMES.map((slug) => list.find((g) => g.slug === slug)).filter(
    (g) => g !== undefined,
  )

  return (
    <ul className={grid}>
      {main.map((game, i) => (
        <li
          key={game.slug}
          className={`flex motion-safe:animate-rise ${i === 0 ? 'col-span-2 lg:col-span-1 lg:row-span-2' : ''}`}
          style={{ animationDelay: `${60 + i * 90}ms` }}
        >
          <MainGameCard game={game} place={i + 1} lead={i === 0} />
        </li>
      ))}
    </ul>
  )
}

function MainGameCard({ game, place, lead }: { game: GameSummary; place: number; lead: boolean }) {
  const { t } = useTranslation()
  const theme = themeOf(game.slug)

  return (
    <Link
      to={`/games/${game.slug}`}
      className="group hover-shine relative flex w-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-night-800 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.85)] transition duration-300 hover:border-gold/60 hover:shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9),0_0_0_1px_rgb(245_192_79/0.35),0_0_48px_-8px_rgb(245_192_79/0.4)] focus-visible:outline-2 focus-visible:outline-accent-text motion-safe:hover:scale-[1.01]"
    >
      {theme ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-cover opacity-35 transition-transform duration-[2500ms] ease-out group-hover:scale-110"
          style={{
            backgroundImage: `${theme.overlay}, url(${JSON.stringify(theme.image)})`,
            backgroundPosition: 'center',
          }}
        />
      ) : null}
      <span className="relative block min-h-0 flex-1 overflow-hidden">
        <GameArtwork
          game={game}
          className={`w-full transition duration-500 ease-soft motion-safe:group-hover:scale-[1.04] ${
            lead
              ? 'aspect-[16/9] sm:aspect-[21/9] lg:aspect-auto lg:h-full lg:min-h-80'
              : 'aspect-[4/3] sm:aspect-[21/9] lg:h-full lg:min-h-32'
          }`}
        />
        {/* The art fades into the words under it. */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-night-800 to-transparent"
        />
        <span className="top-badge absolute top-3 left-3 z-10 inline-flex items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-black tracking-widest text-[#2a1b0c] uppercase shadow-[0_4px_14px_rgb(0_0_0/0.5)]">
          {t('casino.top', { n: place })}
        </span>
      </span>
      <span
        className={`relative flex flex-col bg-night-800 ${
          lead
            ? 'gap-3 p-4 pt-1 sm:flex-row sm:items-center sm:gap-6 sm:p-5 sm:pt-2'
            : 'gap-2.5 p-3 pt-0.5 sm:p-4 sm:pt-1 lg:flex-row lg:items-center'
        }`}
      >
        <span className="min-w-0 flex-1">
          <span
            className={`block font-display font-bold text-fg ${lead ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}
          >
            {game.name}
          </span>
          {lead ? (
            <span className="mt-1 line-clamp-2 text-sm text-muted">{game.description}</span>
          ) : null}
        </span>
        <span
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold transition group-hover:brightness-110 ${
            lead
              ? 'min-h-12 bg-(image:--btn-gold) px-7 text-base text-(--btn-gold-ink) shadow-(--btn-gold-shadow)'
              : 'min-h-11 border border-gold/45 bg-gold/10 px-4 text-sm text-gold-light'
          }`}
        >
          {lead ? t('casino.playGame', { game: game.name }) : t('casino.play')}
          {/* The small cards say just "Play" on screen; the whole link is still named by its game. */}
          {lead ? null : <span className="sr-only">{game.name}</span>}
        </span>
      </span>
    </Link>
  )
}
