import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type SubmitEvent, useState } from "react";

import {
  createDeckMutation,
  getDeckQueryKey,
  listDecksQueryKey,
} from "../../api/generated/@tanstack/react-query.gen";
import { zCreateDeckBody } from "../../api/generated/zod.gen";
import styles from "./library.module.css";
import { saveError } from "./save-error";

export function CreateDeckScreen() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const save = useMutation({ ...createDeckMutation(), networkMode: "always" });
  const [nameError, setNameError] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;

    save.reset();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name")).trim();
    const validation = zCreateDeckBody.safeParse({ name, isPublic: false });
    if (!validation.success) {
      setNameError(
        name ? "Use 200 characters or fewer." : "Enter a deck name.",
      );
      return;
    }
    setNameError("");
    save.mutate(
      { body: validation.data },
      {
        onSuccess: response => {
          const deckId = response.data.id;
          queryClient.setQueryData(
            getDeckQueryKey({ path: { id: deckId } }),
            response,
          );
          void queryClient.invalidateQueries({ queryKey: listDecksQueryKey() });
          void navigate({
            to: "/library/decks/$deckId",
            params: { deckId },
            search: { addCard: true },
            replace: true,
          });
        },
      },
    );
  }

  return (
    <>
      <Link to="/library">All decks</Link>
      <h1>Create deck</h1>
      <p>Your new deck will be private.</p>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label htmlFor="deck-name">Deck name</label>
        <input
          id="deck-name"
          name="name"
          required
          disabled={save.isPending}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "deck-name-error" : undefined}
        />
        {nameError && (
          <p id="deck-name-error" role="alert">
            {nameError}
          </p>
        )}
        {save.error && <p role="alert">{saveError("deck", save.error)}</p>}
        <button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving deck…" : "Save deck"}
        </button>
      </form>
    </>
  );
}
