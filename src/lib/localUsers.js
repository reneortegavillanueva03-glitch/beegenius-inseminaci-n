import { useEffect, useState } from "react";

export const localUserName = (item) =>
  [item?.first_name, item?.last_name].filter(Boolean).join(" ").trim() || item?.full_name || item?.email || "Sin nombre";

export const EMPTY_LOCAL_USER = { first_name: "", last_name: "", email: "", role: "user" };

// Estado del formulario de personas locales, inicializado al abrir el diálogo.
export function useLocalUserForm(open, user) {
  const [form, setForm] = useState(EMPTY_LOCAL_USER);

  useEffect(() => {
    if (!open) return;
    setForm(
      user
        ? {
            first_name: user.first_name ?? user.full_name ?? "",
            last_name: user.last_name ?? "",
            email: user.email ?? "",
            role: user.role ?? "user",
          }
        : EMPTY_LOCAL_USER,
    );
  }, [open, user]);

  return [form, setForm];
}