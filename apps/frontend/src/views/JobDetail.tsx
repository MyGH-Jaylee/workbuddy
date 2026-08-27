import { useEffect, useState, type FormEvent } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../components/Seo'
import { Spinner, EmptyState } from '../components/ui'
import { getJobDetail, postApplication } from '../api/endpoints'
import type { JobDetail as JD } from '../types'

export default function JobDetail() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const [job, setJob] = useState<JD | null | undefined>(undefined)
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' })
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let alive = true
    setJob(undefined)
    if (!id) {
      setJob(null)
      return
    }
    getJobDetail(Number(id))
      .then((r) => alive && setJob(r))
      .catch(() => alive && setJob(null))
    return () => {
      alive = false
    }
  }, [id, i18n.language])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!job) return
    if (!file) {
      setError(t('job.resume') + ' *')
      return
    }
    setSubmitting(true)
    const fd = new FormData()
    fd.append('job_id', String(job.id))
    fd.append('name', form.name)
    fd.append('phone', form.phone)
    fd.append('email', form.email)
    fd.append('message', form.message)
    fd.append('resume', file)
    try {
      await postApplication(fd)
      setDone(true)
    } catch (err: any) {
      setError(err?.message || 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (job === undefined) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Spinner label={t('common.loading')} />
      </div>
    )
  }
  if (job === null) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState label={t('common.empty')} />
        <div className="mt-4 text-center">
          <Link to="/recruit" className="text-brand-600">
            {t('common.back')}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <Seo title={`${t('app.name')} | ${job.title}`} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link to={`/recruit?tab=${job.type}`} className="mb-4 inline-block text-sm text-brand-600 focus-ring">
          ← {job.type === 'social' ? t('recruit.tabSocial') : t('recruit.tabCampus')}
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-sm text-sub">
              {job.department} · {job.location}
            </p>
            <h1 className="mt-1 text-3xl font-bold">{job.title}</h1>
            <h2 className="mt-4 text-lg font-bold">{t('job.description')}</h2>
            {job.description ? (
              <div
                className="mt-2 rounded-xl border border-border p-4 leading-relaxed text-sub"
                dangerouslySetInnerHTML={{ __html: job.description }}
              />
            ) : (
              <p className="mt-2 text-sm text-sub">{t('common.empty')}</p>
            )}
          </div>

          {done ? (
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
              <p className="rounded-lg bg-ok/10 px-3 py-3 text-sm text-ok">{t('job.success')}</p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-card" noValidate>
              <h2 className="text-lg font-bold">{t('job.apply')}</h2>
              {error && <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('job.name')}</label>
                  <input
                    name="name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">{t('job.phone')}</label>
                  <input
                    name="phone"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('job.email')}</label>
                <input
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-border px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('job.resume')}</label>
                <label className="flex cursor-pointer justify-center rounded-lg border-2 border-dashed border-border px-4 py-6 text-center text-sm text-sub hover:border-brand-500">
                  <span>{file ? file.name : t('job.resumeHint')}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    required
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">{t('job.message')}</label>
                <textarea
                  rows={2}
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
                {t('job.submit')}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
