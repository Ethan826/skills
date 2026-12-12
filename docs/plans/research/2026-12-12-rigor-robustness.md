<!-- Research report from a read-only agent, 2026-12-12, for the design in
docs/plans/2026-12-12-exact-and-total-design.md. Each quote was copied from
the source the report names; the coordinator has not re-verified them. -->

## Robustness principle and the case against it: what the sources say

I read every source below myself, from downloaded text or a fetched page, unless I mark it otherwise. My scratch copies are under a local scratch directory. I wrote nothing else and edited no repository. Nothing was denied. The only access failure was the ACM paywall and Cloudflare block on Allman, which I got around with an archived copy, described in item 2.

### Two corrections to the brief before the sources

- **The wording.** Postel never wrote "be conservative in what you send." RFC 793 says "be conservative in what you **do**." The "send" phrasing comes from RFC 1122, which presents the principle in quotation marks and cites it to RFC 791.
- **The author of RFC 1122.** RFC 1122 is not Postel's own statement. Its header reads "R. Braden, Editor," IETF, October 1989.

### 1. Postel's statements and RFC 1122

**RFC 760, "DoD Standard Internet Protocol," J. Postel, January 1980.** https://www.rfc-editor.org/rfc/rfc760.txt, section 3.2 "Discussion," page 21. Read myself.

> "The implementation of a protocol must be robust. Each implementation must expect to interoperate with others created by different individuals. While the goal of this specification is to be explicit about the protocol there is the possibility of differing interpretations. In general, an implementation should be conservative in its sending behavior, and liberal in its receiving behavior. That is, it should be careful to send well-formed datagrams, but should accept any datagram that it can interpret (e.g., not object to technical errors where the meaning is still clear)."

- This is the earliest form of the principle. RFC 9413 section 2.1 confirms that.
- The license to be liberal is bounded: it covers datagrams the receiver "can interpret" and technical errors "where the meaning is still clear."
- The motive is ambiguity in the specification, not a defective or hostile peer.

**RFC 791, "Internet Protocol," Postel, September 1981.** https://www.rfc-editor.org/rfc/rfc791.txt, section 3.2. Read myself. It is the same passage with "should" hardened to "must": "must be careful to send well-formed datagrams, but must accept any datagram that it can interpret (e.g., not object to technical errors where the meaning is still clear)."

**RFC 793, "Transmission Control Protocol," Postel (ed.), September 1981.** https://www.rfc-editor.org/rfc/rfc793.txt, section 2.10 "Robustness Principle," page 13. Read myself.

> "TCP implementations will follow a general principle of robustness: be conservative in what you do, be liberal in what you accept from others."

- That is the whole section, with no qualifier.
- RFC 761 (January 1980), section 2.10, is identical except that it says "should follow."
- RFC 793 section 3.7 applies the principle once, concretely: "The robustness principle dictates that TCPs will not shrink the window themselves, but will be prepared for such behavior on the part of other TCPs."

**RFC 1122, "Requirements for Internet Hosts -- Communication Layers," R. Braden (ed.), October 1989.** https://www.rfc-editor.org/rfc/rfc1122.txt, section 1.2.2, pages 12–13. Read myself.

> "At every layer of the protocols, there is a general rule whose application can lead to enormous benefits in robustness and interoperability [IP:1]: 'Be liberal in what you accept, and conservative in what you send'"

> "Software should be written to deal with every conceivable error, no matter how unlikely; sooner or later a packet will come in with that particular combination of errors and attributes, and unless the software is prepared, chaos can ensue. In general, it is best to assume that the network is filled with malevolent entities that will send in packets designed to have the worst possible effect. This assumption will lead to suitable protective design, although the most serious problems in the Internet have been caused by unenvisaged mechanisms triggered by low-probability events; mere human malice would never have taken so devious a course!"

> "Adaptability to change must be designed into all levels of Internet host software. ... if a protocol specification defines four possible error codes, the software must not break when a fifth code shows up. An undefined code might be logged (see below), but it must not cause a failure."

> "The second part of the principle is almost as important: software on other hosts may contain deficiencies that make it unwise to exploit legal but obscure protocol features. ... A corollary of this is 'watch out for misbehaving hosts'; host software should be prepared, not just to survive other misbehaving hosts, but also to cooperate to limit the amount of disruption such hosts can cause to the shared communication facility."

The next section, 1.2.3 "Error Logging," says to record bad input rather than hide it: "(1) always count abnormalities and make such counts accessible through the management protocol."

