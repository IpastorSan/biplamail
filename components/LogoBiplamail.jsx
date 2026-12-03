import { cn } from "@/lib/utils";

// A postage stamp with a lightning bolt cut out of it, one even-odd path so it works in a single color anywhere.
// The share images, the brand icon and app/icon.svg draw the same path, so they import it.
export const LOGO_VIEWBOX = "0 0 32 32";
export const LOGO_PATH = "M3 3H4.02A1.15 1.15 0 0 0 6.32 3H8.35A1.15 1.15 0 0 0 10.65 3H12.68A1.15 1.15 0 0 0 14.98 3H17.02A1.15 1.15 0 0 0 19.32 3H21.35A1.15 1.15 0 0 0 23.65 3H25.68A1.15 1.15 0 0 0 27.98 3H29V4.02A1.15 1.15 0 0 0 29 6.32V8.35A1.15 1.15 0 0 0 29 10.65V12.68A1.15 1.15 0 0 0 29 14.98V17.02A1.15 1.15 0 0 0 29 19.32V21.35A1.15 1.15 0 0 0 29 23.65V25.68A1.15 1.15 0 0 0 29 27.98V29H27.98A1.15 1.15 0 0 0 25.68 29H23.65A1.15 1.15 0 0 0 21.35 29H19.32A1.15 1.15 0 0 0 17.02 29H14.98A1.15 1.15 0 0 0 12.68 29H10.65A1.15 1.15 0 0 0 8.35 29H6.32A1.15 1.15 0 0 0 4.02 29H3V27.98A1.15 1.15 0 0 0 3 25.68V23.65A1.15 1.15 0 0 0 3 21.35V19.32A1.15 1.15 0 0 0 3 17.02V14.98A1.15 1.15 0 0 0 3 12.68V10.65A1.15 1.15 0 0 0 3 8.35V6.32A1.15 1.15 0 0 0 3 4.02Z M18.2 7.5 10 17.6h5.2L13.8 24.5 22 14.4h-5.2L18.2 7.5Z";
export const LOGO_COLOR = "#FF4A1C";

export default function LogoBiplamail({ className }) {
	return (
		<svg viewBox={LOGO_VIEWBOX} aria-hidden="true" className={cn("size-6 shrink-0 text-brand", className)}>
			<path d={LOGO_PATH} fill="currentColor" fillRule="evenodd" />
		</svg>
	);
}
