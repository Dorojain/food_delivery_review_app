import "server-only";

// There is no sign-in yet, so every review is written by one sample customer.
// This is decided on the server and never read from the browser. When sign-in
// is added, replace this with the user from the session.
const SAMPLE_CUSTOMER_ID = "00000000-0000-4000-8000-000000000001";

export function getCurrentCustomerId(): string {
  return SAMPLE_CUSTOMER_ID;
}
