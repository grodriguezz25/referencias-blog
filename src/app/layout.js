import "./globals.css";

export const metadata = {
  title: "Blog Reference Manager",
  description: "A premium dashboard for aggregating news and generating blog drafts via AI.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '3rem 2rem', minHeight: '100vh' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
