# 0038. A scheduled smoke test as the uptime check

- Status: Accepted
- Date: 2026-11-25
- Part of Stage 1 in [operations-and-quality.md](../operations-and-quality.md). Reuses the test of [0036](0036-smoke-test-of-the-deployed-site.md).

## Context
The smoke test runs after each deploy, so a site that breaks on its own (the domain, the certificate, the host) would go unnoticed until the next deploy. The owner chose to reuse the smoke test on a schedule rather than set up an outside monitoring service.

## Decision
`.github/workflows/uptime.yml` runs `npm run test:smoke` against formism.app every three hours (and on demand from the Actions tab). It needs no secrets and never deploys. A failure is a red run, and GitHub emails the person who last edited the schedule.

## Consequences
- It checks that the site really works (create a project, reload it, no errors), not just that it answers. It does not alert within minutes: the worst case is about three hours, and GitHub can start scheduled runs late.
- GitHub pauses scheduled workflows on a repository with no activity for 60 days; a push or the "Run workflow" button turns it back on. If that ever matters, add an outside monitor (for example UptimeRobot, free) that pings every five minutes; it needs an account and cannot be set up from the repository.
- Each run installs the packages and a browser (a couple of minutes of CI time, eight runs a day).
- Not covered: a slow site, and the API of stage 2 (later).
