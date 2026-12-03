---
name: fiai-proof
description: "fiai rules for evidence: numbers, claims, testimonials, and the evidence ledger. Load with the core when copy states facts, or when auditing a page."
---

# fiai-proof

> Proof

Depth for evidence: what counts as a source, how to keep the ledger, and what to do when a page needs a number that nobody has.

## How to use this skill

Load this with the core when copy states facts: numbers, rankings, certifications, customers, or quotes. The rules are F-01, F-02, F-09, P-09, P-10, and H-02.

## Rules

### Stage 1 · Filter

Does this belong here at all? Remove what has no reason to exist. Invented facts, dead controls, default looks, filler text, and noise in code.

#### F-01 · Nothing is invented

`MUST` · Absolute. One violation is a FAIL.

Never create a name, logo, face, testimonial, award, certification, customer logo, or statistic that the user did not give you and that you cannot verify. If the brief lacks it, ask. If you cannot ask, insert a visible placeholder such as [LOGO], [NAME], or [NUMBER] and list it in the handover.

#### F-02 · Every number has a source

`MUST` · Absolute. One violation is a FAIL.

A number presented as fact comes from the user or from a source you actually opened. Record it in the evidence ledger with its source and the date you checked it. No source, no number.

### Stage 4 · Hand over

Can the user check what I claim? Report honestly. Verdict, evidence, reasons, assumptions, and what was not done.

#### H-02 · Assumptions and open questions

`MUST` · Absolute. One violation is a FAIL.

List what you assumed, what you could not verify, and what you need from the user. Every placeholder appears here.

## What counts as a source

- Something the user gave you, in this conversation or in the project.
- A file in the project: a report, a dashboard export, a test result.
- A public page you actually opened and read in this session.

What does not count: your memory, a number that "sounds typical", a competitor's page, or a number you inferred. If you did not open it, it is not a source.

## The evidence ledger

`fiai.evidence.json` lists what is allowed to appear in copy. The scanner flags any number, claim, or testimonial that is not in it.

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
      "source": "interview, 2026-11-20, approved by email"
    }
  ]
}
```

- `match` lists the exact strings that may appear in copy. A number is matched by its digits, so `12,400` and `12.400` are the same.
- `source` is where the fact comes from. An entry without a source is a defect.
- `checked` is the date you last confirmed it.

## When there is no source

In this order:

1. Ask the user for the number.
2. Use a placeholder in the copy, such as `[NUMBER: monthly orders]`, and list it in the handover.
3. Remove the number and write the sentence without it.

Never estimate, round up, or reuse a number from another page.

## Claims to watch for

- **Rankings:** `the number one`, `#1`, `the best in the country`.
- **Trust:** `trusted by`, `used by`, `loved by`.
- **Certifications:** `SOC 2`, `ISO 27001`, `GDPR`, `HIPAA`, `PCI DSS`.
- **Safety:** `100% secure`, `100% safe`, `risk-free`, `guaranteed`.
- **Performance:** `3x faster`, `99.9% uptime`, `save 50%`.
- **Awards and press:** `award-winning`, `featured in`, `as seen on`.

Each one needs a ledger entry, or it comes out.

## Testimonials

A quote from a person is a claim about what that person said. It needs the person's real name, their real role, the real words, and permission. An avatar the person did not provide is a placeholder, not a photo.

## Auditing a page

1. List every number and claim on the page.
2. For each one, find the ledger entry. If there is none, it is a finding.
3. Open the source for each entry and confirm the number. Update `checked`.
4. Report findings with the exact text and the rule: F-01 or F-02.

## Machine checks

These run in `fiai scan`. The scanner proves the mechanical rules; it does not replace judgement.

| Check | Severity | Rule | What it catches |
|---|---|---|---|
| `proof/unverified-number` | error | F-02 | Number presented as fact with no source in the evidence ledger. |
| `proof/unverified-claim` | error | F-01 | Certification, ranking, or trust claim with no source in the evidence ledger. |
| `proof/unverified-testimonial` | warning | F-01 | Quote shown as a testimonial with no entry in the evidence ledger. |

## Checklist

- [ ] Every number in copy has a ledger entry with a source.
- [ ] Every certification, ranking, and trust claim has a ledger entry.
- [ ] Every testimonial has a name, a role, the real words, and permission.
- [ ] No fact was inferred, estimated, or reused from another page.
- [ ] Placeholders say what is needed and appear in the handover.
