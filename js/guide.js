// Search the page's approved answers locally. No network or persistence.
(() => {
  const guide = document.querySelector("#guide");
  const search = guide.querySelector("input");
  const result = guide.querySelector("[role=status]");
  const answers = [...document.querySelectorAll(".faq__item")].map(item => ({
    question: item.querySelector("summary").textContent.trim(),
    answer: item.querySelector("p").textContent.trim()
  }));
  function terms(text) {
    return [...new Set(text.toLowerCase().replace(/\b(?:children|child)\b/g, "kid")
      .replace(/\b(?:linen|table\s*cloth)s?\b/g, "cloth").replace(/shipping/g, "delivery")
      .replace(/promotions?|discounts?/g, "offer").replace(/availability/g, "date").replace(/delivery/g, "deliver").replace(/booking/g, "book").replace(/hours of operation|response time|opening hours/g, "reply")
      .split(/[^a-z0-9]+/).map(word => word.replace(/s$/, ""))
      .filter(word => word.length > 2 && !/^(the|how|much|can|what|you|your|are|for|and|with|does|doe|have|that|about|rent|rental|cost|dubai|downtown|order|price|please|would|could|there|any|get|want|need|from|where|when|include|included|aed)$/.test(word)))];
  }
  const fallback = "No matching answer here. Try another topic or ask our team via the enquiry form.";
  const format = entry => entry.question + "\n" + entry.answer;

  function answerFor(query) {
    const keywords = terms(query);
    const linen = keywords.includes("cloth");
    if (/\bcancel(?:l?ed|l?ing|l?ations?)?\b/i.test(query)) {
      const policy = answers.find(item => /cancellation policy/i.test(item.question));
      if (!policy) return fallback;
      const separate = linen || keywords.includes("deposit")
        ? "\n\nPlease ask our team to confirm how cancellation affects your separate " +
          (linen ? "table cloth " : "") + "deposit." : "";
      return format(policy) + separate;
    }

    // Calendar questions use the same Dubai-local cutoff as the enquiry form.
    const calendar = /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;
    const dated = /\b(?:\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}|\d{1,2}\/\d{1,2})\b/.test(query) ||
      (calendar.test(query) && (/\d/.test(query) || !/\bmay i\b/i.test(query)));
    if (dated || /\b(dates?|availability|available|today|tomorrow|weekend)\b/i.test(query)) {
      const policy = window.HelloMayaClosure;
      if (!policy) return fallback;
      const active = policy.closureNoticeVisible(policy.dubaiDateString(new Date()));
      const followUp = /undecided|unsure|unknown|flexible/i.test(query)
        ? answers.find(item => item.question.includes("date or time undecided"))
        : /how (?:do|can) i (?:book|hold)/i.test(query) && answers.find(item => /how do i book/i.test(item.question));
      return (active ? policy.MESSAGE + "\n" : "") +
        "Our team checks each date and stock. An enquiry does not confirm availability or hold a date." +
        (followUp ? "\n\n" + format(followUp) : "");
    }

    if (keywords.includes("minimum")) {
      const delivery = answers.find(item => /deliver/i.test(item.question) && /minimum/i.test(item.answer));
      if (delivery) return format(delivery);
    }

    // A bespoke delivered total cannot be inferred from one product FAQ.
    if (/\b(order|total|quote|quotation)\b/i.test(query) &&
        /\b(cost|price|how much|quote|quotation|total)\b/i.test(query) &&
        !/\bminimum\b/i.test(query)) return fallback;

    const matches = answers.map(item => {
      const title = terms(item.question);
      const body = terms(item.answer);
      const score = keywords.reduce((sum, key) => sum + (title.includes(key) ? 4 : body.includes(key) ? 1 : 0), 0);
      return { item, score };
    }).sort((a,b) => b.score - a.score);
    const best = matches[0];
    // Only accept a lone body match for a named package, never incidental prose.
    const named = /\b(signature|styled|essentials|little gathering|little celebration|photo corner)\b/i.test(query);
    if (!best?.score || (best.score < 2 && !named)) return fallback;
    if (best.score === matches[1]?.score && best.score < 4) return fallback;
    return format(best.item);
  }

  function respond(query) {
    result.textContent = answerFor(query);
  }
  guide.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    respond(search.value);
  });
  guide.querySelectorAll("[data-topic]").forEach(button => {
    button.addEventListener("click", () => {
      search.value = button.textContent;
      respond(search.value);
    });
  });
  guide.addEventListener("toggle", () => {
    if (!guide.open) {
      search.value = "";
      result.textContent = "";
    }
  });
  guide.hidden = false;
})();
