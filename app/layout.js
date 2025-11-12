import "../styles/globals.css";

export const metadata = {
  title: "Comment Box",
  description: "A social media style comment box",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <main className="container">
          {children}
        </main>
      </body>
    </html>
  );
}
