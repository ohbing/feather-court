function healthPulse(seconds, hp) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return 0;
  }

  const period = hp === 1 ? 1.08 : hp === 2 ? 1.5 : 0;
  if (period === 0) {
    return 0;
  }

  const phase = (seconds % period) / period;
  if (phase >= 0.45) {
    return 0;
  }

  const smooth = (t) => t * t * (3 - 2 * t);

  if (phase < 0.12) {
    return smooth(phase / 0.12);
  }
  if (phase < 0.225) {
    return 1 - smooth((phase - 0.12) / (0.225 - 0.12));
  }
  if (phase < 0.31) {
    return 0.55 * smooth((phase - 0.225) / (0.31 - 0.225));
  }
  return 0.55 * (1 - smooth((phase - 0.31) / (0.45 - 0.31)));
}
