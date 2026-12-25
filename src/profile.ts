import { skeleton } from "./username";
import { decision } from "./common";
export function checkDisplayName(
  v: unknown,
  o: { protectedNames?: string[] } = {},
) {
  const reasons: string[] = [];
  if (
    typeof v !== "string" ||
    !v.trim() ||
    v.length > 512 ||
    /[\p{Cc}\p{Bidi_Control}\u200B\uFEFF]/u.test(v) ||
    !/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(v) ||
    Array.from(new Intl.Segmenter().segment(v)).length > 80
  )
    reasons.push("INVALID_DISPLAY_NAME");
  else if (o.protectedNames?.some((w) => skeleton(w) === skeleton(v)))
    reasons.push("PROTECTED_DISPLAY_NAME");
  return {
    valid: !reasons.length,
    reasons,
    decision: decision(
      !reasons.length
        ? "allow"
        : reasons[0] === "INVALID_DISPLAY_NAME"
          ? "block"
          : "review",
    ),
  };
}
