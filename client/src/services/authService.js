import { get, post } from "./api.js";

export const authService = {
  me: () => get("/auth/me").then((d) => d.user),
  login: (email, password) => post("/auth/login", { email, password }).then((d) => d.user),
  logout: () => post("/auth/logout"),
  register: (payload) => post("/auth/register", payload).then((d) => d.user),
};
