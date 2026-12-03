import Link from "next/link";
import ArticleHelp from "@/components/ArticleHelp";
import LinkApp from "@/components/LinkApp";
import { MAX_ACTIVE_API_KEYS } from "@/lib/actions/api-keys";
import { isCloud } from "@/lib/config";
import { getHelpHref } from "@/lib/help";

export default function ApiAndAiEs() {
	return (
		<ArticleHelp slug="api-and-ai">
			<h2 id="same-actions">Las mismas acciones, desde cualquier sitio</h2>
			<p>
				Todo lo que haces en el dashboard funciona también desde código, con la API REST, y desde asistentes de IA, con el servidor
				MCP: escribir borradores, con <Link href={getHelpHref("writing", "sections")}>secciones</Link> para algunos lectores,
				previsualizarlos como uno de tus contactos, enviar pruebas, programar, añadir contactos con su nombre, etiquetas y campos,
				etiquetarlos, ver los emails que recibió cada uno, crear segmentos y leer informes. Cada acción pasa las mismas
				comprobaciones y límites que en el dashboard.{isCloud() && " Las dos necesitan un plan."} La{" "}
				<Link href="/docs">documentación de la API y el MCP</Link> explica cómo configurarlos y cada endpoint.
			</p>

			<h2 id="ai-assistants">Asistentes de IA</h2>
			<p>
				ChatGPT, Claude y Grok Bot se conectan con tu inicio de sesión: añade Biplamail en el asistente y apruébalo en la página de
				Biplamail. Claude Code, Codex y Cursor se conectan con una clave de API. A partir de ahí, tu asistente puede escribir
				borradores, enviarte pruebas, programar números y leer tus estadísticas. Un envío a tu lista no se puede deshacer, así que
				antes te pregunta. En ChatGPT, OpenAI solo deja que las apps hagan cambios en sus planes Business, Enterprise y Edu.{" "}
				<Link href="/docs/mcp">Mira cómo se configura cada asistente</Link>.
			</p>
			<p>
				Las apps conectadas con tu inicio de sesión aparecen en la <LinkApp href="/api-keys">página Claves de API</LinkApp>, con la
				última vez que hicieron algo. Cada una tiene acceso completo, como una clave de acceso completo, hasta que la desconectes.
			</p>

			<h2 id="api-keys">Claves de API</h2>
			<p>
				Crea claves en la <LinkApp href="/api-keys">página Claves de API</LinkApp>. Una clave se muestra una sola vez: cópiala en
				ese momento, porque Biplamail solo guarda una huella de ella.
			</p>
			<ul>
				<li>
					<strong>Acceso completo</strong>: todo lo que hace el dashboard, para tus scripts y asistentes de IA.
				</li>
				<li>
					<strong>Solo altas</strong>: solo puede añadir contactos, así que puedes ponerla sin riesgo en el código de tu web, para
					un formulario de alta propio.
				</li>
			</ul>
			<p>
				Una cuenta tiene como mucho {MAX_ACTIVE_API_KEYS} claves activas. Revocar una la detiene al momento y para siempre. La{" "}
				<Link href="/docs/authentication">página de autenticación</Link> lista los límites de uso.
			</p>
		</ArticleHelp>
	);
}
