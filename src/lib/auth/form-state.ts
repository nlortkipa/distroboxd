export type FormStatus =
  /** Nothing submitted yet. */
  | "idle"
  /** Input failed validation; see `fieldErrors`. */
  | "invalid"
  /** Input was valid but the request failed; see `message`. */
  | "error"
  /** The request worked and the user stays on the page; see `message`. */
  | "success";

export type FormState<Field extends string = string> = {
  status: FormStatus;
  message?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** Submitted values (never passwords) so fields keep their content. */
  values?: Partial<Record<Field, string>>;
};

export const initialFormState: FormState = { status: "idle" };
