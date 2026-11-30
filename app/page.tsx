import { SignIn } from "./sign-in";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center px-6 py-20 md:px-12">
      <p className="mb-8 font-semibold text-indigo-700">E-Progress Tracker</p>
      <h1 className="max-w-2xl text-5xl font-semibold tracking-tight md:text-7xl">
        Pick up where you left off.
      </h1>
      <p className="mt-6 max-w-xl text-lg text-slate-600">
        Keep YouTube courses and one-shot lectures in one library, with a bookmark for each lesson.
      </p>
      <SignIn estimates={process.env.YOUTUBE_DERIVED_METRICS_APPROVED === "true"} />
    </main>
  );
}
