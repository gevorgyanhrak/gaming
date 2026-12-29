import { useTranslation } from 'react-i18next'
import { useCurrentUser } from '@/features/auth/hooks'
import { GameShowcase } from '@/features/casino/GameShowcase'
import { MAIN_GAMES } from '@/features/casino/mainGames'
import { PromoBanners } from '@/features/casino/PromoBanners'
import { GameGrid } from '@/features/catalog/components/GameGrid'
import { RecentlyPlayed } from '@/features/catalog/components/RecentlyPlayed'
import { MissionsPanel } from '@/features/missions/MissionsPanel'
import { FavoritesShelf } from '@/features/favorites/FavoritesShelf'
import { HomeHero } from '@/features/home/HomeHero'
import { WelcomeStrip } from '@/features/home/WelcomeStrip'
import { RankLadder } from '@/features/levels/components/RankLadder'
import { DashboardGames } from '@/features/play/components/DashboardGames'
import { usePublicConfig } from '@/features/platform/usePublicConfig'
import { HomeRankings } from '@/features/rankings/HomeRankings'
import { LiveBigWins } from '@/features/wins/LiveBigWins'
import { Container } from '@/shared/ui/Container'
import { SectionHeading } from '@/shared/ui/SectionHeading'

/**
 * The one home page, for guests and players (HayBet brief item 2: `/` is home, `/dashboard` is the games section).
 * Guests get the hero; a signed-in player gets their welcome strip instead, plus their own shelves (what they played
 * last, favourites, missions, statistics). For both the main games come first (Blot, Poker, Durak), then the lobby by
 * category with the slots, live wins with the rankings, and the club's ranks.
 */
export function LandingPage() {
  const { t } = useTranslation()
  const config = usePublicConfig()
  const { data: user } = useCurrentUser()

  return (
    <>
      {config.data ? <title>{`${config.data.name} — ${t('footer.tagline')}`}</title> : null}

      {user ? <WelcomeStrip user={user} /> : <HomeHero />}

      <Container className="space-y-8 pt-5 pb-10 sm:space-y-14 sm:pt-10 sm:pb-16">
        <section id="showcase" aria-labelledby="top-games" className="scroll-mt-24">
          {/* Phones skip the title row: the main game's Play button stays on the first screen. */}
          <div className="max-sm:hidden">
            <SectionHeading
              id="top-games"
              title={t('casino.topGames')}
              action={{ to: '/dashboard', label: t('home.seeAll') }}
            />
          </div>
          <GameShowcase />
        </section>
        <PromoBanners />
        {user ? <MissionsPanel /> : null}
        <RecentlyPlayed />
        {user ? <FavoritesShelf /> : null}
        <section id="games" aria-labelledby="all-games" className="scroll-mt-24">
          <SectionHeading id="all-games" title={t('casino.allGames')} />
          <GameGrid banners exclude={MAIN_GAMES} />
        </section>
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start [&>*]:min-w-0">
          <LiveBigWins />
          <HomeRankings />
        </div>
        {/* Phones have this on the profile and the ranks page; here it would only make the page longer. */}
        {user ? (
          <div className="max-sm:hidden">
            <DashboardGames />
          </div>
        ) : null}
      </Container>

      <section
        aria-labelledby="club-ranks"
        className={`surface-walnut ${user ? 'max-sm:hidden' : ''}`}
      >
        <Container className="py-12">
          <SectionHeading
            id="club-ranks"
            title={t('ranks.title', { name: config.data?.name ?? '' })}
          />
          <RankLadder />
        </Container>
      </section>
    </>
  )
}
