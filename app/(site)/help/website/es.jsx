import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { isBotIdEnabled } from "@/lib/bot-check";
import { getArchiveCnameTarget, getSharedDomain, isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { getSignupScale } from "@/lib/plans";
import { SIGNUP_FORM_RATE_LIMITS } from "@/lib/signup-form";

export default function WebsiteEs() {
	const { formatNumber } = createLocaleFormat("es");
	const { perIp, perEmail, perNewsletter, perNewsletterPlain } = SIGNUP_FORM_RATE_LIMITS;
	const hasBotCheck = isBotIdEnabled();
	const sharedDomain = getSharedDomain();
	const hasOwnHost = Boolean(getArchiveCnameTarget());

	return (
		<ArticleHelp slug="website">
			<h2 id="website">La web de tu newsletter</h2>
			<p>
				Cada newsletter tiene una web pública: una portada con tus números y un formulario de alta, una página por número y una
				página de autor con tu biografía y tu foto. Viene activada en las newsletters nuevas y se publica después de tu primer
				número.
				{sharedDomain && (
					<>
						{" "}
						Está en <code>tu-newsletter.{sharedDomain}</code>
						{hasOwnHost && (
							<>
								, o en un subdominio de <a href="#own-domain">tu propio dominio</a>
							</>
						)}
						.
					</>
				)}
				{isCloud() && " Sigue en línea mientras tu cuenta tenga un plan."}
			</p>
			<p>
				Su descripción, tus redes sociales y tu biografía y foto de autor están en el{" "}
				<LinkApp href="/newsletters/website">apartado Web</LinkApp> de los{" "}
				<Link href={getHelpHref("newsletters", "website")}>ajustes de la newsletter</Link>, donde también puedes desactivarla. Los
				buscadores reciben un sitemap con tus números, y cada página tiene su propia imagen para cuando se comparte.
			</p>
			<p>
				Sus fuentes, colores y formas son los del tema de tu newsletter, como en tus emails. Los lectores la ven en claro o en
				oscuro, según use su dispositivo, y pueden elegir entre Sistema, Claro y Oscuro al final de cada página.{" "}
				<Link href={getHelpHref("design", "dark-mode")}>Diseño y temas</Link>
			</p>

			{hasOwnHost && (
				<>
					<h2 id="own-domain">Tu propio dominio</h2>
					<p>
						Tu web puede estar en un subdominio de un dominio tuyo, como <code>news.example.com</code>
						{sharedDomain && (
							<>
								, en lugar de <code>tu-newsletter.{sharedDomain}</code>
							</>
						)}
						. Es independiente de la dirección desde la que envías: no hace falta que envíes desde ese dominio.
						{isCloud() && " Necesitas un plan."}
					</p>
					<p>
						En el <LinkApp href="/newsletters/website">apartado Web</LinkApp> de los ajustes de la newsletter, escribe el subdominio
						en Tu propio dominio y haz clic en Añadir dominio. La tarjeta muestra entonces los registros DNS que tienes que añadir
						donde gestionas tu dominio (tu registrador o tu proveedor de DNS):
					</p>
					<ol>
						<li>
							<strong>Apunta a Biplamail</strong>: un registro CNAME que lleva a Biplamail a quien visita tu subdominio.
						</li>
						<li>
							<strong>Demuestra que es tuyo</strong>: un registro TXT que solo recibe tu cuenta, para que nadie más pueda
							quedarse con tu subdominio, aunque el CNAME ya esté puesto.
						</li>
						{isCloud() && (
							<li>
								<strong>La comprobación de Vercel</strong>: solo cuando tu dominio ya se usa con Vercel, donde funciona Biplamail.
								Pide un registro TXT más.
							</li>
						)}
					</ol>
					<p>
						Copia cada host y cada valor con su botón. Los cambios de DNS pueden tardar unas horas: haz clic en Comprobar ahora
						para volver a mirar. Cuando se encuentran los registros, tu web y los enlaces con seguimiento y para darse de baja de
						tus próximos emails pasan a tu subdominio.
						{sharedDomain && (
							<>
								{" "}
								Tu web sigue abriéndose en <code>tu-newsletter.{sharedDomain}</code>
							</>
						)}
						{sharedDomain ? ", y los" : " Los"} emails que ya enviaste conservan sus enlaces. Si tu DNS está en Cloudflare,
						desactiva el proxy (la nube naranja) en el registro CNAME.
					</p>
					<p>
						No quites el registro CNAME: sin él, tu web y los enlaces de tus emails dejan de funcionar, y la tarjeta te lo
						avisa. Una newsletter tiene un dominio cada vez. Si lo quitas, tu web y los enlaces de tus próximos emails vuelven a
						donde estaban. Los enlaces de los emails ya enviados siguen funcionando mientras el subdominio apunte a Biplamail.
					</p>
				</>
			)}

			<h2 id="analytics">Analítica</h2>
			<p>
				Tu web puede cargar Google Analytics, Google Tag Manager y el píxel de Meta: pega sus IDs en la tarjeta Analítica del{" "}
				<LinkApp href="/newsletters/website">apartado Web</LinkApp>, y cada alta en tu web les llega como un evento.{" "}
				<Link href={getHelpHref("website-analytics")}>Analítica web</Link>
			</p>

			<h2 id="issue-pages">Páginas de los números</h2>
			<p>
				Cada número de tu web tiene una página en <code>/p/</code> seguido de su slug, que sale del asunto. Cambia el slug en la
				tarjeta En tu web del paso de envío antes de que salga, o más tarde en la pestaña Web de la página de la campaña o en el
				editor de su página web. En los dos sitios también puedes fijarlo con Fijar arriba: los números fijados encabezan la
				portada, en su fila Destacados.
			</p>
			<p>
				La página, su tarjeta en tu web y sus vistas previas al compartir el enlace, en X, en LinkedIn o en un mensaje, muestran
				el asunto del número, su texto de vista previa y su primera imagen. En la tarjeta En tu web del paso de envío, elige otra
				de sus imágenes, sube una o usa la tarjeta que dibuja Biplamail con el título, y dale a la página un título y una
				descripción propios: un asunto pensado para la bandeja de entrada puede tener un título pensado para la web. Si los dejas
				vacíos, se quedan el asunto y el texto de vista previa. Cuando varios números empiezan con la misma imagen, como un
				banner, sus tarjetas en tu web muestran la tarjeta dibujada, salvo que elijas esa imagen para ellos.
			</p>
			<p>
				Bajo su título, la página dice quién lo ha escrito: «Por» y el nombre del{" "}
				<Link href={getHelpHref("writing", "author")}>autor</Link> del número, tras su foto, cuando se muestra en la web. Si no,
				tu nombre de remitente y tu foto, con un enlace a tu página de autor. El email de un autor nunca se muestra.
			</p>
			<p>
				El paso de envío decide adónde va cada número. Un número solo por email nunca tiene página, y uno solo para la web sale en
				la web sin ningún email. <Link href={getHelpHref("sending", "where")}>Email, web o ambos</Link>
			</p>
			<p>
				La página de un número muestra a cualquier visitante las <Link href={getHelpHref("writing", "sections")}>secciones</Link>{" "}
				que están puestas para la web, y ninguna de las que son solo para el email. Tu web no sabe quién la lee, así que una sección
				para algunos lectores se queda en sus emails, salvo que también la pongas en la web. Su imagen para compartir sale de la
				página, nunca de una sección solo para el email.
			</p>

			<h2 id="edit-page">Cambiar una página después de publicarla</h2>
			<p>
				Editar página web, arriba en la página de un número enviado o en su menú <strong>⋯</strong> de tus{" "}
				<LinkApp href="/campaigns">campañas</LinkApp>, abre su página en el editor: arriba, su título y su descripción tal como
				los muestra la página, y debajo su contenido. Al lado, su tarjeta tal como la muestran tu web y las vistas previas de
				enlaces, con su imagen para elegir, su dirección y Fijar arriba. Vista previa muestra la página como la verá tu web, en
				ordenador o en móvil, con el tema de tu web. Actualizar página publica tus cambios al momento, y el email se queda tal como
				se envió, en las bandejas de entrada y en su informe. Quien hace clic en Leer en la web desde el email ve la página tal
				como está ahora.
			</p>
			<FigureHelp
				src="/help/website/web-page.webp"
				alt="La página web de un número enviado en el editor: su título y su descripción sobre el contenido y, al lado, su tarjeta como la muestran las vistas previas de enlaces, sus imágenes para elegir, su dirección, Fijar arriba y Quitar de la web."
				caption="Cambiar la página de un número"
			/>
			<p>
				También sirve para que una página sea distinta de su email: quita lo que solo tiene sentido en una bandeja de entrada,
				como un banner o una línea que pide que respondan, añade un enlace o corrige una errata. Recuperar el contenido del email,
				en el menú <strong>⋯</strong> de la página, vuelve a poner el del email.
				{isCloud() &&
					" La revisión del contenido lee cada cambio antes de publicarlo: si retiene uno, no sale en tu web, y la página sigue mostrando lo que mostraba."}{" "}
				Los asistentes de IA y la API también cambian páginas, con update_campaign_archive.
			</p>

			<h2 id="remove-issue">Quitar un número</h2>
			<p>
				Quitar de la web, en el menú <strong>⋯</strong> de un número en la <LinkApp href="/campaigns">página Campañas</LinkApp>, en
				su propia página o en el editor de su página web, lo retira de tu web: su página deja de funcionar y desaparece de la
				portada y del sitemap. No se puede deshacer.
			</p>
			<p>
				Un número que también enviaste por email se queda en tus campañas con su informe, como solo email, y el enlace Leer en la
				web de sus emails deja de funcionar. Un número solo para la web se queda sin nada, así que también desaparece de tus
				campañas. Si no queda ningún número en ella, tu web deja de estar en línea hasta el siguiente, como antes del primero.
			</p>

			<h2 id="signups">Cómo se apunta la gente</h2>
			<ul>
				<li>
					<strong>En tu web</strong>: el formulario de alta de la portada, y una ventana en las páginas de los números que se abre
					cuando el lector ya va avanzado. Si la cierra, no vuelve a aparecer en dos semanas.
				</li>
				<li>
					<strong>En tu propia web</strong>: pega el formulario de{" "}
					<LinkApp href="/newsletters/form">Formulario para tu web</LinkApp>, en los ajustes de la newsletter.{" "}
					<a href="#form-on-your-site">Un formulario de alta en tu propia web</a>
				</li>
				<li>
					<strong>Desde tu propio código</strong>: crea una clave de API con el nivel de solo altas en la{" "}
					<LinkApp href="/api-keys">página Claves de API</LinkApp> y apunta a cada persona con una petición. Una petición también
					puede etiquetarlas, como <code>blog</code> desde el formulario de tu blog, para que un{" "}
					<Link href={getHelpHref("contacts", "segments")}>segmento</Link> las recoja. Esa clave solo puede añadir contactos, así
					que puedes ponerla sin miedo en el código de tu web. Consulta{" "}
					<Link href="/docs/api#add-contact">add a contact</Link> en la referencia de la API.
				</li>
				<li>
					<strong>A mano o desde un archivo</strong>: Añadir contactos, arriba en la{" "}
					<LinkApp href="/contacts">página Contactos</LinkApp>, muestra todas las formas de añadirlos.{" "}
					<Link href={getHelpHref("contacts", "add")}>Añadir contactos</Link>
				</li>
			</ul>
			<p>
				Con la <Link href={getHelpHref("newsletters", "confirm-signups")}>doble confirmación</Link> activada, quien se apunta
				recibe el email de confirmación y entra en cuanto hace clic en su botón. Si no, entra al momento y recibe tu email de
				bienvenida, si está activado. El formulario rechaza erratas como gmial.com, trampas de spam, dominios que no pueden recibir
				emails y direcciones que se sabe que rebotan, y sugiere la correcta cuando parece mal escrita.
				{isCloud() && " El formulario también comprueba que lo ha enviado un navegador de verdad."}
			</p>

			<h2 id="form-on-your-site">Un formulario de alta en tu propia web</h2>
			<p>
				Activa <LinkApp href="/newsletters/form">Formulario para tu web</LinkApp> en los{" "}
				<Link href={getHelpHref("newsletters")}>ajustes de la newsletter</Link>, guarda y copia una de las tres pestañas de Código
				para pegar:
			</p>
			<FigureHelp
				src="/help/website/code-to-paste.webp"
				alt="Código para pegar en la pestaña Agente de IA, junto a las pestañas Script y HTML: las primeras líneas de las instrucciones, que piden al agente que añada el formulario de alta de la newsletter, entre Copiar y Mostrar más."
				caption="Las instrucciones para tu agente de IA"
			/>
			<ul>
				<li>
					<strong>Agente de IA</strong>: unas instrucciones para el agente de IA que construye tu web, como Cursor, Claude Code,
					Codex o Lovable. Le explican qué es Biplamail y le dan el script y el formulario HTML, con cuándo encaja cada uno, para
					que elija el que va con tu web y añada ahí el formulario. Al terminar, te recuerda lo que falta: activar el formulario,
					si está desactivado, y poner tu web en Dónde funciona.
				</li>
				<li>
					<strong>Script</strong>: el formulario con el tema de tu newsletter. Dice qué ha pasado sin salir de la página, y lo que
					cambies en sus ajustes llega solo a tu web.
				</li>
				<li>
					<strong>HTML</strong>: un formulario sencillo que funciona sin JavaScript y toma la fuente de tu web. Lleva a una página
					que dice qué ha pasado, con un enlace de vuelta a tu web. Vuelve a copiarlo después de cambiar su texto o su diseño. No
					funciona mientras tengas webs en la lista.
				</li>
			</ul>
			<p>
				En línea es solo el campo del email y su botón. Tarjeta los pone en un recuadro bajo un titular y una línea de texto:
				empiezan siendo el nombre y la descripción de tu newsletter, y los siguen hasta que escribas los tuyos. Vacía uno para
				ocultarlo. Activa Nombre para pedirlo encima del email, y así <code>{"{{first_name|lector}}"}</code> puede saludar a los
				nuevos lectores por su nombre; pueden dejarlo vacío.{" "}
				<Link href={getHelpHref("writing", "first-name")}>Nombres y campos en tus emails</Link>
			</p>
			<p>Dónde pegarlo:</p>
			<ul>
				<li>
					<strong>WordPress</strong>: un bloque HTML personalizado.
				</li>
				<li>
					<strong>Webflow</strong>: un elemento Embed.
				</li>
				<li>
					<strong>Framer</strong>: un componente Embed con HTML.
				</li>
				<li>
					<strong>Squarespace</strong>: un bloque de código.
				</li>
				<li>
					<strong>Wix</strong>: Insertar código y luego Insertar HTML.
				</li>
				<li>
					<strong>Ghost</strong>: una tarjeta HTML.
				</li>
				<li>
					<strong>Carrd</strong>: un elemento Embed en modo Code.
				</li>
				<li>
					<strong>Cualquier otra web</strong>: donde te deje añadir HTML.
				</li>
				<li>
					<strong>React, Next.js, Vue o Svelte</strong>: una etiqueta script dentro de un componente no se queda donde está, así
					que dale a tu agente de IA las instrucciones, que explican cómo añadir ahí el formulario.
				</li>
			</ul>
			<p>
				Las altas desde ahí siguen la doble confirmación y el email de bienvenida de la newsletter, como el formulario de tu web.
				En tus contactos, su origen es Formulario en tu web, con la dirección de la web, para que un segmento pueda recogerlas.
			</p>
			<p>
				Para que un script no pueda apuntar a desconocidos, el formulario tiene un campo que solo rellenan los bots, espera un
				momento después de cargar la página
				{hasBotCheck && ", comprueba que el formulario con script lo ha enviado un navegador de verdad"}, apunta una sola
				dirección cada vez que se carga y acepta {perIp.limit} altas por visitante cada 10 minutos y {perEmail.limit} por
				dirección al día, sea cual sea la newsletter. Por encima de{" "}
				{formatNumber(perNewsletter.limit * getSignupScale(null))} altas en 10 minutos
				{isCloud() && (
					<>
						{" "}
						en Starter (<Link href={getHelpHref("plans", "signup-limits")}>más en los planes superiores</Link>)
					</>
				)}
				, o {perNewsletterPlain.limit} desde el formulario HTML, rechaza las nuevas hasta que bajan, y recibes un aviso. Quien se
				dio de baja confirma su dirección antes de volver, aunque la doble confirmación esté desactivada.
			</p>
			<p>
				Pon tus webs en Dónde funciona y los navegadores solo mostrarán el formulario en ellas. Entonces solo funciona el script,
				porque un formulario sencillo no puede demostrar en qué web está.{" "}
				{hasBotCheck
					? "La lista deja el formulario fuera de otras webs; las comprobaciones de arriba frenan a los scripts."
					: "En este servidor nada comprueba que sea un navegador de verdad, así que la lista solo deja el formulario fuera de las páginas de otras webs: un script aún puede hacerse pasar por una de las tuyas. Los límites de arriba siguen aplicándose, y la doble confirmación deja fuera de tu lista las direcciones de un script."}
			</p>

			<h2 id="unsubscribe">Darse de baja</h2>
			<p>
				Cada email lleva un enlace para darse de baja en su pie y la baja con un clic que Gmail y Yahoo muestran junto al
				remitente. Con cualquiera de los dos, el lector se da de baja al momento: solo vuelve si se apunta de nuevo o si te pide
				volver a suscribirse.
			</p>
		</ArticleHelp>
	);
}
