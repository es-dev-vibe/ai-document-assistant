import { createFileRoute } from "@tanstack/react-router";
import { ArchiveApp } from "@/components/archive/archive-app";

export const Route = createFileRoute("/")({
  component: ArchiveApp,
});
