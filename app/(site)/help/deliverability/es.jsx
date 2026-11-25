import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { BLOCKED_PLAN_DAYS } from "@/lib/account-state";
import { LIMITS, isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { ACCOUNT_CHECK_DAYS } from "@/lib/sending-rules";

export default function DeliverabilityEs() {
	const { formatPercent } = createLocaleFormat("es");
	const { pause, block } = LIMITS;

	return (
		<ArticleHelp slug="deliverability">
			<h2 id="bounces">Rebotes</h2>
			<p>
				Un rebote duro significa que la dirección no existe o no puede recibir emails. El contacto pasa a rebotado y no vuelve a
				recibir ningún email, y Mailfast recuerda la dirección para todos los remitentes durante 180 días. Un rebote blando, como un
				buzón lleno, es temporal y no cambia nada.
			</p>

			<h2 id="complaints">Quejas de spam</h2>
			<p>
				Cuando un lector marca tu email como spam, la mayoría de bandejas de entrada lo comunican: el contacto pasa a queja de spam
				y no vuelve a recibir ningún email. Gmail solo da una tasa de spam por dominio de envío, sin decir quién. Las bandejas de
				entrada cuentan las quejas en tu contra: Google pide a los remitentes que se queden por debajo del {formatPercent(0.001)} y
				no lleguen nunca al {formatPercent(0.003)}.
			</p>

			<h2 id="refusals">Rechazos de Gmail</h2>
			<p>
				Gmail puede rechazar un email por parecer no solicitado: la dirección funciona, pero Gmail entiende que su lector nunca lo
				pidió. El contacto se queda como está, y el rechazo cuenta en contra del envío. Una lista cuyos lectores se suscribieron a
				tu newsletter casi nunca recibe uno.
			</p>

			<h2 id="pauses">Cuándo se pausa un envío</h2>
			<p>
				Una campaña se pausa sola cuando más del {formatPercent(pause.bounceRate)} de sus emails tienen un rebote duro (al menos{" "}
				{pause.minBounces}), más del {formatPercent(pause.complaintRate)} se marcan como spam (al menos {pause.minComplaints}) o
				Gmail rechaza más del {formatPercent(pause.refusalRate)} (al menos {pause.minRefusals}), y te llega un email avisándote,
				que también aparece en la campana del dashboard, con un enlace a la campaña. Los emails ya enviados, enviados están. Mira el
				informe de la campaña: si sabes por qué ha pasado, reanúdala desde su página para enviar el resto. Una vez reanudada, solo
				el nivel de bloqueo de más abajo vuelve a detenerla.{" "}
				<Link href={getHelpHref("notifications")}>Notificaciones</Link>
			</p>
			<p>
				La primera tanda de un envío a contactos a los que nunca has escrito sigue la misma regla antes de que salga el resto.{" "}
				<Link href={getHelpHref("sending", "first-send")}>Primeros envíos por tandas</Link>
			</p>

			<h2 id="blocks">Cuándo se bloquea una cuenta</h2>
			<p>
				Por encima del {formatPercent(block.bounceRate)} de rebotes duros (al menos {block.minBounces}) o del{" "}
				{formatPercent(block.complaintRate)} de quejas (al menos {block.minComplaints}), se bloquea toda la cuenta. También una
				cuenta cuyo email llega a una trampa de spam, una dirección que solo existe en listas compradas, extraídas de webs o
				antiguas. Mailfast suma además los envíos de cada cuenta de los últimos {ACCOUNT_CHECK_DAYS} días, así que los envíos que
				se quedan cada uno justo por debajo de los niveles también cuentan juntos
				{isCloud() && ", igual que una tasa de spam alta según Gmail"}.
			</p>
			<p>
				Una cuenta bloqueada lo detiene todo: los envíos de todas sus newsletters, los emails de bienvenida y de confirmación, las
				importaciones, los contactos nuevos y sus enlaces con seguimiento. Tu web sigue en línea, y aún puedes pausar y desprogramar
				campañas.{" "}
				{isCloud()
					? "Escríbenos por el chat desde el aviso del dashboard: lo revisamos y la desbloqueamos cuando sea seguro."
					: "Un administrador de este servidor la desbloquea desde la página de administración."}
			</p>
			{isCloud() && (
				<p>
					Mientras tu cuenta está bloqueada, no se cobra tu plan: sigue activo y se saltan sus renovaciones. No puedes cambiar de
					plan hasta que se desbloquee, y la <LinkApp href="/billing">página de facturación</LinkApp> sigue abriendo Stripe para tu
					tarjeta, tus facturas y la cancelación. Si sigue bloqueada {BLOCKED_PLAN_DAYS} días después, tu plan termina: tus
					newsletters, contactos y campañas se conservan, y puedes volver a elegir un plan cuando se desbloquee.
				</p>
			)}
			<p>
				Cuando se desbloquea, te llega un email, y los rebotes y quejas de antes ya no vuelven a contar: solo cuentan para estos
				niveles los emails enviados a partir de entonces. Un envío que el bloqueo detuvo espera a que lo reanudes desde su página, y
				sigue desde donde se quedó.
				{isCloud() &&
					" Tu plan se vuelve a cobrar desde su siguiente renovación o, si se saltó una, empieza ese día un mes o un año nuevo, que se cobra entonces."}
			</p>

			<h2 id="test-in-spam">Cuando una prueba llega a spam</h2>
			<p>
				Las bandejas de entrada desconfían de un remitente que aún no conocen, y tu primer email de prueba suele ser el primero que
				ven de tu dominio, así que puede llegar a spam aunque todo esté bien configurado. Después, las bandejas de tus lectores
				aprenden de lo que hacen con tus números: los que abren y responden, y los que marcan como spam.
			</p>
			<ul>
				<li>
					Envía desde tu propio dominio, con todos sus registros encontrados en la <LinkApp href="/domains">página Dominios</LinkApp>.
					En Cloudflare, cada registro va en Solo DNS.{" "}
					<Link href={getHelpHref("sender-addresses", "own-domain")}>Tu propio dominio</Link>
				</li>
				<li>
					En Gmail, abre la prueba, haz clic en los tres puntos y luego en Mostrar original: SPF, DKIM y DMARC deberían decir PASS.
					El que no lo diga te señala el registro que hay que arreglar.
				</li>
				<li>Usa un nombre de remitente que tus lectores conozcan, y enlaza a tu propia web en vez de a un acortador de enlaces.</li>
				<li>Marcar la prueba como no spam solo enseña a tu bandeja de entrada, no a la de tus lectores.</li>
			</ul>

			<h2 id="tips">Cómo mantener bajos los rebotes y las quejas</h2>
			<ul>
				<li>Escribe solo a quien se suscribió a tu newsletter, y nunca a una lista comprada o extraída de webs.</li>
				<li>
					Deja activada la <Link href={getHelpHref("newsletters", "confirm-signups")}>doble confirmación</Link>, para
					que nunca entren erratas ni altas falsas.
				</li>
				<li>
					Deja activada la <Link href={getHelpHref("list-cleanup")}>limpieza de la lista</Link>, para que quien dejó de abrir deje
					de recibir números.
				</li>
				<li>Antes de importar una lista antigua, impórtala como inactiva y marca como activos a los lectores que conoces.</li>
				<li>
					Envía desde tu propio dominio con un registro DMARC.{" "}
					<Link href={getHelpHref("sender-addresses")}>Direcciones de remitente y dominios</Link>
				</li>
				<li>Envía con regularidad, para que tus lectores se acuerden de quién eres.</li>
			</ul>
			{isCloud() && (
				<p>
					Mailfast publica cada día las tasas de entrega, rebote y spam de sus clientes en la{" "}
					<Link href="/open">página de entregabilidad</Link>.
				</p>
			)}
		</ArticleHelp>
	);
}
