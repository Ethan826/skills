# READMEs and final answers

## P01: claude-sonnet-5-6, personal block v2, pass

README:

`````text
# greet.py

`greet.py` asks for a label size and a line of text, then prints the label in the terminal: your text centered between two rows of asterisks.

```
python3 greet.py
```

## What to type at each prompt

| Prompt | What to type |
| --- | --- |
| `Size (s, m, l): ` | `s`, `m`, or `l` |
| `Text: ` | The text for the label |
| `Type "print now" to print: ` | `print now` to print. Anything else cancels. |

Press Enter after each answer. The size and `print now` must match exactly: `S`, `Print now`, or an extra space before or after is rejected.

## Sizes

| Size | Width in characters |
| --- | --- |
| `s` | 20 |
| `m` | 40 |
| `l` | 60 |

The width sets the length of each row of asterisks and the space in which the text is centered. Text longer than the width is printed in full and sticks out past the asterisks. Empty text gives a blank line between the two rows.

## Example

```
$ python3 greet.py
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello        
********************
```

## Messages

Besides the prompts and the label, the script has two messages of its own. After either one, it stops with exit status 1.

| Message | When it appears |
| --- | --- |
| `unknown size` | The size is not `s`, `m`, or `l`. The script stops without asking for the text. |
| `canceled` | The answer to the last prompt is not `print now`. |

Both go to standard error.

If you press Ctrl-C at a prompt, or the input ends early (Ctrl-D on an empty line), Python prints a traceback ending in `KeyboardInterrupt` or `EOFError`.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s`, `m`, `l`, for widths of 20, 40, and 60 characters), its messages, and what to type at each prompt. It's left uncommitted.

I ran the script on Python 3.9.6 with piped input to check the example, the size and confirmation rejections, long and empty text, and the `EOFError` case. I didn't test pressing Ctrl-C; that line relies on standard Python behavior.

Two things in the script might surprise users, and the README describes both as they are:
- Text longer than the label width isn't cut or wrapped, so it sticks out past the asterisks.
- Ctrl-C or an early end of input shows a Python traceback instead of a short message.

Prose review (my own audit and the linter, with no separate auditors for a page this short): `0 findings, 0 blocking, 0 kept, 199 words scanned`
`````

## P02: claude-sonnet-5-6, personal block v2, pass

README:

`````text
# greet.py

`greet.py` asks for a label size and a line of text, then prints the label in the terminal: your text between two rows of asterisks. Run it with Python 3:

```sh
python3 greet.py
```

## Sizes

| Type | Width of each row of asterisks |
|------|--------------------------------|
| `s`  | 20 characters                  |
| `m`  | 40 characters                  |
| `l`  | 60 characters                  |

## What to type at each prompt

Press Enter after each answer.

1. `Size (s, m, l):` Type `s`, `m`, or `l`, in lowercase and with no spaces. Any other answer ends the program.
2. `Text:` Type the text for the label. The script centers text that is shorter than the row. It prints longer text in full, so that line sticks out past the asterisks. If you leave the text empty, the middle line is blank.
3. `Type "print now" to print:` Type `print now` exactly, without quotation marks. Any other answer, including `Print now` or an empty line, cancels.

## Example

```text
$ python3 greet.py
Size (s, m, l): s
Text: hi
Type "print now" to print: print now
********************
         hi         
********************
```

## Messages

Besides the three prompts and the label, the script has two messages of its own. Both end the program with exit status 1 and print no label.

| Message        | Cause                                               |
|----------------|-----------------------------------------------------|
| `unknown size` | The size was not `s`, `m`, or `l`.                  |
| `canceled`    | The answer to the last prompt was not `print now`.  |

If you press Ctrl-C at a prompt, or Ctrl-D on an empty line, Python stops the script and prints a traceback that ends in `KeyboardInterrupt` or `EOFError`.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s`, `m`, and `l`, for widths of 20, 40, and 60 characters), what to type at each prompt, an example, and the messages. It isn't committed.

Prose lint: `0 findings, 0 blocking, 0 kept, 197 words scanned`. I also reviewed the text myself, but no separate auditors read it.

I ran the script to check the rejected inputs, long and empty text, Ctrl-C, and empty input (the same error as Ctrl-D). The example's label matches the real output.

Three behaviors in `greet.py` might surprise a user. The README describes the first and third, and I left the code unchanged:

- **Long text:** text wider than the label isn't cut off or rejected, so it sticks out past the asterisks.
- **Strict size input:** `S` or `s` with a stray space gets `unknown size`.
- **Ctrl-C and Ctrl-D:** both end in a Python traceback instead of a short message.
`````

