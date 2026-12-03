"use client";

import { ThemeProvider } from "next-themes";

export default function ProviderTheme({ children }) {
	return (
		<ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} storageKey="biplamail-theme" disableTransitionOnChange>
			{children}
		</ThemeProvider>
	);
}
