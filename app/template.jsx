// Re-mounts on every route change, so the CSS animation below doubles as a
// lightweight page transition.
//
// This used to wrap children in a framer-motion element that animated to
// opacity 1 / y 0 / scale 1 with `initial={false}` — i.e. to the values they
// already had. It rendered nothing visible and pulled the whole animation
// library into every route's bundle. A keyframe does the same job for free.
export default function Template({ children }) {
  return <div className="route-fade">{children}</div>
}
