# How CRDTs Power Real-Time Editing in Jottr

> How the conflict-free replicated data types behind Jottr's collaborative editor work, why locks fail when people go offline, and what the approach cost in latency.

- Author: Vibhav Yadav
- Published: 2026-07-08
- Reading time: 4 min
- Tags: CRDT, Realtime, Yjs, Architecture
- Web page: https://vibhavy.dev/blog/crdts-in-jottr

When two people type into the same document at the same moment, something has to
decide what the final text looks like. The obvious answer is a lock or a
last-write-wins server, and both fall apart as soon as someone goes offline,
edits on a plane, and reconnects. In Jottr, every replica applies changes
locally without asking anyone, and all replicas are guaranteed to reach the
same state once they sync. That guarantee comes from CRDTs, conflict-free
replicated data types.[^1]

## The problem with a central referee

A traditional collaborative editor sends every keystroke through a server that
puts all operations into a single order. The usual technique is operational
transformation, or OT. It works, but correctness then depends on connectivity:
the server is the referee, and a client that can't reach it can't safely edit.

> **Careful: Where OT hurts**
>
> Operational transformation needs a central authority to transform concurrent
> operations against each other. That authority is a single point of failure, and
> it sets a latency floor: every edit waits for a round trip before it counts.

CRDTs drop the shared timeline. Each operation carries enough identity to be
commutative, so replicas can apply operations in any order and still end up in
the same state.

## Convergence, concretely

Consider two replicas that start from the same empty document and edit while
disconnected. Replica A types `Hi there`; Replica B types `Hi all`. There is no
server to arbitrate. When they finally sync, the merge is deterministic: both
sides compute the identical result from the same set of operations.

![Two replicas each applying local inserts, then converging to one deterministic string](https://vibhavy.dev/blog/crdt-merge.svg)

*Each replica applies its own operations offline, and both reach the same state when they sync, with no server deciding the result.*

This works because every inserted character gets a unique, totally ordered
identifier. When two inserts land at the same position, replicas break the tie
by comparing those identifiers, so every replica resolves it the same way.

## What this looks like in code

Jottr uses [Yjs](https://github.com/yjs/yjs) for the CRDT layer. A shared
document is a `Y.Doc` and its text lives in a `Y.Text`. Transport can be
anything that moves binary updates around; we use Supabase Realtime.

`collab.js`

```js
import * as Y from 'yjs'

const doc = new Y.Doc()
const text = doc.getText('body')

// Every local edit produces a compact binary update…
doc.on('update', (update, origin) => {
  if (origin !== 'remote') channel.broadcast(update)
})

// …and every remote update is applied optimistically.
channel.on('update', (update) => {
  Y.applyUpdate(doc, update, 'remote')
})

text.insert(0, 'Hi there') // local, instant, no round trip
```

The code has no acknowledgement step, no server-assigned sequence number and no
conflict handler. `Y.applyUpdate` is commutative and idempotent: applying the
same update twice is a no-op, and the order of updates doesn't matter.

> **Worth knowing: Idempotence makes delivery forgiving**
>
> Because applying an update twice changes nothing, delivery can be sloppy, and
> at-least-once transport is fine. Duplicate updates after a reconnect, a common
> source of sync bugs, simply have no effect.

## The cost: measuring latency

CRDTs have a cost. Every character carries metadata, and early builds of Jottr
felt sluggish on large documents. After moving to Yjs's optimized structural
encoding and batching updates per animation frame, perceived edit-to-render
latency dropped sharply:

*Chart: p95 edit-to-render latency on a 40-page document, before and after the encoding + batching rewrite.*

| week | p95 before (ms) | p95 after (ms) |
| --- | --- | --- |
| W1 | 240 | 240 |
| W2 | 235 | 150 |
| W3 | 250 | 96 |
| W4 | 242 | 70 |
| W5 | 248 | 58 |

Batching mostly helped the tail. A few slow updates per second had been
dragging p95 far above the median, and coalescing them once per frame removed
the stutter people noticed without changing correctness.

## When a CRDT is the wrong choice

CRDTs suit free-form concurrent editing. They're overkill for data with a
natural authority, such as a bank balance or an inventory count, where you want
a single source of truth to reject conflicting writes. They make sense when
staying available and working offline matter more than a central veto.[^2]

| Property            | OT (central)      | CRDT (Jottr)        |
| ------------------- | ----------------- | ------------------- |
| Offline editing     | Hard              | Native              |
| Server role         | Referee           | Relay               |
| Merge determinism   | Server-decided    | Math-guaranteed     |
| Metadata overhead   | Low               | Higher (per-op)     |

Jottr is a workspace where people draft on trains and sync later, which is why
it uses the right-hand column.

[^1]: Shapiro, M., Preguiça, N., Baquero, C., & Zawirski, M. (2011). *Conflict-free Replicated Data Types*. INRIA Research Report 7687.
[^2]: Kleppmann, M., & Beresford, A. R. (2017). *A Conflict-Free Replicated JSON Datatype*. IEEE Transactions on Parallel and Distributed Systems.
