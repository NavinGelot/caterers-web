import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { TextField } from '@/components/ui/TextField'
import { PreviewSidebar } from './preview/PreviewSidebar'
import { MobilePreviewSheet } from './preview/MobilePreviewSheet'
import type { PartyPreview, PdfLanguage } from './preview/types'

export function OrderEditorPage() {
  const { t } = useTranslation()
  const { orderId } = useParams()
  const [pdfLang, setPdfLang] = useState<PdfLanguage>('gu')
  const [previewOpen, setPreviewOpen] = useState(false)

  const { register, control } = useForm<PartyPreview>({
    defaultValues: { partyName: '', locality: '', venue: '' },
  })
  // Live values for the preview sidebar
  const party = useWatch({ control }) as PartyPreview

  return (
    <>
      <PageHeader title={orderId ? t('builder.editor.titleEdit') : t('builder.editor.titleNew')} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Left: builder */}
        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="font-semibold text-maroon-700">➜ {t('builder.editor.party')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t('builder.editor.partyName')} {...register('partyName')} />
              <TextField label={t('builder.editor.locality')} {...register('locality')} />
            </div>
            <TextField label={t('builder.editor.venue')} {...register('venue')} />
          </Card>

          <Card>
            <h2 className="font-semibold text-maroon-700">➜ {t('builder.editor.functions')}</h2>
            <p className="mt-2 text-sm text-brown-800/70">{t('builder.editor.functionsHint')}</p>
          </Card>
        </div>

        {/* Right: live preview (desktop) */}
        <div className="hidden lg:block">
          <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} party={party} />
        </div>
      </div>

      {/* Phone / tablet: floating button + full-screen preview */}
      <MobilePreviewSheet
        open={previewOpen}
        onOpen={() => setPreviewOpen(true)}
        onClose={() => setPreviewOpen(false)}
      >
        <PreviewSidebar lang={pdfLang} onLangChange={setPdfLang} party={party} hideTitle />
      </MobilePreviewSheet>
    </>
  )
}
