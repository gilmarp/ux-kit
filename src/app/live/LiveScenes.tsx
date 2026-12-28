import { useEffect, useMemo, useState } from 'react'
import { Card, LiveScene, Segmented } from '../../kit'
import { tr } from '../lang'
import { SCENARIOS, mailDetail, mailLabel, mailState, type MailPick, type ScenarioId } from './mail'

export type Drawing = 'hall' | 'water'

const loadHall = () => import('./sorting-scene').then((m) => m.mountSorting)
const loadWater = () => import('./water-scene').then((m) => m.mountWater)

/** The bytes of one mesh of public/models. */
const models = async (name: string) => {
  const answer = await fetch(`${import.meta.env.BASE_URL}models/${name}.glb`)
  if (!answer.ok) throw new Error(`the mesh ${name} did not load: ${answer.status}`)
  return answer.arrayBuffer()
}

/** Two drawings of the same data: a mail sorting hall and water in tanks. Both follow the dark mode. */
function LiveScenes({ drawing, onDrawing }: { drawing: Drawing; onDrawing: (d: Drawing) => void }) {
  const [scenario, setScenario] = useState<ScenarioId>('fine')
  const [step, setStep] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setStep((n) => n + 1), 5000)
    return () => clearInterval(timer)
  }, [])
  const state = useMemo(() => mailState(scenario, step), [scenario, step])
  const detail = (pick: MailPick) => mailDetail(pick, scenario, state)
  const common = { state, label: mailLabel(state) }

  return (
    <div className="live">
      <div className="live__bar">
        <Segmented<Drawing>
          items={[
            { id: 'hall', label: tr('Sorting hall', 'Galpão') },
            { id: 'water', label: tr('Water', 'Água') },
          ]}
          value={drawing}
          onChange={onDrawing}
        />
        <Segmented<ScenarioId> items={SCENARIOS} value={scenario} onChange={setScenario} />
      </div>
      {drawing === 'hall' ? (
        <LiveScene key="hall" load={loadHall} {...common} options={{ models, detail }} height={560} />
      ) : (
        <LiveScene key="water" load={loadWater} {...common} options={{ detail }} height={560} />
      )}
    </div>
  )
}

/** The small scene, inside a card. */
function LiveSceneCard({ drawing, onOpen }: { drawing: Drawing; onOpen: () => void }) {
  const state = useMemo(() => mailState('fine', 0), [])
  const common = { state, label: mailLabel(state), mini: true, onOpen, height: 240 }
  return (
    <Card title={drawing === 'hall' ? tr('Email, as a hall', 'E-mail, como galpão') : tr('Email, as water', 'E-mail, como água')} subtitle={tr('5 apps sending now', '5 apps enviando agora')}>
      {drawing === 'hall' ? <LiveScene load={loadHall} {...common} options={{ models, detail: () => null, miniDistance: 1.05, room: { top: 0, bottom: 0, left: 0 } }} /> : <LiveScene load={loadWater} {...common} options={{ detail: () => null }} />}
    </Card>
  )
}

/** The big scene and the two small ones. A click on a small one opens it in the big place. */
export function LiveSceneDemo() {
  const [drawing, setDrawing] = useState<Drawing>('hall')
  return (
    <div className="live">
      <LiveScenes drawing={drawing} onDrawing={setDrawing} />
      <div className="live__cards">
        <LiveSceneCard drawing="hall" onOpen={() => setDrawing('hall')} />
        <LiveSceneCard drawing="water" onOpen={() => setDrawing('water')} />
      </div>
    </div>
  )
}
