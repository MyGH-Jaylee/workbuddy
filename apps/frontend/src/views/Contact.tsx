import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { getProduct, postInquiry } from '../api/endpoints'
import type { InquiryPayload } from '../types'

export default function Contact() {
  const { t, i18n } = useTranslation()
  const [searchParams] = useSearchParams()
  const productId = searchParams.get('product_id')
  const [productName, setProductName] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', company: '', phone: '', email: '', type: 'contact', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (productId) {
      getProduct(Number(productId))
        .then((p) => setProductName(p.name))
        .catch(() => setProductName(null))
    }
  }, [productId, i18n.language])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const payload: InquiryPayload = {
      type: form.type,
      name: form.name,
      company: form.company || undefined,
      phone: form.phone,
      email: form.email,
      product_id: productId ? Number(productId) : undefined,
      message: form.message || undefined,
    }
    try {
      await postInquiry(payload)
      setDone(true)
    } catch (err: any) {
      setError(err?.message || 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Seo title={`${t('app.name')} | ${t('contact.title')}`} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold">{t('contact.title')}</h1>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-4 text-sub">
            <p>
              <span className="block text-sm font-semibold text-ink">{t('contact.address')}</span>XX 市 XX 区智能产业园 1 栋
            </p>
            <p>
              <span className="block text-sm font-semibold text-ink">{t('contact.phone')}</span>400-XXX-XXXX
            </p>
            <p>
              <span className="block text-sm font-semibold text-ink">{t('contact.email')}</span>contact@hublit.example
            </p>
            <div className="grid h-40 place-items-center rounded-xl bg-slate-100 text-sm">{t('contact.map')}</div>
          </div>

          {done ? (
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
              <p className="rounded-lg bg-ok/10 px-3 py-3 text-sm text-ok">{t('contact.success')}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-card" noValidate>
              <h2 className="text-lg font-bold">{t('contact.formTitle')}</h2>
              {productName && (
                <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-600">
                  {t('pd.inquire')}：{productName}
                </p>
              )}
              {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('contact.name')}</label>
                  <input
                    name="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('contact.company')}</label>
                  <input
                    name="company"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('contact.phone')}</label>
                  <input
                    name="phone"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('contact.email')}</label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('contact.type')}</label>
                <select
                  name="type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                >
                  <option value="contact">{t('contact.typeGeneral')}</option>
                  <option value="franchise">{t('contact.typeFranchise')}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('contact.message')}</label>
                <textarea
                  rows={3}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg brand-grad px-4 py-3 text-sm font-semibold text-white hover:opacity-95 focus-ring disabled:opacity-60"
              >
                {t('contact.submit')}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
