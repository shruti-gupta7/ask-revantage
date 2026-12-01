# Accessibility audit and verification

Phase 3 targets WCAG 2.2 AA where feasible in the hackathon architecture. This is not a certification.

## Implemented checks and fixes

| Area | Phase 3 treatment | Verification |
| --- | --- | --- |
| Keyboard navigation | Skip link, semantic landmarks, named navigation, visible `:focus-visible` indicator | Tab and Shift+Tab through every view |
| Focus order | Source order follows navigation, heading, content, actions | Keyboard-only walkthrough |
| Target size | Primary icon, mic, send, feedback and close controls use at least 44×44 CSS pixels | Browser inspector at 100% and 200% zoom |
| Status messages | Chat progress and form feedback use polite live regions/status roles | NVDA, JAWS and VoiceOver |
| Motion | Existing reveal, shimmer and trivia behavior respects reduced motion | Operating-system reduced-motion setting |
| Contrast | Approved Revantage navy, bronze, tan, gray and supporting blue; forced-colors overrides added | axe, Accessibility Insights and Windows High Contrast |
| Text resize/reflow | Default, large and extra-large preferences; responsive layouts | 200% and 400% zoom at 320 CSS-pixel width |
| Voice alternatives | Speech input never replaces text; read-aloud is optional | Unsupported-browser test |
| Language | UI preserves English agent compatibility and surfaces translation failures | Test all six configured choices |

## Required before production approval

1. Run axe DevTools and Accessibility Insights on Ask, Knowledge, People, Admin, Settings, Privacy, and Terms.
2. Complete keyboard-only flows for chat, citations, feedback, action confirmation, source forms, theme, language, and navigation.
3. Test NVDA + Chrome/Edge, JAWS + Edge, and VoiceOver + Safari.
4. Test Windows High Contrast, 200%/400% zoom, reduced motion, and browser text-only zoom.
5. Record defects, severity, owner, remediation, and retest evidence.
6. Have policy and accessibility owners review user-facing error and instruction text.

Run `npm run audit:a11y` for the package's static guardrail checks. Automated checks do not replace assistive-technology testing.
