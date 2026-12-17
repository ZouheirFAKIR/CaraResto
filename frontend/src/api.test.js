import { test, expect, vi } from "vitest";
import { api } from "./api";

test("l'API renvoie les données JSON", async () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    vi.stubGlobal("sessionStorage", { getItem: () => null });
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: true, json: async () => [{ nom: "Caravane Snack S" }] }))
    );
    expect(await api("/caravanes")).toEqual([{ nom: "Caravane Snack S" }]);
    vi.unstubAllGlobals();
});

test("une erreur du serveur garde le message et le champ", async () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    vi.stubGlobal("sessionStorage", { getItem: () => null });
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({
            ok: false,
            status: 400,
            json: async () => ({ message: "Adresse e-mail invalide", champ: "email" })
        }))
    );
    await expect(api("/contact", "POST", {})).rejects.toMatchObject({
        message: "Adresse e-mail invalide",
        champ: "email",
        status: 400
    });
    vi.unstubAllGlobals();
});
