// Stands in for Next's router on a static host. Only plain #names are safe there.
import { useSyncExternalStore } from "react";

const toHash = (path) => path.replace(/^\//, "").replace("/", "-");
export const toPath = (hash) => "/" + hash.replace(/^#/, "").replace(/^(missions|awards)-/, "$1/");

const listeners = new Set();
let path = toPath(location.hash);
const moved = () => {
  const next = toPath(location.hash);
  if (next === path) return;
  path = next;
  scrollTo(0, 0);
  listeners.forEach((l) => l());
};
addEventListener("hashchange", moved);

const router = {
  push(to) { location.hash = toHash(to); moved(); },
  replace(to) { history.replaceState(null, "", "#" + toHash(to)); moved(); },
};
export const useRouter = () => router;
export const usePath = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => path);

export default function Link({ href, children, ...rest }) {
  return <a {...rest} href={"#" + toHash(href)} onClick={(e) => { e.preventDefault(); router.push(href); }}>{children}</a>;
}
