import { useRef, useState } from 'react'
import { ArrowRight, ChevronDown, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react'
import ReceiptUpload from './ReceiptUpload'
import { submitRegistration } from '@/services/registrationService'
import {
  ANNUAL_FEE_LKR,
  EMAIL_MAX,
  STUDY_YEARS,
  normalizeEmail,
  normalizeEnrollment,
  normalizeWhatsapp,
  validateRegistration,
} from './formValidation'

const FIELD_ORDER = ['fullName', 'enrollmentNo', 'email', 'studyYear', 'whatsapp', 'receipt']

const SUBMIT_MESSAGES = {
  'invalid-input': 'Please check your details and try again.',
  // The system cannot tell a duplicate from an invalid entry, so the text covers both.
  'duplicate-or-denied':
    'We could not submit this registration. If you already registered, please contact the club. Otherwise check your details and try again.',
  network: 'No connection. Please check your internet and try again.',
  unknown: 'Something went wrong. Please try again in a moment.',
}

const inputBase =
  'h-12 w-full rounded-2xl border bg-white/70 px-4 text-[15px] text-night-900 outline-none transition placeholder:text-night-400 focus:bg-white focus:ring-4'
const inputOk = 'border-night-900/15 focus:border-sky-500 focus:ring-sky-500/20'
const inputBad = 'border-red-500/70 focus:border-red-500 focus:ring-red-500/15'

const Field = ({ id, label, error, hint, children }) => (
  <div className="reg-field" data-field={id}>
    <label htmlFor={`reg-${id}`} className="mb-1.5 block text-sm font-medium text-night-900">
      {label}
    </label>
    {children}
    {hint && !error && <p className="mt-1.5 text-xs text-night-900/55">{hint}</p>}
    {error && (
      <p id={`reg-${id}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm text-red-600">
        <CircleAlert size={16} className="mt-0.5 shrink-0" />
        <span>{error}</span>
      </p>
    )}
  </div>
)

const RegistrationForm = ({ onSuccess, onBusyChange }) => {
  const [values, setValues] = useState({ fullName: '', enrollmentNo: '', email: '', studyYear: '', whatsapp: '' })
  const [receipt, setReceipt] = useState(null) // { dataUrl, bytes }
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const busyRef = useRef(false) // blocks a double click

  const allErrors = validateRegistration({ ...values, receiptDataUrl: receipt?.dataUrl })
  const show = (name) => (submitted || touched[name] ? allErrors[name] : undefined)

  const setValue = (name) => (e) => {
    setSubmitError('')
    setValues((v) => ({ ...v, [name]: e.target.value }))
  }
  const blur = (name) => () => setTouched((t) => ({ ...t, [name]: true }))
  const ariaFor = (name) => ({
    'aria-invalid': show(name) ? true : undefined,
    'aria-describedby': show(name) ? `reg-${name}-error` : undefined,
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (busyRef.current) return
    setSubmitted(true)
    setSubmitError('')

    const errors = validateRegistration({ ...values, receiptDataUrl: receipt?.dataUrl })
    const firstBad = FIELD_ORDER.find((n) => errors[n])
    if (firstBad) {
      const holder = document.querySelector(`[data-field="${firstBad}"]`)
      holder?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      document.getElementById(`reg-${firstBad}`)?.focus({ preventScroll: true })
      return
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSubmitError(SUBMIT_MESSAGES.network)
      return
    }

    busyRef.current = true
    setSubmitting(true)
    onBusyChange?.(true)
    try {
      await submitRegistration({
        fullName: values.fullName.trim().replace(/\s+/g, ' '),
        enrollmentNo: normalizeEnrollment(values.enrollmentNo).enrollmentNo,
        email: normalizeEmail(values.email),
        studyYear: Number(values.studyYear),
        whatsapp: normalizeWhatsapp(values.whatsapp),
        receiptDataUrl: receipt.dataUrl,
      })
      onSuccess()
    } catch (err) {
      setSubmitError(SUBMIT_MESSAGES[err?.code] || SUBMIT_MESSAGES.unknown)
    } finally {
      busyRef.current = false
      setSubmitting(false)
      onBusyChange?.(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <fieldset disabled={submitting} className="m-0 flex min-w-0 flex-col gap-5 border-0 p-0">
        <Field id="fullName" label="Full Name" error={show('fullName')}>
          <input
            id="reg-fullName"
            type="text"
            autoComplete="name"
            placeholder="As on your student ID"
            value={values.fullName}
            onChange={setValue('fullName')}
            onBlur={blur('fullName')}
            maxLength={100}
            className={`${inputBase} ${show('fullName') ? inputBad : inputOk}`}
            {...ariaFor('fullName')}
          />
        </Field>

        <Field
          id="enrollmentNo"
          label="Enrollment Number"
          error={show('enrollmentNo')}
          hint="Enter your full UWU ICT enrollment number (e.g. UWU/ICT/24/001)."
        >
          <input
            id="reg-enrollmentNo"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. UWU/ICT/24/001"
            value={values.enrollmentNo}
            onChange={setValue('enrollmentNo')}
            onBlur={blur('enrollmentNo')}
            maxLength={30}
            className={`${inputBase} ${show('enrollmentNo') ? inputBad : inputOk}`}
            {...ariaFor('enrollmentNo')}
          />
        </Field>

        <Field
          id="email"
          label="University Email (ICT)"
          error={show('email')}
          hint="Only UWU ICT student emails (@std.uwu.ac.lk) are allowed."
        >
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="ict24001@std.uwu.ac.lk"
            value={values.email}
            onChange={setValue('email')}
            onBlur={blur('email')}
            maxLength={EMAIL_MAX}
            className={`${inputBase} ${show('email') ? inputBad : inputOk}`}
            {...ariaFor('email')}
          />
        </Field>

        <Field id="studyYear" label="Current Study Year" error={show('studyYear')}>
          <div className="relative">
            <select
              id="reg-studyYear"
              value={values.studyYear}
              onChange={setValue('studyYear')}
              onBlur={blur('studyYear')}
              className={`${inputBase} appearance-none pr-11 ${values.studyYear ? '' : 'text-night-400'} ${show('studyYear') ? inputBad : inputOk}`}
              {...ariaFor('studyYear')}
            >
              <option value="">Select your year</option>
              {STUDY_YEARS.map((y) => (
                <option key={y.value} value={y.value} className="text-night-900">
                  {y.label}
                </option>
              ))}
            </select>
            <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-night-900/60" />
          </div>
        </Field>

        <Field id="whatsapp" label="WhatsApp Number" error={show('whatsapp')} hint="We may contact you on this number.">
          <input
            id="reg-whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="07X XXX XXXX"
            value={values.whatsapp}
            onChange={setValue('whatsapp')}
            onBlur={blur('whatsapp')}
            maxLength={20}
            className={`${inputBase} ${show('whatsapp') ? inputBad : inputOk}`}
            {...ariaFor('whatsapp')}
          />
        </Field>

        <div className="reg-field" data-field="receipt">
          <p className="mb-1.5 block text-sm font-medium text-night-900">Payment Receipt</p>
          <div className="mb-3 text-xs text-night-900/60">
            <p>
              Annual membership fee:{" "}
              <span className="font-semibold text-night-900">
      LKR {ANNUAL_FEE_LKR}
    </span>
            </p>

            <p className="mt-2 font-semibold text-night-900">
              Payment Instructions
            </p>

            <p className="mt-1">
              If you haven't paid the annual membership fee, please transfer the
              payment to:
            </p>
            {/*payment*/}
            <div className="mt-2 space-y-1">
              <p>Account Number: 94472206</p>
              <p>Account Name: ARMLS Rathnayake</p>
              <p>Bank: Bank of Ceylon (BOC)</p>
            </div>

            <p className="mt-2">
              Please upload your payment receipt below after completing the payment.
            </p>
          </div>
          <ReceiptUpload
            id="reg-receipt"
            value={receipt}
            onChange={(r) => {
              setSubmitError('')
              setReceipt(r)
            }}
            error={show('receipt')}
            disabled={submitting}
            onBusyChange={onBusyChange}
          />
        </div>
      </fieldset>

      <p className="reg-field flex items-start gap-2 text-xs leading-relaxed text-night-900/60">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-sky-700" />
        <span>
          We collect your name, enrollment number, university email, study year, WhatsApp number and payment receipt only to manage iClub
          membership. Only the iClub admins can see them.
        </span>
      </p>

      {submitError && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-red-500/40 bg-red-50/80 px-4 py-3 text-sm text-red-700">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{submitError}</span>
        </p>
      )}

      <div className="reg-field magnet -m-3 p-3">
        <button
          type="submit"
          disabled={submitting}
          className="group relative flex h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-full bg-night-900 px-7 text-[16px] font-medium text-white shadow-lg shadow-night-900/20 transition-[background-color,box-shadow,scale] duration-300 hover:scale-[1.02] hover:bg-night-800 disabled:cursor-wait disabled:opacity-90 disabled:hover:scale-100"
        >
          <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          {submitting ? (
            <>
              <LoaderCircle size={18} className="relative animate-spin" />
              <span className="relative">Submitting…</span>
            </>
          ) : (
            <>
              <span className="relative">Submit registration</span>
              <ArrowRight size={18} className="relative transition-transform duration-300 group-hover:translate-x-1" />
            </>
          )}
        </button>
      </div>
      {submitting && <p className="-mt-2 text-center text-xs text-night-900/60">Please do not close this page.</p>}
    </form>
  )
}

export default RegistrationForm
