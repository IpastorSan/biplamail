import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { CLEANUP_LIMITS, LAST_CHANCE_DAYS, getCleanupDefaults } from "@/lib/cleanup";
import { isCloud } from "@/lib/config";
import { isSpamListEnabled } from "@/lib/domain-reputation";
import { getHelpHref } from "@/lib/help";

export default function ListCleanupEs() {
	const cleanup = getCleanupDefaults();
	const showSpamList = isCloud() || isSpamListEnabled();

	return (
		<ArticleHelp slug="list-cleanup">
			<h2 id="why">Para qué sirve</h2>
			<p>
				Quien nunca abre tus emails los sigue recibiendo, y las bandejas de entrada se dan cuenta: una lista llena de lectores que
				te ignoran empuja tus números hacia spam para todos los demás.
				{isCloud() && " Además, cuentan como suscriptores de tu plan."} La limpieza de la lista les pregunta una vez si aún quieren
				tu newsletter, y deja de enviar a quienes no responden.
			</p>

			<h2 id="how">Cómo funciona</h2>
			<p>Se ejecuta cada vez que sale un número, para cada contacto de la lista:</p>
			<ol>
				<li>
					<strong>Los contactos fríos reciben un email de última oportunidad en lugar del número.</strong> Un contacto está frío
					tras {cleanup.issues} números ignorados seguidos y {cleanup.days} días sin dar señales de vida. Abrir, hacer clic,
					volver a suscribirse y el clic de confirmación son señales de vida, y cualquiera de ellas pone la cuenta a cero.
				</li>
				<li>
					<strong>Un clic los mantiene.</strong> El email tiene un botón, &ldquo;Sí, quiero seguir recibiéndola&rdquo; hasta que{" "}
					<Link href={getHelpHref("list-cleanup", "last-chance-email")}>escribas el tuyo</Link>. Al hacer clic vuelven a tu lista
					como antes.
				</li>
				<li>
					<strong>Si no responden, pasan a inactivos.</strong> Hasta que respondan, no reciben números. En tu primer envío{" "}
					{LAST_CHANCE_DAYS} días o más después del email de última oportunidad, quienes no hicieron clic pasan a inactivos.
				</li>
			</ol>
			<p>
				Los contactos inactivos siguen en tu lista: nunca se dan de baja ni se eliminan, y puedes marcar cualquiera como activo desde
				la <LinkApp href="/contacts">página Contactos</LinkApp>.{isCloud() && " No cuentan como suscriptores de tu plan."}
			</p>

			<h2 id="last-chance-email">El email de última oportunidad</h2>
			<p>
				El email de última oportunidad de Biplamail pregunta si aún quieren tu newsletter, y lleva su nombre. En la{" "}
				<LinkApp href="/newsletters/cleanup">página Limpieza de la lista</LinkApp> puedes escribir tu propio asunto, texto de vista
				previa y contenido, con tus palabras o en el idioma de tus lectores, en el mismo{" "}
				<Link href={getHelpHref("writing", "editor")}>editor</Link> que tus números. Conserva su botón: cada contacto recibe en él
				su propio enlace, y su barra de herramientas dice Los mantiene en tu lista. Si lo quitas, Añadir el botón lo recupera, y
				Usar el email predeterminado vuelve al de Biplamail. Vista previa lo muestra tal como lo reciben.
			</p>
			{isCloud() && (
				<p>
					Como los números, pasa la <Link href={getHelpHref("sending", "content-check")}>revisión del contenido</Link> cuando lo
					guardas: mientras está en revisión, los contactos fríos reciben el de Biplamail.
				</p>
			)}

			<h2 id="before-sending">Antes de enviar</h2>
			<p>
				Cuando envías ya, el paso de envío cuenta lo que hará la limpieza: cuántos reciben el número, cuántos reciben en su lugar el
				email de última oportunidad, cuántos aún no han respondido a uno y cuántos pasan a inactivos. Un número programado ejecuta
				la limpieza cuando sale. Luego, el informe de la campaña muestra los emails de última oportunidad aparte del número.
			</p>

			<h2 id="domains">{showSpamList ? "Dominios de spam y dominios sin correo" : "Dominios que no pueden recibir emails"}</h2>
			<p>
				Aparte de la limpieza, Biplamail comprueba en segundo plano que los dominios de tus contactos pueden recibir emails, cada
				dominio una vez al mes más o menos, en todas las newsletters y sin activar nada. Un dominio que ya no existe, o que no tiene
				servidor de correo, haría rebotar todos los emails. Cuando dos comprobaciones con un día de diferencia coinciden, sus
				contactos dejan de recibir números y aparecen como rebotados, con la marca &ldquo;Sin servidor de correo&rdquo;. No se
				envió nada, así que no cuentan en tu tasa de rebote. El dominio se vuelve a comprobar cada semana, y sus contactos vuelven a
				recibir tus números en cuanto puede recibir emails. Una comprobación que el DNS no puede responder nunca detiene a nadie.
			</p>
			{showSpamList && (
				<p>
					Los contactos de un dominio de spam conocido, según la lista de StopForumSpam que se actualiza cada día, se detienen
					igual y al momento, con la marca &ldquo;Dominio de spam&rdquo;, y las altas e importaciones de esos dominios se quedan
					fuera. Los contactos que alguna vez abrieron o hicieron clic nunca se detienen por esto, ni las direcciones de proveedores
					de correo, proveedores de internet o servicios de reenvío privado como SimpleLogin. Vuelven si la lista quita su dominio.
				</p>
			)}
			<p>
				Las cifras están en la <LinkApp href="/newsletters/cleanup">sección Limpieza de la lista</LinkApp>. Las altas y las
				importaciones ya dejan fuera las direcciones de estos dominios, y las importaciones, también los buzones de usar y tirar.
			</p>

			<h2 id="settings">Ajustes</h2>
			<p>
				La limpieza de la lista viene activada en las newsletters nuevas. En la{" "}
				<LinkApp href="/newsletters/cleanup">sección Limpieza de la lista</LinkApp> de los{" "}
				<Link href={getHelpHref("newsletters", "list-cleanup")}>ajustes de la newsletter</Link>, desactívala o cambia cuándo un
				contacto está frío: de {CLEANUP_LIMITS.minIssues} a {CLEANUP_LIMITS.maxIssues} números ignorados, contando desde el primer
				número que Biplamail le envió, y de {CLEANUP_LIMITS.minDays} a {CLEANUP_LIMITS.maxDays} días sin actividad. Una newsletter
				semanal puede bajar los días. El <Link href={getHelpHref("list-cleanup", "last-chance-email")}>email de última oportunidad</Link>{" "}
				también está ahí, mientras la limpieza esté activada.
			</p>
		</ArticleHelp>
	);
}
