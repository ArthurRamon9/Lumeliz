import { notFound } from "next/navigation";
import { Amostra } from "./amostra";

export default function PaginaTokens() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Amostra />;
}
