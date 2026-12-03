# The evidence ledger

Copy that states a fact is only as good as its source. The evidence ledger is the list of facts a project has sources for. The scanner reports every number, claim, and testimonial that is not in it.

The file is `fiai.evidence.json` in the project root, or the path in `evidence` in the config. `fiai init` writes an empty one. The schema is in [../schema/fiai.evidence.schema.json](../schema/fiai.evidence.schema.json).

## Format

```json
{
  "version": 1,
  "facts": [
    {
      "id": "orders-nov-2026",
      "claim": "12,400 orders in November 2026",
      "match": ["12,400", "12400"],
      "source": "https://dashboard.example.com/orders?month=2026-11",
      "checked": "2026-12-01"
    }
  ],
  "claims": [
    {
      "id": "soc2",
      "text": "SOC 2 Type II",
      "match": ["SOC 2"],
      "source": "audit report 2026.pdf, page 3",
      "checked": "2026-10-14"
    }
  ],
  "testimonials": [
    {
      "name": "Dana Whitfield",
      "role": "Head of Operations, Northwind Freight",
      "quote": "We cut dispatch time from two hours to twenty minutes.",
      "source": "interview, 2026-11-20, approved by email",
      "checked": "2026-11-20"
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `source` | yes | Where the fact comes from. An entry without one is an error. |
| `match` | no | The exact strings that may appear in copy. A string between slashes is a regular expression. When it is absent, `claim` or `text` is used. |
| `id` | no | A short name, shown in nothing but your own notes. |
| `checked` | no | The date the source was last confirmed. |

A number is matched by its digits, so `12,400` and `12.400` are the same number. A claim is matched as text, ignoring case. An entry in `facts` or `claims` covers what it matches, so a number may also be cleared by a claim. A testimonial is not matched against the copy: as long as `testimonials` has an entry, a quote in the interface is not reported. Keep one entry for each quote that is really there.

The schema asks for `name` and `quote` on a testimonial as well as `source`, and your editor will warn when they are missing. The scanner itself only insists on `source`.

## What the scanner reports

| Check | Rule | What it catches |
|---|---|---|
| `proof/unverified-number` | F-02 | A percentage, a multiplier, a rounded count (`50rb+`, `3M`), a count of people or things (`500 users`), a time claim (`in 5 minutes`), or `24/7` that no ledger entry covers. |
| `proof/unverified-claim` | F-01 | A certification, ranking, award, or trust claim that no ledger entry covers. |
| `proof/unverified-testimonial` | F-01 | A `<blockquote>` in the interface when `testimonials` is empty. |

Dates, prices, versions, and counts of steps are not treated as claims.

## What counts as a source

- Something the user gave you, in the conversation or in the project.
- A file in the project: a report, a dashboard export, a test result.
- A public page you opened and read.

Your memory is not a source. A number that sounds typical is not a source. A competitor's page is not a source for your product.

## When there is no source

1. Ask for the number.
2. Use a placeholder in the copy, such as `[NUMBER: monthly orders]`, and list it in the handover.
3. Remove the number and write the sentence without it.

Never estimate, round up, or reuse a number from another page.

## Keeping it honest

- Open the source and confirm the number when you add an entry. Set `checked`.
- Re-check entries before a launch or a press release.
- Delete entries whose source is gone. A ledger that lies is worse than no ledger.
- Commit the file. It is part of the product's record, not a scratch note.
