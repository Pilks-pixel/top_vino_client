import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import { ApiError } from "../../api/api-error";
import { listCardsOptions } from "../../api/generated/@tanstack/react-query.gen";
import { AddCardForm } from "./AddCardForm";
import { deckDetailsOptions } from "./deck-query";
import styles from "./library.module.css";

function CardList({ deckId }: { deckId: string }) {
  const cardsQuery = useQuery(listCardsOptions({ path: { deckId } }));
  const cards = cardsQuery.data?.data;

  return (
    <>
      <h2>Cards</h2>
      {cardsQuery.isPending && <p role="status">Loading cards…</p>}
      {cardsQuery.isError && (
        <>
          <p role="alert">Could not load cards.</p>
          <button onClick={() => void cardsQuery.refetch()}>
            Retry loading cards
          </button>
        </>
      )}
      {cards?.length === 0 && <p>This deck has no cards yet.</p>}
      {cards && cards.length > 0 && (
        <ul className={styles.list} aria-label="Cards">
          {cards.map(card => (
            <li key={card.id}>
              <h3>{card.question}</h3>
              <p>{card.correctAnswer ?? card.referenceAnswer}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function DeckLoadFailure({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const unavailable =
    error instanceof ApiError &&
    (error.kind === "forbidden" || error.kind === "not-found");
  return (
    <>
      <Link to="/library">All decks</Link>
      <p role="alert">
        {unavailable ? "This deck is unavailable." : "Could not load the deck."}
      </p>
      {!unavailable && <button onClick={retry}>Retry loading deck</button>}
    </>
  );
}

export function DeckScreen({
  deckId,
  addCard,
}: {
  deckId: string;
  addCard: boolean;
}) {
  const deckQuery = useQuery(deckDetailsOptions(deckId));
  const deck = deckQuery.data?.data;
  const navigate = useNavigate();

  function setCardFormOpen(open: boolean) {
    void navigate({
      to: "/library/decks/$deckId",
      params: { deckId },
      search: { addCard: open || undefined },
      replace: !open,
    });
  }

  if (deckQuery.isError) {
    return (
      <DeckLoadFailure
        error={deckQuery.error}
        retry={() => void deckQuery.refetch()}
      />
    );
  }

  return (
    <>
      <Link to="/library">All decks</Link>
      {deckQuery.isPending && <p role="status">Loading deck…</p>}
      {deck && (
        <>
          <h1>{deck.name}</h1>
          <p>{deck.isPublic ? "Public deck" : "Private deck"}</p>
          {addCard ? (
            <AddCardForm
              key={deckId}
              deckId={deckId}
              onClose={() => setCardFormOpen(false)}
            />
          ) : (
            <>
              <div className={styles.deckActions}>
                <Link
                  className={styles.studyAction}
                  to="/study/$deckId"
                  params={{ deckId }}
                >
                  Study now
                </Link>
                <button onClick={() => setCardFormOpen(true)}>Add card</button>
              </div>
              <CardList deckId={deckId} />
            </>
          )}
        </>
      )}
    </>
  );
}
