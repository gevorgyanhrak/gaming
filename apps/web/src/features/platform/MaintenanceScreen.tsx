import { useTranslation } from 'react-i18next'
import { BrandMark } from '@/shared/ui/BrandMark'
import { Container } from '@/shared/ui/Container'
import { usePublicConfig } from './usePublicConfig'

/** Shown to players while maintenance mode is on. Staff keep using the app normally. */
export function MaintenanceScreen({ message }: { message: string | null }) {
  const { t } = useTranslation()
  const title = t('maintenance.title', { name: usePublicConfig().data?.name ?? '' })

  return (
    <Container className="py-24 text-center">
      <title>{title}</title>
      <BrandMark className="mx-auto mb-6 size-16" />
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mx-auto mt-4 max-w-lg text-muted">{message || t('maintenance.body')}</p>
    </Container>
  )
}
