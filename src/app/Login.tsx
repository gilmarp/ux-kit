import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import { Alert, Button, Card, Checkbox, Divider, FlipCounter, Globe, Input } from '../kit'
import { AIRPORTS, ROUTES } from './data'
import { Logo } from './Logo'
import { fig, tr } from './lang'

/** Example sign in screen. It does not check the password and has no server. */
export function Login() {
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [keep, setKeep] = useState(true)
  const [tried, setTried] = useState(false)
  const [loading, setLoading] = useState(false)

  const badEmail = !/^\S+@\S+\.\S+$/.test(email)
  const badPass = pass.length < 6

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (badEmail || badPass) return
    setLoading(true)
    window.setTimeout(() => {
      window.location.hash = '/flights'
    }, 900)
  }

  return (
    <div className="login">
      <div className="login__side">
        <a className="app-brand" href="#/flights">
          <Logo />
          <span>Rota</span>
        </a>
        <form className="login__form" onSubmit={submit} noValidate>
          <div>
            <h1>{tr('Good to see you again', 'Bom te ver de novo')}</h1>
            <p>{tr('Sign in to follow the network, the bookings and the revenue of the day.', 'Entre para acompanhar a malha, as reservas e a receita do dia.')}</p>
          </div>
          <Alert tone="info">{tr('Example screen. Any valid e-mail and a password with 6 characters will work.', 'Tela de exemplo. Qualquer e-mail válido e senha com 6 letras entra.')}</Alert>
          <Input
            label="E-mail"
            type="email"
            autoComplete="username"
            icon={<Mail size={16} />}
            placeholder={tr('name@company.com', 'nome@empresa.com')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={tried && badEmail && tr('This e-mail does not look right', 'Esse e-mail não parece certo')}
          />
          <Input
            label={tr('Password', 'Senha')}
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            icon={<Lock size={16} />}
            placeholder={tr('Your password', 'Sua senha')}
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            error={tried && badPass && tr('The password has at least 6 characters', 'A senha tem pelo menos 6 letras')}
            trailing={
              <button type="button" className="bz-input__btn" aria-label={show ? tr('Hide password', 'Esconder senha') : tr('Show password', 'Mostrar senha')} onClick={() => setShow((s) => !s)}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          <div className="login__row">
            <Checkbox label={tr('Keep me signed in', 'Continuar conectado')} checked={keep} onChange={setKeep} />
            <a href="#/login">{tr('I forgot the password', 'Esqueci a senha')}</a>
          </div>
          <Button type="submit" variant="primary" block loading={loading} icon={<ArrowRight size={17} />}>
            {loading ? tr('Signing in', 'Entrando') : tr('Sign in', 'Entrar')}
          </Button>
          <Divider label={tr('or', 'ou')} />
          <Button type="button" variant="outline" block icon={<KeyRound size={16} />}>
            {tr('Sign in with the company account', 'Entrar com a conta da empresa')}
          </Button>
        </form>
        <small>{tr('No access yet? Ask the admin of your base for an invite.', 'Ainda não tem acesso? Peça um convite para quem administra a sua base.')}</small>
      </div>

      <Card variant="dark" className="login__art">
        <Globe points={AIRPORTS} routes={ROUTES} anchor={{ x: 0.5, y: 0.46 }} />
        <div className="login__quote bz-glass">
          <p>{tr('The whole operation on one screen, from the boarding gate to the end of the month.', 'Toda a operação em uma tela só, do portão de embarque ao fechamento do mês.')}</p>
          <div className="login__nums">
            <FlipCounter label={tr('Flights today', 'Voos hoje')} value="128" />
            <FlipCounter label={tr('On time', 'No horário')} value={fig('93.6%')} />
          </div>
        </div>
      </Card>
    </div>
  )
}
