/* Holiday closure. Dates are calendar dates, compared as YYYY-MM-DD
   strings from the date picker. Dubai "today" uses Asia/Dubai. */
(function (root) {
  "use strict";

  const MESSAGE = "New event dates start on 12 January 2027. Enquire now for that date or later. Existing bookings are unchanged.";
  const FIRST = "2027-01-12";
  const END = "2027-01-11";

  function isIsoDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  }

  function isClosureDate(isoDate) {
    if (!isIsoDate(isoDate)) return false;
    return isoDate < FIRST;
  }

  /* Show the notice on and before the last closed day. */
  function closureNoticeVisible(todayIso) {
    if (!isIsoDate(todayIso)) return false;
    return todayIso <= END;
  }

  function dubaiDateString(date) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dubai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const get = type => parts.find(part => part.type === type).value;
    return get("year") + "-" + get("month") + "-" + get("day");
  }

  const api = { MESSAGE, FIRST, END, isClosureDate, closureNoticeVisible, dubaiDateString };
  root.HelloMayaClosure = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
