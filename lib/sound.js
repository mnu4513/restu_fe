let audio;
export function ding() {
  try {
    audio = audio || new Audio("/sounds/ding.mp3");
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {}
}
