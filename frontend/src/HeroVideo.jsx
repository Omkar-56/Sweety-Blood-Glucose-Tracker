import { useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

export default function HeroVideo() {
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);

  function togglePlay() {
    const player = video.current;
    if (player.paused) player.play().catch(() => setPlaying(false));
    else player.pause();
  }

  return (
    <figure className="hero-video" aria-label="Sweety product demo">
      <video ref={video} src="/sweety-demo.mp4" poster="/sweety-demo.webp"
        autoPlay muted loop playsInline aria-label="How to use Sweety"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      <button aria-label={playing ? "Pause demo" : "Play demo"} onClick={togglePlay}>
        {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
      <figcaption className="sr-only">
        Save a sample after-dinner reading of 126 mg/dL, review the four readings
        and daily average, then see the same day on the monthly chart.
      </figcaption>
    </figure>
  );
}
