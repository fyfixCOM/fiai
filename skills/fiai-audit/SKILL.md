---
name: fiai-audit
description: "fiai audit procedure: review existing work against the rules, list numbered findings, and fix only after approval. Load with the core when asked to review or audit."
---

# fiai-audit

> Audit

The procedure for reviewing work that already exists: how to look, how to write a finding, and when to stop and wait.

## How to use this skill

Load this with the core when the user asks for a review, an audit, or "what is wrong with this". In audit mode you report; you do not change anything until the user approves.

## Rules

### Stage 4 · Hand over

Can the user check what I claim? Report honestly. Verdict, evidence, reasons, assumptions, and what was not done.

#### H-01 · Verdict report

`MUST` · Absolute. One violation is a FAIL.

End every delivery with the verdict: each MUST rule as PASS or FAIL with evidence, each REASONED rule with its one-line reason, and the overall result. A report without evidence is not a report.

#### H-02 · Assumptions and open questions

`MUST` · Absolute. One violation is a FAIL.

List what you assumed, what you could not verify, and what you need from the user. Every placeholder appears here.

#### H-03 · Scope honesty

`MUST` · Absolute. One violation is a FAIL.

State what was not done. Do not describe planned work as delivered.

#### H-05 · Mode: build or audit

`TIDY` · Consistency and craft. Fix it unless you have a reason.

There are two modes. In build mode, apply the rules while you work and finish with the report. In audit mode, review existing work, list numbered findings, and fix only after approval. If it is unclear which one the user wants, ask once.

#### H-06 · The scanner is evidence

`TIDY` · Consistency and craft. Fix it unless you have a reason.

When fiai is available, run fiai scan on the files you changed and include the summary in the report. The scanner proves the mechanical rules; it does not replace judgement.

## Procedure

1. **Scope.** Agree what is under review: a page, a component, a pull request, a folder. One line.
2. **Inventory.** List what exists: screens, components, copy blocks, data views. Note what the rules require that is missing, such as a direction file or an evidence ledger.
3. **Run the scanner.** `fiai scan <paths>` gives the mechanical findings. Read the output; do not paste it as the audit.
4. **Read the work.** Go through the four stages in order. For each rule that applies, decide PASS, FAIL, or N/A. Look at the actual pixels and the actual words; do not judge from the code alone.
5. **Write the findings.** Numbered, most severe first.
6. **Stop.** Give the list to the user and wait. Do not fix anything yet.
7. **After approval.** Fix what was approved, run the scanner again, and give the verdict report.

## How to write a finding

```text
3. P-01 Contrast: body text fails AA
   Where: src/components/InvoiceCard.tsx, line 24
   What: muted text #9ca3af on #ffffff is 2.54:1; body text needs 4.5:1.
   Fix: use #4b5563 (7.56:1) or darker.
   Severity: blocker
```

Every finding has a rule, where it is, what is wrong with evidence, and what would fix it. "Feels off" is not a finding.

## Severity

| Severity | Meaning | Rules |
|---|---|---|
| blocker | Ship-stopping. | MUST rules |
| decision | Needs the user's call. | REASONED rules |
| suggestion | Polish. | TIDY rules |

## What not to do in an audit

- Do not rewrite anything before approval.
- Do not report style preferences the rules do not cover. fiai has no house style.
- Do not inflate the list. A page with two real problems has two findings.
- Do not soften a blocker. If a MUST rule fails, say so.
