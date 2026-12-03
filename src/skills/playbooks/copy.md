## How to use this skill

Load this with the core when the task writes or edits text a person will read: headlines, buttons, labels, emails, release notes, documentation.

Two rules govern everything here:

- **Add no facts.** A rewrite adds no name, number, date, quote, or citation that is not in the source or supplied by the user. If a sentence needs a real detail to work, ask for it, or write the plain version.
- **Do not flatten the voice.** Removing machine patterns is half the job. Text with no voice is as obviously generated as text full of them. When the user has a voice, keep it.

<!-- rules -->

## Patterns

Each entry has the pattern, why it reads as machine-written, and the plain version.

### Empty adjectives
- **Pattern:** words that sound impressive and describe nothing: `revolutionary`, `seamless`, `next-generation`, `cutting-edge`, `game-changing`, `world-class`, `the ultimate solution`, `the future of`.
- **Why:** they are interchangeable between products, so they describe none of them.
- **Plain:** say what the thing does. "Invoices are sent automatically when an order is paid."

### Significance inflation
- **Pattern:** `a testament to`, `a game changer`, `redefining the way`, `a paradigm shift`.
- **Why:** it claims importance instead of showing it.
- **Plain:** state the change and let the reader judge.

### Rule of three
- **Pattern:** every list has three items, every sentence three clauses.
- **Why:** it is the rhythm the model falls into.
- **Plain:** use the number of items the content has.

### Negative parallelism
- **Pattern:** `It is not X. It is Y.` and `Not just X, but Y.`
- **Why:** it is a rhetorical trick used in place of an argument.
- **Plain:** say Y.

### The em dash habit
- **Pattern:** an em dash in every other sentence, often as a pause before the punchline.
- **Why:** it is the most recognisable mark of machine-written text.
- **Plain:** a comma, a colon, a period, or parentheses (S-09).

### Boldface and emoji
- **Pattern:** bold words in every paragraph, emoji as bullets, emoji in headings.
- **Why:** emphasis that is constant stops being emphasis.
- **Plain:** plain text. Bold the one thing that matters.

### Title Case everywhere
- **Pattern:** `How It Works`, `Our Features`, `Get In Touch`.
- **Why:** it is a template habit, not a decision.
- **Plain:** sentence case, unless the brand uses title case on purpose.

### Colon-reveal headings
- **Pattern:** `Speed: Redefined`, `Security: Built In`.
- **Why:** it promises a reveal that the paragraph does not deliver.
- **Plain:** a heading that says the thing.

### Generic calls to action
- **Pattern:** `Get Started`, `Learn More`, `Start Now`, `Discover More`.
- **Why:** they do not say what happens next.
- **Plain:** name the action: `Create your first invoice`, `See a sample invoice`.

### Weasel attribution
- **Pattern:** `experts agree`, `many say`, `it is widely believed`, `people are saying`.
- **Why:** it borrows authority that is not there.
- **Plain:** name the source, or drop the claim (F-02).

### Chatbot openers and closers
- **Pattern:** `Certainly!`, `Great question`, `I hope this helps`, `Let me know if you need anything else`.
- **Why:** they are the voice of an assistant, not of a product or a document.
- **Plain:** start with the answer.

### The summary echo
- **Pattern:** the subheadline restates the headline in other words.
- **Why:** it fills space.
- **Plain:** the subheadline adds the next thing the reader needs.

### Fake-candid openers
- **Pattern:** `Let's be honest`, `Here's the thing`, `To be honest`.
- **Why:** it manufactures intimacy.
- **Plain:** start with the point.

### Vague quantifiers
- **Pattern:** `a wide range of`, `various`, `countless`, `a plethora of`.
- **Why:** it hides the fact that nobody counted.
- **Plain:** name the things, or give the real count (F-02).

## What not to flag

Human writing breaks these patterns on purpose. Do not "fix":

- Fragments, repetition, and rhythm used for effect.
- A sentence that ends with a preposition, or a colloquial word.
- Regional and non-standard forms, and any other language the user writes in.
- Jokes, asides, and opinions.
- A voice the user supplied, even if it uses words on the lists here. The lists apply to text you write.

## Voice

If the direction file names a voice, write in it. If it does not, write plain and specific:

- Short sentences. One idea each.
- Verbs over nouns: `we send` rather than `the sending of`.
- Concrete nouns: `invoice`, `parcel`, `dispatch`, not `solution` or `platform`.
- The reader's word, not the team's word.

## Draft, check, final

1. **Draft** for meaning: what must the reader know or do?
2. **Check** against the patterns above and against the machine checks.
3. **Final** for the ear: read it aloud. If a sentence is hard to say, rewrite it.

<!-- checks -->

## Checklist

- [ ] No invented names, numbers, dates, or quotes.
- [ ] Every number has a ledger entry.
- [ ] The headline says the thing; the subheadline adds to it.
- [ ] Calls to action name the action.
- [ ] No em dash, no emoji in headings, no all-caps emphasis.
- [ ] No empty adjectives left.
- [ ] The voice matches the direction file, or is plain and specific.
- [ ] Placeholders say what is needed and are listed in the handover.
