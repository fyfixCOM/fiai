# Word packs

A word pack adds words to the scanner's English lists for one project, without editing the package. Point the config at it:

```json
{
  "lexicon": {
    "packs": ["./examples/lexicon-packs/words-health.json"]
  }
}
```

The path is relative to the config file. A pack that is missing or malformed is reported as a warning, and the scan still runs.

## Format

A pack is a JSON object. Every key is optional, and every value is an array of strings.

| Key | Adds to | Use it for |
|---|---|---|
| `strong` | `copy/buzzword` | Words that are empty in your field. |
| `soft` | `copy/buzzword`, reported as info | Words that are often empty, but not always. |
| `cta` | `copy/generic-cta` | Calls to action that do not say what happens. |
| `vague` | `copy/vague-quantifier` | Quantifiers with no number behind them. |
| `chatbot` | `copy/chatbot-voice` | Phrases that read as a chat assistant. |
| `claims` | `proof/unverified-claim` | Claims that need an entry in the evidence ledger. |
| `names` | `copy/sample-name` | Sample names and companies. |
| `caps` | The all-caps allow list | Acronyms that are never emphasis. |

`words-health.json` is an example: words that are ordinary English but a problem in the copy of a clinic.

## Other languages

The lists in the package are English. A pack for another language uses the same keys, with the words of that language; `fiai scan` reads them the same way.