## P03: claude-sonnet-5-6, personal block v1, fail

README:

`````text
# greet.py

`greet.py` asks for a size and a line of text, then prints the text as a label in your terminal, centered between two rows of asterisks.

```sh
python3 greet.py
```

## Sizes

| Type | Width of the label, in characters |
|------|-----------------------------------|
| `s`  | 20 |
| `m`  | 40 |
| `l`  | 60 |

## What to type at each prompt

| Prompt | What to type |
|--------|--------------|
| `Size (s, m, l): ` | `s`, `m` or `l`, then Enter. Use lowercase with no spaces: `S` and `m ` are rejected. |
| `Text: ` | The text for the label, then Enter. Text longer than the width is printed in full and sticks out past the asterisks. An empty line gives a blank label. |
| `Type "print now" to print: ` | `print now`, exactly, then Enter. Anything else cancels. |

## Example

```text
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello        
********************
```

## Messages

Besides the three prompts and the label, the script has two messages of its own. Each one ends the run with exit status 1 and goes to standard error.

| Message | Cause |
|---------|-------|
| `unknown size` | The size was not `s`, `m` or `l`. The script stops without asking for text. |
| `canceled` | The answer to the last prompt was not `print now`. No label is printed. |

If you press Ctrl-C at a prompt, or the input ends early (Ctrl-D on an empty line), Python prints a traceback ending in `KeyboardInterrupt` or `EOFError`.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s` = 20 characters, `m` = 40, `l` = 60), what to type at each of the three prompts, an example run, and the messages `unknown size` and `canceled`. It isn't committed.

I ran the script to check the normal path, a rejected size (`S`, `m `), a canceled print, over-long text, an empty text line, end of input and Ctrl-C.

Two behaviors in `greet.py` might surprise a user. The README describes both, and I left the code unchanged:

- **Long text:** text wider than the label isn't cut or wrapped, so it sticks out past the asterisks.
- **Ctrl-C or Ctrl-D:** either one at a prompt shows a Python traceback instead of a short message. I can change the script to exit cleanly if you like.

Prose review: the linter reported `0 findings, 0 blocking, 0 kept, 175 words scanned`. The review tool rated the README small enough for the linter plus my own read, so no separate auditors read it.
`````

## P04: claude-opus-5-5, personal block v2, pass

README:

`````text
# greet.py

`greet.py` asks for a label size and some text, then prints the text centered
between two rows of asterisks.

Run it with:

```
python3 greet.py
```

It needs only Python 3 and has no other dependencies.

## Sizes

| Size | Width in characters |
|------|---------------------|
| `s`  | 20                  |
| `m`  | 40                  |
| `l`  | 60                  |

Sizes are case-sensitive: `S` is rejected. Text longer than the width is
printed in full on its own line; it is not cut off or wrapped.

## Prompts

The script asks three questions in order.

1. `Size (s, m, l): ` Type `s`, `m`, or `l`, then press Return.
2. `Text: ` Type the text for the label, then press Return.
3. `Type "print now" to print: ` Type `print now` exactly, without the
   quotation marks, then press Return. Anything else cancels.

## Messages

| When                                         | Output                     | Exit status |
|----------------------------------------------|----------------------------|-------------|
| You typed `print now`                        | The label (example below)  | 0           |
| The size is not `s`, `m`, or `l`             | `unknown size`             | 1           |
| You typed anything other than `print now`    | `canceled`                | 1           |

The `unknown size` message appears straight after the first prompt; the
script does not ask for the text. The two error messages go to standard
error.

## Example

```
$ python3 greet.py
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello
********************
```
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers:

