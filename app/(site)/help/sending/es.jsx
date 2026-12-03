import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { FIRST_SEND, LIMITS, isCloud } from "@/lib/config";
import { CLASSIFIER_CHECKS } from "@/lib/content-review-codes";
import { getFirstSendSteps } from "@/lib/first-send";
import { getHelpHref } from "@/lib/help";
import { createLocaleFormat } from "@/lib/i18n/locale";
import { COMPARED_ISSUES, MAX_VIEW_DAYS, REFRESH_HOURS, REFRESH_SECONDS, TIMELINE_HOURS } from "@/lib/report-stats";

// A list imported from another platform, for the steps' example, as in page.js.
const EXAMPLE_LIST = 9_335;

export default function SendingEs() {
	const { formatNumber, formatPercent } = createLocaleFormat("es");
	const { pause } = LIMITS;
	const [firstStep, secondStep] = FIRST_SEND.steps;
	const exampleSteps = getFirstSendSteps(EXAMPLE_LIST);
	const minutes = (count) => `${formatNumber(count)} ${count === 1 ? "minuto" : "minutos"}`;
	const hours = (count) => `${formatNumber(count)} ${count === 1 ? "hora" : "horas"}`;

	return (
		<ArticleHelp slug="sending">
			<h2 id="review">El paso de revisión</h2>
			<p>Antes de que una campaña pueda salir, el paso de revisión comprueba:</p>
			<ul>
				<li>que tenga asunto y contenido, con el texto y el enlace de cada botón;</li>
				<li>
					que tenga un <Link href={getHelpHref("writing", "author")}>autor</Link>, que recibe las respuestas;
				</li>
				<li>
					los lectores de cada <Link href={getHelpHref("writing", "sections")}>sección</Link>: una cuyo segmento se eliminó espera
					hasta que elijas quién la ve;
				</li>
				<li>el enlace para darse de baja, que Biplamail añade a cada número escrito en el editor;</li>
				<li>que pese menos de 100 KB, porque Gmail corta los emails más largos;</li>
				<li>
					una dirección postal, que se pone en los <LinkApp href="/newsletters/sender">ajustes de la newsletter</LinkApp>;
				</li>
				<li>
					una dirección de remitente desde la que la newsletter pueda enviar, de un dominio con todos sus registros DNS en orden.{" "}
					<Link href={getHelpHref("sender-addresses", "dns-checks")}>Cuando un registro cambia</Link>
				</li>
			</ul>
			<FigureHelp
				src="/help/sending/review.webp"
				alt="La lista de comprobación del paso de revisión, con todo correcto, y debajo enviar un email de prueba y la vista previa."
				caption="El paso de revisión"
			/>
			<p>
				También te avisa de un asunto de más de 70 caracteres, que las bandejas de entrada cortan, de que falta el texto de vista
				previa o el email de prueba, y de lo que puede verse mal a tus lectores:
			</p>
			<ul>
				<li>
					una <Link href={getHelpHref("writing", "first-name")}>etiqueta de personalización</Link> que Biplamail no rellena, como
					una de otra plataforma, que sale tal como está escrita;
				</li>
				<li>
					un <Link href={getHelpHref("writing", "first-name")}>nombre o campo</Link> sin texto de reserva tras su barra, que deja
					un hueco a los lectores que no tienen ese dato;
				</li>
				<li>
					un enlace sin dirección, uno que no es una dirección válida o que necesita la dirección completa, empezando por
					https://, uno a una dirección de ejemplo como example.com o a tu propio ordenador, y uno cuyo texto muestra una web
					distinta de la que abre, algo que no gusta a los filtros de spam;
				</li>
				<li>
					un <Link href={getHelpHref("writing", "html")}>bloque HTML</Link> cuyas etiquetas no cuadran, como una sin cerrar, que
					puede tragarse el resto del número, o con partes que los emails quitan, como una hoja de estilos;
				</li>
				<li>texto que quedó de una plantilla, como Lorem ipsum, TODO o [insertar enlace];</li>
				<li>HTML o Markdown pegado como texto, como **negrita**, que los lectores verían tal cual.</li>
			</ul>
			<p>
				Editar contenido te lleva a cada uno en el número, resaltado un momento, donde un{" "}
				<Link href={getHelpHref("writing", "problems")}>punto a su lado</Link> dice qué pasa. Los avisos no te impiden enviar. La
				comprobación del tamaño cuenta el email más grande, con todas las secciones.
				{isCloud() &&
					" Los problemas con tu cuenta aparecen en rojo encima de los pasos: los límites de tu plan y, en el paso de envío, un envío mayor de lo que le queda a tu plan este mes."}{" "}
				Un número solo para la web no envía ningún email, así que solo necesita asunto, contenido, autor y la web activada.
			</p>

			{isCloud() && (
				<>
					<h2 id="tips">Consejos para más aperturas</h2>
					<p>
						Algunas costumbres suelen mandar los emails a spam: un asunto en mayúsculas, una ristra de exclamaciones, frases como
						«100 % gratis» o «actúa ya», un asunto que empieza por Re: sin ser una respuesta, o un acortador de enlaces como
						bit.ly. Cuando envías o programas un número que tiene alguna, Biplamail te muestra antes los consejos: las palabras de
						las que hablan, resaltadas, qué cambiar y un botón para editarlas. Cámbialas, o envíalo o prográmalo tal como está. La
						mayoría de los números no tienen ninguno y salen directamente. Un número solo para la web no llega a ninguna bandeja de
						entrada, así que tampoco recibe consejos.
					</p>
					<p>
						Los consejos salen de la <Link href={getHelpHref("sending", "content-check")}>revisión del contenido</Link>, que lee
						cada versión de un número una sola vez, cuando lo envías o lo programas: un número programado que no has cambiado no se
						vuelve a leer cuando sale. Hasta que cambies el número, el paso de revisión también muestra sus consejos bajo la lista.
					</p>
				</>
			)}

			<h2 id="where">Email, web o ambos</h2>
			<p>
				El paso de envío empieza por adónde va el número. Email y web, la opción por defecto, lo envía a tus contactos y lo publica
				en la <LinkApp href="/newsletters/website">web</LinkApp> de tu newsletter. Solo email lo envía pero lo deja fuera de la web:
				nunca aparece en ella, ni en su sitemap ni en los buscadores, y sus emails no llevan el enlace Leer en la web. Solo web lo
				publica en la web sin enviar ningún email, así que no gasta ninguno de los emails de tu plan, y su botón dice Publicar ahora.
			</p>
			<FigureHelp
				src="/help/sending/where.webp"
				alt="La tarjeta Dónde se publica del paso de envío, con Email y web, Solo email y Solo web."
				caption="Email, web o ambos"
			/>
			<p>
				Solo web necesita la web activada. Un número solo para la web se puede programar como cualquier otro
				{isCloud() ? ", y la revisión del contenido lo lee antes de publicarlo" : ""}. Su página cuenta visitas en lugar de
				aperturas y clics.
			</p>

			<h2 id="who">Quién lo recibe</h2>
			<p>
				Por defecto, el número lo recibe cada contacto activo de la newsletter, primero los más activos: quienes más abren y hacen
				clic lo reciben antes que los demás. Para enviarlo solo a algunos, elige uno de tus segmentos en Para, que muestra a cuántos
				contactos llega de todos los que tienes. Nuevo segmento crea uno sin salir del paso, como tus contactos más activos.{" "}
				<Link href={getHelpHref("contacts", "segments")}>Segmentos</Link>
			</p>
			<FigureHelp
				src="/help/sending/who.webp"
				alt="El menú Para del paso de envío, con todos y dos segmentos para elegir."
				caption="Elegir quién lo recibe"
			/>
			<p>
				Un borrador cuyo segmento se eliminó espera hasta que elijas otro.
				{isCloud() &&
					" Un envío no puede pasar de lo que le queda a tu plan este mes: elige un segmento más pequeño o sube de plan."}{" "}
				Quién recibe el número es una cosa; quién ve una parte de él depende de cada{" "}
				<Link href={getHelpHref("writing", "sections")}>sección</Link>, que nunca cambia quién lo recibe.
			</p>
			<p>
				El mismo paso muestra lo que hará la <Link href={getHelpHref("list-cleanup")}>limpieza de la lista</Link> en este envío y,
				para un número que sale en tu web, su página allí: la imagen, el título y la descripción de su tarjeta en tu web y en las
				vistas previas de enlaces, y su dirección, que puedes cambiar.{" "}
				<Link href={getHelpHref("website", "issue-pages")}>Páginas de los números</Link>
			</p>

			<h2 id="when">Enviar ya o programar</h2>
			<p>
				Enviar ahora te pide confirmación, y el número empieza a salir, con unos segundos de confeti. Programar abre un calendario,
				con el día de hoy marcado, y horas cada 15 minutos. Si ya has enviado un número, te avisa cuando una hora coincide con la del
				último. Un número programado sale solo, hasta con un año de antelación; las comprobaciones y{" "}
				{isCloud() ? "los límites de tu plan" : "los límites"} se revisan al programarlo y otra vez cuando sale. Desprogramar lo
				devuelve a borrador.
			</p>
			<FigureHelp
				src="/help/sending/schedule.webp"
				alt="El calendario y las horas de Programar en el paso de envío, empezando por la hora del último número."
				caption="Programar un número"
			/>
			{isCloud() && (
				<p>
					La mayoría de los números salen al momento. Desde un dominio nuevo, los lectores de Gmail pueden recibir el número al día
					siguiente. <Link href={getHelpHref("warm-up")}>Ritmo de envío</Link>
				</p>
			)}

			<h2 id="first-send">Primeros envíos por tandas</h2>
			<p>
				La primera vez que un número va a contactos que nunca han recibido un email tuyo, normalmente justo después de una
				importación, les llega por tandas. Si son más de {formatNumber(firstStep.min)}:
			</p>
			<ol>
				<li>
					<strong>Primero sale un {formatPercent(firstStep.share)} de ellos</strong>, entre {formatNumber(firstStep.min)} y{" "}
					{formatNumber(firstStep.max)}, elegidos al azar.
				</li>
				<li>
					<strong>
						Un {formatPercent(secondStep.share)} más sale {minutes(FIRST_SEND.waitMinutes)} después
					</strong>
					, entre {formatNumber(secondStep.min)} y {formatNumber(secondStep.max)}, si los rebotes y las quejas de spam de los
					primeros son bajos.
				</li>
				<li>
					<strong>El resto sale {minutes(FIRST_SEND.waitMinutes)} más tarde</strong>, si siguen siéndolo.
				</li>
			</ol>
			<p>
				Es por tu entregabilidad: bandejas de entrada como Gmail mandan más emails tuyos a spam cuando muchos rebotan o se marcan
				como spam. Enviar primero a una parte pequeña comprueba que las direcciones funcionan y que los lectores quieren tus emails,
				y la mayoría de los rebotes vuelven en minutos. Una lista con direcciones erróneas, o con gente que no esperaba tus emails,
				se delata tras unos cientos de emails, antes de llegar a todo el mundo. Para {formatNumber(EXAMPLE_LIST)} contactos nuevos,
				son {exampleSteps.map(formatNumber).join(", luego ")}, más o menos una hora desde el primer email hasta la última tanda.
			</p>
			<p>
				Solo pasa la primera vez: cuando unos contactos ya han recibido un número tuyo, los siguientes les llegan al momento. Los
				contactos a los que ya habías escrito salen con la primera tanda. El paso de envío muestra las tandas, con sus cifras, y la
				página de la campaña muestra cuál está saliendo.
			</p>
			<p>
				Si los contactos nuevos que lo han recibido hasta ahora superan un {formatPercent(pause.bounceRate)} de rebotes permanentes
				(al menos {pause.minBounces}), un {formatPercent(pause.complaintRate)} de quejas (al menos {pause.minComplaints}) o un{" "}
				{formatPercent(pause.refusalRate)} de rechazos de Gmail (al menos {pause.minRefusals}), el resto espera a que lo reanudes. Si
				superan con mucho las tasas de rebotes o de quejas, se bloquea tu cuenta.
			</p>

			<h2 id="pause">Pausar un envío</h2>
			<p>
				Un email que ya ha salido no se puede recuperar. Mientras un número sigue saliendo, Pausar en su página detiene el resto: lo
				enviado, enviado está. Reanudar envía el resto, después de volver a revisar tu cuenta.
			</p>
			<p>
				Biplamail pausa un envío por su cuenta cuando demasiados de sus emails rebotan, se marcan como spam o Gmail los rechaza.{" "}
				<Link href={getHelpHref("deliverability", "pauses")}>Rebotes, quejas y pausas</Link>
			</p>

			{isCloud() && (
				<>
					<h2 id="content-check">La revisión del contenido</h2>
					<p>
						Antes de que un número salga, una revisión automática lee su asunto, el nombre de su autor y su contenido en busca de
						phishing, malware, estafas y contenido explícito: cuando lo envías o lo programas, y otra vez al salir si ha cambiado
						desde entonces. Nunca lee tus contactos ni los emails de tus autores. Casi todos los números salen directamente.
					</p>
					<p>
						Cuando un número parece claramente dañino, su envío espera y su página dice En revisión: una persona de Biplamail lo
						mira, normalmente en unas horas, y luego lo envía tal como lo escribiste o te explica por qué no puede salir. La
						campana del dashboard te avisa cuando está en revisión y cuando ya va de camino.{" "}
						<Link href="/acceptable-use">Política de uso aceptable</Link>
					</p>
					<p>
						Pasa lo mismo cuando el texto de un número se dirige a la propia revisión, y con el contenido nuevo a partir de{" "}
						{formatNumber(CLASSIFIER_CHECKS.limit)} revisiones por hora desde una misma cuenta. Un número cuyo contenido ya se
						revisó sale directamente.
					</p>
					<p>
						La revisión también lee tus propios emails de bienvenida, de confirmación y de última oportunidad cuando los guardas.
						Si uno parece claramente dañino, la página <LinkApp href="/newsletters/welcome">Email de bienvenida</LinkApp>,{" "}
						<LinkApp href="/newsletters/signups">Confirmar altas</LinkApp> o{" "}
						<LinkApp href="/newsletters/cleanup">Limpieza de la lista</LinkApp> dice En revisión hasta que lo mira una persona de
						Biplamail. Mientras tanto, salen en su lugar los emails de confirmación y de última oportunidad de Biplamail, y los
						suscriptores nuevos no reciben email de bienvenida. Si no puede salir, recibes un email que explica por qué, y si lo
						cambias se vuelve a revisar.
					</p>
				</>
			)}

			<h2 id="send-to-more">Enviar a más</h2>
			<p>
				Un envío limitado a un número de contactos, algo que puede fijar la API, va primero a los más activos. Enviar a más, en la
				página de la campaña, lo envía después a los siguientes contactos más activos que aún no lo han recibido. Tú eliges a
				cuántos, y cada vez empieza una tanda nueva, así que puedes mirar el informe entre una y otra.
			</p>

			<h2 id="report">El informe</h2>
			<p>
				Bajo su asunto, la página de una campaña enviada dice cuándo salió y, cuando ya está en tu web, enlaza a su página allí.
				Arriba, la página de cada campaña enviada muestra cuántos emails se entregaron, se abrieron y tuvieron clics, y cuántos
				rebotaron o acabaron en una baja. Los emails de última oportunidad de la limpieza de la lista se cuentan aparte. Rebotes
				solo cuenta los rebotes permanentes, como una dirección que no existe: un email que aún va de camino, o que una bandeja de
				entrada rechazó por otro motivo, como un buzón lleno, aparece en Entregados como no entregado. Las aperturas son una
				estimación: algunas bandejas de entrada, como Gmail, cargan las imágenes de un email al recibirlo, lo que cuenta como
				apertura a los pocos segundos tanto si se lee como si no, y algunos lectores bloquean las imágenes.
			</p>
			<p>
				Mientras un número sale, y durante {hours(REFRESH_HOURS)} después, su página actualiza sus cifras sola cada{" "}
				{REFRESH_SECONDS} segundos mientras estás en ella.
			</p>
			<p>
				Bajo esas cifras, unas pestañas desglosan el envío: Evolución, sus aperturas y clics hora a hora; Enlaces, en qué hicieron
				clic los lectores, con el mapa de clics; Destinatarios, a quién llegó y qué hizo cada uno; Bandejas, sus resultados por
				proveedor de correo, como Gmail u Outlook, donde también ves cuántos se marcaron como spam; y Web, para un número en tu
				web, su página y sus visitas. Editar página web, arriba, cambia la propia página, su título, su imagen y su contenido,
				mientras el email se queda tal como se envió.{" "}
				<Link href={getHelpHref("website", "edit-page")}>Cambiar una página después de publicarla</Link>
			</p>
			<FigureHelp
				src="/help/sending/report.webp"
				alt="El informe de un número enviado: entregados, abiertos y con clic con su diferencia frente a la media, y debajo las aperturas y los clics hora a hora."
				caption="El informe de un número enviado"
			/>
			<p>
				Vista previa, en el menú <strong>⋯</strong> de arriba de la página, muestra el email tal como salió, en una aplicación de
				correo o en Gmail en un móvil, como un lector de ejemplo o como uno de tus contactos.
			</p>
			<p>
				Abiertos y Con clic se comparan con los últimos {COMPARED_ISSUES} números de la newsletter: «+4,2 % vs. media» cuando un
				número tuvo un 46,2 % de aperturas y ellos tuvieron de media un 42 %. Su media son todas sus aperturas o clics entre todos
				los contactos a los que llegaron, así que un envío pequeño apenas cuenta. La comparación aparece cuando un envío tiene{" "}
				{TIMELINE_HOURS / 24} días, porque hasta entonces siguen llegando aperturas.
			</p>
			<p>
				Evolución muestra las aperturas y los clics hora a hora durante los primeros {TIMELINE_HOURS / 24} días tras el envío, en
				tu zona horaria: cuándo llegaron la mayoría de las aperturas y lo rápido que llegó la mitad. Cada contacto cuenta una vez,
				en su primera apertura y su primer clic. Las aperturas posteriores a esos {TIMELINE_HOURS / 24} días se cuentan bajo el
				gráfico.
			</p>
			<p>
				Enlaces muestra los enlaces en los que hicieron clic los lectores, cada uno con el icono de su web, primero los más
				pulsados: cuántos contactos hicieron clic en cada uno, todos los clics y la parte de los contactos que hicieron clic en un
				enlace que se lleva cada uno. Un enlace cuenta una sola vez sean cuales sean sus parámetros de seguimiento, como
				utm_source, y no cuentan los escáneres de enlaces ni el enlace para darse de baja. Un número enviado antes de que se
				contaran los clics por enlace solo tiene los clics desde entonces. La API y los asistentes de IA reciben las mismas cifras,
				con la comparación, las horas y las visitas de la página día a día, en el informe de la campaña.
			</p>
			<p>
				Mapa de clics, en Enlaces, muestra el email tal como salió, en una aplicación de correo o en Gmail en un móvil, como un
				lector de ejemplo o como uno de tus contactos, con esos clics encima, para que veas en qué parte del número hizo clic la
				gente: junto a cada enlace que tuvo alguno, cuántos contactos hicieron clic y qué parte suponen. Pasa el puntero por uno
				para resaltar su enlace. Un enlace que aparece dos veces en el email muestra sus clics en los dos sitios, contados juntos.
				Clics, arriba, los oculta.
			</p>
			<FigureHelp
				src="/help/sending/click-map.webp"
				alt="Un número en el mapa de clics, con cuántos contactos hicieron clic en cada enlace y qué parte suponen a su lado."
				caption="El mapa de clics"
			/>
			<p>
				Web muestra la página tal como la muestran tu web y las vistas previas de enlaces, con Editar página web, Ver y Fijar
				arriba, y su dirección, que puedes cambiar ahí. Al lado están sus visitas, cada lector contado una vez al día: en total,
				hoy, en los últimos 7 días y en su mejor día, y luego día a día desde que salió en tu web, como mínimo su primer mes y los
				días que aún quedan, como máximo sus últimos {MAX_VIEW_DAYS} días. Una página que tuvo visitas antes de que se contaran día
				a día muestra sus días desde entonces, y esas visitas cuentan en su total.
			</p>
			<FigureHelp
				src="/help/sending/website-tab.webp"
				alt="La pestaña Web de un número enviado: su tarjeta con su imagen, su título y su descripción, Editar página web, Ver y Fijar arriba, su dirección y, al lado, las visitas a su página día a día."
				caption="La página de un número y sus visitas"
			/>
			<p>
				El informe de un número solo para la web muestra lo mismo, en lugar de las cifras del email. Los números solo para la web no
				cuentan en la comparación con tus últimos números.
			</p>

			<h2 id="recipients">Quién lo abrió y quién hizo clic</h2>
			<p>
				Destinatarios muestra a todos los que recibieron un número y qué hizo cada uno con él: cuándo les llegó, cuándo lo abrieron
				y hicieron clic por primera vez, los enlaces en los que hicieron clic, y si rebotó, lo marcaron como spam o se dieron de
				baja desde él. Elige Lo abrieron, Hicieron clic o No lo abrieron para ver solo a esos, y No entregado, Rebotados o Se
				dieron de baja cuando haya alguien. Las personas aparecen en el orden en que se unieron a tu lista, y cada una abre la
				página de su contacto. Una baja cuenta para el último número que recibió, y un contacto que eliminaste aparece sin su
				dirección.
			</p>
			<FigureHelp
				src="/help/sending/recipients.webp"
				alt="Los destinatarios de un número enviado bajo filtros con sus totales, cada uno con lo que hizo, cuándo y los enlaces en los que hizo clic."
				caption="Quién lo abrió y quién hizo clic"
			/>
			<p>
				Las aperturas de ahí también son una estimación: Gmail y otras bandejas de entrada cargan las imágenes de un email al
				recibirlo, así que una apertura a los pocos segundos de llegar puede ser de su bandeja de entrada y no suya. Las visitas de
				los escáneres de enlaces no cuentan como clics. La API y los asistentes de IA muestran los destinatarios de la misma forma.
			</p>
		</ArticleHelp>
	);
}
