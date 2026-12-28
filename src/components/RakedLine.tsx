/** A divider: three lines raked in sand that part around a pebble. `at` is where the pebble lies, from 0 to 1. */
export default function RakedLine({ at = 0.5 }: { at?: number }) {
  return (
    <div aria-hidden data-reveal="rule" className="raked-line" style={{ gridTemplateColumns: `${at}fr 7.5rem ${1 - at}fr` }}>
      <i />
      <svg viewBox="0 0 120 40" width="120" height="40">
        <path d="M0 14.5H18C42 14.5 46 7.5 60 7.5S78 14.5 102 14.5H120M0 26.5H18C42 26.5 46 33 60 33S78 26.5 102 26.5H120" />
        <path d="M0 20.5H18C42 20.5 46 13 60 13S78 20.5 102 20.5H120" />
        <ellipse cx="60" cy="21" rx="7.5" ry="4.6" />
      </svg>
      <i />
    </div>
  );
}
