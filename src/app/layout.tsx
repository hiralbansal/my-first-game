import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Panda Forest Run 3D",
  description:
    "Full-screen 3D endless forest runner built with Next.js and Three.js",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full w-full overflow-hidden">
      <body className="m-0 h-full w-full overflow-hidden bg-[#0e1f17] text-white antialiased select-none">
        {children}
      </body>
    </html>
  );
}
