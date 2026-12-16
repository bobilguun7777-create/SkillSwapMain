import { useEffect, useRef, useState } from "react";

const PENDANT_SIZE = 58;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export default function SigmaPendulum() {
  const [position, setPosition] = useState(() => ({
    x: Math.max(12, window.innerWidth - 82),
    y: 150,
  }));
  const [dragging, setDragging] = useState(false);
  const [wiggle, setWiggle] = useState(0);
  const dragOffset = useRef({ x: 0, y: 0 });
  const pointerOrigin = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);

  const anchor = { x: window.innerWidth - 30, y: 78 };
  const pendantCenter = {
    x: position.x + PENDANT_SIZE / 2,
    y: position.y + PENDANT_SIZE / 2,
  };
  const control = {
    x: (anchor.x + pendantCenter.x) / 2 + 12,
    y: (anchor.y + pendantCenter.y) / 2,
  };

  useEffect(() => {
    function keepPendantInView() {
      setPosition(current => ({
        x: clamp(current.x, 8, window.innerWidth - PENDANT_SIZE - 8),
        y: clamp(current.y, 112, window.innerHeight - PENDANT_SIZE - 82),
      }));
    }

    window.addEventListener("resize", keepPendantInView);
    return () => window.removeEventListener("resize", keepPendantInView);
  }, []);

  function startDrag(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    isDragging.current = true;
    setDragging(true);
    dragOffset.current = {
      x: event.clientX - position.x,
      y: event.clientY - position.y,
    };
    pointerOrigin.current = { x: event.clientX, y: event.clientY };
  }

  function movePendant(event) {
    if (!isDragging.current) return;
    if (
      Math.abs(event.clientX - pointerOrigin.current.x) > 3 ||
      Math.abs(event.clientY - pointerOrigin.current.y) > 3
    ) {
      setDragging(true);
    }
    setPosition({
      x: clamp(event.clientX - dragOffset.current.x, 8, window.innerWidth - PENDANT_SIZE - 8),
      y: clamp(event.clientY - dragOffset.current.y, 112, window.innerHeight - PENDANT_SIZE - 82),
    });
  }

  function stopDrag() {
    if (!isDragging.current) return;
    isDragging.current = false;
    setDragging(false);
    setWiggle(value => value + 1);
  }

  return (
    <div className="sigma-toy-layer" aria-label="Interactive sigma symbol">
      <svg className="sigma-string-layer" aria-hidden="true">
        <path
          className="sigma-cord-shadow"
          d={`M ${anchor.x} ${anchor.y} Q ${control.x} ${control.y} ${pendantCenter.x} ${pendantCenter.y}`}
        />
        <path
          className="sigma-cord"
          d={`M ${anchor.x} ${anchor.y} Q ${control.x} ${control.y} ${pendantCenter.x} ${pendantCenter.y}`}
        />
      </svg>
      <span className="sigma-anchor" aria-hidden="true" />
      <button
        className={`sigma-pendant ${dragging ? "is-dragging" : ""}`}
        style={{ left: position.x, top: position.y }}
        type="button"
        aria-label="Drag the sigma symbol around"
        title="Drag me around"
        onPointerDown={startDrag}
        onPointerMove={movePendant}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onClick={() => {
          if (!isDragging.current) setWiggle(value => value + 1);
        }}
      >
        <span className="sigma-glyph" key={wiggle}>Σ</span>
        <span className="sigma-label">SUM</span>
      </button>
    </div>
  );
}
