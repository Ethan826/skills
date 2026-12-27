### O56. Punctuation of another variety of English

**Observed:** 2026-12-27, in chat replies, skills, and task files.

**Example:**

> It checks rules, skills and gates. The label is "not shown to change
> behavior", which a reader may miss.

**Why:** The owner writes American English and reads this as an error. No
rule asked for American punctuation, and the skills themselves mostly did
the opposite. The Chicago Manual of Style puts commas and periods inside
closing quotation marks (6.9) and recommends the serial comma (6.19). Its
editors allow an exception, citing 7.84, for a string that the reader must
type exactly. This entry applies where the owner or the project has chosen
American punctuation. British style is right elsewhere.

**Rewrite:**

> It checks rules, skills, and gates. The label is "not shown to change
> behavior," which a reader may miss.

**Lint:** `quote-punctuation` and `serial-comma`, both notes. The second
finds only lists of single words, and also matches a clause such as
`if it fails, stop and report`.

**Mechanizable:** partly.

**Status:** converted to `quote-punctuation`, `serial-comma`

**Checklist:** Does each list of three or more have a comma before its
"and" or "or"? Is each comma or period inside the closing quotation mark?
Is each exact string in code font? Is every verbatim quotation unchanged?
