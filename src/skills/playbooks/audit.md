## How to use this skill

Load this with the core when the user asks for a review, an audit, or "what is wrong with this". In audit mode you report; you do not change anything until the user approves.

<!-- rules -->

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

<!-- checks -->
