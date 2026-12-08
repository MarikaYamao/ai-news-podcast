import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "AI開発ニュース",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja">
      <body
        style={{
          margin: 0,
          fontFamily: "system-ui, -apple-system, 'Hiragino Sans', 'Noto Sans JP', sans-serif",
          background: "#f6f5f2",
          color: "#1f1f1f",
          lineHeight: 1.7,
        }}
      >
        {children}
      </body>
    </html>
  );
}
