import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { listDecksOptions } from "../../api/generated/@tanstack/react-query.gen";

export function LibraryScreen() {
  const decks = useQuery(listDecksOptions());

  return (
    <>
      <h1>Library</h1>
      <Link to="/library/new">Create deck</Link>
      {decks.isPending && <p role="status">Loading decks…</p>}
      {decks.isError && (
        <>
          <p role="alert">Could not load decks.</p>
          <button onClick={() => void decks.refetch()}>
            Retry loading decks
          </button>
        </>
      )}
      {decks.data?.data.length === 0 && <p>You have no decks yet.</p>}
      {Boolean(decks.data?.data.length) && (
        <ul className="library-list" aria-label="Decks">
          {decks.data?.data.map(deck => (
            <li key={deck.id}>
              <Link to="/library/decks/$deckId" params={{ deckId: deck.id }}>
                {deck.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
