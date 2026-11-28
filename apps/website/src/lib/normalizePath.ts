/**
 * Strip trailing slashes from a pathname so paths compare cleanly; an empty
 * result becomes `/`.
 *
 * A backwards scan instead of `/\/+$/`, which backtracks polynomially on a
 * long run of `/` followed by a non-slash (GHD-73).
 */
export const normalizePath = (path: string): string => {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') {
    end--;
  }
  return path.slice(0, end) || '/';
};
