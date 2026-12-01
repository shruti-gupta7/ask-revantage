import type { Metadata } from "next";
import { SettingsView } from "@/components/settings-view";

export const metadata: Metadata = { title: "App Settings" };

export default function SettingsPage() {
  return <SettingsView />;
}
