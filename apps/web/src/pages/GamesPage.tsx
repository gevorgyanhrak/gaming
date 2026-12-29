import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { GameGrid } from '@/features/catalog/components/GameGrid'
import { Container } from '@/shared/ui/Container'

export function GamesPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()

  return (
    <Container className="py-4 sm:py-10">
      <title>{t('catalog.title')}</title>
      <header className="mb-3 sm:mb-8">
        <h1 className="text-gold-gradient text-2xl font-bold sm:text-4xl">{t('catalog.title')}</h1>
        <p className="mt-2 text-muted max-sm:hidden">{t('catalog.subtitle')}</p>
      </header>
      {/* A new header search (?q=) starts the list's search afresh. */}
      <GameGrid key={params.get('q') ?? ''} />
    </Container>
  )
}
