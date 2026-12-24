// Search text and topics for the Blogs page, kept in step with the address bar.
import { useState } from "react";
import { useSearchParams } from "next/navigation";

// Turns a filter into a query string, and back.
const toQuery = (search: string, topics: string[]) => {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (topics.length > 0) params.set("categories", topics.join(","));
  return params.toString();
};
const fromParams = (params: URLSearchParams) => ({
  search: params.get("search") ?? "",
  topics: (params.get("categories") ?? "")
    .split(",")
    .map((topic) => topic.trim())
    .filter(Boolean),
});

export function useBlogFilter() {
  const params = useSearchParams();
  const url = toQuery(fromParams(params).search, fromParams(params).topics);
  // What the page shows. Typing changes it at once; the address follows a moment later.
  const [filter, setFilter] = useState(() => fromParams(params));
  // The address last seen, and the ones written here that have not come back yet.
  const [seen, setSeen] = useState(url);
  const [pending, setPending] = useState<string[]>([]);

  // An address nobody wrote here means a link or the back button: take the filter from it.
  if (url !== seen) {
    const own = pending.indexOf(url);
    setSeen(url);
    setPending(pending.slice(own + 1));
    if (own < 0) {
      setPending([]);
      setFilter(fromParams(params));
    }
  }

  // Applies a filter and shows it in the address bar without adding history entries.
  const update = (search: string, topics: string[]) => {
    setFilter({ search, topics });
    const query = toQuery(search, topics);
    if (query === (pending.at(-1) ?? seen)) return;
    setPending([...pending, query]);
    window.history.replaceState(null, "", query ? `/blog-list?${query}` : "/blog-list");
  };

  return { ...filter, update };
}
