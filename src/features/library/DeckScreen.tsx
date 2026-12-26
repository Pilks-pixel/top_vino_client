import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";

import {
  getDeckOptions,
  listCardsOptions,
} from "../../api/generated/@tanstack/react-query.gen";
import { AddCardForm } from "./AddCardForm";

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
        <ul className="library-list" aria-label="Cards">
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

export function DeckScreen({
  deckId,
  addCard,
}: {
  deckId: string;
  addCard: boolean;
}) {
  const deckQuery = useQuery(getDeckOptions({ path: { id: deckId } }));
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

  return (
    <>
      <Link to="/library">All decks</Link>
      {deckQuery.isPending && <p role="status">Loading deck…</p>}
      {deckQuery.isError && (
        <>
          <p role="alert">
            {["not-found", "forbidden"].includes(deckQuery.error.kind)
              ? "This deck is unavailable."
              : "Could not load the deck."}
          </p>
          <button onClick={() => void deckQuery.refetch()}>
            Retry loading deck
          </button>
        </>
      )}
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
              <button onClick={() => setCardFormOpen(true)}>Add card</button>
              <CardList deckId={deckId} />
            </>
          )}
        </>
      )}
    </>
  );
}
