# Vibhav Yadav

I build AI agents, desktop software and real-time systems, across the whole
stack.

I'm a final-year Computer Science student at Lovely Professional University.
My favourite part of the work is the moment a messy idea becomes something you
can actually use.

- Résumé: https://vibhavy.dev/resume/general%20cv.pdf
- GitHub: https://github.com/Vibhav-y
- LinkedIn: https://www.linkedin.com/in/vibhav-yadav/
- Email: vibhavydm@gmail.com

## About

Make it work, then make it feel good: the empty states, the error copy, the
hundred milliseconds before a thing responds.

Currently going down the rabbit hole on RAG pipelines, retrieval quality,
developer tooling and data structures.

- Learned by needing: CRDTs, libgit2 bindings and agent loops
- Likes: robust backends, and interfaces with personality
- Certified: Cloud Computing, IIT Kharagpur (Elite)
- Rated: five stars in Java and Python on HackerRank

## Projects

Three things I built because I wanted them to exist.

### AudienceOS

An AI-native CRM where every campaign begins as a single sentence.

- Status: In Development (2025 to present)
- Stack: Next.js, PostgreSQL, AI, Analytics
- Area: AI & agents

AudienceOS is an AI-native customer relationship platform. You describe the outcome you want in plain language and it finds the audience, chooses the channel, writes the message, and presents a complete proposal — nothing is sent until you approve it, and every rupee of revenue is traced back to its source. Audience data from across channels is unified into a single queryable layer so you act on who your audience actually is instead of guessing.

The hard part: Letting an agent plan a whole campaign without letting it send one. It finds the audience, picks the channel and writes the message, then stops at an approval gate — and every rupee of revenue is traced back to where it came from.

Features:
- Describe a goal in a sentence, get a full campaign proposal
- Human-in-the-loop — nothing sends without your approval
- Unified audience profiles across channels
- Segment builder with live counts
- Revenue attribution traced back to source
- AI-assisted insights and summaries

Under the hood:
- Single queryable audience data layer
- Agentic campaign planning with approval gates
- End-to-end revenue attribution

### GitTool

A cross-platform desktop client that makes complex Git operations visual.

- Status: In Development (2024 to present)
- Stack: Electron, TypeScript, Git, Node.js
- Area: Native desktop
- Source: https://github.com/Vibhav-y/GitTool

GitTool is a cross-platform desktop client that wraps the messy parts of Git in a visual interface — branch graphs, side-by-side and inline diffs, stash management, conflict resolution, and interactive rebase. Built with Electron + TypeScript, the same UI ships natively on macOS, Windows, and Linux. The repo layer uses libgit2 bindings for performance, and a file-watcher keeps the UI reactive to external changes so the view never goes stale.

The hard part: Making the worst parts of Git — rebases, conflicts, stashes — something you can see, without shelling out to git. Repo operations go through libgit2 bindings, and a file watcher keeps the view current when you commit from the terminal.

Features:
- Visual branch graph with drag-to-merge and rebase
- Side-by-side and inline diff views with syntax highlighting
- Stash manager with named, browsable stashes
- One-click staging by file, hunk, or individual line
- Conflict resolution UI with three-way merge view
- Interactive rebase editor (reword / squash / drop)

Under the hood:
- libgit2 bindings — fast repo ops, no shelling out to `git`
- File-system watcher keeps the UI reactive to external commits
- Theme system with mono fonts and light/dark/system modes

### Jottr Workspace

A Notion-like collaborative workspace built for zero-friction teamwork.

- Status: Live (2024 to present)
- Stack: Next.js, Yjs, Supabase, PostgreSQL
- Area: Real-time sync

Jottr is a collaborative knowledge workspace built around CRDTs so multiple writers can edit the same document without conflicts, locks, or stale snapshots. The editor maintains a local copy of state via Yjs, applies operations optimistically, and reconciles with peers as they come online — including users who have been editing offline. Auth, persistence, and access control all run through Supabase, with Postgres row-level security enforcing per-document permissions at the database layer instead of a fragile middleware tier.

The hard part: Several people editing one document, some of them offline, and nobody losing a word. Yjs CRDTs merge the edits as peers come back online, and Postgres row-level security decides who may read them.

