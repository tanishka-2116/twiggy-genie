
"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  text: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Hey! I'm Twiggy Genie 🌿 What would you like to eat today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendMessage(text?: string) {
    const message = (text ?? input).trim();
    if (!message || loading) return;

    setMessages((old) => [...old, { role: "user", text: message }]);
    setInput("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");

const response = await fetch(
  "https://jubilant-succotash-x576xg649g472p7x9-4000.app.github.dev/api/assistant/chat",
  {          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ message }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to contact Twiggy Genie.");
      }

      setMessages((old) => [
        ...old,
        { role: "assistant", text: data.reply },
      ]);
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text:
            error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f8f3] text-[#20352b]">
      <header className="flex items-center justify-between border-b border-[#e4e9df] bg-white px-6 py-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Twiggy Genie</h1>
          <p className="text-xs text-gray-500">Your AI food companion</p>
        </div>
        <span className="rounded-full bg-[#e7f3e9] px-4 py-2 text-sm text-[#287443]">
          ● AI Assistant
        </span>
      </header>

      <section className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-3xl flex-col px-4 py-8">
        <div className="mb-6 text-center">
          <p className="text-sm font-medium text-[#72917b]">YOUR FOOD, YOUR WAY</p>
          <h2 className="mt-2 text-3xl font-bold">What are you craving?</h2>
          <p className="mt-2 text-sm text-gray-500">
            Discover dishes and restaurants through conversation.
          </p>
        </div>

        <div className="mb-5 flex flex-wrap justify-center gap-2">
          {["Find veg food in Pune", "Show my menu", "View my cart"].map(
            (suggestion) => (
              <button
                key={suggestion}
                onClick={() => sendMessage(suggestion)}
                className="rounded-full border border-[#dce6da] bg-white px-4 py-2 text-sm hover:bg-[#eaf3e9]"
              >
                {suggestion}
              </button>
            )
          )}
        </div>

        <div className="flex-1 space-y-4 rounded-3xl border border-[#e5e9e1] bg-white p-4 shadow-sm">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === "user"
                    ? "bg-[#315d43] text-white"
                    : "bg-[#f0f4ed] text-[#263b2d]"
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
          className="mt-4 flex gap-2 rounded-2xl border border-[#e0e7dc] bg-white p-2 shadow-sm"
          onSubmit={(event) => {
            event.preventDefault();
            void sendMessage();
          }}
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask Twiggy Genie anything about food..."
            className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"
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
