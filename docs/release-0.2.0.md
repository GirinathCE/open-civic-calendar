# Release 0.2.0

- 676 civic observance records and 1,308 bank records from official sources.
- 34 RBI office calendars, 293 generated ICS feeds, 142 region and office-year JSON calendars.
- Search and category filters, JSON links and downloadable calendars.
- SDK bank office listing, bank schedule retrieval and feed URL helpers.
- Continued support for the original CivicCalendarClient methods, ESM and CommonJS.

Coverage is partial. Seven RBI offices lack 2027 matrix dates, and some statewide civic notices are outstanding. See COVERAGE.md.

## Maintainer release

After merging and passing CI, run from the repository root:

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd build
Set-Location packages/sdk
npm.cmd pack --dry-run
npm.cmd publish --access public
```

Publishing requires the npm maintainer account to be authenticated. If npm requests an OTP, complete the prompt. Do not commit or share npm credentials. Publish only after inspecting the package and successful CI. Create the v0.2.0 GitHub release after npm publication succeeds.

For a release artifact without publishing, run npm pack in packages/sdk.
