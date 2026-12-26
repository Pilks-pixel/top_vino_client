// Throwaway prototype: which Library layout keeps authoring clear on a phone?
// Design C was selected. Compare all three layouts on /library?variant=C.
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import "./library-prototype.css";

type Card = { id: string; prompt: string; answer: string; studied?: boolean };
type Deck = {
  id: string;
  name: string;
  access: "private" | "public" | "viewer";
  cards: Card[];
};
type Editor = { kind: "deck" } | { kind: "card"; card?: Card };
type Removal = { deck: Deck; card?: Card };

const examples: Deck[] = [
  {
    id: "climate",
    name: "Climate and vines",
    access: "private",
    cards: [
      {
        id: "altitude",
        prompt: "How can altitude affect ripening?",
        answer: "Cooler conditions at higher elevations can slow ripening.",
        studied: true,
      },
      {
        id: "day-night",
        prompt: "What is diurnal range?",
        answer: "The difference between daytime and nighttime temperatures.",
      },
    ],
  },
  { id: "tasting", name: "Tasting vocabulary", access: "private", cards: [] },
  {
    id: "regions",
    name: "French wine regions",
    access: "viewer",
    cards: [
      {
        id: "chablis",
        prompt: "What is the main grape in Chablis?",
        answer: "Chardonnay.",
      },
    ],
  },
];
let library = examples;
let studyDeck: Deck | undefined;
let studyVariant = "C";

const variants = [
  { key: "A", name: "Split view" },
  { key: "B", name: "Expandable list" },
  { key: "C", name: "Deck workspace" },
];

function VariantSwitcher({
  index,
  onChange,
}: {
  index: number;
  onChange: (offset: number) => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (document.querySelector("dialog[open]")) return;
      if (
        event.target instanceof Element &&
        event.target.closest("input, textarea, select, [contenteditable]")
      )
        return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        onChange(event.key === "ArrowLeft" ? -1 : 1);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChange]);

  const variant = variants[index] ?? variants[0]!;
  return (
    <div className="lp-switcher" role="group" aria-label="Prototype layouts">
      <button
        type="button"
        aria-label="Previous layout"
        onClick={() => onChange(-1)}
      >
        ‹
      </button>
      <span aria-live="polite">
        {variant.key} · {variant.name}
      </span>
      <button
        type="button"
        aria-label="Next layout"
        onClick={() => onChange(1)}
      >
        ›
      </button>
    </div>
  );
}

function DeckLabel({ deck }: { deck: Deck }) {
  const count = deck.cards.length;
  const accessLabel = {
    private: "Private",
    public: "Public",
    viewer: "Viewer access",
  };
  return (
    <>
      <strong>{deck.name}</strong>
      <span>
        {count} {count === 1 ? "card" : "cards"} · {accessLabel[deck.access]}
      </span>
    </>
  );
}

