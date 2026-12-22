import { afterEach, describe, expect, it, vi } from "vitest";
import { handleBackButton } from "@/lib/nativeBack";

const run = (pathname: string, canGoBack: boolean) => {
  const actions = { goBack: vi.fn(), goHome: vi.fn(), exit: vi.fn() };
  const result = handleBackButton({ pathname, canGoBack, ...actions });
  return { result, ...actions };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("bouton retour d'Android", () => {
  it("quitte l'appli depuis Aujourd'hui", () => {
    const { result, exit, goBack } = run("/", true);
    expect(result).toBe("exit");
    expect(exit).toHaveBeenCalledTimes(1);
    expect(goBack).not.toHaveBeenCalled();
  });

  it("revient à l'écran précédent ailleurs", () => {
    const { result, goBack, exit } = run("/settings", true);
    expect(result).toBe("back");
    expect(goBack).toHaveBeenCalledTimes(1);
    expect(exit).not.toHaveBeenCalled();
  });

  it("revient à Aujourd'hui s'il n'y a pas d'écran précédent", () => {
    const { result, goHome } = run("/stats", false);
    expect(result).toBe("home");
    expect(goHome).toHaveBeenCalledTimes(1);
  });

  it("ferme d'abord une fenêtre ouverte, même depuis Aujourd'hui", () => {
    document.body.innerHTML = '<div role="dialog" data-state="open"></div>';
    const onKey = vi.fn();
    document.addEventListener("keydown", onKey);
    const { result, exit, goBack } = run("/", true);
    document.removeEventListener("keydown", onKey);
    expect(result).toBe("closed-overlay");
    expect(onKey.mock.calls[0][0].key).toBe("Escape");
    expect(exit).not.toHaveBeenCalled();
    expect(goBack).not.toHaveBeenCalled();
  });
});
