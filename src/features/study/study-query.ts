import { listStudyQueueOptions } from "../../api/generated/@tanstack/react-query.gen";

export const studyQueueOptions = (
  deckId?: string,
  cursor?: string,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
) => ({
  ...listStudyQueueOptions({
    query: {
      timeZone,
      ...(deckId && { deckId }),
      ...(cursor && { cursor }),
    },
  }),
  staleTime: 30_000,
  networkMode: "always" as const,
});
