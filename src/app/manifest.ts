import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Civil Service Exam Reviewer",
    short_name: "CSE Reviewer",
    description:
      "Prepare for the Philippine Civil Service Examination with Study Feed cards, daily flashcards, and timed practice exams.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f3ee",
    theme_color: "#0b1d18",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
