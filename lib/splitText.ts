/**
 * Lightweight character-level text splitting utility.
 * Replaces GSAP's paid SplitText plugin.
 */

// Visually hidden but read by screen readers (aria-label is not allowed on
// plain div/span elements, so the text itself is kept for them instead).
const SR_ONLY: Partial<CSSStyleDeclaration> = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: "0",
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: "0",
};

/**
 * Splits an element's text into one span per character for animation.
 * Characters are grouped into unbreakable words with normal spaces between
 * them, so lines only ever wrap between words, never in the middle of one.
 */
export function splitTextToChars(element: HTMLElement): HTMLSpanElement[] {
  const text = (element.textContent || "").replace(/\s+/g, " ").trim();
  element.textContent = "";

  const label = document.createElement("span");
  label.textContent = text;
  Object.assign(label.style, SR_ONLY);
  element.appendChild(label);

  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");

  const chars: HTMLSpanElement[] = [];
  text.split(" ").forEach((word, i) => {
    if (i > 0) visual.appendChild(document.createTextNode(" "));
    const wordSpan = document.createElement("span");
    wordSpan.style.display = "inline-block";
    wordSpan.style.whiteSpace = "nowrap";
    for (const char of word) {
      const span = document.createElement("span");
      span.style.display = "inline-block";
      span.style.willChange = "transform, opacity";
      span.textContent = char;
      wordSpan.appendChild(span);
      chars.push(span);
    }
    visual.appendChild(wordSpan);
  });
  element.appendChild(visual);

  return chars;
}

/**
 * Split text into words, preserving each word as a span.
 * Useful for About section where we need word-level + char-level control.
 */
export function splitTextToWords(element: HTMLElement): HTMLSpanElement[] {
  const text = element.textContent || "";
  element.textContent = "";
  element.setAttribute("aria-label", text);

  const words: HTMLSpanElement[] = [];
  const parts = text.split(/(\s+)/);

  for (const part of parts) {
    if (/^\s+$/.test(part)) {
      const space = document.createElement("span");
      space.innerHTML = "&nbsp;";
      space.style.display = "inline-block";
      element.appendChild(space);
      continue;
    }

    const wordSpan = document.createElement("span");
    wordSpan.style.display = "inline-block";
    wordSpan.style.willChange = "transform, opacity";
    wordSpan.textContent = part;
    wordSpan.setAttribute("aria-hidden", "true");
    element.appendChild(wordSpan);
    words.push(wordSpan);
  }

  return words;
}

/**
 * Split text into words, then each word into chars.
 * Returns { words, chars } for flexible animation control.
 */
export function splitTextToWordsAndChars(element: HTMLElement): {
  words: HTMLSpanElement[];
  chars: HTMLSpanElement[];
} {
  const text = element.textContent || "";
  element.textContent = "";
  element.setAttribute("aria-label", text);

  const words: HTMLSpanElement[] = [];
  const chars: HTMLSpanElement[] = [];
  const parts = text.split(/(\s+)/);

  for (const part of parts) {
    if (/^\s+$/.test(part)) {
      const space = document.createElement("span");
      space.innerHTML = "&nbsp;";
      space.style.display = "inline-block";
      element.appendChild(space);
      continue;
    }

    const wordSpan = document.createElement("span");
    wordSpan.style.display = "inline-block";
    wordSpan.style.overflow = "hidden";

    for (const char of part) {
      const charSpan = document.createElement("span");
      charSpan.style.display = "inline-block";
      charSpan.style.willChange = "transform, opacity";
      charSpan.textContent = char;
      charSpan.setAttribute("aria-hidden", "true");
      wordSpan.appendChild(charSpan);
      chars.push(charSpan);
    }

    element.appendChild(wordSpan);
    words.push(wordSpan);
  }

  return { words, chars };
}
