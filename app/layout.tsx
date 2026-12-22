import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PAE Clínico — Buscador Educativo NANDA · NOC · NIC",
  description:
    "Plataforma educativa para consultar Planes de Atención de Enfermería razonados y anonimizados con búsqueda por patología, NANDA, NOC y NIC.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}