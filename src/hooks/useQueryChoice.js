import { useLocation, useNavigate } from "react-router-dom";

export function useQueryChoice(name, choices) {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  function read(params) {
    const value = params.get(name);
    return choices.includes(value) ? value : choices[0];
  }

  function select(next) {
    // BrowserRouter updates history immediately. A second key can arrive before
    // React paints the first choice, including a jump back to the original tab.
    const params = new URLSearchParams(window.location.search);
    if (next === read(params)) return;
    if (next === choices[0]) params.delete(name);
    else params.set(name, next);
    navigate({ pathname, search: params.toString(), hash }, { replace: true });
  }

  return [read(new URLSearchParams(search)), select];
}
