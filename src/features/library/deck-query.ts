import { getDeckOptions } from "../../api/generated/@tanstack/react-query.gen";

export const deckDetailsOptions = (deckId: string) => ({
  ...getDeckOptions({ path: { id: deckId } }),
  staleTime: 30_000,
  networkMode: "always" as const,
});
