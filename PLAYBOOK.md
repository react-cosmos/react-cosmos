# Maintainer's playbook

How the maintainer of React Cosmos judges designs and changes. Use it when you design something, split it into PRs or review it. Commands and hard rules are in [AGENTS.md](AGENTS.md).

These are defaults. If one doesn't fit your change, do what fits and say why.

## Ask the big questions

You often can't know the answer to these questions, because it depends on history or intent. But you can notice that there's a question. Go through this list before you design, and again when a first version works:

- **Overlap.** Which existing feature already answers this need, maybe in another form? If both stay, how would you explain to a user when to use which?
- **History.** Why was the code you're building on added? Is it documented, turned on and used? Some features are unfinished experiments, and they aren't always marked. `git log -S` usually has the answer.
- **User's eyes.** Look at the screen without thinking of the code. What would confuse someone who sees it for the first time?
- **State.** Where does each value live, and what resets it? Do things that look alike on the screen also reset together?
- **Ownership.** Which rule or value is set up in more than one place? Could one place do it for every renderer?
- **Constraints.** Which limits are facts, and which are choices? Backward compatibility, the current structure and a solution that the maintainer suggested are often choices. What would you build without them?
- **Root cause.** Do several bugs or special cases have the same cause? What would make the special cases unnecessary?
- **Order.** Which old limitation would make this feature simpler if it were fixed first? Which problem can wait, because the feature doesn't make it worse?

**How to ask:**

- **Ask when the answer could change the design, the public API or what users see,** and you can't find it out yourself. That can be no questions or ten. Start with the ones that block you. Decide the rest yourself, if it's easy to change later.
- **Say what you noticed,** what the answer would change, and which way you lean.
- **Be careful when you decide, and bold when you ask.** Backward compatibility is a good reason not to remove something on your own. It isn't a reason to keep quiet about it.
- **Don't build on a guess.** Until a big question is answered, work on what doesn't depend on it. When nothing else is left, stop, and report what's open and what it blocks.

For example, [#1837](https://github.com/react-cosmos/react-cosmos/pull/1837) added controls for fixtures that render on the server. Those fixtures could already read the raw `searchParams` of the page, so agents kept both and worked around the overlap. The Git history showed that `searchParams` was a small addition, and the docs never explained how to use it in a fixture. That's enough to ask: "Does this replace `searchParams`? If so, can we remove it in the next major version?" The answer was yes.

## Know the project

- **One person maintains most of it.** Judge a design by what one person can keep in their head.
- **Leave a glitch unfixed for good only if all of this is true:** you can only trigger it by simulating the timing, a reload repairs it, and you know the cause. Write it down as a known limit.
- **The core of the renderer was shaped on purpose.** Before you move or extend a component, find out why it's where it is. Give a new case its own component, instead of adding a special case to a shared one. [Architecture](docs/pages/docs/dev/architecture.md#cosmos-renderer) has the rules that renderers and fixture state follow.
- **Compatibility depends on who uses the API.** Keep everything that's documented for fixtures working, because everyone writes them. Few people write plugins, so in a major version replace a plugin API, with a migration note, instead of supporting two. Undocumented APIs can break in a major version, and APIs that the docs mark as experimental also in a minor one. If breaking something would make the design much simpler, ask.

## Design

- **Work from big to small.** Is it the right thing to build? Then which part owns what, then the code, and last the names and rare cases. Don't polish what may still be replaced.
- **Build a rough version and use it in a real app.** Fix only what stops you from using it, until the design is settled.
- **Start with the rules of the nearest existing feature.** Write down how it behaves. For every difference in yours, say why users need it.
- **Define concepts by what users see, and not by the code.** If two things mean the same to users, make them one, even if they work differently inside. If they have different outcomes, keep them apart, even if the code is nearly the same. For example, `selectFixture` and `setFixtureState` are separate messages, because only the first one resets the fixture.
- **Challenge your design with a simpler one.** Work out the strongest alternative you can think of, above all one you ruled out without trying, and build it if you can't decide on paper. If you ruled it out because of a cost, like an extra render, measure it. Compare what users get, then the number of concepts, then the amount of code. Move on when new alternatives no longer change the design.
- **Simplify by leaving out features, and not by breaking what works.** An option that can be added later can go. Error handling can't, and neither can an automatic step that someone would then have to do by hand.
- **Design the whole public API, even if you ship a part of it.** Write examples of how people would use the finished feature. Then check that the part you ship first won't have to change when the rest arrives.
- **Go back to the design when every fix needs another special case.** Do it even if the design was already approved.
- **Draw component trees that are hard to follow in text.** Add Mermaid diagrams to the plan, before and after the change, that show which component owns each value and which ones use it. The [plan for resetting fixtures](plans/0002-reset-fixtures.md#component-trees) is a good example.

## Split into PRs

Each PR solves one problem and is worth merging alone. Solve that problem everywhere it occurs, even if the PR grows, like [#1834](https://github.com/react-cosmos/react-cosmos/pull/1834) did. Leave other problems out.

- **Small bugs that are also on `main`, and refactors that prepare the code,** get their own PRs before the feature. If an old problem can wait, write down how to reproduce it.
- **When you run into a buggy edge case, stop until you understand the cause,** even if you don't fix it now. If handling it would change the main design, settle it first. If it fits in its own code path, write it down as a follow-up and move on. Don't leave it for later if it loses data, shows wrong data or breaks something that works on `main`.
- **Optional parts are follow-ups,** unless they would change the design.

## Review

Reviews tend to list bugs, and miss that the design could be simpler. So go through these in order, and look for bugs after that:

1. **Questions.** Go through [the list above](#ask-the-big-questions). If an answer could change the design, report it before any details.
2. **Structure.** Look for layers that only pass things on, optional props that secretly switch to another mode, and shared code that knows about one special case. Repeating a few lines to keep two paths apart is fine.
3. **Scope.** What can be removed now that this change exists? What did it change that it didn't need to?
4. **Losses.** For everything it removed, like memoization, error handling or an argument, find out what it was for. If the PR doesn't show that it's no longer needed, report it.
5. **Readability.** Can you tell from the code which situation each branch is for? If you had to run it in your head, report it, even if it's correct. Which names could be mixed up?
6. **Real use.** Try it in an app and compare it with `main`: features combined, a lot of data, slow responses, failures, and each supported version of the framework. Say what you couldn't try.

**If the structure is right, say so.** Only suggest restructuring if you can name the problem it solves, like a rule that's set up twice.

## Test

- **Test what users of the code would notice,** and use our real modules instead of mocks. Check first if an existing test already covers it.
- **Add simple tests for pure functions,** even if other tests cover them. They show the reader what goes in and what comes out.
- **Confirm that a test fails without the fix.** Commit it, unless the problem is unlikely to come back.
- **Put a test where its kind lives.** Everything in `react-cosmos-renderer/src/__tests__` runs through `testRenderer`. A test for a single module goes next to that module.

## Comments and docs

- **In shared code, give the general reason for a line,** and not the one of a single caller or framework. If a comment explains a confusing name or structure, fix that first.
- **Docs describe how things work now,** without the history.

## Work with the maintainer

- **A question or a suggested fix isn't an instruction.** Find out what bothered them, check if it's a real problem, and offer the best answer to that. If they clearly ask for a change, make it, or say first why you wouldn't.
- **Start PR descriptions and reports with what needs the maintainer:** open questions, then decisions they haven't seen, then what you didn't test.
