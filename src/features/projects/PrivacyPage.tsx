import { Link } from 'react-router'
import { ThemeToggle } from '../../components/ThemeToggle'
import { errorReportingEnabled } from '../../lib/errorReporting'

// What Formism stores and sends, in plain words (docs/operations-and-quality.md, "Privacy note").
// If a change adds accounts, sync, error reports or analytics, this page changes in the same change.
const sections: { id: string; title: string; body: string[] }[] = [
  {
    id: 'stored',
    title: 'What is stored on this device',
    body: [
      'Your projects (dance names, formations, dancers, parts, notes and links) are saved in your browser, on this device only. Song files you add are kept in your browser too. So are your light or dark choice and whether the notes panel is open.',
    ],
  },
  {
    id: 'sent',
    title: 'What leaves this device',
    body: [
      'Nothing you enter. Formism has no accounts, no analytics, no advertising and no cookies. Like any website, the host that serves the page (Cloudflare) sees ordinary request details such as your internet address when the page loads.',
      'A project only goes anywhere when you export it, and then it goes to your downloads folder, and from there wherever you choose to send it.',
    ],
  },
  {
    id: 'dancers',
    title: 'Dancer names',
    body: [
      'A cast list is about real people, and some may be children. It stays on your device unless you share a backup file or a printed copy or PDF of the formations, which contain the names (the print screen can leave them as initials). Share them only with people who should have them.',
    ],
  },
  {
    id: 'keeping',
    title: 'Keeping and removing your work',
    body: [
      'There is no copy anywhere else, so use Export on the projects screen to keep a backup file. A browser can clear a site’s data when space runs low or when you clear your browsing data.',
      'Deleting a project removes it and its song file from this device. Clearing this site’s data in your browser settings removes everything.',
    ],
  },
  {
    id: 'changes',
    title: 'If this changes',
    body: ['Before Formism sends anything off your device (for example accounts or sharing with dancers), this page will say what, and why.'],
  },
]

/** Said only when this build really reports crashes (a production build with an error-tracking address). */
const crashReports =
  'If the app crashes, it sends a short error report to Sentry, an error-tracking service, so the problem can be fixed: what went wrong, where in the code, and the type of browser and device. A report never contains your projects, dancers’ names, notes, links or song files, and at most ten are sent per visit.'

export function PrivacyPage({ reportsCrashes = errorReportingEnabled() }: { reportsCrashes?: boolean }) {
  const shown = sections.map((s) => (s.id === 'sent' && reportsCrashes ? { ...s, body: [...s.body, crashReports] } : s))
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="flex items-center gap-3 border-b border-border bg-surface px-4 py-2">
        <Link to="/" className="text-lg font-semibold hover:text-link">
          Formism
        </Link>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl p-4">
        <h1 className="mb-1 text-xl font-semibold">Privacy</h1>
        <p className="mb-6 text-muted-foreground">Formism keeps your work on your device. Here is exactly what that means.</p>

        {shown.map((s) => (
          <section key={s.id} aria-labelledby={`privacy-${s.id}`} className="mb-6">
            <h2 id={`privacy-${s.id}`} className="mb-2 text-lg font-semibold">
              {s.title}
            </h2>
            {s.body.map((paragraph) => (
              <p key={paragraph} className="mb-2 max-w-prose">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <Link to="/" className="inline-flex min-h-10 items-center text-link underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Back to your projects
        </Link>
      </main>
    </div>
  )
}
