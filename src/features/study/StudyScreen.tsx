import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import styles from "./StudyScreen.module.css";
import { studyQueueOptions } from "./study-query";

export function StudyScreen({ deckId }: { deckId?: string }) {
  const queryClient = useQueryClient();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const queue = useQuery(studyQueueOptions(deckId, undefined, timeZone));
  const prompt = queue.isSuccess ? queue.data.data.cards[0] : undefined;
  const cursor = queue.isSuccess ? queue.data.data.nextCursor : null;
  const unavailable =
    queue.error?.kind === "forbidden" || queue.error?.kind === "not-found";
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, [deckId]);

  useEffect(() => {
    if (cursor)
      void queryClient.prefetchQuery(
        studyQueueOptions(deckId, cursor, timeZone),
      );
  }, [cursor, deckId, queryClient, timeZone]);

  return (
    <>
      <Link className={styles.back} to="/library">
        All decks
      </Link>
      <h1 ref={heading} tabIndex={-1}>
        Study
      </h1>
      {queue.isPending && <p role="status">Loading study cards…</p>}
      {queue.isError && (
        <>
          <p role="alert">
            {unavailable
              ? "This deck is unavailable."
              : "Could not load study cards."}
          </p>
          {!unavailable && (
            <button onClick={() => void queue.refetch()}>
              Retry loading study cards
            </button>
          )}
        </>
      )}
      {queue.isSuccess && !prompt && (
        <p>No cards are ready to study right now.</p>
      )}
      {prompt && (
        <article className={styles.card} aria-label="Basic Card prompt">
          <div className={styles.cardLabel}>
            <span>{prompt.deckName}</span>
            <span>Basic</span>
          </div>
          <p>{prompt.question}</p>
        </article>
      )}
    </>
  );
}
