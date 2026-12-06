import { permanentRedirect } from "next/navigation";

// Old bookmarks and links to /people now land on the Contact Directory.
export default function LegacyPeoplePage() { permanentRedirect("/contact"); }
