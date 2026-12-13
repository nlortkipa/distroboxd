/** Ratings are stored in half stars: 1 is ½ star, 10 is five stars. */
export const maxRating = 10;

export function isRating(value: unknown): value is number {
  return (
    Number.isInteger(value) && Number(value) >= 1 && Number(value) <= maxRating
  );
}

/** "3½ stars", "1 star", "½ star". */
export function ratingLabel(rating: number) {
  const whole = Math.floor(rating / 2);
  const half = rating % 2 === 1;
  const text = `${whole || ""}${half ? "½" : ""}` || "0";
  return `${text} star${rating === 2 ? "" : "s"}`;
}

/** An average rating in stars with one decimal, like "4.3". */
export function formatAverage(average: number) {
  return (average / 2).toFixed(1);
}
