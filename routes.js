const GEMINI_ORIGIN = "https://gemini.google.com";

function getGeminiRoute(href) {
  if (!href) return null;

  const page = new URL(href);
  if (page.origin !== GEMINI_ORIGIN) return null;

  const accountPath = page.pathname.match(/^\/u\/(\d+)(\/.*)$/);
  return {
    path: accountPath?.[2] ?? page.pathname,
    account: accountPath?.[1] ?? page.searchParams.get("authuser"),
    language: page.searchParams.get("hl")
  };
}

function usageUrlForChat(href) {
  const route = getGeminiRoute(href);
  if (!route || !/^\/app(?:\/|$)/.test(route.path)) return null;

  const usage = new URL("/usage", GEMINI_ORIGIN);
  if (route.account !== null) usage.searchParams.set("authuser", route.account);
  if (route.language) usage.searchParams.set("hl", route.language);
  return usage.href;
}
