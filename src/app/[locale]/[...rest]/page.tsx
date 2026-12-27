import { notFound } from "next/navigation";

/** Unknown addresses end up here, so the 404 page keeps the header and the language. */
export default function Page(): never {
  notFound();
}
