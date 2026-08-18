# Taxbridge

Taxbridge is a browser-based application that guides foreign owners of single-member U.S. LLCs through a plain-English questionnaire and generates reviewable drafts of:

- IRS Form 5472
- Pro forma IRS Form 1120

The application has no account system, backend, or application database. Filing data and autosaved progress remain in the browser's `localStorage`.

## Supported scenario

- U.S.-formed LLC
- One foreign owner
- Owner is not a U.S. person for tax purposes
- LLC is treated as a disregarded entity
- No corporate tax election
- Calendar-year filing

## Local development

Requires Node.js 22.13 or later. Node.js 24 is recommended.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
```

## GitHub Pages

Pushes to `main` trigger `.github/workflows/deploy-pages.yml`. The workflow creates a static export configured for the `/taxbridge` project path and deploys it through GitHub Pages.

Expected URL:

```text
https://ocorrales.github.io/taxbridge/
```

## Documentation

- [Business specifications](./BUSINESS_SPECS.md)
- [Technical specifications](./TECHNICAL_SPECS.md)
- [Changelog](./CHANGELOG.md)

## Important disclaimer

Taxbridge helps prepare draft forms from information supplied by the user. It does not provide legal or tax advice, does not e-file documents, and does not replace review by a qualified tax professional. The IRS field mapping and transaction classifications must be professionally verified before production filing use.