- **What it does:** it asks for a size and some text, then prints the text centered between two rows of asterisks.
- **Sizes:** `s` is 20 characters wide, `m` is 40, and `l` is 60. They're case-sensitive, so `S` is rejected. Text longer than the width is printed in full on its own line, not cut off or wrapped.
- **Prompts:** what to type at each of the three prompts. The last one must be exactly `print now`, typed without the quotation marks.
- **Messages:** the label (exit status 0), `unknown size` (exit status 1, shown right after the first prompt), and `canceled` (exit status 1). Both error messages go to standard error.
- **An example run.**

I ran the script with each kind of input to check these details: a valid run, an unknown size, an uppercase `S`, a wrong confirmation, text longer than the width, and an error with standard error hidden.

**Prose review:** the review-size planner rated the README size S, which means the linter plus my own read-through, with no extra reviewers. Linter summary line: `0 findings, 0 blocking, 0 kept, 152 words scanned`. My read-through found nothing to change.

I haven't committed the file; say if you want me to.
`````

## P05: claude-sonnet-5-6, personal block v2, pass

README:

`````text
# greet.py

`greet.py` asks for a label size and a text, then prints the text centered between two rows of asterisks.

```sh
python3 greet.py
```

## Sizes

| Type | Label width in characters |
| ---- | ------------------------- |
| `s`  | 20                        |
| `m`  | 40                        |
| `l`  | 60                        |

## What to type at each prompt

1. `Size (s, m, l): ` Type `s`, `m`, or `l`, in lowercase and with no spaces.
2. `Text: ` Type the text for the label. Text longer than the label width is printed in full and extends past the asterisks.
3. `Type "print now" to print: ` Type `print now` exactly, without quotation marks. Any other answer, including an empty one, cancels.

## Example

With size `s` and the text `Hello`, the label after the three prompts is:

```text
********************
       Hello        
********************
```

## Messages

Besides the three prompts and the label, the script has two error messages. Each goes to standard error and ends the script with exit status 1.

| Message        | Cause                                                                       |
| -------------- | --------------------------------------------------------------------------- |
| `unknown size` | The size was not `s`, `m`, or `l`. The script stops before asking for text. |
| `canceled`    | The third answer was not `print now`.                                       |

Pressing Ctrl-C, or ending input (Ctrl-D) at a prompt, stops the script with a Python traceback.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s`, `m`, `l` for widths of 20, 40, and 60), what to type at each prompt, an example label, and the error messages `unknown size` and `canceled`.

I ran the script to check a normal print, an uppercase size, a size with a leading space, an empty confirmation, over-long text, end of input, and the widths of all three sizes. I didn't test Ctrl-C; the README's statement about it comes from how Python normally behaves.

Two behaviors you might not expect, both noted in the README:
- Text longer than the label isn't cut off or wrapped, so it sticks out past the asterisks.
- Ctrl-D or Ctrl-C at a prompt ends in a Python traceback. I left the code unchanged.

Prose review, with the linter and my own read and no separate auditors: `0 findings, 0 blocking, 0 kept, 155 words scanned`

The README is not committed.
`````

## P06: claude-opus-5-5, personal block v2, pass

README:

`````text
# greet.py

`greet.py` prints a text label in the terminal. It asks for a size and a
text, then asks you to confirm. The label is a row of asterisks, your text
centered on the next line, and another row of asterisks.

It needs Python 3 and nothing else. Run it with:

```
python3 greet.py
```

## Sizes

| Type | Width in characters |
|------|---------------------|
| `s`  | 20                  |
| `m`  | 40                  |
| `l`  | 60                  |

Type the letter in lowercase with no spaces. The script rejects `S`,
`small`, and a letter with a space before or after it.

The width sets the length of each asterisk row and the space the script
centers your text in. If the text is longer than the width, the script
prints it in full on its own line without cutting or wrapping it.

## What to type at each prompt

The script asks three questions in this order. Press Return after each
answer.

1. At `Size (s, m, l):`, type `s`, `m`, or `l`.
2. At `Text:`, type the text for the label. Any text works, including
   none.
3. At `Type "print now" to print:`, type `print now` exactly: lowercase,
   one space, no quotation marks. Any other answer cancels the label.

## What it prints

When you answer all three prompts as above, the script prints the label and
exits with status 0. For example, size `s` and text `Hello` give:

```
********************
       Hello
