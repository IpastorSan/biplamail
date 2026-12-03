import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";

export default function NotificationsEs() {
	return (
		<ArticleHelp slug="notifications">
			<h2 id="bell">La campana</h2>
			<p>
				La campana de la barra lateral, en su propia sección debajo de <LinkApp href="/domains">Dominios</LinkApp> y{" "}
				<LinkApp href="/api-keys">Claves de API</LinkApp>, o arriba de la pantalla en el móvil, muestra lo que ha pasado en tu
				cuenta. Su indicador rojo cuenta las nuevas. Al abrirla, lo que muestra se marca como leído, así que el indicador
				desaparece, y las nuevas siguen resaltadas hasta que la cierras. Borrar todas, arriba, la vacía.
			</p>
			<FigureHelp
				src="/help/notifications/bell.webp"
				alt="Las notificaciones abiertas junto a la sección Notificaciones de la barra lateral, con Borrar todas arriba: una importación, una campaña enviada y un número en revisión marcados como nuevos, encima de una campaña en pausa."
				caption="Tus notificaciones"
			/>
			<p>
				Haz clic en una para abrir la página de la que trata: la campaña que se pausó o se envió, la{" "}
				<LinkApp href="/contacts">página Contactos</LinkApp> de la newsletter a la que fue una importación, o la{" "}
				<LinkApp href="/domains">página Dominios</LinkApp> si hay un dominio que arreglar. Cuando lo mismo vuelve a pasar, como una
				segunda queja de spam, su notificación vuelve arriba como nueva en lugar de añadirse otra, aunque la hayas borrado. Las
				notificaciones se guardan 90 días.
			</p>

			<h2 id="what">Qué aparece</h2>
			<ul>
				<li>
					<strong>Lo que te necesita</strong>, que Biplamail también te envía por email: una campaña en pausa, tu cuenta bloqueada,
					un dominio que dejó de enviar, rebotes o quejas que suben demasiado, una queja de spam, altas en pausa tras una avalancha,
					un envío programado que no empezó, y un número o un email de alta que no se puede enviar.
				</li>
				<li>
					<strong>Novedades</strong>, solo en el dashboard: una campaña enviada a toda su lista, un número en revisión y después
					aprobado, y una importación cuando empieza y luego cómo fue: lo que añadió, lo que ya estaba y lo que dejó fuera, o por
					qué se detuvo.
				</li>
			</ul>

			<h2 id="emails">Emails</h2>
			<p>
				Lo que te necesita también llega a la dirección de email de tu cuenta, para que te enteres lejos del dashboard. Su email
				enlaza a la misma página que su notificación.
			</p>
			{isCloud() && (
				<p>
					Los emails de resumen, con las cifras de cada newsletter cada semana o cada día, se configuran en cada newsletter, en su{" "}
					<LinkApp href="/newsletters/notifications">página Notificaciones</LinkApp>.{" "}
					<Link href={getHelpHref("newsletters", "notifications")}>Emails de resumen</Link>
				</p>
			)}

			<h2 id="api">Desde la API y los asistentes de IA</h2>
			<p>
				<Link href="/docs/api#list-notifications">List notifications</Link> devuelve las mismas notificaciones, con la página de la
				que trata cada una. mark_notifications_read las marca como leídas, como al abrir la campana, y clear_notifications las
				borra, como Borrar todas. Un asistente de IA conectado a Biplamail puede decirte qué te necesita.{" "}
				<Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
			</p>
		</ArticleHelp>
	);
}
