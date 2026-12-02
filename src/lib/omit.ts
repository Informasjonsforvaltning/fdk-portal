export function omit(originalObj: object | undefined, keysToOmit: string[]) {
  return Object.fromEntries(
    Object.entries(originalObj ?? {}).filter(
      ([key]) => !keysToOmit.includes(key)
    )
  );
}
