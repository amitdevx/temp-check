export type Decision = "allow" | "verify" | "review" | "retry" | "block";
export function decision(...values: Decision[]): Decision {
  const order: Decision[] = ["block", "retry", "review", "verify", "allow"];
  if (values.some((v) => !order.includes(v)))
    throw new TypeError("Invalid decision");
  return order.find((d) => values.includes(d)) ?? "allow";
}
export function limits(min: number, max: number) {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min < 1 ||
    max < min ||
    max > 65536
  )
    throw RangeError("Invalid length policy");
}
export async function bounded<T>(
  work: (signal: AbortSignal) => Promise<T>,
  timeout = 1800,
): Promise<T> {
  limits(1, timeout);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error("Timeout"));
        }, timeout);
      }),
      work(controller.signal),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
