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
    return [...new Set(text.toLowerCase().replace(/children|child/g, "kid")
      .replace(/linen/g, "cloth").replace(/shipping/g, "delivery")
      .replace(/promotions?|discounts?/g, "offer").replace(/availability/g, "date").replace(/delivery/g, "deliver").replace(/booking/g, "book").replace(/hours of operation|response time|opening hours/g, "reply")
      .split(/[^a-z0-9]+/).map(word => word.replace(/s$/, ""))
      .filter(word => word.length > 2 && !/^(the|how|much|can|what|you|your|are|for|and|with|does|doe|have|that|about|rent|rental|cost)$/.test(word)))];
  }
  function respond(query) {
    const keywords = terms(query);
    const matches = answers.map(({question, answer}) => {
      const title = terms(question);
      const body = terms(answer);
      const score = keywords.reduce((sum, key) => sum + (title.includes(key) ? 4 : body.includes(key) ? 1 : 0), 0);
      return { question, answer, score };
    }).sort((a,b) => b.score - a.score);
    const best = matches[0];
    result.textContent = best?.score ? best.question + "\n" + best.answer :
      "No matching answer here. Try another topic or ask our team via the enquiry form.";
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
