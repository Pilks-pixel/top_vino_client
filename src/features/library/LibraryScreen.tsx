import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { listDecksOptions } from "../../api/generated/@tanstack/react-query.gen";
import styles from "./library.module.css";

export function LibraryScreen() {
  const decksQuery = useQuery(listDecksOptions());
  const decks = decksQuery.data?.data;

  return (
    <>
      <h1>Library</h1>
      <Link to="/library/new">Create deck</Link>
      {decksQuery.isPending && <p role="status">Loading decks…</p>}
      {decksQuery.isError && (
        <>
          <p role="alert">Could not load decks.</p>
          <button onClick={() => void decksQuery.refetch()}>
            Retry loading decks
          </button>
        </>
      )}
      {decks?.length === 0 && <p>You have no decks yet.</p>}
      {decks && decks.length > 0 && (
        <ul className={styles.list} aria-label="Decks">
          {decks.map(deck => (
            <li key={deck.id}>
              <Link
                to="/library/decks/$deckId"
                params={{ deckId: deck.id }}
                preload="intent"
              >
                {deck.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
