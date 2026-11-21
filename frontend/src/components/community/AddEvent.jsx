import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(
  /\/$/,
  ""
);

const EMPTY_FORM = {
  title: "",
  description: "",
  startAt: "",
  endAt: "",
  registrationDeadline: "",
  location: "",
  category: "",
  url: "",
};

const AddEvent = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await axios.post(`${API_BASE}/api/events`, form);
      navigate("/event-tracker");
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Could not create event.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-24">
      <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-stone-200 bg-beige-50 p-6">
        <h1 className="text-2xl font-bold text-stone-900">Add campus event</h1>
        <form onSubmit={submit} className="grid gap-3">
          <input
            name="title"
            value={form.title}
            onChange={update}
            placeholder="Event title"
            required
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
          />
          <textarea
            name="description"
            value={form.description}
            onChange={update}
            placeholder="What is happening?"
            rows={3}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
          />
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-sm text-stone-700">
              Starts
              <input
                type="datetime-local"
                name="startAt"
                value={form.startAt}
                onChange={update}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
              />
            </label>
            <label className="text-sm text-stone-700">
              Ends
              <input
                type="datetime-local"
                name="endAt"
                value={form.endAt}
                onChange={update}
                required
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
              />
            </label>
            <label className="text-sm text-stone-700">
              Registration deadline
              <input
                type="datetime-local"
                name="registrationDeadline"
                value={form.registrationDeadline}
                onChange={update}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
              />
            </label>
            <input
              name="location"
              value={form.location}
              onChange={update}
              placeholder="Location"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              name="category"
              value={form.category}
              onChange={update}
              placeholder="Category (hackathon, workshop…)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              name="url"
              value={form.url}
              onChange={update}
              placeholder="Event URL (optional)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
          </div>
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving…" : "Create event"}
          </button>
        </form>
      </div>
    </main>
  );
};

export default AddEvent;