**RFC 1958, "Architectural Principles of the Internet," B. Carpenter (ed.), June 1996.** Section 3.9. Read myself. This is the version that RFC 9413 criticizes:

> "Be strict when sending and tolerant when receiving. Implementations must follow specifications precisely when sending to the network, and tolerate faulty input from the network. When in doubt, discard faulty input silently, without returning an error message unless this is required by the specification."

**Bearing on the two-block case.** Postel's own text licenses tolerance only "where the meaning is still clear." A reply holding real findings and then `[]` has two conflicting meanings. Picking the last block is therefore not liberal acceptance as RFC 760 and RFC 791 define it; it is guessing. The owner's ruling sits inside Postel's original text, not merely to the strict side of it.

### 2. The critiques

**RFC 9413, "Maintaining Robust Protocols," M. Thomson and D. Schinazi, IAB, June 2023, Informational.** https://www.rfc-editor.org/rfc/rfc9413.txt. Read myself in full.

The core claim, section 2:
> "The facets of the robustness principle that protect against defects or attacks are understood to be necessary guiding principles ... However, an interpretation that advocates for tolerating unexpected inputs is no longer considered best practice in all scenarios."

Also section 2:
> "Some interpretations even suggest that a faulty or ambiguous message be processed according to the inferred intent of the sender."

The authors name this interpretation as the one they reject. "Take the last block" is processing by inferred intent.

Section 2.1:
> "This premise that specifications will be imperfect is correct. However, ignoring faulty or ambiguous input is almost always the incorrect solution to the problem."

Section 4.1:
> "An implementation that reacts to variations in the manner recommended in the robustness principle enters a pathological feedback cycle" — "Errors in implementations or confusion about semantics are permitted or ignored." — "A flaw can become entrenched as a de facto standard."

Section 4.2:
> "Tolerating unexpected input instead conceals problems, making it harder, if not impossible, to fix them later."

What they recommend instead is active maintenance, plus "Virtuous Intolerance" (section 5.1):
> "Choosing to generate fatal errors for unspecified conditions instead of attempting error recovery can ensure that faults receive attention."

> "A notification for a fatal error is best sent as explicit error messages to the entity that made the error."

> "systems with human operators, such as user-facing clients, are ideally suited to surfacing errors."

Section 6:
> "Hiding the consequences of protocol variations encourages the hiding of issues, which can conceal bugs and make them difficult to discover."

They still accept tolerance under these conditions:
- **Applicability (section 3).** Their guidance "depends on an ability to update and deploy implementations." It is "only applicable where there is the possibility of improving deployments through timely updates."
- **Temporary workarounds (section 5).** "For protocol deployments that operate on longer time scales, temporary workarounds following the spirit of the robustness principle might be necessary." Such workarounds should be documented "including ... plans for removing the workaround." Section 4 also allows that problems elsewhere can create "an unavoidable need to temporarily tolerate unexpected inputs."
- **Flexibility that is specified (section 2.3).** "Where input is provided by users, allowing flexibility might serve to make the protocol more accessible, especially for non-expert users. HTML authoring [HTML] is an example of this sort of design." A protocol may also "explicitly allow for a range of valid expressions of the same semantics, with precise definitions for error handling. This is distinct from a protocol that relies on the application of the robustness principle."
- **Many relaying participants.** Some flexibility can help where "there are many participants that might generate messages based on data from other participants" — BGP is their example, with RFC 7606 later writing those rules down.
- **Stateless endpoints and unauthenticated senders (section 5.1).** These "might need to silently discard these messages" to avoid amplifying denial-of-service attacks.

**Eric Allman, "The Robustness Principle Reconsidered: Seeking a middle ground," ACM Queue vol. 9 no. 6, June 22, 2011.** https://queue.acm.org/detail.cfm?id=1999945; also reprinted in CACM, August 2011.
- **How I read it.** ACM returned Cloudflare 403 to both curl and WebFetch. I read the full text from the Wayback Machine snapshot https://web.archive.org/web/20220601/https://queue.acm.org/detail.cfm?id=1999945. The text is first-hand, but from an archived copy.
- **A date error in the article.** Allman dates the principle to 1981 (RFC 793). RFC 760 is from 1980.

The quotes:

> "This isn't because implementers have gotten more stupid, but rather because the world has become more hostile."

> "What has happened here is that the bad implementation has survived because of the liberality of all the other implementations. This will never be detected until version 3 of the protocol comes along—or some implementation violates the 'accept' side of the Robustness Principle and starts doing more careful checking." ("The Dark Side")

