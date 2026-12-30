import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type SubmitEvent, useState } from "react";

import {
  createCardMutation,
  listCardsQueryKey,
} from "../../api/generated/@tanstack/react-query.gen";
import { studyQueueOptions } from "../study/study-query";
import styles from "./library.module.css";
import { saveError } from "./save-error";

export function AddCardForm({
  deckId,
  onClose,
}: {
  deckId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const save = useMutation({ ...createCardMutation(), networkMode: "always" });
  const [missing, setMissing] = useState({ prompt: false, answer: false });

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (save.isPending) return;

    save.reset();
    const formData = new FormData(event.currentTarget);
    const question = String(formData.get("prompt")).trim();
    const correctAnswer = String(formData.get("answer")).trim();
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
          void queryClient.invalidateQueries({
            queryKey: studyQueueOptions().queryKey,
          });
          onClose();
        },
      },
    );
  }

  return (
    <>
      <h2>Add a Basic Card</h2>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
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
