import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Workspace — Your Academic Command Center",
  description: "Study Planner, Group Project Manager, and Academic Writing Helper — all in one unified platform for students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="animated-gradient min-h-screen">
        {children}
      </body>
    </html>
  );
}
