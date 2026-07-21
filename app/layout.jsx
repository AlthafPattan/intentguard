export const metadata = {
  title: "IntentGuard",
  description: "Codex-powered PR review agent that flags intent drift",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
