import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { DELETION_GRACE_DAYS } from "@/lib/account-deletion";
import { isGoogleEnabled } from "@/lib/auth";
import { isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";

export default function AccountEs() {
	return (
		<ArticleHelp slug="account">
			<h2 id="sign-in">Iniciar sesión</h2>
			<p>
				Inicias sesión {isGoogleEnabled() ? "con Google, o " : ""}con un código que Biplamail envía a tu dirección. La dirección no se
				puede cambiar. Tu nombre y tu foto están en la <LinkApp href="/account">página Cuenta</LinkApp>, que se abre desde el menú
				de abajo de la barra lateral, junto con
				{isCloud() ? " tu plan y" : ""} la eliminación de tu cuenta. Sin foto, el dashboard muestra tu Gravatar o, si no, el logo
				del dominio de tu email, como hace con tus contactos.
			</p>
			<p>
				Las apps que conectaste con tu inicio de sesión, como ChatGPT o Claude, están en la{" "}
				<LinkApp href="/api-keys">página Claves de API</LinkApp>, donde puedes desconectar cada una.{" "}
				<Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
			</p>

			{isCloud() && (
				<p>
					Los emails de resumen no se configuran aquí sino en cada newsletter, en su{" "}
					<LinkApp href="/newsletters/notifications">página Notificaciones</LinkApp>.{" "}
					<Link href={getHelpHref("newsletters", "notifications")}>Notificaciones</Link>
				</p>
			)}

			<h2 id="delete">Eliminar tu cuenta</h2>
			<p>
				Antes hay que hacer dos cosas, y la <LinkApp href="/account">página Cuenta</LinkApp> te las muestra cuando hace falta:
			</p>
			<ul>
				{isCloud() && (
					<li>
						<strong>Cancela tu plan</strong> desde la <LinkApp href="/billing">página de facturación</LinkApp>: eliminar tu cuenta
						no impide que Stripe te lo cobre. Podrás eliminarla cuando el plan haya terminado.
					</li>
				)}
				<li>
					<strong>Detén tus campañas</strong>: pausa las que se están enviando y desprograma las programadas.
				</li>
			</ul>
			<p>
				Luego haz clic en Eliminar cuenta y escribe el código que Biplamail te envía por email. Tu cuenta se detiene al momento: se
				cierra tu sesión en todas partes, se revocan tus claves de API, se desconectan las apps conectadas, no se envía nada y tus
				webs dejan de estar en línea.
			</p>

			<h2 id="restore">Recuperarla</h2>
			<p>
				Durante {DELETION_GRACE_DAYS} días, iniciar sesión recupera tu cuenta tal como estaba. Tus claves de API y tus apps
				conectadas siguen desactivadas: crea otras cuando vuelva. Pasados {DELETION_GRACE_DAYS} días, sus newsletters, contactos,
				campañas e imágenes se eliminan para siempre, junto con sus equipos, sales de los equipos de las newsletters compartidas
				contigo, y ya no se puede recuperar.
			</p>
		</ArticleHelp>
	);
}