Features:
- Real-time multi-cursor editing with awareness presence
- Offline-first — local edits queue and merge on reconnect
- Block-based editor (headings, lists, code, tables, embeds)
- Nested workspaces and pages with drag-to-reorder hierarchy
- Public/private sharing with per-role access control
- Markdown import + export, with copy-as-rich-text

Under the hood:
- Yjs CRDT layer + Supabase Realtime for transport
- Row-level security: auth enforced in Postgres, not the API
- Lightweight presence sync built on Yjs awareness protocol

## How I work

1. Scope: start with the problem. Map the journey, name the constraints, and
   decide what a useful first version actually has to do. Most of what I cut,
   I cut here.
2. Build: make the system tangible. Connect interface, data and business logic
   in one working slice. A thing that runs end to end tells you more in a day
   than a plan tells you in a week.
3. Finish: care for the last mile. Edge cases, performance, interaction
   detail. Keep simplifying until it stops feeling like software and starts
   feeling obvious.

## Tools

- Languages: TypeScript, JavaScript, Python, Java, SQL
- Frontend: React, Next.js, Tailwind, HTML, CSS, TypeScript, JavaScript
- Backend: Node.js, Express, REST APIs, Supabase, TypeScript
- Data: PostgreSQL, MongoDB, Supabase, SQL
- Desktop and systems: Electron, Git, Node.js
- AI: RAG pipelines, agent loops, retrieval quality, embeddings
- Foundations: data structures, algorithms, cloud computing, networks

## Training and certificates

Full-Stack and DSA Training, W3Grads (June to July 2025). Built end-to-end
applications with React, Node.js, Express and MongoDB, and spent the rest of
it on the foundations: algorithms, databases and networks. The DSA half is the
part I still practise.

- Frontend Developer (React), HackerRank, 5 Nov 2025. Role certification
  assessing frontend development skills with React.
  Verify: https://www.hackerrank.com/certificates/8df53bbec066
- Python (Basic), HackerRank, 5 Nov 2025. Skill certification covering
  foundational Python programming.
  Verify: https://www.hackerrank.com/certificates/27eace2083ff
- Cloud Computing, NPTEL, Jan to Apr 2025. The 12-week IIT Kharagpur course,
  completed with an Elite grade.
- Data Platform Foundations, Oracle, 26 Mar 2026. Oracle Data Platform 2025
  Certified Foundations Associate.

## Writing

- [646 Packages I Didn't Write: What the npm Attacks of 2025 Mean for Your Project](https://vibhavy.dev/blog/npm-supply-chain-attacks.md) (Dec 3, 2026): In 2025, attackers phished npm maintainers and released a worm that spread through package install scripts. What actually happened, how it got onto developers' machines, and the specific settings that would have kept a typical Next.js project out of it, using this site's own dependencies as the example.
- [Passwords Are on Their Way Out: A Developer's Guide to Passkeys](https://vibhavy.dev/blog/passkeys-for-web-developers.md) (Nov 18, 2026): Google, Apple and Microsoft are steering their users away from passwords and toward passkeys. What a passkey actually is, why it stops phishing, what changes in your database and sign-in flow, and the problems that are still unsolved.
- [One Person, Many Channels: The Audience Data Layer in AudienceOS](https://vibhavy.dev/blog/one-audience-data-layer.md) (Oct 21, 2026): Every channel a business uses knows a slice of each customer. This is how AudienceOS stitches those slices into one person, keeps an event log instead of overwriting rows, compiles segments to SQL, and credits revenue to the campaign that earned it.
- [Plan, Don't Send: Approval Gates for an Agent in AudienceOS](https://vibhavy.dev/blog/agents-with-approval-gates.md) (Sep 16, 2026): How AudienceOS lets an agent plan a whole campaign, from audience and channel to the message itself, and still never sends anything without a person's yes. Tools are split by what they can break, proposals are stored as data, and approvals go stale when the campaign changes.
- [From TCS NQT to TCS Prime: My Journey So Far](https://vibhavy.dev/blog/tcs-nqt-to-prime.md) (Jul 15, 2026): A personal story about preparing for TCS NQT, unexpectedly getting shortlisted for TCS Prime, facing the interviews, and now waiting for the final result while reflecting on the lessons learned.

Every post: https://vibhavy.dev/blog.md

## Contact

Hiring, building something, or just saying hi: vibhavydm@gmail.com
