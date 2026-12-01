import type { Metadata } from "next";
import { SettingsView } from "@/components/settings-view";
export const metadata:Metadata={title:"App Settings",description:"Appearance, voice, language and accessibility settings for Ask Revantage."};
export default function SettingsPage(){return <SettingsView/>}
