import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import FigureHelp from "@/components/FigureHelp";
import LinkApp from "@/components/LinkApp";
import { getHelpHref } from "@/lib/help";
import { THEME_FONTS } from "@/lib/theme-fonts";
import { THEME_PRESETS } from "@/lib/themes";

const list = new Intl.ListFormat("es", { type: "conjunction" });

export default function DesignEs() {
	const [biplamail, ...presets] = THEME_PRESETS;

	return (
		<ArticleHelp slug="design">
			<h2 id="themes">Temas</h2>
			<p>
				Un tema es el aspecto de tu newsletter: sus fuentes, colores, esquinas, sombras y espaciado, en tu web y en tus emails.
				Elige uno en <LinkApp href="/newsletters/design">Ajustes y luego Diseño</LinkApp>: cada tema muestra tu web y uno de tus
				emails con él, y un clic lo aplica. Un mensaje te permite deshacerlo.
			</p>
			<p>
				La lista de primeros pasos de una newsletter nueva, abajo a la derecha del <LinkApp href="/">dashboard</LinkApp>, empieza
				con la misma elección: cada tema es una tarjeta con sus colores y su fuente de títulos, en una fila que se desplaza de lado,
				y un clic en uno lo aplica. Personalizar, en el mensaje que aparece, abre ahí su editor, y la lista pasa a su siguiente
				paso. <Link href={getHelpHref("getting-started", "first-issue")}>Primeros pasos</Link>
			</p>
			<p>
				Hay {THEME_PRESETS.length}: {biplamail.name}, el aspecto en blanco y negro con el que empiezan las newsletters, y luego{" "}
				{list.format(presets.map(({ name }) => name))}.
			</p>
			<FigureHelp
				src="/help/design/themes.webp"
				alt="Los temas de la página Diseño, cada uno con la web de la newsletter y un email, con Biplamail en uso."
				caption="Los temas en la página Diseño"
			/>

			<h2 id="customize">Cambiar un tema</h2>
			<p>Personalizar, en el tema que usas, lo cambia mientras ves tu web y un email:</p>
			<ul>
				<li>
					<strong>Colores</strong>: el de la página, el del texto y el de acento, para botones y enlaces, en claro y en oscuro.
					Claro y Oscuro, encima, eligen cuáles cambias, y la web y el email muestran esos. Todos los demás tonos salen de estos
					tres. Un color de acento que cambias solo en un modo, como el de tu marca, pasa también al otro, un poco más claro u
					oscuro donde su página lo necesite. Cuando el acento es demasiado claro para leerse como texto, los enlaces mantienen el
					color del texto y el acento los subraya.
				</li>
				<li>
					<strong>Fuentes</strong>: una para los títulos y otra para el texto, entre {THEME_FONTS.length}:{" "}
					{list.format(THEME_FONTS.map(({ name }) => name))}.
				</li>
				<li>
					<strong>Grosor de los títulos</strong>: de normal a black, hasta donde llegue la fuente de los títulos.
				</li>
				<li>
					<strong>Esquinas</strong>: de rectas a redondeadas, para botones, tarjetas e imágenes.
				</li>
				<li>
					<strong>Sombra</strong>: ninguna, suave, elevada o marcada, para las tarjetas y el formulario de alta de tu web.
				</li>
				<li>
					<strong>Espaciado</strong>: el interlineado y el espacio entre párrafos.
				</li>
				<li>
					<strong>Alineación</strong>, solo para los emails: dónde se colocan en una pantalla más ancha que ellos, como la de un
					ordenador. En el centro, o a la izquierda como un email personal. Al elegir una, el email se muestra como en un
					ordenador. En el móvil los emails ocupan todo el ancho en ambos casos, y tu web no cambia.
				</li>
			</ul>
			<p>
				Guarda con la barra de abajo, o descarta. Restablecer devuelve el tema a como viene. Si aplicas otro tema, empiezas desde
				ese: los cambios que hiciste en el anterior se pierden.
			</p>

			<h2 id="where">Dónde se ve</h2>
			<ul>
				<li>
					<strong>Tu web</strong>: la portada, las páginas de los números, la página de autor, la ventana para suscribirse y las
					imágenes que muestran las tarjetas de los números que no tienen una.{" "}
					<Link href={getHelpHref("website")}>Web y altas</Link>
				</li>
				<li>
					<strong>Las páginas a las que enlazan tus emails</strong>: confirmar un alta, darse de baja y la página del email de
					última oportunidad.
				</li>
				<li>
					<strong>Tus emails</strong>: los números escritos en el editor o en Markdown, el email de bienvenida, el de confirmación
					y el de última oportunidad, con sus vistas previas y sus emails de prueba. Un número enviado como HTML diseñado en otro
					sitio mantiene su propio aspecto.
				</li>
			</ul>

			<h2 id="emails">En los emails</h2>
			<p>
				Apple Mail y otras aplicaciones que cargan fuentes muestran las de tu tema. Gmail, Outlook y algunas otras no cargan
				fuentes: muestran la fuente del sistema más parecida, una sans serif, una serif o una monoespaciada como la de tu tema.
				Los emails no tienen sombras, y Outlook en Windows dibuja los botones con las esquinas rectas.
			</p>

			<h2 id="dark-mode">Modo oscuro</h2>
			<p>
				Cada tema viene en claro y en oscuro. Tu web muestra a cada lector el que usa su dispositivo, y los botones al final de cada
				página cambian entre Sistema, Claro y Oscuro: su navegador recuerda lo que elija. La página Diseño muestra los temas en el
				modo del propio dashboard.
			</p>
			<p>
				Tus emails también siguen el dispositivo de tus lectores. Apple Mail y Outlook muestran los colores claros de tu tema en
				modo claro y los oscuros en modo oscuro. Las aplicaciones de Gmail muestran los colores claros y los oscurecen por su cuenta
				cuando el móvil está en modo oscuro, y Gmail en el ordenador muestra los colores claros. Un bloque HTML mantiene los colores
				que lleva escritos. Las vistas previas muestran tus emails en claro, y el editor del tema, en el modo que elijas.
			</p>
			<p>
				El formulario para tu web y las imágenes de las vistas previas de enlaces mantienen los colores del modo para el que está
				hecho cada tema: claro, y oscuro en {presets.find(({ mode }) => mode === "dark")?.name}.
			</p>

			<h2 id="api">Desde la API y los asistentes de IA</h2>
			<p>
				<Link href="/docs/api#list-themes">List themes</Link> devuelve los temas, las fuentes y las opciones, y{" "}
				<Link href="/docs/api#update-newsletter">update a newsletter</Link> elige el tema y lo que cambias sobre él. Tu asistente de
				IA hace lo mismo con MCP. <Link href={getHelpHref("api-and-ai")}>API y asistentes de IA</Link>
			</p>
		</ArticleHelp>
	);
}