> "The atmosphere of the Internet has changed so much that the Robustness Principle has to be severely reinterpreted. Being liberal in what you accept can contribute to security problems." ("Security")

> "In fact, one of the principles of software reliability and security is always to check your input. Some people interpret this to mean user input, but in many cases it means checking everything, including results from local 'cooperating' services and even function parameters. This sound principle can be summarized as 'be conservative in what you accept.'" ("A Liberality Too Far")

> "Sendmail accepted addresses that did not include a domain name on the From header field value, 'fixing' them by adding the local domain name. ... This liberality puts very little pressure on authors of mail submitters to fix the problem." ("Generality")

> "Remember that being liberal in what you accept is part of what allows protocols to be extended. ... And like everything else, the Robustness Principle must be applied in moderation." ("What Now?")

Where Allman still accepts tolerance:
- For fields you do not interpret: "It's probably reasonable not to verify that the 'must be zero' fields that you don't have to interpret are actually zero."
- SMTP over-long lines and 8-bit characters.
- Extensibility, meaning "implementations should silently ignore and pass on anything that they don't understand."

Where he wants strictness: security-relevant parsing, such as Base64 in certificates, where "If other characters occur in a certificate, it could result from a security attack and hence should probably be rejected."

### 3. Language-theoretic security (LangSec)

**Sassaman, Patterson, Bratus, Shubina, "The Halting Problems of Network Stack Insecurity," ;login: vol. 36 no. 6, December 2011, pp. 22–32.** https://langsec.org/papers/Sassaman.pdf. Read myself.

**This paper does not contain the "full recognition before processing" rule.** What it does say:

> "To approach security, the system must be analyzed as a recognizer for the language of its valid inputs, which must be clearly defined by designers and understood by developers." (Conclusion, p. 31)

Its Principle 1, "Starve the Turing Beast," p. 29:
> "a parser must not provide more than the minimal computational strength necessary to interpret the protocol it is intended to parse"

On Postel's Law, p. 30:
> "this policy maximizes interoperability at the unfortunate expense of consistent parser behavior, and thus at the expense of security."

**langsec.org home page**, https://langsec.org/, read myself:

> "LANGSEC posits that the only path to trustworthy software that takes untrusted inputs is treating all valid or expected inputs as a formal language, and the respective input-handling routines as a recognizer for that language. The recognition must be feasible, and the recognizer must match the language in required computation power."

**The rule the brief asked for is in this paper: Bratus, Hermerschmidt, Hallberg, Locasto, Momot, Patterson, Shubina, "Curing the Vulnerable Parser: Design Patterns for Secure Input Handling," ;login: vol. 42 no. 1, Spring 2017.** https://langsec.org/papers/curing-the-vulnerable-parser.pdf. Read myself.

> "The main input-handling pattern we discuss is the Recognizer Pattern. As a whole, a recognizer has the sole task of accepting or rejecting input: it enforces the rule of full recognition before processing. This pattern concentrates the logic responsible for strictly matching the input's syntax with the specification and discarding any inputs that don't match."

> "We say we have a shotgun parser where validation is spread across an implementation, and program logic grabs data from the input-handling code before the full data's correctness is assured. ... The antidote for this is separation of concerns: validation first, then a clear boundary at which the data has been validated to a clear specification—and not used before." (p. 35)

**Momot, Bratus, Hallberg, Patterson, "The Seven Turrets of Babel: A Taxonomy of LangSec Errors and How to Expunge Them," IEEE SecDev 2016.** https://langsec.org/papers/langsec-cwes-secdev2016.pdf. Read myself. This is the closest published match to the owner's ruling.

Antipattern g, "Permissive Processing of Invalid Input":
> "We argue that one should not be liberal, but definite—or explicit—about what is accepted."

Remedy f, "Do not transparently correct for invalid input":
> "If input does not validate correctly ... code should not make excuses for the input. For example, input handlers should reject input containing illegal entities, rather than discarding just the invalid portion of the input. ... Code that accepts invalid input definitionally has functionality beyond the specification"

The same remedy then makes an exception:
> "If it is necessary to support a buggy client that sends invalid input, it is preferable to amend the specification ... to account for that input formally, rather than treating it as an exception."

Remedy a:
> "Input should be fully validated ... Only once validation succeeds should any application logic proceed."

