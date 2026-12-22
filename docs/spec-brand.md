# Spec, the retired mascot

Spec was the mascot of the site before the redesign of December 2026: a coral
clay bug in a blue work jacket with a brass magnifying glass. No page shows him
any more. Two posts on X still do, so this page says what has to stay online and
where his files are.

## What stays online

`web/public/social-spec-v1.png`, `social-spec-v2.png`, `social-spec-v3.png` and
the older `social-v2.png` to `social-v5.png` are the pictures of links that were
shared before the redesign. Keep them at their addresses. New links use
`social-firm-v1.png`.

Two published links have to keep opening a saved review in the workbench:

- `/?start=example#workspace` opens the Tessera review.
- `/?start=example&example=confirmed-critical#workspace` opens the Halyard
  review. It is in the post of 21 October 2026,
  <https://x.com/BountyOperator/status/2112745508603330779>.

`legacyWorkbenchRedirect` in `web/src/http.ts` serves both.

## The files

They are in `.local/`, which git ignores, so they exist only on the computer
that made them.

| File | Where | How it was made |
| --- | --- | --- |
| Portrait, 12 October 2026 | `.local/old-redesign/web/public/brand/` | Higgsfield generation `16476ac4-a930-4141-87ab-f9faf10fe6a8` |
| 20-second film | `.local/old-redesign/web/public/videos/spec-intro.mp4` | Higgsfield generation `963271e7-23f3-4112-82f8-9c901a4fe449` |
| 18-second film, 21 October 2026 | `.local/spec-strongest-case-20261021/spec-strongest-case.mp4` | Animation `abf19021-fbd9-4bde-9383-5eba8dbb3d88`, narration `ed3770b5-cb5e-42da-9ed7-725040b8fedd` (ElevenLabs v3 through Higgsfield), put together locally |

SHA-256 of the two films:

```text
103099e453c5c4cc74e9e223c8aa76c6f79b1d8adceedb12ce739663e2afa5d6  spec-intro.mp4
64dd5764cf1528e24ddbf8d8774459f79669a31f31c07053d93182723e82d773  spec-strongest-case.mp4
```

The scripts that prepared them are in `.local/old-redesign/scripts/`. To run one,
copy it back to `scripts/` first.
