# Changelog

This file records user-visible and technically significant changes to Taxbridge. It follows the general structure of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Maintenance rule

- Add new work to `Unreleased` in the same change that implements it.
- Describe the user-visible outcome, not only the files or internal implementation.
- Move `Unreleased` entries into a dated version section when a release is published.
- Group entries under `Added`, `Changed`, `Fixed`, or `Security`.

## Unreleased

### Added

- Added a bilingual IRS submission guide at the end of the generation flow.
  - Explains that the pro forma Form 1120 and Form 5472 must be sent together and cannot be e-filed for the supported foreign-owned U.S. disregarded entity.
  - Shows the dedicated IRS fax number, mailing address, package contents, delivery evidence to retain, and a link to the current official instructions.
- Added complete English and Spanish interface support.
  - Added an EN/ES language switch to the landing page and filing flow.
  - Detects the browser language on first use and remembers the user's selection locally.
  - Translates navigation, questions, fields, actions, validation messages, privacy notices, filing status, and generation screens.
  - Uses the selected language for displayed dates while keeping generated IRS forms in their official language.
- Added contextual help throughout the filing flow.
  - Every field and Yes/No question has a discreet, optional `?` explanation.
  - Help includes plain-language definitions, examples, source documents to consult, and warnings for specialized tax questions.
  - Each major step includes a collapsed “What you'll need for this section” guide.
  - Help content is available in English and Spanish and supports keyboard and touch interaction.
- Added direct navigation from validation findings to the affected field.
  - Review findings and step-level warnings include a “Go to field” action.
  - The destination scrolls into view, receives focus, and is temporarily highlighted.
- Expanded Form 5472 data collection for all required pages.
  - Added initial filing year, estimated monetary amounts, and nonmonetary transaction questions.
  - Added Part VII questions covering imports, customs valuation, supporting documents, section 267A, FDII, loan safe-harbor treatment, and covered debt instruments.
  - Added conditional amount fields for disallowed deductions, FDII receipts, covered transactions, related-party debt, and Part IX base-erosion amounts.
  - Added property classification for purchases and sales and payment direction for other transactions.

### Changed

- Required answers now block navigation to the next step, including the related-party question and the complete transaction checklist. Non-blocking warnings pause the first continue attempt, explain the risk, and require an explicit “Continue anyway” acknowledgment.
- Audited the 2025 pro forma Form 1120 against the IRS foreign-owned U.S. disregarded-entity instructions.
  - The generated pro forma now contains only the required legal name, address, EIN, item E status boxes, and the `FOREIGN-OWNED U.S. DE - PRO FORMA` legend on the first page.
  - Removed the incorporation date because item C is not required for this pro forma filing.
  - Added explicit questions for initial return, final return, legal-name change, and address change.
  - Restricted generation to tax year 2025 while the project uses the official 2025 Form 1120 template.
  - Added pre-generation assertions for every required pro forma identity field.
- Removed the increment/decrement spinner controls from numeric fields while preserving direct numeric entry.
- Step-level validation messages now remain hidden when a user first enters a step. They appear only after attempting to continue, and required errors keep the user on that step until corrected.
- Date fields now open their native calendar when the user clicks or taps anywhere inside the field while continuing to allow direct keyboard entry.
- Contextual-help panels now close automatically when the user clicks or taps elsewhere, and can also be dismissed with the Escape key.
- Improved validation guidance for incomplete or inconsistent answers.
  - Validation now identifies the specific missing field instead of reporting only a step-level error.
  - Transaction questions must all be answered before final generation.
  - Conditional Form 5472 questions and amounts are required only when their preceding answer makes them applicable.
  - Specialized cost-sharing answers block generation when details outside the supported workflow are required.
- Expanded PDF generation from a partial draft to populate applicable information across all three Form 5472 pages.
- Updated Part III so exactly one related-party status is selected; the supported workflow marks `Foreign person` and leaves `U.S. person` unmarked.
- Updated Part IV monetary transaction mapping.
  - Sales populate line 9 or 10 according to inventory versus other tangible property.
  - Purchases populate line 23 or 24 using the same classification.
  - Rents, royalties, services, loans, interest, and other paid or received amounts populate their corresponding lines.
  - Beginning and ending loan balances populate their distinct columns.
  - Lines 22 and 36 are recalculated from their applicable received and paid amounts.
- Updated Parts V and VI to mark applicable reportable or nonmonetary transactions and retain transaction details in the attached review statement.
- Updated Part VII and applicable Part IX fields from the user's answers.
- Added pre-generation PDF assertions for required checkboxes, Part IV values, totals, and conditional Yes/No pairs. Generation now stops instead of producing an ambiguous or incomplete draft when a required mapping fails.
- Updated persisted filing defaults so previously saved browser filings remain compatible with newly added Form 5472 fields.

### Fixed

- Stabilized the complete landing-page layout across English and Spanish. The hero copy, sample card, benefit area, filing controls, process section, and responsive breakpoints now reserve consistent space for the longest translation so switching languages changes text without shifting surrounding content.
- Fixed the language selector position on the landing page and filing flow. It is always the last header control and occupies a fixed-width slot, so switching languages no longer moves it.
- Fixed stale PDF previews and unexplained validation errors after returning to the app.
  - Temporary PDF previews are cleared when a restored page or newly detected blocking error makes the browser URL invalid.
  - The generation screen now names every blocking field, explains what is wrong, and links directly to the relevant answer.

- Stabilized both the landing-page and filing headers, anchoring the language selector to the far right so switching languages no longer shifts its position; mobile keeps only the compact save-status indicator.
- Fixed later contextual-help buttons appearing above an open help panel and obscuring its text.
- Fixed a duplicate type import in the contextual-help module that caused the local development page to return an internal server error.
- Replaced generic contextual-help fallbacks with field-specific guidance for every field and question.
  - Each explanation now defines the requested concept, tells the user what to enter or select, and names the records where the information can be verified.
  - Added distinct guidance for every related-party transaction category and specialized Form 5472 amount.
  - Fixed translated question titles bypassing their specific help and incorrectly displaying the generic message.
- Fixed the mobile save indicator repeatedly flickering between `Saving…` and `Saved locally` by removing the autosave state feedback loop.
- Fixed Form 5472 page 1 fields 1m and 1n so the incorporation date and resident-return country are written to their correct PDF positions.
- Fixed missing information on Form 5472 pages 2 and 3 by mapping all captured applicable answers instead of populating only page 1.
- Fixed missing and misclassified Part IV values that were previously omitted or grouped into generic “Other” lines.
- Fixed incomplete checkbox output across the PDF, including foreign ownership, foreign-owned U.S. disregarded entity status, related-party status, initial filing, estimates, nonmonetary transactions, and conditional Part VII answers.

## 0.1.0 - Initial published version

- Added the original guided Form 5472 and pro forma Form 1120 browser application.
- Added browser-local filing storage and GitHub Pages deployment configuration.
