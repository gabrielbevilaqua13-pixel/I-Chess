import { afterEach, expect, it, vi } from "vitest";
import { googleEnabled, restoreSessionFromUrl } from "../lib/auth";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});
function setup() {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "mock");
}
it("não habilita o botão com o provedor desativado", async () => {
  setup();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({ external: { google: false } }),
      }),
  );
  expect(await googleEnabled()).toBe(false);
});
it("rejeita código sem verificador e remove a consulta", async () => {
  setup();
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  history.replaceState(null, "", "/login?code=irrelevante");
  expect(await restoreSessionFromUrl()).toBe(false);
  expect(fetcher).not.toHaveBeenCalled();
  expect(location.search).toBe("");
});
it("descarta o verificador se o usuário cancelar", async () => {
  setup();
  sessionStorage.setItem("mestre-interior:google-pkce", "test");
  history.replaceState(null, "", "/login#error=access_denied");
  expect(await restoreSessionFromUrl()).toBe(false);
  expect(location.hash).toBe("");
  expect(sessionStorage.getItem("mestre-interior:google-pkce")).toBeNull();
});
