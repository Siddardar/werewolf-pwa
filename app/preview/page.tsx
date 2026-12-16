import { notFound } from "next/navigation";
import Preview from "./preview";

// Sample screens for checking the design. Only available in development.
export default function Page() {
    if (process.env.NODE_ENV === 'production') {
        notFound();
    }
    return <Preview />;
}