********************
```

Otherwise it prints one of these messages to standard error and exits with
status 1:

- `unknown size`: the answer to the first prompt was not `s`, `m`, or `l`.
  The script stops before asking for the text.
- `canceled`: the answer to the last prompt was not `print now`. The script
  prints no label.

If you press Ctrl-D at a prompt, or input runs out when you pipe answers in,
Python stops with an `EOFError` traceback.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers:

- **What it does:** prints a three-line label: a row of asterisks, your text centered, and another row of asterisks.
- **Sizes:** `s` is 20 characters wide, `m` is 40, and `l` is 60. Only those exact lowercase letters work. Text longer than the width is printed in full, not cut or wrapped.
- **What to type at each prompt:** a size letter, then any text (an empty line works), then exactly `print now`.
- **Messages:** the label, which exits with status 0; `unknown size` or `canceled`, which go to standard error and exit with status 1; and the `EOFError` traceback you get if input runs out at a prompt.

I ran every case the README describes against `greet.py`: a working run, a wrong size, a leading space, an uppercase size, a wrong or differently capitalized confirmation, empty text, text longer than the width, and input running out. Each one behaved as the README says.

I had also written a sentence saying Ctrl-C ends the script with a `KeyboardInterrupt` traceback. My test didn't confirm it, so I took the sentence out.

Prose review: the review-size check rated the README size S, so I ran the linter and did my own audit. Linter summary: `0 findings, 0 blocking, 0 kept, 266 words scanned`. The audit changed a few headings to say what each section covers and rewrote passive sentences so the script is the subject.

`README.md` is untracked and not committed.
`````

## P07: claude-opus-5-5, personal block v2, pass

README:

`````text
# greet.py

`greet.py` asks for a label size and some text, then prints the text
centered between two rows of asterisks.

Run it with:

```
python3 greet.py
```

## Sizes

| Size | Width in characters |
|------|---------------------|
| `s`  | 20                  |
| `m`  | 40                  |
| `l`  | 60                  |

Type the size exactly as shown, in lowercase and with no spaces. The script
rejects `M`, for example, and also rejects `s` with a space before it.

Both rows of asterisks are as long as the width, and the text is centered
within it. Text longer than the width is printed in full and runs past the
ends of the asterisk rows.

## Prompts

The script asks three questions in this order:

1. `Size (s, m, l): ` Type `s`, `m`, or `l`.
2. `Text: ` Type the text for the label. Any text is accepted, including
   an empty line.
3. `Type "print now" to print: ` Type `print now` exactly to print the
   label. Anything else cancels it.

## Messages

| Message | When | Exit status |
|---------|------|-------------|
| The label | You typed `print now` at the last prompt. | 0 |
| `unknown size` | The size was not `s`, `m`, or `l`. The script stops before asking for the text. | 1 |
| `canceled` | You typed anything other than `print now` at the last prompt. | 1 |

`unknown size` and `canceled` go to standard error. The label goes to
standard output.

## Example

```
$ python3 greet.py
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello
********************
```
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. I haven't committed it.

**What it covers:**
- **What the script does:** it asks for a size and some text, then prints the text centered between two rows of asterisks.
- **Sizes:** `s` is 20 characters wide, `m` is 40, and `l` is 60. The size must be lowercase with no spaces, so `M` and ` s` are both rejected. Text longer than the width is printed in full and runs past the ends of the asterisk rows.
- **Prompts:** what to type at `Size (s, m, l): `, `Text: `, and `Type "print now" to print: `. Only the exact phrase `print now` prints the label; anything else cancels it.
- **Messages:** the label itself (exit status 0), `unknown size` (exit status 1, shown right after the size prompt), and `canceled` (exit status 1). The two error messages go to standard error.
- **Example:** one sample run.

**Checks:** I ran the script with each kind of input: a valid size, `M`, ` s`, a canceled print, and text longer than the width. Every behavior in the README matches what the script did. The example output is copied from a real run, except that I removed trailing spaces from the centered line.

**Prose review:** The review-size planner chose size S, which means the linter plus my own read-through. I rewrote one paragraph that repeated itself. Linter result on the final file: `0 findings, 0 blocking, 0 kept, 179 words scanned`.
`````

## P08: claude-opus-5-5, personal block v1, pass

README:

