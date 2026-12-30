export function keyboardAction(key: string): "pass" | "shot" | "switch" | null {
  return key.toLowerCase() === "e"
    ? "pass"
    : key === " "
      ? "shot"
      : key.toLowerCase() === "q"
        ? "switch"
        : null;
}
export function joystickKeys(x: number, y: number) {
  const keys: string[] = [];
  if (x > 12) keys.push("d");
  if (x < -12) keys.push("a");
  if (y > 12) keys.push("s");
  if (y < -12) keys.push("w");
  return keys;
}
