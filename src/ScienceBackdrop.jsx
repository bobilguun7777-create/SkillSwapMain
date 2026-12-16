export default function ScienceBackdrop() {
  return (
    <div className="science-backdrop" aria-hidden="true">
      <div className="shooting-starfield">
        <span className="shooting-star star-one" />
        <span className="shooting-star star-two" />
        <span className="shooting-star star-three" />
      </div>
      <span className="science-note note-energy">E = mc²</span>
      <span className="science-note note-motion">F = ma</span>
      <span className="science-note note-triangle">a² + b² = c²</span>
      <span className="science-note note-integral">∫ f(x) dx</span>
      <span className="science-note note-wave">λ = v / f</span>
      <span className="science-note note-sum">Σ xᵢ = 1 + 2 + 3 + …</span>
      <span className="science-note note-pi">π ≈ 3.14159</span>
      <span className="science-note note-quadratic">x = (−b ± √(b² − 4ac)) / 2a</span>
      <span className="science-note note-chemistry">2H₂ + O₂ → 2H₂O</span>

      <svg className="science-sketch sketch-orbit" viewBox="0 0 180 140">
        <circle cx="90" cy="70" r="21" />
        <ellipse cx="90" cy="70" rx="72" ry="30" transform="rotate(-28 90 70)" />
        <ellipse cx="90" cy="70" rx="72" ry="30" transform="rotate(32 90 70)" />
        <circle className="sketch-dot" cx="150" cy="42" r="4" />
      </svg>

      <svg className="science-sketch sketch-wave" viewBox="0 0 220 150">
        <path d="M24 18v108h178M26 74h174" />
        <path d="M35 73c15-1 15-49 31-49s16 98 32 98 16-98 32-98 16 98 32 98 16-49 31-49" />
        <path d="M64 68v12M127 68v12M66 87h60" />
      </svg>

      <svg className="science-sketch sketch-vectors" viewBox="0 0 180 160">
        <path d="M28 132h122M32 136V23" />
        <path d="M36 126 124 42M124 42 119 61M124 42 105 46" />
        <path d="M36 126 132 126M132 126 115 117M132 126 115 135" />
        <path d="M74 126a39 39 0 0 1 12-28" />
      </svg>
    </div>
  );
}
