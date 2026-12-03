import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import LogoAnalyticsTool from "@/components/LogoAnalyticsTool";
import { getArchiveCnameTarget, getSharedDomain } from "@/lib/config";
import { getHelpHref } from "@/lib/help";

// The tools' own screens are named as their Spanish versions name them.
export default function WebsiteAnalyticsEs() {
	const sharedDomain = getSharedDomain();
	const hasOwnHost = Boolean(getArchiveCnameTarget());
	const ownDomain = <Link href={getHelpHref("website", "own-domain")}>tu propio dominio</Link>;

	return (
		<ArticleHelp slug="website-analytics">
			<h2 id="add">Añadir una herramienta</h2>
			<p>
				La <Link href={getHelpHref("website")}>web</Link> de tu newsletter puede cargar Google Analytics, Google Tag Manager y el
				píxel de Meta, para que veas sus visitas, de dónde vienen y quién se suscribe en las herramientas que ya usas. Biplamail
				añade a tu web el código de cada herramienta: solo necesita su ID.
				{hasOwnHost && (
					<>
						{" "}
						Cualquier otra herramienta, como Clicky o Plausible, entra como <a href="#custom-code">código propio</a>, en{" "}
						{ownDomain}.
					</>
				)}
			</p>
			<ol>
				<li>
					Abre la <LinkApp href="/newsletters/website">página Web</LinkApp> de los ajustes de tu newsletter y baja hasta su tarjeta
					Analítica.
				</li>
				<li>
					Pega el ID de la herramienta en su campo: los apartados de abajo dicen dónde lo muestra cada una. También vale el código
					que una herramienta te pide pegar en tu web: el campo se queda con el ID que lleva dentro.
				</li>
				<li>Haz clic en Guardar. A partir de ahí, las páginas de tu web cargan la herramienta.</li>
			</ol>
			<FigureHelp
				src="/help/website-analytics/analytics-card.webp"
				alt="La tarjeta Analítica de la página Web, con un ID de medición de Google Analytics, un ID de contenedor de Tag Manager y un ID de píxel de Meta, cada uno sobre dónde encontrarlo, y el script de Clicky en Código propio."
				caption="La tarjeta Analítica"
			/>
			<p>
				Cada herramienta se carga en todas las páginas de tu web: la portada, la página de cada número y tu página de autor. No en
				tus emails, cuyas aperturas y clics están en el informe de cada campaña, ni en las páginas para darse de baja y de
				confirmación a las que enlazan tus emails. Para quitar una herramienta, vacía su campo y guarda.
			</p>
			<p>
				¿Vienes de Substack o beehiiv? Pega los IDs que tenías allí, y tus informes siguen en la misma propiedad de Google
				Analytics, el mismo contenedor de Tag Manager y el mismo píxel.
			</p>

			<h2 id="google-analytics">Google Analytics</h2>
			<ol>
				<li>
					En{" "}
					<LinkTool tool="googleAnalytics" href="https://analytics.google.com">
						Google Analytics
					</LinkTool>
					, abre Administrar, el engranaje de abajo a la izquierda, y luego Flujos de datos, en Recogida y modificación de datos.
				</li>
				<li>
					En la pestaña Web, haz clic en el flujo de tu web. ¿Aún no tienes ninguno? Haz clic en Añadir flujo, luego en Web, y
					escribe la dirección de tu web
					{sharedDomain && (
						<>
							, como <code>tu-newsletter.{sharedDomain}</code>
						</>
					)}
					.
				</li>
				<li>
					Copia el ID de medición, en la primera fila de los detalles del flujo. Empieza por <code>G-</code>, como{" "}
					<code>G-PSW1MY7HB4</code>.
				</li>
				<li>
					Pégalo en Google Analytics, en la <LinkApp href="/newsletters/website">página Web</LinkApp>, y guarda.
				</li>
			</ol>
			<p>
				Para comprobarlo, abre tu web en otra pestaña y luego Informes y Tiempo real en Google Analytics: tu visita aparece en menos
				de un minuto. Un ID que empieza por <code>UA-</code> es de Universal Analytics, que ya no recoge datos: usa el de tu flujo
				de GA4.
			</p>
			<p>
				Cada alta en tu web envía un evento <code>sign_up</code>. Para contar las altas como conversiones, abre Administrar, luego
				Eventos clave en Visualización de datos, haz clic en Nuevo evento clave y llámalo <code>sign_up</code>. Deja activada la
				Medición mejorada del flujo, como viene salvo que la hayas desactivado: cuenta cada página que abre un lector después de
				la primera.
			</p>
			{hasOwnHost && (
				<p>
					En {ownDomain}, si es un subdominio de tu web principal, pon en tu web el mismo ID de medición que en ella: un lector que
					pasa de una a otra cuenta como un solo visitante.
				</p>
			)}

			<h2 id="tag-manager">Google Tag Manager</h2>
			<p>Tag Manager carga las etiquetas que configures en tu contenedor, como Google Analytics o las conversiones de Google Ads.</p>
			<ol>
				<li>
					En{" "}
					<LinkTool tool="googleTagManager" href="https://tagmanager.google.com">
						Tag Manager
					</LinkTool>
					, abre tu contenedor. Su ID, que empieza por <code>GTM-</code>, está arriba en la pestaña Espacio de trabajo.
				</li>
				<li>
					Pégalo en Tag Manager, en la <LinkApp href="/newsletters/website">página Web</LinkApp>, y guarda.
				</li>
				<li>
					En Tag Manager, añade tus etiquetas y sus activadores, y luego haz clic en Enviar y en Publicar: ninguna funciona hasta
					que publicas.
				</li>
			</ol>
			<p>
				Cada alta en tu web añade un evento <code>sign_up</code> a la capa de datos. Para que una etiqueta se active con él, dale un
				activador de Evento personalizado con <code>sign_up</code> como nombre del evento.
			</p>
			<p>
				Para comprobarlo, haz clic en Vista previa en Tag Manager, escribe la dirección de tu web y haz clic en Conectar: Tag
				Assistant muestra las etiquetas que se activan en cada página.
			</p>
			<p>
				¿Envías Google Analytics o el píxel de Meta desde Tag Manager? Deja vacío su propio campo en la página Web, o cada visita
				contará dos veces.
			</p>
			{sharedDomain && (
				<p>
					En <code>tu-newsletter.{sharedDomain}</code>, Tag Manager ejecuta las etiquetas de Google, como Google Analytics y Google
					Ads, porque las webs de otras newsletters comparten ese dominio. Ahí no funcionan el HTML personalizado, las plantillas
					personalizadas ni las etiquetas de otras empresas, ni las variables que leen cookies o JavaScript.
					{hasOwnHost && (
						<>
							{" "}
							En {ownDomain} funcionan todas las etiquetas de tu contenedor, también el HTML personalizado, y también tu{" "}
							<a href="#custom-code">código propio</a>.
						</>
					)}
				</p>
			)}

			<h2 id="meta-pixel">Píxel de Meta</h2>
			<ol>
				<li>
					En el{" "}
					<LinkTool tool="metaPixel" href="https://business.facebook.com/events_manager2">
						Administrador de eventos de Meta
					</LinkTool>
					, haz clic en Orígenes de datos, en el menú de la izquierda.
				</li>
				<li>
					Elige tu píxel. Su ID, de 15 o 16 cifras, está bajo su nombre, y en su Configuración como ID del conjunto de datos.
				</li>
				<li>
					Pégalo en Píxel de Meta, en la <LinkApp href="/newsletters/website">página Web</LinkApp>, y guarda.
				</li>
			</ol>
			<p>
				El píxel envía un <code>PageView</code> en cada página y un <code>CompleteRegistration</code> por cada alta en tu web.
				Elígelo como evento de conversión de tus anuncios para ver cuáles te traen suscriptores.
			</p>
			<p>
				Para comprobarlo, abre la pestaña Probar eventos de tu píxel en el Administrador de eventos, escribe la dirección de tu web
				y haz clic en Abrir sitio web: tu visita aparece mientras esa pestaña siga abierta.
			</p>

			{hasOwnHost && (
				<>
					<h2 id="custom-code">Código propio</h2>
					<p>
						Otra herramienta, como Clicky, Plausible o un chat, o un script tuyo, va en Código propio, en tu web en {ownDomain}:
					</p>
					<ol>
						<li>Pon tu web en {ownDomain}.</li>
						<li>
							Pega el código que te da la herramienta en Código propio, al final de la tarjeta Analítica de la{" "}
							<LinkApp href="/newsletters/website">página Web</LinkApp>. Puedes poner el código de varias herramientas, uno detrás
							de otro.
						</li>
						<li>Haz clic en Guardar.</li>
					</ol>
					<p>
						Va en el head de cada página de tu web, donde las herramientas piden poner su código, y se ejecuta en orden al abrirse
						cada página. El código que una herramienta dice que pongas en el body también funciona ahí.
						{sharedDomain && (
							<>
								{" "}
								Nunca se ejecuta en <code>tu-newsletter.{sharedDomain}</code>, porque las webs de otras newsletters comparten esa
								dirección.
							</>
						)}
					</p>
					<p>
						Código propio admite etiquetas <code>{"<script>"}</code>, <code>{"<style>"}</code>, <code>{"<link>"}</code> y{" "}
						<code>{"<noscript>"}</code>, con direcciones que empiecen por <code>https://</code>. Biplamail lo revisa mientras
						escribes y al guardar, y te dice qué línea corregir, como una etiqueta sin cerrar, texto fuera de una etiqueta o un
						error de JavaScript. Algunas cosas van en otro sitio:
					</p>
					<ul>
						<li>
							El código de Google Analytics, Tag Manager y el píxel de Meta va en sus propios campos, más arriba, que además envían
							cada alta.
						</li>
						<li>
							Las etiquetas meta, como la de verificación de una herramienta, se leen antes de que se ejecute el código propio.
							Para verificar tu dominio, añade en su lugar el registro DNS que te ofrece la herramienta.
						</li>
						<li>
							El código en un atributo como <code>onload</code>, o que escribe en la página con <code>document.write</code>, no
							se ejecuta en tu web. Ponlo en una etiqueta <code>{"<script>"}</code>, o usa el código asíncrono de la herramienta.
						</li>
					</ul>
					<p>Las etiquetas de HTML personalizado de Tag Manager también funcionan, en tu propio dominio.</p>
				</>
			)}

			<h2 id="signups">Qué envía cada alta</h2>
			<table>
				<thead>
					<tr>
						<th>Herramienta</th>
						<th>Evento</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<td>Google Analytics</td>
						<td>
							<code>sign_up</code>
						</td>
					</tr>
					<tr>
						<td>Tag Manager</td>
						<td>
							<code>sign_up</code>, en la capa de datos
						</td>
					</tr>
					<tr>
						<td>Píxel de Meta</td>
						<td>
							<code>CompleteRegistration</code>
						</td>
					</tr>
				</tbody>
			</table>
			<p>
				Sale cuando alguien se suscribe con el formulario de tu web o con su ventana emergente. Con la{" "}
				<Link href={getHelpHref("newsletters", "confirm-signups")}>doble confirmación</Link> activada, eso es al rellenar el
				formulario, antes de hacer clic en el enlace de su email. Biplamail envía solo el evento, sin su dirección de email. El{" "}
				<Link href={getHelpHref("website", "form-on-your-site")}>formulario en tu propia web</Link> no lo envía.
			</p>

			<h2 id="cookies">Cookies y consentimiento</h2>
			<p>
				Google Analytics, las etiquetas de tu contenedor, el píxel de Meta y muchas herramientas que añadas como código propio
				guardan cookies en el navegador de tus visitantes. Según dónde vivan tus lectores, como en la UE o en el Reino Unido, la ley
				puede pedirte que se lo cuentes y que obtengas antes su consentimiento. Menciona estas herramientas en tu política de
				privacidad y comprueba qué se aplica a tus lectores.
			</p>
		</ArticleHelp>
	);
}

// A tool's own website, with its logo, as in page.js.
function LinkTool({ tool, href, children }) {
	return (
		<a href={href} target="_blank" rel="noopener" className="whitespace-nowrap">
			<LogoAnalyticsTool tool={tool} className="mr-1 inline-block size-[1em] align-[-0.12em]" />
			{children}
		</a>
	);
}
