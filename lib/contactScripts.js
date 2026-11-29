// Each script is a sentence broken into plain text and blanks. The blanks are
// the form: whatever the visitor types drops straight back into the sentence,
// and that sentence is what gets sent.
//
// A { opt: [...] } group is shown on screen like everything else, but it is
// left out of the sent message when its blanks come back empty — so skipping
// an optional detail never sends a stranded "It's ." fragment.

const blank = (key, placeholder, width, options = {}) => ({
  key, placeholder, width, required: true, ...options,
})
const soft = (key, placeholder, width, options = {}) =>
  blank(key, placeholder, width, { required: false, ...options })

const NAME = blank('name', 'your name', 11)
const EMAIL = blank('email', 'you@somewhere.com', 17, { type: 'email' })

export const CONTACT_SCRIPTS = [
  {
    id: 'recruiter',
    label: 'A recruiter',
    hint: 'Hiring for a role',
    subject: (v) => `Role: ${v.role} — ${v.name}`,
    script: [
      'Hi Vibhav, I’m ', NAME,
      ' from ', blank('company', 'company', 12),
      '. We’re hiring for a ', blank('role', 'the role', 14),
      ' and I think you’d be a good fit.',
      { opt: [' It’s ', soft('setup', 'remote / hybrid / onsite', 22), '.'] },
      ' You can reach me at ', EMAIL, '.',
      { opt: [' ', soft('note', 'anything else?', 18)] },
    ],
  },
  {
    id: 'project',
    label: 'Work on something',
    hint: 'A build, a brief, a collaboration',
    subject: (v) => `Project: ${v.project} — ${v.name}`,
    script: [
      'Hi Vibhav, I’m ', NAME,
      { opt: [' from ', soft('company', 'company or solo', 15)] },
      '. I’m building ', blank('project', 'what it is', 16),
      ' and I could use a hand with ', blank('need', 'the part you’d own', 18), '.',
      { opt: [' I’m hoping to start ', soft('timeline', 'when', 12), '.'] },
      ' Reach me at ', EMAIL, '.',
      { opt: [' ', soft('note', 'anything else?', 18)] },
    ],
  },
  {
    id: 'hello',
    label: 'Just saying hi',
    hint: 'A question, a thought, a hello',
    subject: (v) => `Hello from ${v.name}`,
    script: [
      'Hi Vibhav, I’m ', NAME, '.',
      { opt: [' I found your work through ', soft('source', 'where?', 12), '.'] },
      ' I wanted to say ', blank('message', 'what’s on your mind', 22), '.',
      ' Reach me at ', EMAIL, '.',
    ],
  },
]

const filled = (values, key) => (values[key] || '').trim()

// Every blank in a script, groups flattened — used for validation and resets.
export function scriptBlanks(script) {
  return script.flatMap((part) => {
    if (typeof part === 'string') return []
    if (part.opt) return scriptBlanks(part.opt)
    return [part]
  })
}

// Recursive join; only the outermost call tidies whitespace, so a nested
// group never loses the space that separates it from the clause before it.
function compose(script, values) {
  return script
    .map((part) => {
      if (typeof part === 'string') return part
      if (part.opt) {
        const blanks = scriptBlanks(part.opt)
        if (blanks.some((b) => !filled(values, b.key))) return ''
        return compose(part.opt, values)
      }
      return filled(values, part.key)
    })
    .join('')
}

export function renderScript(script, values) {
  return compose(script, values).replace(/\s{2,}/g, ' ').trim()
}
