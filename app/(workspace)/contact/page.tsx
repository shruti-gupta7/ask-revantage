import type { Metadata } from "next";
import { ContactView } from "@/components/contact-view";

export const metadata: Metadata = { title: "Contact Directory", description: "Email the right Revantage team inbox." };
export default function ContactPage() { return <ContactView/>; }
