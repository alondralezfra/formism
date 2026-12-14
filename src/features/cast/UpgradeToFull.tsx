import { Button } from '../../components/ui/Button'
import { useProject } from '../../store/projectStore'

const ASK =
  'Upgrade to a Full project?\n\n' +
  'It gains a song, counts, sections, parts and the Overview. Each colour you have used becomes a part, with its dancers in it, so the stage looks the same.\n\n' +
  'A Full project cannot go back to Simple. (Undo still works until you leave the project.)'

/** On a Simple project's Cast tab: the one-way upgrade to a Full project (decisions/0042). */
export function UpgradeToFull() {
  const upgrade = useProject((s) => s.upgradeToFull)
  return (
    <section aria-labelledby="upgrade-heading" className="flex flex-col gap-2 border-b border-border p-4">
      <h2 id="upgrade-heading" className="text-sm font-semibold">
        Need counts, a song or parts?
      </h2>
      <p className="text-sm text-muted-foreground">
        Upgrade this to a Full project to put formations on counts, attach a song and split the dancers into parts.
      </p>
      <Button className="self-start" onClick={() => window.confirm(ASK) && upgrade()}>
        Upgrade to Full project
      </Button>
    </section>
  )
}
