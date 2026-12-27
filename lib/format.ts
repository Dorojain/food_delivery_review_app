const day = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
export const formatDate = (iso: string) => day.format(new Date(iso));
export const formatPrice = (rupees: number) => `₹${rupees.toLocaleString("en-IN")}`;

const COLOURS = 6;
/** Each restaurant keeps one colour across the list, its page and its review form. */
export const colourClass = (restaurantId: number) => `tint-${restaurantId % COLOURS}`;
