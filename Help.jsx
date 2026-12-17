import { h } from "preact";
import { useId, useRef, useState, useLayoutEffect } from "preact/hooks";
import { CircleHelp } from "lucide-preact";

export function Help({ name, text }) {
  const id = useId(),
    anchor = useRef(),
    tip = useRef(),
    waiting = useRef(),
    pointer = useRef(false);
  const [mode, set] = useState("");
  const cancel = () => clearTimeout(waiting.current);
  function leave() {
    cancel();
    waiting.current = setTimeout(
      () => set((prev) => (prev === "hover" ? "" : prev)),
      170,
    );
  }
  function reveal(kind) {
    cancel();
    document.dispatchEvent(new CustomEvent("baroli-help", { detail: id }));
    set(kind);
  }
  useLayoutEffect(() => {
    if (!mode) return;
    function close() {
      cancel();
      set("");
    }
    function place() {
      const box = anchor.current.getBoundingClientRect(),
        panel = tip.current;
      if (!panel || !box.width || box.bottom < 0 || box.top > innerHeight)
        return close();
      const middle = box.left + box.width / 2;
      const left = Math.max(
        10,
        Math.min(
          middle - panel.offsetWidth / 2,
          innerWidth - panel.offsetWidth - 10,
        ),
      );
      const above =
        box.top > panel.offsetHeight + 80 ||
        (box.bottom + 12 + panel.offsetHeight > innerHeight - 10 &&
          box.top > innerHeight - box.bottom);
      panel.style.left = left + "px";
      panel.style.top =
        Math.max(
          8,
          Math.min(
            innerHeight - 8 - panel.offsetHeight,
            above ? box.top - 8 - panel.offsetHeight : box.bottom + 8,
          ),
        ) + "px";
      panel.style.setProperty("--pointer", middle - left + "px");
      panel.style.setProperty("--panel-height", panel.offsetHeight + "px");
      panel.dataset.above = above ? "yes" : "no";
    }
    function outside(e) {
      if (!anchor.current.contains(e.target) && !tip.current.contains(e.target))
        close();
    }
    function escape(e) {
      if (e.key === "Escape") close();
    }
    function other(e) {
      if (e.detail !== id) close();
    }
    place();
    document.addEventListener("baroli-help", other);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      cancel();
      document.removeEventListener("baroli-help", other);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [mode]);
  if (!text) return null;
  return (
    <span
      class="help-wrap"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <button
        type="button"
        class="hint"
        ref={anchor}
        aria-label={"Ayuda de " + name}
        aria-describedby={id}
        aria-expanded={!!mode}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            cancel();
            if (!mode) reveal("hover");
          }
        }}
        onPointerLeave={() => {
          pointer.current = false;
          leave();
        }}
        onPointerDown={() => {
          pointer.current = true;
        }}
        onFocus={() => {
          if (!pointer.current && !mode) reveal("focus");
        }}
        onBlur={() => {
          pointer.current = false;
          set("");
        }}
        onClick={(e) => {
          pointer.current = false;
          e.preventDefault();
          e.stopPropagation();
          mode === "pin" ? set("") : reveal("pin");
        }}
      >
        <CircleHelp size={16} aria-hidden="true" />
      </button>
      <span
        id={id}
        ref={tip}
        role="tooltip"
        class="hint-text"
        hidden={!mode}
        onPointerEnter={cancel}
        onPointerLeave={leave}
        onPointerDown={(e) => e.preventDefault()}
      >
        {text}
      </span>
    </span>
  );
}