**Sassaman, Patterson, Bratus, "A Patch for Postel's Robustness Principle," IEEE Security & Privacy, March/April 2012, pp. 87–91.** https://langsec.org/papers/postel-patch.pdf. Read myself.

The patch:
> "Be definite about what you accept. Treat valid or expected inputs as formal languages, accept them with a matching computational power, and generate their recognizer from their grammar. Treat input-handling computational power as a privilege, and reduce it whenever possible."

> "Thus ambiguous input languages should be deemed dangerous and excluded from Postel's Robustness Principle requirements."

> "Authentication is no substitution for recognition, and trust in data should only be based on recognition, not source authentication."

They read RFC 1122's error-code example as "laudable tolerance" because it involves a fixed-length, unambiguous field.

**Citation error in the Patch paper.** It quotes the "must accept any datagram that it can interpret" passage and cites it to RFC 761. That passage is not in RFC 761, which I checked with grep. The "must" wording matches RFC 791 section 3.2; RFC 760 says "should." If the skill cites this passage, cite RFC 760 or RFC 791 directly.

### 4. The counterexample: HTML parsing

**WHATWG, HTML Living Standard, section 13.2.2 "Parse errors."** https://html.spec.whatwg.org/multipage/parsing.html, fetched 2026-12-12. Read myself.

> "This specification defines the parsing rules for HTML documents, whether they are syntactically correct or not. Certain points in the parsing algorithm are said to be parse errors. The error handling for parse errors is well-defined (that's the processing rules described throughout this specification), but user agents, while parsing an HTML document, may abort the parser ... at the first parse error that they encounter for which they do not wish to apply the rules described in this specification."

Section 1.11.2 "Syntax errors" in https://html.spec.whatwg.org/multipage/introduction.html:
> "To allow user agents to be used in controlled environments without having to implement the more bizarre and convoluted error handling rules, user agents are permitted to fail whenever encountering a parse error."

Section 1.11 "Conformance requirements for authors":
> "even though the processing of invalid content is in most cases well-defined, conformance requirements for documents are still important"

Section 1.6 "History" gives the WHATWG's founding principles:
> "technologies need to be backwards compatible, that specifications and implementations need to match even if this means changing the specification rather than the implementations, and that specifications need to be detailed enough that implementations can achieve complete interoperability without reverse-engineering each other."

Section 1.7 "Design notes":
> "implementation bugs have often become de-facto, and now de-jure, standards, as content is often unintentionally written in ways that rely on them before they can be fixed."

**W3C, "HTML Design Principles," A. van Kesteren and M. Stachowiak (eds.), W3C Working Draft, 26 November 2007.** https://www.w3.org/TR/html-design-principles/. Read myself.

Section 4.3 "Handle Errors":
> "Error handling should be defined so that interoperable implementations can be achieved. Prefer graceful error recovery to hard failure, so that users are not exposed to authoring errors."

Section 2.1.1:
> "Many sites use broken markup, such as badly nested elements (<b>a<i>b</b>c</i>), and both authors and users have expectations based on the error handling used by legacy user agents."

Section 3.2 "Priority of Constituencies":
> "consider users over authors over implementors over specifiers over theoretical purity."

What this says about when leniency is right:
- **The conditions that justified it.** There is an enormous existing corpus written by countless independent, often non-expert authors. That content cannot be recalled or retried. The person who sees the failure is a reader who cannot fix it.
- **What the WHATWG actually changed.** The leniency was made deterministic: every error has one specified recovery, so all parsers agree. That is RFC 9413's "range of valid expressions ... with precise definitions for error handling," not ad hoc guessing.
- **Errors stay errors.** Conformance checkers must report them.
- **Strictness stays allowed.** Agents in "controlled environments" may still fail at the first parse error.

**Tim Bray, "On Postel, Again," ongoing, January 11, 2004.** https://www.tbray.org/ongoing/When/200x/2004/01/11/PostelPilgrim. Read myself. Allman cites it.

> "the correct action is to halt processing on this particular message and immediately raise an alarm to the system's operators, as what we've just seen is evidence of severe breakage that probably needs urgent human attention."

> "I don't want forgiveness. I don't want liberalism."

Bray accepts liberal parsing for RSS, because "there has grown a culture of permissiveness." He argues for strictness in Atom because "Atom doesn't have an installed base."

**W3C, XML 1.0 (Fifth Edition), 26 November 2008, "fatal error" definition.** https://www.w3.org/TR/xml/. Read myself. It is the strict counterpart to HTML:

> "Once a fatal error is detected, however, the processor MUST NOT continue normal processing"

