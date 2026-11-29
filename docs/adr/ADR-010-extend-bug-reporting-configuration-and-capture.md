# ADR-010: Extend bug reporting configuration and capture

- **Status:** Accepted
- **Date:** 2026-11-29
- **Debt item:** DEBT-06
- **Supersedes:** The build-only configuration, no-screen-capture, and no-profile-slot decisions in ADR-005

## Context

The first bug-reporting implementation supported build-time contact/endpoint values and manually selected attachments. Operators also need to configure a destination on an installed device, and users need a convenient way to attach a screenshot. These additions must retain the existing injectable transport, explicit report preview, opt-in save/log payloads, and privacy protections.

## Decision

- Keep `VITE_BUG_REPORT_CONTACT` and `VITE_BUG_REPORT_ENDPOINT` as public build-time defaults. Allow local overrides from Settings only after the existing parental verification succeeds.
- Validate the contact and HTTP(S) endpoint before persisting them through the existing storage adapter. Store only those two public values; do not accept embedded URL credentials or claim persistence succeeded if storage fails. Runtime overrides take precedence over build defaults.
- Preserve the current injectable HTTP transport and local JSON fallback. The modal resolves the current endpoint at runtime; tests inject mocked fetch/report transports and verify the submitted report without network access.
- Permit PNG, JPEG, and WebP attachments. Add an explicit user-triggered `getDisplayMedia` capture when available, convert the selected display frame to PNG, and always release its media tracks. Never initiate capture automatically or select a screen/source without the user's consent. Show a clear error if capture is unavailable, denied, or cannot be converted.
- Include only the validated numeric profile slot (1–3) in the metadata and preview. Never include a profile name. The game state and diagnostics remain excluded until the user separately opts in.

## Consequences

- A maintainer can change contact and endpoint values for an installed copy without rebuilding, while the parental gate and validation prevent casual or unsafe changes.
- Screen capture follows the browser/platform chooser and permission flow. Environments without a usable API retain manual file attachment and local export.
- Configuration, capture cleanup/error cases, the protected settings UI, profile metadata, and the HTTP payload are covered by isolated unit and integration tests. No real network request is made in CI.
- The project still provides no report-receiving backend; operators must configure an endpoint that accepts the documented multipart format.

## Alternatives considered

- **Hard-code a contact or endpoint:** rejected because destinations differ by deployment and the client bundle is public.
- **Store a private API token in local storage or a `VITE_*` variable:** rejected because browser-delivered settings are not secret storage.
- **Capture the screen on modal open or choose the first Electron desktop source:** rejected because the screen may contain unrelated private information and automatic source selection bypasses informed consent.
- **Keep GIF support:** rejected because the requested screenshot formats are PNG/JPEG/WebP and restricting the allowlist avoids unnecessary attachment types.
- **Include profile names:** rejected because names are personally identifying and unnecessary for diagnosing a report; the numeric slot is sufficient context.