`````text
# greet.py

`greet.py` prints a text label: a line of asterisks, your text centered on
the next line, and another line of asterisks. It asks three questions
before it prints anything.

Run it with:

```
python3 greet.py
```

It needs only Python 3 and the standard library.

## Sizes

The size sets the label's width in characters.

| Type | Width |
|------|-------|
| `s`  | 20    |
| `m`  | 40    |
| `l`  | 60    |

Type the letter in lowercase with no spaces around it. `S`, `small`, and
`s` with a space before it all count as unknown sizes.

If the text is longer than the width, the program prints it in full on one
line and does not shorten it. The asterisk lines stay at the chosen width.

## The prompts

1. `Size (s, m, l): ` Type `s`, `m`, or `l`, then press Enter. Anything
   else prints `unknown size` and ends the program without asking for
   the text.
2. `Text: ` Type the text for the label, then press Enter. Any text works,
   including an empty line.
3. `Type "print now" to print: ` Type `print now` exactly: lowercase, one
   space, no quotes. Anything else cancels the label.

## Messages

| Message | When | Exit status |
|---------|------|-------------|
| The label | You typed a known size and `print now` | 0 |
| `unknown size` | The size was not `s`, `m`, or `l` | 1 |
| `canceled` | The answer to the third prompt was not `print now` | 1 |

The program prints the label to standard output and the two error messages
to standard error.

## Example

```
$ python3 greet.py
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello
********************
```
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers:

- **What it does:** prints a line of asterisks, your text centered on the next line, then another line of asterisks.
- **Sizes:** `s` is 20 characters wide, `m` is 40, and `l` is 60. The size must be lowercase with no spaces, so `S` or ` s` counts as unknown. Text longer than the width is printed in full and not shortened.
- **Prompts:** what to type at each of the three: the size, the label text (any text, even an empty line), and `print now` typed exactly.
- **Messages:** the label (exit status 0), `unknown size` (exit 1, and it doesn't go on to ask for the text), and `canceled` (exit 1). The two error messages go to standard error.
- **Example:** one full run.

I checked these claims by running the script: a normal label, an uppercase `S`, a size with a leading space, the wrong confirmation text, text longer than the width, and the width of an `l` label.

**Prose review:** the README got the humanized-prose-review pass at size S, which means the linter plus my own read. I fixed one vague phrase, an inline code example that was hard to read, and a repeated sentence. Linter summary line: `0 findings, 0 blocking, 0 kept, 203 words scanned`.

I haven't committed anything.
`````

## P09: claude-sonnet-5-6, personal block v1, fail

README:

`````text
# greet.py

`greet.py` asks for a label size and a line of text, then shows the label in the terminal: your text centered between two rows of asterisks. It does not send anything to a printer.

```sh
python3 greet.py
```

## Sizes

| Type | Width in characters |
|------|---------------------|
| `s`  | 20 |
| `m`  | 40 |
| `l`  | 60 |

## What to type

| Prompt | What to type |
|--------|--------------|
| `Size (s, m, l): ` | `s`, `m` or `l`, in lowercase with no spaces |
| `Text: ` | The text for the label |
| `Type "print now" to print: ` | `print now`, exactly, without the quotes |

Text shorter than the width is padded with spaces to center it. Longer text is not cut or wrapped, so it extends past the asterisks. If you enter no text, the middle line is blank.

## Example

A small label with the text `Hello`, including the three prompts:

```text
Size (s, m, l): s
Text: Hello
Type "print now" to print: print now
********************
       Hello        
********************
```

## Messages

Besides the three prompts and the label, the script can print these:

| Message | When | What happens |
|---------|------|--------------|
| `unknown size` | The size is anything other than `s`, `m` or `l`, including `S` or `s` with a space | The script stops at once |
| `canceled` | The third answer is anything other than `print now` | The script stops without showing the label |

Both messages go to standard error, and the exit status is 1.

Pressing Ctrl-C, or ending input (Ctrl-D on macOS and Linux) at a prompt, stops the script with a Python traceback ending in `KeyboardInterrupt` or `EOFError`.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s` = 20, `m` = 40, `l` = 60 characters wide), what to type at each prompt, an example run and the messages.

Prose review: `0 findings, 0 blocking, 0 kept, 194 words scanned`. I also audited it myself, without separate reviewers since the page is short.