### 5. "Parse, don't validate"

**Alexis King, "Parse, don't validate," blog post, 2019-11-05.** https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/. Read myself.

> "a parser is just a function that consumes less-structured input and produces more-structured output. By its very nature, a parser is a partial function—some values in the domain do not correspond to any value in the range—so all parsers must have some notion of failure."

> "a program that does not parse all of its input up front runs the risk of acting upon a valid portion of the input, discovering a different portion is invalid, and suddenly needing to roll back whatever modifications it already executed"

> "Parsing avoids this problem by stratifying the program into two phases—parsing and execution—where failure due to invalid input can only happen in the first phase."

> "Push the burden of proof upward as far as possible, but no further. Get your data into the most precise representation you need as quickly as you can. Ideally, this should happen at the boundary of your system, before any of the data is acted upon."

> "Use a data structure that makes illegal states unrepresentable."

> "Avoiding shotgun parsing just means you shouldn't act on the input data before it's fully parsed"

King cites and quotes the Seven Turrets definition of shotgun parsing directly. Applied to this case: the type the reply decodes into should be "exactly one findings block." A reply with zero blocks or two blocks has no value of that type, so it fails at the boundary. Picking one block is a validator that quietly discards.

### 6. Strict validation of language-model output

**Anthropic, "Structured outputs," Claude Platform docs.** https://platform.claude.com/docs/en/build-with-claude/structured-outputs, fetched 2026-12-12; it is a living page. Read myself.

> "Without structured outputs, Claude can generate malformed JSON responses or invalid tool inputs that break your applications. Even with careful prompting, you might encounter: Parsing errors from invalid JSON syntax; Missing required fields; ..."

> "Structured outputs guarantee schema-compliant responses through constrained decoding"

The "Invalid outputs" section lists exceptions: refusals ("The output might not match your schema because the refusal message takes precedence over schema constraints"), `max_tokens` ("The output might be incomplete and not match your schema"), and enum casing:

> "Structured outputs don't guarantee the capitalization of string enum and const values ... The response completes normally, with no error and no special stop_reason. ... Compare enum values case-insensitively"

That last advice is a vendor-endorsed normalization, and it conflicts with a no-silent-normalization rule. The skill should face it. One option is to reject on a casing mismatch; another is to avoid enums whose values differ only in case, which the same doc also advises.

**OpenAI, "Structured model outputs," API docs.** https://developers.openai.com/api/docs/guides/structured-outputs, fetched 2026-12-12. Read myself.

> "Structured Outputs constrains completed, non-refusal model output to your supplied JSON Schema. Your application still needs to handle refusals, incomplete responses, and API errors, and validate any business rules that the schema does not express."

> "The model will always try to adhere to the provided schema, which can result in hallucinations if the input is completely unrelated to the schema."

> "Structured Outputs can still contain mistakes."

**OpenAI, "Introducing Structured Outputs in the API," August 6, 2024.** https://openai.com/index/introducing-structured-outputs-in-the-api/. Read myself.

> "Developers have long been working around the limitations of LLMs in this area via open source tooling, prompting, and retrying requests repeatedly"

> "model behavior is inherently non-deterministic—despite this model's performance improvements (93% on our benchmark), it still did not meet the reliability that developers need ... So we also took a deterministic, engineering-based approach to constrain the model's outputs"

> "Structured Outputs doesn't prevent all kinds of model mistakes."

**Tam et al., "Let Me Speak Freely? A Study on the Impact of Format Restrictions on Performance of Large Language Models," arXiv 2408.02442, August 2024.** Abstract read myself; the full paper I did not read.

> "we observe a significant decline in LLMs reasoning abilities under format restrictions. Furthermore, we find that stricter format constraints generally lead to greater performance degradation in reasoning tasks."

**On "malformed output as a signal rather than noise," I found nothing substantive.** An extended web search turned up only adjacent findings: format failures overlap with wrong answers, and format and correctness can come apart. No source I found argues the point, so the owner's "a malformed command suggests the caller is confused" rests on RFC 9413 section 5.1 and Bray by analogy, not on any language-model source.

Unverified leads:
- arXiv 2606.09395, "Empirical Study for Structured Output Control in LLMs for Software Engineering."
- arXiv 2408.08656, "LLMs Are Biased Towards Output Formats!"

The vendor docs do support a related point: constrained decoding removes the visible malformation but not the confusion behind it. OpenAI says a model forced into the schema "can result in hallucinations." So a well-formed `[]` is not evidence of a real pass.