function EditorForm({
  editor,
  deck,
  onSave,
  onCancel,
}: {
  editor: Editor;
  deck?: Deck;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const card = editor.kind === "card" ? editor.card : undefined;
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => firstField.current?.focus(), []);

  return (
    <form className="lp-form" onSubmit={onSave}>
      <h3>
        {editor.kind === "deck"
          ? deck
            ? "Deck settings"
            : "Create a deck"
          : card
            ? "Edit card"
            : "Add a basic card"}
      </h3>
      {editor.kind === "deck" ? (
        <>
          <label>
            Deck name
            <input
              ref={firstField}
              name="name"
              defaultValue={deck?.name}
              required
              maxLength={100}
            />
          </label>
          {deck && (
            <label>
              Visibility
              <select name="access" defaultValue={deck.access}>
                <option value="private">Private</option>
                <option value="public">Public to signed-in learners</option>
              </select>
            </label>
          )}
          <p className="lp-muted">
            {deck
              ? "Public decks can be studied by any signed-in learner. Only you can manage access here."
              : "Your new deck starts private."}
          </p>
        </>
      ) : (
        <>
          <label>
            Prompt
            <input
              ref={firstField}
              name="prompt"
              defaultValue={card?.prompt}
              required
            />
          </label>
          <label>
            Answer
            <textarea
              name="answer"
              defaultValue={card?.answer}
              required
              rows={3}
            />
          </label>
        </>
      )}
      <div className="lp-actions">
        <button className="lp-primary" type="submit">
          {editor.kind === "deck" ? "Save deck" : "Save card"}
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function RemoveDialog({
  removal,
  onConfirm,
  onCancel,
}: {
  removal: Removal;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    cancel.current?.focus();
    return () => element?.close();
  }, []);
  const { deck, card } = removal;
  return (
    <dialog
      className="lp-dialog"
      ref={dialog}
      aria-labelledby="lp-delete-title"
      onCancel={event => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="lp-delete-title">Delete {card ? "this card" : deck.name}?</h2>
      <p>
        {card
          ? card.prompt
          : `This removes the deck and its ${deck.cards.length} cards.`}
      </p>
      <p>This action is permanent.</p>
      <div className="lp-actions">
        <button ref={cancel} type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="lp-danger" type="button" onClick={onConfirm}>
          Delete {card ? "card" : "deck"}
        </button>
      </div>
    </dialog>
  );
}

export default function LibraryPrototype() {
  const search = useLocation({ select: location => location.searchStr });
  const navigate = useNavigate({ from: "/library" });
  const requestedVariant = new URLSearchParams(search).get("variant");
  const requestedIndex = variants.findIndex(
    variant => variant.key === requestedVariant,
  );
  const variantIndex =
    requestedIndex < 0 ? variants.length - 1 : requestedIndex;
  const variant = variants[variantIndex]?.key ?? "C";
  const [decks, setDecks] = useState(library);
  const [selectedId, setSelectedId] = useState(library[0]?.id);
  const [deckListHidden, setDeckListHidden] = useState(false);
  const [focused, setFocused] = useState(false);
  const [creating, setCreating] = useState(false);
  const [editor, setEditor] = useState<Editor>();
  const [removal, setRemoval] = useState<Removal>();
  const [status, setStatus] = useState("");
  const deck = decks.find(item => item.id === selectedId);
  const showDeckList = !deck || !deckListHidden;

  function saveLibrary(next: Deck[]) {
    library = next;
    setDecks(next);
  }

  function openDeck(item: Deck) {
    setSelectedId(item.id);
    setCreating(false);
    setFocused(true);
    setEditor(undefined);
    setStatus("");
  }

  function startDeck() {
    setCreating(true);
    setEditor({ kind: "deck" });
    setStatus("");
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    if (editor?.kind === "deck") {
      const name = value("name");
      if (!name) return;
      if (creating) {
        const created: Deck = {
          id: crypto.randomUUID(),
          name,
          access: "private",
          cards: [],
        };
        saveLibrary([...decks, created]);
        openDeck(created);
        setEditor({ kind: "card" });
      } else if (deck) {
        const access = value("access") === "public" ? "public" : "private";
        saveLibrary(
          decks.map(item =>
            item.id === deck.id ? { ...item, name, access } : item,
          ),
        );
        setEditor(undefined);
      }
      setStatus("Deck saved.");
    } else if (editor?.kind === "card" && deck) {
      const prompt = value("prompt");
      const answer = value("answer");
      if (!prompt || !answer) return;
      const cards = editor.card
        ? deck.cards.map(card =>
            card.id === editor.card?.id ? { ...card, prompt, answer } : card,
          )
        : [...deck.cards, { id: crypto.randomUUID(), prompt, answer }];
      saveLibrary(
        decks.map(item => (item.id === deck.id ? { ...item, cards } : item)),
      );
      setEditor(undefined);
      setStatus("Card saved.");
    }
  }

  function remove() {
    if (!removal) return;
    if (removal.card) {
      const removedId = removal.card.id;
      saveLibrary(
        decks.map(item =>
          item.id === removal.deck.id
            ? {
                ...item,
                cards: item.cards.filter(card => card.id !== removedId),
              }
            : item,
        ),
      );
    } else {
      saveLibrary(decks.filter(item => item.id !== removal.deck.id));
      setFocused(false);
      setSelectedId(undefined);
      setDeckListHidden(false);
    }
    setRemoval(undefined);
    setEditor(undefined);
    setStatus(removal.card ? "Card deleted." : "Deck deleted.");
  }

  function loadExample(empty: boolean) {
    saveLibrary(empty ? [] : examples);
    setSelectedId(empty ? undefined : examples[0]?.id);
    setDeckListHidden(false);
    setFocused(false);
    setEditor(undefined);
    setCreating(false);
    setStatus("");
  }

  function changeVariant(offset: number) {
    const next =
      variants[(variantIndex + offset + variants.length) % variants.length];
    if (next)
      void navigate({ search: () => ({ variant: next.key }), replace: true });
  }

  const createForm = editor && creating && (
    <EditorForm
      editor={editor}
      onSave={save}
      onCancel={() => {
        setCreating(false);
        setEditor(undefined);
      }}
    />
  );
  const details = deck && (
    <section className="lp-detail" aria-label={deck.name}>
      <div className="lp-detail-top">
        <div>
          <p className="lp-access">
            {deck.access === "viewer"
              ? "Shared with you · Viewer"
              : deck.access === "public"
                ? "Public deck"
                : "Private deck"}
          </p>
          <h2>{deck.name}</h2>
        </div>
        {deck.cards.length > 0 && (
          <Link
            className="lp-primary lp-study-link"
            to="/study"
            onClick={() => {
              studyDeck = deck;
              studyVariant = variant;
            }}
          >
            Study now
          </Link>
        )}
      </div>
      {deck.access === "viewer" ? (
        <p className="lp-muted">
          You can study these cards. The owner manages the deck and its access.
        </p>
      ) : (
        <div className="lp-actions">
          <button type="button" onClick={() => setEditor({ kind: "card" })}>
            Add card
          </button>
          <button type="button" onClick={() => setEditor({ kind: "deck" })}>
            Deck settings
          </button>
          {deck.cards.some(card => card.studied) ? (
            <span className="lp-muted">
              Contains study history. Deletion rule pending.
            </span>
          ) : (
            <button
              className="lp-text-danger"
              type="button"
              onClick={() => setRemoval({ deck })}
            >
              Delete deck
            </button>
          )}
        </div>
      )}
      {editor && !creating && (
        <EditorForm
          key={
            editor.kind === "deck" ? deck.id : (editor.card?.id ?? "new-card")
          }
          editor={editor}
          deck={deck}
          onSave={save}
          onCancel={() => setEditor(undefined)}
        />
      )}
      <h3>Cards</h3>
      {deck.cards.length === 0 && (
        <p className="lp-muted">Add a prompt and answer to start studying.</p>
      )}
      <ul className="lp-cards">
        {deck.cards.map(card => (
          <li key={card.id}>
            <div>
              <strong>{card.prompt}</strong>
              <p>{card.answer}</p>
            </div>
            {deck.access !== "viewer" && (
              <div className="lp-actions">
                <button
                  type="button"
                  aria-label={`Edit: ${card.prompt}`}
                  onClick={() => setEditor({ kind: "card", card })}
                >
                  Edit
                </button>
                {card.studied ? (
                  <span className="lp-muted">Studied</span>
                ) : (
                  <button
                    className="lp-text-danger"
                    type="button"
                    aria-label={`Delete: ${card.prompt}`}
                    onClick={() => setRemoval({ deck, card })}
                  >
                    Delete
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );

  function deckRows() {
    return decks.map(item => (
      <li key={item.id}>
        <button
          className="lp-deck-row"
          type="button"
          aria-pressed={variant === "A" ? item.id === selectedId : undefined}
          aria-expanded={variant === "B" ? item.id === selectedId : undefined}
          onClick={() => {
            if (variant === "B" && item.id === selectedId) {
              setSelectedId(undefined);
              setEditor(undefined);
            } else {
              openDeck(item);
            }
          }}
        >
          <DeckLabel deck={item} />
          <span className="lp-chevron" aria-hidden="true">
            {variant === "B" && item.id === selectedId ? "−" : "›"}
          </span>
        </button>
        {variant === "B" && item.id === selectedId && details}
      </li>
    ));
  }

  return (
    <div className={`library-prototype lp-layout-${variant.toLowerCase()}`}>
      <div className="lp-top">
        <div>
          <p className="lp-kicker">Library prototype</p>
          <h1>Library</h1>
        </div>
        <div className="lp-actions">
          {variant === "A" && deck && (
            <button
              type="button"
              aria-controls="lp-deck-list"
              aria-expanded={showDeckList}
              onClick={() => setDeckListHidden(hidden => !hidden)}
            >
              {showDeckList ? "Hide deck list" : "Show deck list"}
            </button>
          )}
          <button className="lp-primary" type="button" onClick={startDeck}>
            Create deck
          </button>
        </div>
      </div>
      <div className="lp-tools">
        <button
          type="button"
          className="lp-link"
          onClick={() => loadExample(decks.length > 0)}
        >
          {decks.length > 0
            ? "Start with an empty Library"
            : "Load example decks"}
        </button>
        <span role="status">{status}</span>
      </div>

      {decks.length === 0 && !creating && (
        <div className="lp-empty">
          <h2>No decks yet</h2>
          <p>Create a deck and add a card to start studying.</p>
        </div>
      )}
      {variant === "A" && (
        <div className="lp-split">
          {decks.length > 0 && (
            <ul
              id="lp-deck-list"
              className="lp-decks"
              aria-label="Decks"
              hidden={!showDeckList}
            >
              {deckRows()}
            </ul>
          )}
          {creating ? createForm : details}
        </div>
      )}
      {variant === "B" && (
        <>
          {createForm}
          {decks.length > 0 && (
            <ul className="lp-decks lp-expand" aria-label="Decks">
              {deckRows()}
            </ul>
          )}
        </>
      )}
      {variant === "C" &&
        (creating ? (
          createForm
        ) : focused && deck ? (
          <div className="lp-workspace">
            <button
              type="button"
              className="lp-link"
              onClick={() => {
                setFocused(false);
                setEditor(undefined);
              }}
            >
              ← All decks
            </button>
            {details}
          </div>
        ) : (
          decks.length > 0 && (
            <ul className="lp-decks lp-tiles" aria-label="Decks">
              {deckRows()}
            </ul>
          )
        ))}
      {removal && (
        <RemoveDialog
          removal={removal}
          onConfirm={remove}
          onCancel={() => setRemoval(undefined)}
        />
      )}
      <VariantSwitcher index={variantIndex} onChange={changeVariant} />
    </div>
  );
}

export function StudyPrototype() {
  const deck = studyDeck;
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const card = deck?.cards[position];
  return (
    <div className="library-prototype">
      <div className="lp-top">
        <div>
          <p className="lp-kicker">Study prototype</p>
          <h1>Study</h1>
        </div>
        <Link
          className="lp-study-link"
          to="/library"
          search={() => ({ variant: studyVariant })}
        >
          Library
        </Link>
      </div>
      {card ? (
        <section className="lp-detail lp-review">
          <p className="lp-access">
            {deck?.name} · {position + 1} of {deck?.cards.length}
          </p>
          <h2>{card.prompt}</h2>
          {revealed ? (
            <>
              <p>{card.answer}</p>
              <div className="lp-actions">
                {["Forgot", "Hard", "Good", "Easy"].map(rating => (
                  <button
                    type="button"
                    key={rating}
                    onClick={() => {
                      setPosition(position + 1);
                      setRevealed(false);
                    }}
                  >
                    {rating}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button
              className="lp-primary"
              type="button"
              onClick={() => setRevealed(true)}
            >
              Reveal answer
            </button>
          )}
        </section>
      ) : (
        <div className="lp-empty">
          <h2>{deck ? "Session complete" : "Choose a deck to study"}</h2>
          {deck && (
            <p>
              {position} {position === 1 ? "card reviewed" : "cards reviewed"}{" "}
              in this prototype session.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