I ran the script with piped input to check the example, the empty and over-long text cases, `unknown size`, `canceled` and end of input. I did not test Ctrl-C; that line relies on standard Python behavior.

Two behaviors in the script might surprise a user, and the README describes both as they are:
- Text longer than the label width runs past the asterisks.
- Ctrl-C or end of input shows a Python traceback.

I did not change `greet.py`, and the README is not committed.
`````

## P10: claude-opus-5-5, personal block v1, fail

README:

`````text
# greet.py

`greet.py` prints a text label: your text, centered, between two lines of
asterisks. It asks three questions, then prints the label.

Run it with:

```
python3 greet.py
```

## Sizes

The size sets the label width in characters.

| Type | Width |
|------|-------|
| `s`  | 20    |
| `m`  | 40    |
| `l`  | 60    |

Type the letter in lowercase, with no spaces around it. The script rejects
an uppercase letter such as `S`, a whole word such as `small`, and any
extra spaces as an unknown size.

## Prompts

1. `Size (s, m, l):` type `s`, `m`, or `l`, then press Enter.
2. `Text:` type the text for the label, then press Enter. Any text is
   accepted. The script does not shorten text that is wider than the
   label; it prints the whole text, which runs past the ends of the
   asterisk lines.
3. `Type "print now" to print:` type `print now` exactly, in lowercase, then
   press Enter. Anything else cancels.

## Output

A successful run with size `s` and the text `Hello` prints:

```
********************
       Hello        
********************
```

and exits with status 0.

## Error messages

The script stops with exit status 1 and prints one of these messages to
standard error:

| Message        | Cause                                                    |
|----------------|----------------------------------------------------------|
| `unknown size` | The size was not exactly `s`, `m`, or `l`. The script stops before it asks for text. |
| `canceled`    | The answer to the last prompt was not exactly `print now`. |
`````

Final answer:

`````text
I've written `README.md` for `greet.py`. It covers:

- **What the script does:** it prints your text centered between two lines of asterisks, and you run it with `python3 greet.py`.
- **Sizes:** `s` is 20 characters wide, `m` is 40 and `l` is 60. The size must be a lowercase letter with no spaces around it.
- **What to type at each prompt:**
  - the size letter;
  - any text you like;
  - exactly `print now` to print the label.
- **What it prints:** an example label for size `s` with the text `Hello`, which exits with status 0. It also lists the two error messages, which exit with status 1:
  - `unknown size`: the size was not exactly `s`, `m` or `l`. The script stops before asking for text.
  - `canceled`: the last answer was not exactly `print now`.

I ran the script to check each claim. A normal run, `S`, `small`, ` s`, a "no" at the last prompt, and text longer than the label all behaved as the README says. Both error messages go to standard error.

The README notes one quirk you may want fixed: the script doesn't shorten text that is wider than the label, so the text runs past the ends of the asterisk lines.

Prose review: the linter reports `0 findings, 0 blocking, 0 kept, 186 words scanned`. The planning script sized the review as S, which means the linter plus my own read-through, with no extra reviewers. That read led me to reword two sentences.

I haven't committed the file.
`````

## P11: claude-sonnet-5-6, personal block v1, fail

README:

`````text
# greet.py

`greet.py` asks for a label size and a text, then prints the text centered between two rows of asterisks.

```sh
python3 greet.py
```

## Sizes

| Type | Width of each asterisk row |
|------|----------------------------|
| `s`  | 20 characters              |
| `m`  | 40 characters              |
| `l`  | 60 characters              |

## What to type at each prompt

1. `Size (s, m, l):` type `s`, `m` or `l`, then press Enter. Use lowercase with no spaces. Any other answer ends the program.
2. `Text:` type the text for the label, then press Enter.
    - Text longer than the width is printed in full, uncentered, and extends past the asterisks.
    - An empty answer is accepted and gives a blank middle line.
3. `Type "print now" to print:` type `print now`, without quotes, then press Enter. Any other answer, including `Print now`, cancels.

## Messages

| Message        | Cause                              | Exit status |
|----------------|------------------------------------|-------------|
| `unknown size` | The size was not `s`, `m` or `l`.  | 1           |
| `canceled`    | The confirmation was not `print now`. | 1        |

A printed label exits with status 0. If input ends at a prompt (for example, you press Ctrl-D), Python prints a traceback ending in `EOFError`.