### Synthesis

**Strict refusal is right when:**
- **The sender can be asked again cheaply.** RFC 9413 section 3 makes its whole case conditional on "the possibility of improving deployments through timely updates." Section 5.1 says errors are best sent "to the entity that made the error." A reviewer agent the tool spawns can be re-run.
- **The input is ambiguous, meaning it supports more than one reading.** RFC 760's license ends where "the meaning is still clear." The Patch paper says ambiguous input languages are "excluded from Postel's Robustness Principle requirements." RFC 9413 rejects processing "according to the inferred intent of the sender."
- **A wrong accept is costly or invisible.** Examples are a gate result, a trade, or a card charge. Bray: "halt processing ... and immediately raise an alarm." Allman: check "results from local 'cooperating' services."
- **The ecosystem is young or small, with one consumer and a few producers you control.** RFC 9413 section 5 says early implementations carry "a stronger obligation" to follow the spec. Bray argues strictness for Atom because it "doesn't have an installed base."
- **Accepting would mean correcting or dropping part of the input.** Seven Turrets remedy f: reject "rather than discarding just the invalid portion."

**Tolerance is right when:**
- **Senders are many, independent, and cannot be retried or fixed.** The HTML corpus and RSS fit this description.
- **The person who sees the failure is not the person who made it and cannot fix it.** That is the HTML design principle "users are not exposed to authoring errors."
- **The tolerated variation is unambiguous and does not change how the rest is read.** RFC 1122's unknown fifth error code, which "might be logged ... but it must not cause a failure," and Allman's uninterpreted must-be-zero fields both fit.
- **The tolerance is itself specified, deterministic, and still reported as an error.** HTML parse errors and RFC 7606 for BGP are the examples. Seven Turrets and RFC 9413 both say to write the accommodation into the specification rather than leave it to the parser.
- **A strict response would itself cause harm.** RFC 9413 allows silent discard by stateless endpoints facing unauthenticated senders, to avoid amplification.

**The cost trade.**
- **Refusing a reply that was actually fine** costs one more agent run: tokens, latency, and perhaps an operator's look. That cost is bounded and visible.
- **Accepting a reply wrongly** costs a recorded pass over real findings. That cost is unbounded and invisible: nothing downstream re-checks a pass, and RFC 9413 section 4.2 and Allman's "Dark Side" both describe how such tolerance "conceals problems." It also degrades the reviewer channel over time. Section 4.1 warns that tolerated errors "become entrenched," so the model's habit of emitting a draft block plus a correction would never be corrected.
- **The verdict.** The tool can always retry, has a single consumer, and acts on a gate result. Every source above that sets out conditions puts this case on the strict side. HTML's reasons for leniency (an unfixable installed base, an innocent reader) do not apply. RFC 760's own qualifier already rules out "the last block wins."

### Rulings

1. I listed RFC 791 and RFC 761 alongside the RFCs named in the brief, because the brief's "Postel's own statements" omitted them. If that is wrong, the cost is two extra citations.
2. I attribute RFC 1122 to Braden as editor, not to Postel. If that is wrong, the cost is nothing; the header confirms it.
3. Allman is cited from a 2022 Wayback snapshot because ACM blocked access. If the live text differs, a quote could be slightly off; the risk is low.
4. The "full recognition before processing" quote is cited to Curing the Vulnerable Parser (2017), not the Halting Problems paper, which does not contain it. If the skill cites Halting Problems for that rule, it misquotes.
5. I flagged the Patch paper's RFC 761 citation as an error rather than silently correcting it. If I misread it, the cost is a false accusation; the grep result is in a local scratch directory.
6. I added Bray, XML 1.0, and the W3C HTML Design Principles as supporting sources. If unwanted, the cost is three removable citations.
7. I report that no source treats malformed model output as a signal of confusion. If such a source exists, the skill misses a direct citation and leans on analogy instead.
8. I left Anthropic's case-insensitive enum advice flagged for the owner rather than resolved. If it is ignored, the skill contradicts vendor documentation without saying so.
9. In the synthesis I classified the reviewer-agent channel as "retry possible, one consumer, high cost of a false accept." If the owner sees it differently, the strict conclusion would need re-arguing.
10. Several findings belong in BACKLOG.local.md under the owner's backlog rule: the Patch paper's citation error, Allman's 1981 date for the principle, the enum-casing conflict, and the absence of model-output sources. My task was read-only, so I did not add them; the caller should.

