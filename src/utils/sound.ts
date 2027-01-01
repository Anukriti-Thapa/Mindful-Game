let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Ignore autoplay restrictions gracefully
    });
  }
  return audioCtx;
}

function playSoftNote(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function playQuestCompleteChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playSoftNote(ctx, 523.25, 0, 0.32, 0.08, 'sine');     // C5
  playSoftNote(ctx, 659.25, 0.08, 0.38, 0.075, 'sine'); // E5
  playSoftNote(ctx, 783.99, 0.16, 0.5, 0.065, 'triangle'); // G5
}

export function playStageUpChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playSoftNote(ctx, 440.0, 0, 0.35, 0.07, 'sine');      // A4
  playSoftNote(ctx, 554.37, 0.1, 0.35, 0.07, 'sine');   // C#5
  playSoftNote(ctx, 659.25, 0.2, 0.42, 0.075, 'sine');  // E5
  playSoftNote(ctx, 880.0, 0.3, 0.65, 0.07, 'triangle'); // A5
}

export function playBloomFanfare() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
  notes.forEach((freq, idx) => {
    playSoftNote(ctx, freq, idx * 0.11, 0.85, 0.075, idx === notes.length - 1 ? 'triangle' : 'sine');
  });
}

export function playSkipTick() {
  const ctx = getAudioContext();
  if (!ctx) return;
  playSoftNote(ctx, 360, 0, 0.14, 0.04, 'sine');
}
