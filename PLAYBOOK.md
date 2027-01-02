# Maintainer's playbook

How to design, split and review changes in React Cosmos the way its maintainer would. It extends [AGENTS.md](AGENTS.md), which has the commands and hard rules.

It was distilled from building [server inputs](https://github.com/react-cosmos/react-cosmos/pull/1814), where the maintainer had to step in often. It's a best effort, based on one feature. Use it next to a normal review, which is better at finding bugs, and trust the code over this file when they disagree.

**It's for deciding and judging, not for building.** Use it to question a design before work starts, and to review the result as often as it takes. An agent with a narrow task, like building a slice, doesn't need it. Give that agent the goal, the facts and the limits, and leave room for ideas that nobody thought of. Then hold the result against this file.

## Three ideas behind everything else

1. **Settle first what could make the rest pointless.** Is it the right thing? Then who owns what, how to slice it, the code, and last the names and rare cases. The biggest waste is perfecting something that gets replaced.
2. **Every part has one clear job, in one place.** You can say what it is, who owns it and what rule it follows in a sentence or two, without an exception. This usually means fewer concepts. Fewer lines come second.
3. **Test the reasons, not only the code.** Designs go wrong on plausible claims that nobody checked, like "this would cost an extra render" or "we can't change that".

## Ask the big questions

The biggest improvements to server inputs started as questions, and the maintainer had to ask most of them. You often can't know the answer, because it depends on history or intent. **You can still notice that there's a question.**

Look through these lenses before designing, again when the first version works, and before each PR:

- **Overlap.** Which existing thing already answers this need, maybe at another level of abstraction? If both stay, how would you explain to a user when to use which?
- **History.** When was each neighboring feature added, and why? Is it documented, and does anything use it? Was it an early attempt at what you're building now? `git log -S` answers most of this in a minute.
- **User's eyes.** Look at the screen without thinking of the code. Which things look alike but behave differently? What has two names, or two places?
- **Lifetime.** Where does each value live, who changes it, what resets it, and does it survive a reload? Is that the same for its siblings? If not, would users understand why?
- **Ownership.** Which rule or value is set up in more than one place? Could one place do it for every renderer?
- **Constraints.** Which limits are facts, and which are choices? Consider backward compatibility, the wording of the request and the current structure. What would you build without them?
- **Root cause.** Do several bugs or special cases have the same cause? Is there a simple fact that would make the special cases unnecessary?
- **Order.** Which old limitation would make this feature simpler if it were fixed first? Which problem can wait, because the feature doesn't make it worse?

**How to ask:**

- Bring the three to five questions that could change the most, before smaller findings.
- For each one, say what you noticed and where, what the answer could simplify, what it could break, and which way you lean.
- **Be careful when you decide, and bold when you ask.** Backward compatibility is a good reason not to remove something on your own. It isn't a reason to keep quiet about it.
- Don't turn a question into a change until it's answered.

For example, fixtures in Next.js used to receive the raw `searchParams`. Server inputs are a better answer to the same need, but agents kept both and worked around the overlap. The history shows a small addition that was never documented as a fixture prop. That's enough to ask: "Do inputs replace this? If so, can we remove it in the next major version?"

## What to know about this project

- **It's a development tool, mostly maintained by one person.** Judge a design by what one person can keep in their head. A rare glitch that the next change or a reload repairs can be fine.
- **Some features at the edges are experiments,** and they aren't always marked. Few people may use them. Check their history before you design around them, and ask.
- **How much compatibility matters depends on the API.** Fixtures are what everyone writes. Few people write UI plugins. In a major version, prefer replacing an API, with a migration note, over supporting two.
- **The old core was shaped on purpose.** Each layer of the renderer's component tree has a reason. Find it before you move something, and give new cases an equally deliberate place.
- **One renderer leads and the others follow.** The primary renderer, normally the one inside the UI, shares its fixture state, and the others mirror it. Renderers must also work on their own, without the UI, for example for visual tests.
- **What you do to a fixture is temporary.** Reloading the UI or selecting the fixture again starts over.
- **Fixture state is always sent whole,** never as a patch. That's why the next change repairs a mismatch.
- **A fixture must never disconnect its renderer,** even when it fails.

## Designing

- Keep the goal fixed, and treat ideas about how to reach it as suggestions, even when they sound sure.
- **Write down how the nearest existing thing behaves,** and start with the same rules. Keep a difference only if users need it, or if you tried sharing and it failed. Working differently inside isn't a reason.
- Build a rough version and use it in a real app. Fix only what stops you from using it, until the design is settled.
- **Build the strongest simpler alternative,** above all one you rejected on paper. Compare what users get, then concepts, then lines.
- Merge what means the same to users. Keep apart what has a different outcome, even if the code is the same.
- Design the whole public API, even if you ship a part of it.

**Know when to stop, and when to go back.** Move on when a new alternative no longer changes the design. Go back, even if it undoes approved work, when several bugs share a cause, each fix needs another mechanism, a small fix touches several core files, or a name no longer fits.

**Simplifying has a cost too.** For everything you remove, find what depended on it and what gets worse: speed, errors or manual work. It isn't simpler if someone now has to remember a step.

## Slicing into PRs

A big working branch is for learning, and doesn't get merged. Put what it taught you in a plan, and merge that plan as the first PR, so that it isn't stuck on a branch that goes stale. Then build each slice from `main`, or on top of the PR it needs, and ask again what can be simpler.

**Every slice also updates the plan.** Finished slices are settled, and only a big discovery should reopen them. The slices ahead stay open, because each one finds something out. After each slice, check if the rest still makes sense.

| What you found                                                        | What to do                                                      |
| --------------------------------------------------------------------- | --------------------------------------------------------------- |
| Small problem that also exists on `main`                              | Its own PR, now                                                 |
| Old limitation whose fix makes the feature simpler                    | Its own PR, before the feature                                  |
| Refactor that prepares the code and changes no behavior               | Its own PR, before the feature                                  |
| Without it, the feature contradicts itself, loops or breaks something | Part of the core                                                |
| Optional                                                              | Follow-up, once you know that it can't change the core          |
| Old problem that the feature doesn't make worse                       | Write down how to reproduce it, and move on                     |
| Fixes that keep revealing new cases                                   | Stop. Describe the problem without a solution, as separate work |

- **Each slice is worth merging alone.** Size isn't the test: a focused PR can grow to fix its problem everywhere, as [#1834](https://github.com/react-cosmos/react-cosmos/pull/1834) did.
- **When a slice leaves out something the reference had,** find the case it was there for and test it.

**When you run into a buggy edge case, stop until you understand it.** Once you're sure of the cause and know that it's contained, look at what handling it would do to the design:

- **It bends the main design:** settle it before you build further, because everything else depends on it.
- **It fits in its own code path, next to the main one:** write down the problem and its cause, and move on. It can be added later. If the fix is small and local, do it right away.

If it's rare and harmless, it can stay a known limit. Never do that with lost or wrong data, a tool that's unusable after a failure, or a regression you haven't pointed out.

## Reviewing

Agents tend to fill a review with bugs and missing features, and skip what the maintainer looks at first. So do each pass on its own, and write down what it gives before you start the next.

1. **Questions.** Go through the lenses above.
2. **Owners.** List every rule ("when X happens, do Y") and every piece of information the change touches, with all the places that have it, also outside the diff. Look for made-up values, layers that only forward, optional props that secretly select a mode, and shared code that knows about one special case. Repeating a few lines to keep two paths apart is fine.
3. **Leftovers.** What does the change make obsolete? What does it change that it didn't need to? Take out anything you'd describe as "also".
4. **Losses.** What did the change remove, like memoization, error handling or an argument? Show that it did nothing, or keep it.
5. **Reader.** Explain the hardest part from the code alone: which situation is each branch for? If you had to run it in your head, that's a finding, even if it's correct. Then put the names side by side: which could be mixed up, and which don't say what the thing does?
6. **Tests.** See below.
7. **Real use.** Features combined, large data, slow responses, failures, every supported version. Compare the screen, messages and timing with `main`.
8. **Bugs.** Before every merge, by a fresh reviewer who gets the code and the goal, but not your opinions. Check their reasons. Don't count votes.

Report the most important points across all passes. **If the structure is right, say so and stop.** A change doesn't need to be restructured because it could be.

## Testing

What matters is the kind of test, not how many there are. Some PRs need fewer, and some need more.

- **Test what users of the code would notice,** through the existing test suites. Look there first, because the case may already be covered.
- **Avoid mocking our own modules.** It's brittle, and it skips the part that could break.
- **Add simple tests for pure functions,** even if other tests cover them. They show the reader what goes in and what comes out, and cost little to maintain.
- **Keep each suite at one level.** A lower-level test belongs next to its module. If a test has to be unusual, say why in a comment.
- **Confirm that a test fails without the fix.** It doesn't always have to be committed: skip it if the regression is unlikely, or if it only pins down an internal detail.
- **A skipped test is a note from the past.** It often marks a limitation that was accepted or postponed.

## Writing

- **Names** follow the conventions nearby. Otherwise they say what a thing is or does.
- **Comments** say what the code can't, in that file's own terms: shared code doesn't explain one framework's quirks. Tricky timing gets one explanation at the top. Fix names and structure before you add a comment.
- **Docs** describe how things are now, without history, and only give advice that users need.

## Working with the maintainer

- **Settle yourself** what you can measure, look up or build both ways. **Ask** about what users see, public API, where state lives, and accepted losses. Recommend one option, with its real cost and what would change your mind.
- **A question isn't an instruction,** but it may point to a flaw. Check before you defend the code, and disagree if the evidence does. If they suggest a fix, find out what bothered them and offer the best answer to that.
- **If an important answer is missing,** ask, and do what doesn't depend on it in the meantime. Once it blocks the rest, stop and wait. Don't guess and build on it: answering a question takes the maintainer less time than reviewing everything that follows from a wrong guess.
- **Hand over** open questions, decisions and deviations first. Then a diagram of the parts and who owns what, before and after, a reading order, the limits, and what you didn't test. If it can't be read in one sitting, it's too big.
