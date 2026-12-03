import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { CLEANUP_LIMITS, getCleanupDefaults } from "@/lib/cleanup";
import { getArchiveCnameTarget, getSharedDomain, isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { INBOX_CHECK_LIMIT } from "@/lib/inbox-check";
import { MAX_NEWSLETTERS_PER_ACCOUNT, SLUG_CHANGES } from "@/lib/newsletters";
import { SUMMARY_BARS, SUMMARY_HOUR } from "@/lib/summary";
import { MAX_TEAM_MEMBERS } from "@/lib/team-rules";

export default function NewslettersEs() {
	const { formatWindow } = createLocaleFormat("es");
	const sharedDomain = getSharedDomain();
	const hasOwnHost = Boolean(getArchiveCnameTarget());
	const cleanup = getCleanupDefaults();

	return (
		<ArticleHelp slug="newsletters">
			<h2 id="several">Más de una newsletter</h2>
			<p>
				Una cuenta puede tener hasta {MAX_NEWSLETTERS_PER_ACCOUNT} newsletters. Añade una desde el menú de newsletters, arriba de la
				barra lateral, donde también cambias de una a otra: el dashboard muestra una newsletter cada vez.{" "}
				{isCloud() && "Comparten los emails y los suscriptores de tu plan."} Cada una tiene sus propios contactos, campañas,
				remitente y web.
			</p>
			<p>
				<LinkApp href="/newsletters">Ajustes</LinkApp> se abre con un resumen de la newsletter: una tarjeta por cada apartado de los
				de abajo, con cómo está, como la doble confirmación activada o la dirección de la web. Cada tarjeta abre la página de su
				apartado, como Ajustes / General, cuya flecha para volver te lleva de nuevo al resumen. En cuanto cambias algo ahí, una
				barra te ofrece guardarlo o descartarlo.
			</p>
			<FigureHelp
				src="/help/newsletters/settings.webp"
				alt="El resumen de los ajustes: general, remitente, confirmar altas, email de bienvenida, limpieza de la lista, web, formulario para tu web y diseño, cada uno con cómo está."
				caption="El resumen de los ajustes"
			/>

			<h2 id="general">General</h2>
			<ul>
				<li>
					<strong>Nombre</strong>: aparece en los emails y en tu web.
				</li>
				<li>
					<strong>Slug</strong>: letras minúsculas, números y guiones.
					{sharedDomain
						? ` Tu dirección compartida (hello@slug.${sharedDomain}) y tu web (slug.${sharedDomain}) dependen de él, así que si lo cambias, cambian con él.`
						: " La dirección de tu web depende de él."}
					{hasOwnHost && " Una web en tu propio dominio se queda donde está."}{" "}
					Biplamail se reserva algunos nombres, como www, api o mail. Una cuenta puede cambiar de slug como mucho{" "}
					{SLUG_CHANGES.limit} veces {formatWindow(SLUG_CHANGES.window)}.
				</li>
				<li>
					<strong>Imagen</strong>: un logo cuadrado, de 128×128 píxeles o más, para tu web y para las imágenes que se ven al
					compartirla.
				</li>
				<li>
					<strong>Idioma de los emails y la web</strong>: español o inglés, español en las newsletters nuevas. Tus lectores ven tus
					emails y tu web en ese idioma, esté en el idioma que esté tu dashboard.
				</li>
			</ul>

			<h2 id="sender">Remitente</h2>
			<ul>
				<li>
					<strong>Nombre del remitente</strong>: el nombre que ven tus lectores en su bandeja de entrada.
				</li>
				<li>
					<strong>Email del remitente</strong>: {sharedDomain ? "la dirección compartida, o " : ""}una dirección de un dominio que
					hayas añadido en la <LinkApp href="/domains">página Dominios</LinkApp>.{" "}
					<Link href={getHelpHref("sender-addresses")}>Remitentes y dominios</Link>
				</li>
				<li>
					<strong>Autor</strong>: el <Link href={getHelpHref("writing", "author")}>autor</Link> por defecto de tu newsletter, con
					el que empieza cada número nuevo. Las respuestas a un número van a su autor, y las respuestas a tus emails de bienvenida,
					de confirmación y de última oportunidad van al autor por defecto. Desde su menú puedes elegir otro, añadir uno o
					editarlos. Hasta que añadas uno, las respuestas van a la dirección de respuesta que pusiste antes de que hubiera autores
					{sharedDomain && ", o al email de tu cuenta"}.
				</li>
				<li>
					<strong>Dirección postal</strong>: aparece en el pie de cada email, como piden las leyes contra el spam.{" "}
					{isCloud()
						? "Hasta que pongas la tuya, los emails llevan la dirección de la empresa de Biplamail. Si la guardas vacía, los emails esperan hasta que añadas una."
						: "Si la guardas vacía, los emails esperan hasta que añadas una."}
				</li>
			</ul>

			<h2 id="website">Web</h2>
			<p>
				Cada newsletter tiene una web pública con una página por número y un formulario de alta. Viene activada en las newsletters
				nuevas y se publica después de tu primer número. En la <LinkApp href="/newsletters/website">página Web</LinkApp> pones su
				descripción (una frase bajo el nombre y en la ventana para suscribirse), tu biografía y tu foto de autor, tus redes
				sociales y las <Link href={getHelpHref("website-analytics")}>herramientas de analítica</Link> que carga
				{hasOwnHost && (
					<>
						, y puedes ponerla en <Link href={getHelpHref("website", "own-domain")}>tu propio dominio</Link>
					</>
				)}
				. <Link href={getHelpHref("website")}>Web y altas</Link>
			</p>

			<h2 id="confirm-signups">Confirmar las altas</h2>
			<p>
				Con la doble confirmación, quien se apunta recibe un email con un botón, y solo entra en tu lista cuando hace clic en él.
				Hasta entonces queda pendiente y no recibe nada más. Viene activada en las newsletters nuevas y evita que entren en tu lista
				direcciones mal escritas o altas falsas.
			</p>
			<p>
				El email de confirmación de serie usa el nombre y la descripción de tu newsletter. En la{" "}
				<LinkApp href="/newsletters/signups">página Confirmar altas</LinkApp> puedes escribir tu propio asunto, texto de vista
				previa y contenido, con tus palabras o en el idioma de tus lectores, en el mismo{" "}
				<Link href={getHelpHref("writing", "editor")}>editor</Link> que tus números. Mantén su botón: cada suscriptor nuevo recibe
				en él su propio enlace, y su barra de herramientas dice que confirma su suscripción. Si lo quitas, Añadir el botón lo
				recupera, y Usar el email de serie vuelve al de Biplamail. Vista previa lo muestra tal como lo reciben.
				{isCloud() && (
					<>
						{" "}
						Como los números, pasa por la <Link href={getHelpHref("sending", "content-check")}>revisión del contenido</Link>:
						mientras está en revisión, los suscriptores nuevos reciben el de serie.
					</>
				)}
			</p>
			<p>
				Los suscriptores nuevos reciben el email de confirmación o tu email de bienvenida, no los dos. Si activas la doble
				confirmación con el email de bienvenida activado, este se desactiva al guardar, y la página te lo avisa antes. Desde la API
				o un asistente de IA, envía los dos cambios en la misma petición.
			</p>
			{isCloud() && (
				<p>
					Los emails de confirmación cuentan para los emails de tu plan, y siguen saliendo aunque hayas gastado los del mes.{" "}
					<Link href={getHelpHref("plans", "emails")}>Qué cuenta como un email</Link>
				</p>
			)}

			<h2 id="welcome-email">Email de bienvenida</h2>
			<p>
				Un email que recibe cada suscriptor nuevo al apuntarse, escrito en el mismo{" "}
				<Link href={getHelpHref("writing", "editor")}>editor</Link> que tus números, con imágenes, botones y su{" "}
				<Link href={getHelpHref("writing", "first-name")}>nombre</Link>. En la{" "}
				<LinkApp href="/newsletters/welcome">página Email de bienvenida</LinkApp>, Vista previa lo muestra tal como lo reciben, y
				Enviar prueba te envía la versión guardada a ti o a las direcciones que escribas, leída como uno de tus contactos si eliges
				uno, igual que <Link href={getHelpHref("writing", "preview")}>la prueba de un número</Link>. Mientras la doble
				confirmación está activada, los suscriptores nuevos reciben el email de confirmación en su lugar: si activas el email de
				bienvenida, la doble confirmación se desactiva al guardar, y la página te lo avisa antes.
				{isCloud() && (
					<>
						{" "}
						Como los números, pasa por la <Link href={getHelpHref("sending", "content-check")}>revisión del contenido</Link>:
						mientras está en revisión, los suscriptores nuevos no lo reciben.
					</>
				)}
			</p>
			<FigureHelp
				src="/help/newsletters/welcome-email.webp"
				alt="La página del email de bienvenida con su interruptor activado, un aviso de que al guardar se desactiva la doble confirmación y el email en el editor."
				caption="El email de bienvenida"
			/>
			{isCloud() && (
				<p>
					Los emails de bienvenida cuentan para los emails de tu plan. Cuando gastas los del mes, se pausan hasta que tus emails se
					renuevan o subes de plan, y quien se apunta mientras tanto no lo recibe más tarde.
				</p>
			)}

			<h2 id="list-cleanup">Limpieza de la lista</h2>
			<p>
				Cuando sale un número, los contactos que ignoraron varios números seguidos y no han dado señales de vida en meses reciben
				en su lugar un email de última oportunidad. Viene activada en las newsletters nuevas, a partir de {cleanup.issues} números
				ignorados y {cleanup.days} días sin actividad: en la <LinkApp href="/newsletters/cleanup">página Limpieza de la lista</LinkApp>{" "}
				puedes elegir de {CLEANUP_LIMITS.minIssues} a {CLEANUP_LIMITS.maxIssues} números y de {CLEANUP_LIMITS.minDays} a{" "}
				{CLEANUP_LIMITS.maxDays} días, y escribir tu propio email de última oportunidad, como el de confirmación.{" "}
				<Link href={getHelpHref("list-cleanup", "last-chance-email")}>El email de última oportunidad</Link>
			</p>

			<h2 id="form-for-your-site">Formulario para tu web</h2>
			<p>
				Un formulario de alta para pegar en tu propia web, desactivado hasta que lo actives. En{" "}
				<LinkApp href="/newsletters/form">su página</LinkApp> lo ves en vista previa, eliges el texto de su botón y de su campo,
				copias su código o unas instrucciones para tu agente de IA, y pones la lista de webs en las que funciona.{" "}
				<Link href={getHelpHref("website", "form-on-your-site")}>Un formulario de alta en tu propia web</Link>
			</p>
			<FigureHelp
				src="/help/newsletters/signup-form.webp"
				alt="La página Formulario para tu web con su interruptor activado y el formulario de alta en vista previa como una tarjeta."
				caption="El formulario para tu web"
			/>

			<h2 id="design">Diseño</h2>
			<p>
				El tema de tu newsletter: las fuentes, los colores, las esquinas, las sombras y el espaciado de su web y de sus emails.
				Elige uno en la <LinkApp href="/newsletters/design">página Diseño</LinkApp> y cámbialo a tu gusto.{" "}
				<Link href={getHelpHref("design")}>Diseño y temas</Link>
			</p>

			<h2 id="team">Equipo</h2>
			<p>
				Invita hasta a {MAX_TEAM_MEMBERS} personas a trabajar contigo en la newsletter, como administradores o miembros, desde su{" "}
				<LinkApp href="/newsletters/team">página Equipo</LinkApp>. Cada newsletter tiene su propio equipo, y esa página solo la ves
				tú, el propietario de la cuenta. <Link href={getHelpHref("team")}>Equipo</Link>
			</p>

			{isCloud() && (
				<>
					<h2 id="notifications" data-cloud>Notificaciones</h2>
					<p>
						Lo que Biplamail te envía por email sobre la newsletter, que eliges en su{" "}
						<LinkApp href="/newsletters/notifications">página Notificaciones</LinkApp>. Con un plan de pago, es un resumen de sus
						cifras cada lunes a las {SUMMARY_HOUR}:00, en tu hora: quién se ha apuntado y quién se ha ido frente a la semana
						anterior, tu total, los suscriptores nuevos de las últimas {SUMMARY_BARS.weekly} semanas, y las aperturas y los clics
						de tu último número frente a tu media, con su enlace más pulsado.
					</p>
					<FigureHelp
						src="/help/newsletters/summary-email.webp"
						alt="Un email de resumen semanal: 46 suscriptores nuevos, el total, las bajas y 8 semanas de suscriptores nuevos."
						caption="Un email de resumen semanal"
					/>
					<p>
						Cada newsletter tiene su propio resumen: elige Semanal, Diario, con las cifras del día anterior cada mañana, que se
						salta los días sin novedades, o Desactivado. Vista previa muestra el siguiente, y Se envía a muestra adónde va: la
						dirección con la que inicias sesión. El enlace al final de cada resumen lo cambia sin iniciar sesión, y el botón Darse
						de baja de tu aplicación de correo lo desactiva con un clic. «Tu hora» es la de tu navegador la última vez que abriste
						el dashboard. Los resúmenes no cuentan para los emails de tu plan.
					</p>
					<p>
						Compartir esta semana abre una página con el nombre de tu newsletter y sus totales, nunca un suscriptor, para
						publicarla en X o LinkedIn. <Link href="/docs/api#get-summary">Get a summary</Link>, en la API, devuelve las mismas
						cifras.
					</p>

					<h2 id="inbox-check" data-cloud>Recibir los emails de Biplamail en tu bandeja de entrada</h2>
					<p>
						Biplamail solo te escribe sobre tu cuenta, como una campaña que te necesita o tu resumen, nunca para hacer publicidad.
						Para que esos emails no acaben en spam, cuando tienes un plan y la lista de primeros pasos de tu newsletter está
						cerrada o completa, una tarjeta abajo a la derecha del <LinkApp href="/">dashboard</LinkApp> te envía un email de
						Biplamail: respóndelo con cualquier cosa, y tu aplicación de correo dejará los siguientes emails de Biplamail en tu
						bandeja de entrada. Si llega a spam, márcalo también como no spam.
					</p>
					<p>
						Va a la dirección de tu cuenta, como mucho {INBOX_CHECK_LIMIT.limit} veces al día. Si cierras la tarjeta, o pulsas
						Hecho después de responder, se oculta para esa newsletter en todos tus dispositivos.
					</p>
				</>
			)}
		</ArticleHelp>
	);
}
