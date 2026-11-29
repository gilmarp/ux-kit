import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import { Alert, Button, Card, Checkbox, Divider, FlipCounter, Globe, Input } from '../kit'
import { AIRPORTS, ROUTES } from './data'
import { Logo } from './Logo'

/** Tela de entrada de exemplo. Não confere senha nem fala com servidor. */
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
      window.location.hash = '/voos'
    }, 900)
  }

  return (
    <div className="login">
      <div className="login__side">
        <a className="app-brand" href="#/voos">
          <Logo />
          <span>Rota</span>
        </a>
        <form className="login__form" onSubmit={submit} noValidate>
          <div>
            <h1>Bom te ver de novo</h1>
            <p>Entre para acompanhar a malha, as reservas e a receita do dia.</p>
          </div>
          <Alert tone="info">Tela de exemplo. Qualquer e-mail válido e senha com 6 letras entra.</Alert>
          <Input
            label="E-mail"
            type="email"
            autoComplete="username"
            icon={<Mail size={16} />}
            placeholder="nome@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={tried && badEmail && 'Esse e-mail não parece certo'}
          />
          <Input
            label="Senha"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            icon={<Lock size={16} />}
            placeholder="Sua senha"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            error={tried && badPass && 'A senha tem pelo menos 6 letras'}
            trailing={
              <button type="button" className="bz-input__btn" aria-label={show ? 'Esconder senha' : 'Mostrar senha'} onClick={() => setShow((s) => !s)}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            }
          />
          <div className="login__row">
            <Checkbox label="Continuar conectado" checked={keep} onChange={setKeep} />
            <a href="#/entrar">Esqueci a senha</a>
          </div>
          <Button type="submit" variant="primary" block loading={loading} icon={<ArrowRight size={17} />}>
            {loading ? 'Entrando' : 'Entrar'}
          </Button>
          <Divider label="ou" />
          <Button type="button" variant="outline" block icon={<KeyRound size={16} />}>
            Entrar com a conta da empresa
          </Button>
        </form>
        <small>Ainda não tem acesso? Peça um convite para quem administra a sua base.</small>
      </div>

      <Card variant="dark" className="login__art">
        <Globe points={AIRPORTS} routes={ROUTES} anchor={{ x: 0.5, y: 0.46 }} />
        <div className="login__quote bz-glass">
          <p>Toda a operação em uma tela só, do portão de embarque ao fechamento do mês.</p>
          <div className="login__nums">
            <FlipCounter label="Voos hoje" value="128" />
            <FlipCounter label="No horário" value="93,6%" />
          </div>
        </div>
      </Card>
    </div>
  )
}
