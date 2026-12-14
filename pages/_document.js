import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        <link rel="icon" href="/favicon.ico" />
        <meta name="theme-color" content="#f9f5ee" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
