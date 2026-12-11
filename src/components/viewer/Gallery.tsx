"use client";

type GalleryProps = {
  index: number;
  count: number;
  onPrev: () => void;
  onNext: () => void;
  /** O que as setas trocam: imagens da peça (padrão) ou peças de um conjunto. */
  unit?: "image" | "piece";
};

function Arrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" shapeRendering="crispEdges">
      <path
        fill="currentColor"
        d={
          direction === "left"
            ? "M8 1h2v2H8zM6 3h2v2H6zM4 5h2v4H4zM6 9h2v2H6zM8 11h2v2H8z"
            : "M4 1h2v2H4zM6 3h2v2H6zM8 5h2v4H8zM6 9h2v2H6zM4 11h2v2H4z"
        }
      />
    </svg>
  );
}

/** Setas laterais e indicador "2 / 8". Não renderiza nada com uma imagem só. */
export function Gallery({ index, count, onPrev, onNext, unit = "image" }: GalleryProps) {
  if (count <= 1) return null;
  const word = unit === "piece" ? "Peça" : "Imagem";

  return (
    <>
      <button
        type="button"
        onClick={onPrev}
        aria-label={`${word} anterior`}
        className="viewer-btn absolute top-1/2 left-2 z-10 size-11 -translate-y-1/2 border-2 border-[#2a2a2f] bg-[#111113]/90 shadow-[2px_2px_0_0_#000]"
      >
        <Arrow direction="left" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label={unit === "piece" ? "Próxima peça" : "Próxima imagem"}
        className="viewer-btn absolute top-1/2 right-2 z-10 size-11 -translate-y-1/2 border-2 border-[#2a2a2f] bg-[#111113]/90 shadow-[2px_2px_0_0_#000]"
      >
        <Arrow direction="right" />
      </button>
      <p
        aria-live="polite"
        className="font-pixel absolute bottom-3 left-3 z-10 border-2 border-[#2a2a2f] bg-[#111113]/90 px-2 py-1 text-lg leading-none text-white tabular-nums shadow-[2px_2px_0_0_#000]"
      >
        <span className="sr-only">{word} </span>
        {index + 1} / {count}
      </p>
    </>
  );
}
