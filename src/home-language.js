// Only the root homepage follows preferences. Explicit links must survive a reload
// even when storage is blocked or a different language is saved.
const url = new URL(location.href);
let saved;
try {
  saved = localStorage.getItem("maapetit-lang");
} catch {}
const preferred = navigator.languages?.[0] || navigator.language;
const useEnglish = saved === "en" || (saved !== "zh" && preferred && !/^zh(?:-|$)/i.test(preferred));

if (url.searchParams.get("lang") === "zh") {
  if (!useEnglish) {
    url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
} else if (useEnglish) {
  location.replace("/en/" + url.search + url.hash);
}