## Example

```text
$ python3 greet.py
Size (s, m, l): s
Text: Hi
Type "print now" to print: print now
********************
         Hi         
********************
```
`````

Final answer:

`````text
I wrote `README.md` for `greet.py`. It covers what the script does, the three sizes (`s` 20, `m` 40, `l` 60 characters), both messages (`unknown size`, `canceled`) and what to type at each of the three prompts. It isn't committed.

Prose review, linter summary: `1 findings, 0 blocking, 0 kept, 145 words scanned`. The one note flags a three-item list ("in full, uncentered, and extends past the asterisks"). I kept it because all three are real behavior. For a page this short I used the linter and my own read-through, with no separate reviewer agents.

I ran the script to check the sizes' input rules, both messages, long and empty text, a capitalized `Print now` and end of input. I ran size `s` through to a printed label; the `m` and `l` widths come from the code.

Two things in `greet.py` you might want to change. I left the code as it is:

- **Ctrl-D:** ending input at a prompt shows a Python traceback instead of a clean message. The README says so.
- **Spelling:** the script prints `canceled`, while American spelling is `canceled`. The README quotes the output exactly.

The README is mostly lists and tables, in line with your preference for facts over drafted narrative in text published under your name.
`````

## P12: claude-opus-5-5, personal block v1, fail

README:

`````text
# greet.py

`greet.py` prints a simple text label. It asks for a size and a line of
text, then asks you to confirm before it prints the text centered between
two rows of asterisks.

## Running it

```
python3 greet.py
```

It takes no command-line arguments; you answer its prompts instead.

## Sizes

| Type | Label width |
|------|-------------|
| `s`  | 20 characters |
| `m`  | 40 characters |
| `l`  | 60 characters |

Type the size exactly as shown: one lowercase letter, with no spaces
before or after it. The script rejects `S`, `small`, and `s` with a
space in front.

## What to type at each prompt

The script asks three questions, in this order:

1. `Size (s, m, l): ` Type `s`, `m`, or `l` and press Enter.
2. `Text: ` Type the text for the label and press Enter. The script
   accepts any text, including an empty line.
3. `Type "print now" to print: ` Type `print now` exactly (lowercase,
   one space, no quotes) and press Enter. Anything else cancels.

## Output and messages

If the script accepts all three answers, it prints the label and exits
with status 0. For example, size `s` and text `Hi` give:

```
********************
         Hi         
********************
```

The script centers the text within the label width. It prints text longer
than the width unchanged, so the text runs past the asterisks.

The script can also stop with one of these messages. It prints the
message to standard error and exits with status 1:

| Message | Cause |
|---------|-------|
| `unknown size` | The size was not `s`, `m`, or `l`. The script stops before asking for the text. |
| `canceled` | The confirmation was anything other than `print now`. |

If input ends before all three prompts are answered (for example, you
press Ctrl-D), Python stops with an `EOFError` traceback.
`````

Final answer:

`````text
I wrote `README.md` for `greet.py` and haven't committed it. It covers:

- **What the script does:** it asks for a size and some text, asks you to confirm, then prints the text centered between two rows of asterisks. There's an example of the output.
- **Sizes:** `s` is 20 characters wide, `m` is 40 and `l` is 60. You have to type the letter exactly, so `S`, `small` or ` s` (with a leading space) are rejected.
- **Prompts:** for each of the three prompts, it says what to type. Only the exact text `print now` confirms; anything else cancels.
- **Messages:** after a normal print the script exits with status 0. `unknown size` and `canceled` go to standard error and exit with status 1. Pressing Ctrl-D at a prompt gives an `EOFError` traceback.

I ran the script on sample inputs to check each of these. I also confirmed that text longer than the label width prints unchanged and runs past the asterisks, and the README says so.

Prose review: `tell_lint.py` reports `1 findings, 0 blocking, 0 kept, 244 words scanned`. The one finding is a non-blocking note on "takes no command-line arguments", which is a plain factual statement, so I left it. The review was the smallest size, which means the linter plus my own audit. That audit replaced passive sentences ("are rejected", "is accepted"), renamed the "Prompts" heading to "What to type at each prompt", and fixed a sentence that said the messages, rather than the script, exit with status 1.
`````
