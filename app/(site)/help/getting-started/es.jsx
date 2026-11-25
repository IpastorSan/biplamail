import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { TRIAL_CONTACTS } from "@/lib/actions/contacts";
import { isGoogleEnabled } from "@/lib/auth";
import { getSharedDomain, isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { BAR_DAYS, PERIODS, PERIOD_DAYS } from "@/lib/overview-series";

// "7 days" in the overview's menu is "7 días".
const UNITS = { hours: "horas", days: "días", months: "meses" };
const toSpanish = (span) => span.replace(/[a-z]+$/, (unit) => UNITS[unit] ?? unit);

export default function GettingStartedEs() {
	const sharedDomain = getSharedDomain();
	const otherSpans = PERIODS.filter(({ days }) => days !== PERIOD_DAYS).map(({ span }) => toSpanish(span));

	return (
		<ArticleHelp slug="getting-started">
			<h2 id="sign-in">Iniciar sesión</h2>
			<p>
				{isGoogleEnabled() ? "Inicia sesión con Google o con tu email: " : "Inicia sesión con tu email: "}
				Mailfast te envía un código para que lo escribas. Cada código sirve una sola vez y dura 5 minutos, así que no hay
				contraseña que recordar.
				{!isCloud() && " En este servidor, solo pueden iniciar sesión las direcciones que ha permitido su administrador."}
				{isCloud() &&
					" Los códigos solo se envían a direcciones que pueden recibir emails: si escribes mal una, como gmail.co, te proponemos la correcta, y con un buzón de usar y tirar no se puede abrir una cuenta."}
			</p>

			<h2 id="setup">Configura tu newsletter</h2>
			<p>La primera vez que inicias sesión, Mailfast te pregunta cuatro cosas:</p>
			<ul>
				<li>El nombre de tu newsletter.</li>
				<li>De qué trata, en una línea, que aparece bajo su nombre en tu formulario de alta y en tu web. Puedes saltártelo.</li>
				<li>De quién es: el nombre que ven tus lectores en su bandeja de entrada.</li>
				<li>
					Si ya tienes suscriptores y dónde están ahora
					{isCloud() ? ", para que Mailfast te sugiera el plan que encaja con un número a la semana" : ""}.
				</li>
			</ul>
			<p>
				Puedes cambiarlo todo más tarde en los <Link href={getHelpHref("newsletters")}>ajustes de la newsletter</Link>.
			</p>

			{isCloud() && (
				<>
					<h2 id="before-a-plan">Antes de elegir un plan</h2>
					<p>
						Sin plan, ya puedes configurar tu newsletter, escribir borradores y verlos en vista previa, subir imágenes y añadir a
						mano hasta {TRIAL_CONTACTS.limit} contactos al día. Para enviar, mandar emails de prueba, importar, usar tu propio
						dominio, crear claves de API y conectar asistentes de IA necesitas un plan. Consulta{" "}
						<Link href={getHelpHref("plans")}>Planes y facturación</Link>.
					</p>
				</>
			)}

			<h2 id="first-issue">Envía tu primer número</h2>
			<p>
				Hasta que los completes, abajo a la derecha del <LinkApp href="/">dashboard</LinkApp> tienes una lista con estos pasos para
				la newsletter que tienes abierta: el diseño, los números y los suscriptores cuentan solo para ella, mientras que tu dominio
				y tu agente de IA cuentan para todas tus newsletters. El siguiente paso aparece abierto, y si haces clic en cualquier otro
				ves lo que pide, paso a paso. Si cierras la lista, queda cerrada para esa newsletter en todos tus dispositivos. Tus otras
				newsletters, y las que añadas más adelante, conservan la suya.
				{isCloud() && (
					<>
						{" "}
						Con un plan, esa esquina te ofrece después un email de Mailfast para que lo respondas, y así sus próximos emails
						lleguen a tu bandeja de entrada.{" "}
						<Link href={getHelpHref("newsletters", "inbox-check")}>Recibir los emails de Mailfast en tu bandeja de entrada</Link>
					</>
				)}
			</p>
			<ol>
				<li>
					<strong>Elige tu diseño.</strong> Haz clic en uno de los temas de la lista y tu web y tus emails tomarán sus colores y sus
					fuentes: con Personalizar, en el mensaje que aparece, los cambias. Ver todos los temas abre la{" "}
					<LinkApp href="/newsletters/design">página Diseño</LinkApp>, que muestra cada uno en tu web y en un email.{" "}
					<Link href={getHelpHref("design")}>Diseño y temas</Link>
				</li>
				<li>
					<strong>Añade tus suscriptores.</strong> En la <LinkApp href="/contacts">página Contactos</LinkApp>, importa un archivo
					CSV de la plataforma que dejas, recoge altas con un formulario en tu web o añade gente con la API o a mano.{" "}
					<Link href={getHelpHref("contacts", "add")}>Añadir contactos</Link>
				</li>
				<li>
					<strong>Escribe tu primer número.</strong> Empieza un borrador desde la{" "}
					<LinkApp href="/campaigns">página Campañas</LinkApp>. Se guarda mientras escribes.{" "}
					<Link href={getHelpHref("writing")}>Escribir un número</Link>
				</li>
				<li>
					<strong>Envía desde tu dominio{sharedDomain ? ", si quieres" : ""}.</strong>{" "}
					{sharedDomain ? (
						`Mientras tanto, cada newsletter envía desde su dirección compartida, como hello@tu-newsletter.${sharedDomain}.`
					) : (
						<>
							Añade sus registros DNS en la <LinkApp href="/domains">página Dominios</LinkApp> y envía desde una dirección de
							ese dominio.
						</>
					)}{" "}
					<Link href={getHelpHref("sender-addresses")}>Remitentes y dominios</Link>
				</li>
				<li>
					<strong>Envía tu primer número.</strong> Abre tu borrador, envíate una prueba y luego envíalo ya o prográmalo.{" "}
					<Link href={getHelpHref("sending")}>Enviar y programar</Link>
				</li>
				<li>
					<strong>Conecta tu agente de IA, si usas uno.</strong> ChatGPT, Claude, Cursor, Codex o Grok Bot pueden escribir,
					probar y programar números por ti. <Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
				</li>
			</ol>

			<h2 id="overview">El resumen</h2>
			<p>
				El <LinkApp href="/">resumen</LinkApp> muestra cómo le va a la newsletter que tienes abierta en un periodo, al principio los
				últimos {PERIOD_DAYS} días: los emails que ha enviado, el porcentaje de entregados, abiertos y con clic, los rebotes y las
				quejas de spam, cada dato junto al del periodo anterior, y sus suscriptores día a día, u hora a hora en periodos de{" "}
				{BAR_DAYS.hour} días o menos, con el periodo anterior en línea discontinua. Si lo abres desde la barra lateral, el resumen
				empieza por los últimos {PERIOD_DAYS} días.
			</p>
			<p>
				Para cambiarlo, haz clic en Últimos {PERIOD_DAYS} días, el botón de arriba a la derecha, y elige otro periodo:{" "}
				{otherSpans.slice(0, -1).join(", ")} o {otherSpans.at(-1)}. En Periodo personalizado, elige el primer y el último
				día de cualquier periodo de hasta {toSpanish(PERIODS.at(-1).span)}, como la semana de un lanzamiento, y luego Aplicar: las
				cifras cubren esos días, como mucho hasta hoy, junto a los mismos días anteriores.
			</p>
			<p>
				Debajo, un gráfico muestra los números y los emails de bienvenida enviados en ese periodo, delante de los del periodo
				anterior, en tu zona horaria: una barra por hora en periodos de {BAR_DAYS.hour} días o menos, por día hasta{" "}
				{BAR_DAYS.day} días, por semana hasta {BAR_DAYS.week} días y por mes en periodos más largos. En las últimas 24 horas, Ahora
				marca la hora en la que estás. Después vienen tus últimas campañas.
				{isCloud() && " Con un plan, el resumen termina con cuánto has gastado de tu plan este mes."} La API y los asistentes de IA
				reciben las mismas cifras, para cualquiera de estos periodos.
			</p>

			<h2 id="sidebar">La barra lateral</h2>
			<p>
				La barra lateral muestra las páginas de tu newsletter y luego las de tu cuenta, como la{" "}
				<LinkApp href="/domains">página Dominios</LinkApp>. El botón junto a Mailfast, arriba del todo, la pliega para que solo
				queden sus iconos y tengas más espacio en la página. Plegada, se abre sobre la página mientras tienes el ratón encima y se
				vuelve a plegar al apartarlo. Para dejarla abierta, haz clic otra vez en ese botón, o en el logo de Mailfast en una
				pantalla táctil. Tu navegador recuerda lo que elijas.
			</p>
			<p>
				Mientras editas una campaña, la barra lateral también se pliega sola para dejar más espacio al número. En la siguiente
				página vuelve a aparecer abierta, salvo que la hayas plegado tú.
			</p>
		</ArticleHelp>
	);
}
