
"use client";

import { useEffect, useState } from "react";

const API = "";

type User = {
  id: string;
  name: string;
  email: string;
  city: string;
};

type Message = {
  role: "user" | "assistant";
  text: string;
};

export default function Home() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    city: "Pune",
    address: "",
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hey! I'm Twiggy Genie 🌿 What would you like to eat today?",
    },
  ]);

  const [input, setInput] = useState("");

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (savedToken) setToken(savedToken);

    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
  }, []);

  async function authenticate() {
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";

      const body =
        mode === "login"
          ? {
              email: form.email,
              password: form.password,
            }
          : {
              ...form,
              diet: "VEG",
              allergens: [],
              defaultBudget: 500,
            };

      const response = await fetch(`${API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function sendMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message || loading) return;

    setMessages((old) => [...old, { role: "user", text: message }]);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/assistant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to contact Twiggy Genie");
      }

      setMessages((old) => [
        ...old,
        { role: "assistant", text: data.reply },
      ]);
    } catch (err) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text:
            err instanceof Error ? err.message : "Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setMessages([
      {
        role: "assistant",
        text: "See you soon! Come back when you're hungry 🌿",
      },
    ]);
  }

  if (!token || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8f3] px-4 py-10 text-[#20352b]">
        <div className="w-full max-w-md rounded-3xl border border-[#e4e9df] bg-white p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Twiggy Genie 🌿</h1>
          <p className="mt-2 text-sm text-gray-500">
            Your AI food companion. Your food, your way.
          </p>

          <div className="mt-7 flex gap-3">
            <button
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 rounded-xl py-3 ${
                mode === "login"
                  ? "bg-[#315d43] text-white"
                  : "bg-gray-100"
              }`}
            >
              Login
            </button>
            <button
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`flex-1 rounded-xl py-3 ${
                mode === "register"
                  ? "bg-[#315d43] text-white"
                  : "bg-gray-100"
              }`}
            >
              Register
            </button>
          </div>

          <div className="mt-6 space-y-4">
            {mode === "register" && (
              <>
                <input
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  className="w-full rounded-xl border p-3"
                />
                <input
                  placeholder="Your city"
                  value={form.city}
                  onChange={(e) =>
                    setForm({ ...form, city: e.target.value })
                  }
                  className="w-full rounded-xl border p-3"
                />
                <input
                  placeholder="Delivery address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  className="w-full rounded-xl border p-3"
                />
              </>
            )}

            <input
              type="email"
              placeholder="Email address"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              className="w-full rounded-xl border p-3"
            />

            <input
              type="password"
              placeholder="Password (minimum 8 characters)"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
              className="w-full rounded-xl border p-3"
            />

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <button
              onClick={authenticate}
              disabled={loading}
              className="w-full rounded-xl bg-[#315d43] py-3 font-semibold text-white disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Login to Twiggy Genie"
                  : "Create account"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8f3] text-[#20352b]">
      <header className="flex items-center justify-between border-b bg-white px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold">Twiggy Genie 🌿</h1>
          <p className="text-xs text-gray-500">Your AI food companion</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm">Hi, {user.name}</span>
          <button
            onClick={logout}
            className="rounded-full border px-4 py-2 text-sm"
          >
            Logout
          </button>
        </div>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-3xl flex-col px-4 py-8">
        <div className="mb-6 text-center">
          <p className="text-sm text-[#72917b]">YOUR FOOD, YOUR WAY</p>
          <h2 className="mt-2 text-3xl font-bold">What are you craving?</h2>
          <p className="mt-2 text-sm text-gray-500">
            Discover food through conversation.
          </p>
        </div>

        <div className="mb-5 flex flex-wrap justify-center gap-2">
          {[
            "Find veg food in Pune",
            "Show my menu",
            "View my cart",
          ].map((suggestion) => (
            <button
              key={suggestion}
              onClick={() => void sendMessage(suggestion)}
              className="rounded-full border bg-white px-4 py-2 text-sm"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 rounded-3xl border bg-white p-4 shadow-sm">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${
                  message.role === "user"
                    ? "bg-[#315d43] text-white"
                    : "bg-[#f0f4ed]"
                }`}
              >
                {message.text}
              </div>
            </div>
          ))}
          {loading && (
            <p className="text-sm text-gray-500">Twiggy is thinking...</p>
          )}
        </div>

        <form
          className="mt-4 flex gap-2 rounded-2xl border bg-white p-2"
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage();
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Twiggy Genie anything about food..."
            className="min-w-0 flex-1 px-3 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-[#315d43] px-6 py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            Send
          </button>
        </form>

        <p className="mt-3 text-center text-xs text-gray-400">
          Twiggy Genie • AI-powered food ordering
        </p>
      </section>
    </main>
  );
}
