import { useCallback, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { getText } from './i18n'

/* ---------- Formulário com validação ---------- */
/** Uma regra recebe o valor do campo e todos os valores, e devolve a mensagem de erro ou nada. */
export type Rule<T, V> = (value: T, values: V) => string | undefined | null | false
export type Rules<V> = { [K in keyof V]?: Rule<V[K], V> }
type Errors<V> = { [K in keyof V]?: string }
type TextKeys<V> = { [K in keyof V]: V[K] extends string ? K : never }[keyof V]

const empty = (v: unknown) => v == null || v === '' || v === false || (Array.isArray(v) && v.length === 0)

/* Regras prontas. A mensagem é opcional; sem ela vale o texto do idioma do kit. */
export const required =
  (message?: string): Rule<unknown, unknown> =>
  (v) =>
    empty(typeof v === 'string' ? v.trim() : v) && (message ?? getText().required)

export const minLength =
  (n: number, message?: string): Rule<string, unknown> =>
  (v) =>
    !!v && v.trim().length < n && (message ?? getText().minLength(n))

export const email =
  (message?: string): Rule<string, unknown> =>
  (v) =>
    !!v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && (message ?? getText().invalidEmail)

/** Junta várias regras em uma. Vale a primeira que reclamar. */
export function rules<T, V>(...list: Rule<T, V>[]): Rule<T, V> {
  return (value, values) => {
    for (const rule of list) {
      const out = rule(value, values)
      if (out) return out
    }
    return undefined
  }
}

/**
 * Guarda os valores de um formulário, valida e controla o envio.
 * O erro de um campo só aparece depois que a pessoa sai dele ou tenta enviar.
 *
 *   const form = useForm({ initial: { nome: '' }, rules: { nome: required() }, onSubmit: salvar })
 *   <form onSubmit={form.submit}><Input label="Nome" {...form.field('nome')} /></form>
 */
export function useForm<V extends Record<string, unknown>>({
  initial,
  rules: ruleMap = {},
  onSubmit,
}: {
  initial: V
  rules?: Rules<V>
  onSubmit?: (values: V) => void | Promise<void>
}) {
  const start = useRef(initial)
  const [values, setValues] = useState<V>(initial)
  const [touched, setTouched] = useState<Partial<Record<keyof V, boolean>>>({})
  const [tried, setTried] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const check = (vals: V): Errors<V> => {
    const out: Errors<V> = {}
    for (const key of Object.keys(ruleMap) as (keyof V)[]) {
      const message = ruleMap[key]?.(vals[key], vals)
      if (message) out[key] = message
    }
    return out
  }
  const all = check(values)
  const valid = Object.keys(all).length === 0
  // só os erros que já podem aparecer
  const errors: Errors<V> = {}
  for (const key of Object.keys(all) as (keyof V)[]) if (tried || touched[key]) errors[key] = all[key]

  const set = useCallback(<K extends keyof V>(name: K, value: V[K]) => setValues((v) => ({ ...v, [name]: value })), [])
  const touch = useCallback((name: keyof V) => setTouched((t) => (t[name] ? t : { ...t, [name]: true })), [])

  /** Props para Input e Textarea. */
  const field = <K extends TextKeys<V>>(name: K) => ({
    name: String(name),
    value: values[name] as string,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(name, e.target.value as V[K]),
    onBlur: () => touch(name),
    error: errors[name],
  })

  /** Props para componentes de valor e onChange, como Select, Combobox, DatePicker e Slider. */
  const bind = <K extends keyof V>(name: K) => ({
    value: values[name],
    onChange: (value: V[K]) => {
      set(name, value)
      touch(name)
    },
    error: errors[name],
  })

  const submit = async (e?: FormEvent) => {
    e?.preventDefault()
    setTried(true)
    if (Object.keys(check(values)).length || submitting) return false
    setSubmitting(true)
    try {
      await onSubmit?.(values)
    } finally {
      setSubmitting(false)
    }
    return true
  }

  const reset = (next: V = start.current) => {
    start.current = next
    setValues(next)
    setTouched({})
    setTried(false)
  }

  const dirty = (Object.keys(values) as (keyof V)[]).some((k) => values[k] !== start.current[k])

  return { values, errors, valid, dirty, submitting, set, touch, field, bind, submit, reset }
}
