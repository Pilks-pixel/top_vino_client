import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, useState } from "react";

import {
  createCardMutation,
  getDeckOptions,
  listCardsOptions,
  listCardsQueryKey,
} from "../../api/generated/@tanstack/react-query.gen";
import { saveError } from "./save-error";

function CardList({ deckId }: { deckId: string }) {
  const cards = useQuery(listCardsOptions({ path: { deckId } }));

  return (
    <>
      <h2>Cards</h2>
      {cards.isPending && <p role="status">Loading cards…</p>}
      {cards.isError && (
        <>
          <p role="alert">Could not load cards.</p>
          <button onClick={() => void cards.refetch()}>
            Retry loading cards
          </button>
        </>
      )}
      {cards.data?.data.length === 0 && <p>This deck has no cards yet.</p>}
      {Boolean(cards.data?.data.length) && (
        <ul className="library-list" aria-label="Cards">
          {cards.data?.data.map(card => (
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

function AddCardForm({
  deckId,
  onClose,
}: {
  deckId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const save = useMutation({ ...createCardMutation(), networkMode: "always" });
  const [missing, setMissing] = useState({ prompt: false, answer: false });

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;

    save.reset();
    const input = new FormData(event.currentTarget);
    const question = String(input.get("prompt")).trim();
    const correctAnswer = String(input.get("answer")).trim();
    setMissing({ prompt: !question, answer: !correctAnswer });
    if (!question || !correctAnswer) return;

    save.mutate(
      {
        path: { deckId },
        body: { type: "basic", question, correctAnswer, incorrectAnswers: [] },
      },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: listCardsQueryKey({ path: { deckId } }),
          });
          onClose();
        },
      },
    );
  }

  return (
    <>
      <h2>Add a Basic Card</h2>
      <form className="library-form" onSubmit={submit} noValidate>
        <label htmlFor="card-prompt">Prompt</label>
        <textarea
          id="card-prompt"
          name="prompt"
          required
          disabled={save.isPending}
          aria-invalid={missing.prompt}
          aria-describedby={missing.prompt ? "prompt-error" : undefined}
        />
        {missing.prompt && (
          <p id="prompt-error" role="alert">
            Enter a prompt.
          </p>
        )}
        <label htmlFor="card-answer">Answer</label>
        <textarea
          id="card-answer"
          name="answer"
          required
          disabled={save.isPending}
          aria-invalid={missing.answer}
          aria-describedby={missing.answer ? "answer-error" : undefined}
        />
        {missing.answer && (
          <p id="answer-error" role="alert">
            Enter an answer.
          </p>
        )}
        {save.error && <p role="alert">{saveError("card", save.error)}</p>}
        <button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving card…" : "Save card"}
        </button>
        <button type="button" disabled={save.isPending} onClick={onClose}>
          Cancel
        </button>
      </form>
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
  const deck = useQuery(getDeckOptions({ path: { id: deckId } }));
  const navigate = useNavigate();

  function setAddCard(open: boolean) {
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
      {deck.isPending && <p role="status">Loading deck…</p>}
      {deck.isError && (
        <>
          <p role="alert">
            {["not-found", "forbidden"].includes(deck.error.kind)
              ? "This deck is unavailable."
              : "Could not load the deck."}
          </p>
          <button onClick={() => void deck.refetch()}>
            Retry loading deck
          </button>
        </>
      )}
      {deck.data && (
        <>
          <h1>{deck.data.data.name}</h1>
          <p>{deck.data.data.isPublic ? "Public deck" : "Private deck"}</p>
          {addCard ? (
            <AddCardForm
              key={deckId}
              deckId={deckId}
              onClose={() => setAddCard(false)}
            />
          ) : (
            <>
              <button onClick={() => setAddCard(true)}>Add card</button>
              <CardList deckId={deckId} />
            </>
          )}
        </>
      )}
    </>
  );
}
