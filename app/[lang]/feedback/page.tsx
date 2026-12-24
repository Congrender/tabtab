import type { Metadata } from "next";
import { FeedbackPage } from "@/hub/Feedback";

export async function generateMetadata({ params }: PageProps<"/[lang]/feedback">): Promise<Metadata> {
  return { title: (await params).lang === "vi" ? "Góp ý" : "Feedback" };
}

export default function Page() {
  return <FeedbackPage />;
}
